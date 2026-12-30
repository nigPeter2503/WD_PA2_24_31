import { isText } from './auth.js';
import { ApiError } from './errors.js';
import { receivePhotoUpload } from './photo-upload.js';
import { discardPhotoFiles, preparePhotoRoot, readPhotoFile } from './photo-storage.js';

export const GALLERY_PATH = /^\/api\/bookings\/[^/]+\/photos\/?$/i;
export const PHOTO_FILE_PATH = /^\/api\/photos\/[^/]+\/file\/?$/i;

function pathId(req) {
  const raw = req.path.split('/')[3];
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function notFound(id, photo = false) {
  return new ApiError(404, 'NOT_FOUND', photo ? `Không tìm thấy ảnh ${id}.` : `Không tìm thấy booking ${id}.`);
}

async function visibleBooking(db, id, user, lock = false) {
  if (!isText(id)) {
    return undefined;
  }
  const statement = lock
    ? 'SELECT id, status FROM gradstudio.bookings WHERE id = $1 FOR UPDATE'
    : 'SELECT id, status FROM gradstudio.bookings WHERE id = $1';
  const {
    rows: [booking],
  } = await db.query(statement, [id]);
  if (!booking) {
    return undefined;
  }
  if (user.role === 'customer') {
    const { rowCount } = await db.query('SELECT 1 FROM gradstudio.bookings WHERE id = $1 AND customer_id = $2', [
      id,
      user.id,
    ]);
    return rowCount ? booking : undefined;
  }
  if (user.role === 'staff') {
    const jobs = lock
      ? 'SELECT 1 FROM gradstudio.jobs WHERE booking_id = $1 AND staff_id = $2 FOR SHARE'
      : 'SELECT 1 FROM gradstudio.jobs WHERE booking_id = $1 AND staff_id = $2';
    const { rowCount } = await db.query(jobs, [id, user.id]);
    return rowCount ? booking : undefined;
  }
  return user.role === 'admin' ? booking : undefined;
}

export async function readGallery(db, id) {
  const {
    rows: [result],
  } = await db.query(
    `SELECT b.id AS "bookingId", p.edited_photos AS "limit",
            (SELECT count(*)::int FROM gradstudio.photos ph WHERE ph.booking_id = b.id AND ph.selected) AS "selectedCount",
            (SELECT coalesce(json_agg(json_build_object(
              'id', ph.id, 'fileName', ph.file_name, 'url', '/api/photos/' || ph.id || '/file', 'selected', ph.selected
            ) ORDER BY ph.number), '[]'::json) FROM gradstudio.photos ph WHERE ph.booking_id = b.id) AS photos
       FROM gradstudio.bookings b JOIN gradstudio.packages p ON p.id = b.package_id WHERE b.id = $1`,
    [id],
  );
  return result;
}

export function createRequirePhotoBooking({ pool }) {
  return async (req, res, next) => {
    const id = pathId(req);
    if (!(await visibleBooking(pool, id, req.user))) {
      throw notFound(id);
    }
    req.photoBookingId = id;
    next();
  };
}

export function createReadGallery({ pool }) {
  return async (req, res) => {
    // Recheck current assignment rather than remembering a previous request.
    if (!(await visibleBooking(pool, req.photoBookingId, req.user))) {
      throw notFound(req.photoBookingId);
    }
    res.json(await readGallery(pool, req.photoBookingId));
  };
}

export function createUploadPhotos({ pool, uploadDir }) {
  return async (req, res) => {
    const { files, owned } = await receivePhotoUpload(req, res, uploadDir);
    let client;
    let brokenBy;
    const rememberConnectionError = (error) => {
      brokenBy = error;
    };
    let outcome = 'not-started';
    try {
      client = await pool.connect();
      // A checked-out client's error is not handled by the pool's idle listener.
      client.on('error', rememberConnectionError);
      await client.query('BEGIN');
      outcome = 'transaction';
      const id = req.photoBookingId;
      const booking = await visibleBooking(client, id, req.user, true);
      if (!booking) {
        throw notFound(id);
      }
      if (booking.status !== 'Đã đặt lịch') {
        throw new ApiError(409, 'INVALID_STATE', 'Chỉ thêm ảnh xem trước khi booking ở trạng thái Đã đặt lịch.');
      }
      const {
        rows: [{ maximum }],
      } = await client.query(
        'SELECT coalesce(max(number), 0)::int AS maximum FROM gradstudio.photos WHERE booking_id = $1',
        [id],
      );
      for (const [index, file] of files.entries()) {
        const number = maximum + index + 1;
        await client.query(
          `INSERT INTO gradstudio.photos (id, booking_id, number, file_name, storage_key, media_type, byte_size, sha256, selected)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,false)`,
          [
            `${id}-P${String(number).padStart(2, '0')}`,
            id,
            number,
            file.fileName,
            file.storageKey,
            file.mimetype,
            file.size,
            file.digest,
          ],
        );
      }
      // The booking and its current assignment remain locked until publication.
      if (!(await visibleBooking(client, id, req.user, true))) {
        throw notFound(id);
      }
      const answer = await readGallery(client, id);
      outcome = 'commit-unknown';
      const committed = await client.query('COMMIT');
      if (committed.command !== 'COMMIT') {
        outcome = 'rolled-back';
        throw new Error('The photo transaction was rolled back.');
      }
      outcome = 'committed';
      res.status(201).json(answer);
    } catch (error) {
      if (client && outcome === 'transaction') {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          brokenBy = rollbackError;
          // COMMIT was never sent; these files cannot belong to a commit.
        }
      }
      if (!['committed', 'commit-unknown'].includes(outcome)) {
        await discardPhotoFiles(owned);
      }
      // An uncertain COMMIT retains the bytes; deleting could corrupt a commit.
      throw error;
    } finally {
      if (client) {
        client.off('error', rememberConnectionError);
        client.release(brokenBy || outcome === 'commit-unknown');
      }
    }
  };
}

export function createReadPhotoFile({ pool, uploadDir }) {
  return async (req, res) => {
    const id = pathId(req);
    if (!isText(id)) {
      throw notFound(id, true);
    }
    const {
      rows: [photo],
    } = await pool.query('SELECT booking_id, storage_key, media_type FROM gradstudio.photos WHERE id = $1', [id]);
    if (!photo || !(await visibleBooking(pool, photo.booking_id, req.user))) {
      throw notFound(id, true);
    }
    let bytes;
    try {
      bytes = await readPhotoFile(await preparePhotoRoot(uploadDir), photo.storage_key);
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw notFound(id, true);
      }
      throw error;
    }
    if (!(await visibleBooking(pool, photo.booking_id, req.user))) {
      throw notFound(id, true);
    }
    res.status(200).set({
      'Content-Type': photo.media_type,
      'Content-Length': String(bytes.length),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
    res.end(bytes);
  };
}
