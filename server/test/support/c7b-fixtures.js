import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { lstat, mkdir, readdir, readFile, rmdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { crc32 } from 'node:zlib';
import { createApp } from '../../src/app.js';
import { createPool } from '../../src/db.js';
import { seed } from '../../src/seed.js';
import { resolveUploadRoot } from '../../src/seed-previews.js';
import { claimsFor, MESSAGES, signToken } from './c1-fixtures.js';
import { changedTables, readState, setUpC2a } from './c2a-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c7b-photos.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only. The files
// of a scenario live in a new folder of its own below UPLOAD_DIR.
//
// The expected answers are written down here from docs/api/08-photos.md and
// section 5 of README.md. They never come from the seed module, from the
// database or from an answer of the server.

const REQUEST_TIMEOUT = { response: 20_000, deadline: 30_000 };
const TOKEN_LIFETIME_SECONDS = 600;

export const MAX_BYTES = 5_242_880;
// No answer of these tests is larger than the largest picture.
const MAX_ANSWER_BYTES = MAX_BYTES + 1024;

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

// --- Expected answers --------------------------------------------------------

export const FILE_MESSAGES = {
  none: 'Vui lòng chọn ít nhất một ảnh.',
  tooMany: 'Mỗi lần tải tối đa 10 ảnh.',
  type: 'Chỉ nhận ảnh PNG hoặc JPEG.',
  size: 'Mỗi ảnh tối đa 5 MB.',
};

// The form of observe() for a JSON answer.
function json(status, body) {
  return { status, isJson: true, showsPrivate: false, body };
}

function refusal(status, code, message, fields) {
  return json(status, { error: { code, message, ...(fields && { fields }) } });
}

export const UNAUTHORIZED = refusal(401, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED);
export const FORBIDDEN = refusal(403, 'FORBIDDEN', MESSAGES.FORBIDDEN);
export const NOT_SCHEDULED = refusal(
  409,
  'INVALID_STATE',
  'Chỉ thêm ảnh xem trước khi booking ở trạng thái Đã đặt lịch.',
);

export function bookingNotFound(id) {
  return refusal(404, 'NOT_FOUND', `Không tìm thấy booking ${id}.`);
}

export function photoNotFound(id) {
  return refusal(404, 'NOT_FOUND', `Không tìm thấy ảnh ${id}.`);
}

export function invalidPhotos(message) {
  return refusal(400, 'VALIDATION_ERROR', MESSAGES.VALIDATION_ERROR, { photos: message });
}

function photoId(bookingId, number) {
  return `${bookingId}-P${String(number).padStart(2, '0')}`;
}

// The galleries of the seed: the limit of the package, how many photos there
// are, how many of the first ones are chosen, and how their names start.
const SEEDED = {
  'GS-1018': { limit: 10, count: 0, selected: 0 },
  'GS-1019': { limit: 30, count: 31, selected: 0, prefix: 'linh' },
  'GS-1020': { limit: 10, count: 4, selected: 3, prefix: 'khanh' },
  'GS-1021': { limit: 20, count: 6, selected: 4, prefix: 'gia-han' },
  'GS-1022': { limit: 10, count: 0, selected: 0 },
  'GS-1023': { limit: 50, count: 0, selected: 0 },
};

export function seededCount(bookingId) {
  return SEEDED[bookingId].count;
}

// The gallery of a seeded booking after the photos with these names were added.
function galleryOf(bookingId, added = []) {
  const { limit, count, selected, prefix } = SEEDED[bookingId];
  const names = [
    ...Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}.png`),
    ...added,
  ];
  return {
    bookingId,
    limit,
    selectedCount: selected,
    photos: names.map((fileName, index) => {
      const id = photoId(bookingId, index + 1);
      return { id, fileName, url: `/api/photos/${id}/file`, selected: index < selected };
    }),
  };
}

// added holds the uploaded files, in their order.
export function shownGallery(bookingId, added = []) {
  return json(
    200,
    galleryOf(
      bookingId,
      added.map(({ label }) => label),
    ),
  );
}

export function createdGallery(bookingId, added) {
  return json(
    201,
    galleryOf(
      bookingId,
      added.map(({ label }) => label),
    ),
  );
}

// The form of observePicture() for an opened picture.
export function picture({ type, size, digest }) {
  return { status: 200, type, sniffing: 'nosniff', caching: 'private, no-store', size, digest };
}

// Four pictures of the seed, by their length and digest. The seed draws the same
// bytes everywhere, so these are fixed values.
export const SEEDED_PICTURES = {
  'GS-1019-P01': {
    type: 'image/png',
    size: 38_744,
    digest: '58bcfef1d025f37b3aef72652a875cbdd7a372eca65d268b937150a62e5c91b4',
  },
  'GS-1019-P31': {
    type: 'image/png',
    size: 38_744,
    digest: '6092d83d815c4a6bea4a02227adfbaa6b9c9f2a5ea9aa7b36b37472191fa9c9a',
  },
  'GS-1020-P01': {
    type: 'image/png',
    size: 38_744,
    digest: '00d940f646ee929d66fd19afce69b2f55379852cda348db10c5379d718c20bff',
  },
  'GS-1021-P06': {
    type: 'image/png',
    size: 38_744,
    digest: '8e4a9b538216e55fa080ec3fb1b14d2b0a78346b88a2a2c9bde32925da5f26fd',
  },
};

// --- Pictures to send --------------------------------------------------------

const FIXTURES = new URL('../../../docs/api/fixtures/', import.meta.url);

// Size and digest are those of the table in docs/api/08-photos.md.
async function readFixture(name, size, digest) {
  const bytes = await readFile(new URL(name, FIXTURES));
  if (bytes.length !== size || sha256(bytes) !== digest) {
    throw new Error(`The contract fixture ${name} is not the one the contract describes.`);
  }
  return bytes;
}

export const VALID_PNG = await readFixture(
  'valid.png',
  1708,
  '686435778abbd8c6980c2b360d05d4c69bc5081b9bd76f6e552df671a491aaf1',
);
export const VALID_JPEG = await readFixture(
  'valid.jpg',
  4132,
  '501d1fef04ae89c8beef721ae4fc55948a8304ec11242a6efa606f9e8cca24b5',
);
// HTML text. The tests send it and never open it.
export const DISGUISED = await readFixture(
  'disguised.jpg',
  240,
  '6cec20fca81afec7fb09520ae4f63648967bc6688bad799bd88ffdc5c0853723',
);

function uint32(value) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

const IEND_BYTES = 12;
const CHUNK_OVERHEAD = 12;

// A private chunk that decoders skip, put in front of the last chunk. The
// picture stays a real one.
function insertPngChunk(data) {
  const body = Buffer.concat([Buffer.from('grSt', 'latin1'), data]);
  const end = VALID_PNG.length - IEND_BYTES;
  return Buffer.concat([
    VALID_PNG.subarray(0, end),
    uint32(data.length),
    body,
    uint32(crc32(body)),
    VALID_PNG.subarray(end),
  ]);
}

// Small pictures that differ from each other in their bytes.
export function pngWith(note) {
  return insertPngChunk(Buffer.from(note, 'utf8'));
}

// A comment right behind the first segment of the JPEG.
export function jpegWith(note) {
  const text = Buffer.from(note, 'utf8');
  const at = 4 + VALID_JPEG.readUInt16BE(4);
  const comment = Buffer.concat([Buffer.from([0xff, 0xfe, 0, 0]), text]);
  comment.writeUInt16BE(text.length + 2, 2);
  return Buffer.concat([VALID_JPEG.subarray(0, at), comment, VALID_JPEG.subarray(at)]);
}

export function pngOfSize(size) {
  return insertPngChunk(Buffer.alloc(size - VALID_PNG.length - CHUNK_OVERHEAD, 0x5a));
}

// A file part of the field photos. name is sent as it is, and label is what the
// gallery shows for it.
function photoPart(type, name, bytes, label) {
  return { field: 'photos', name, type, bytes, label, size: bytes.length, digest: sha256(bytes) };
}

export function png(name, bytes = VALID_PNG, label = name) {
  return photoPart('image/png', name, bytes, label);
}

export function jpeg(name, bytes = VALID_JPEG, label = name) {
  return photoPart('image/jpeg', name, bytes, label);
}

// The same file under another declared type, or with none when type is null.
export function declaredAs(type, file) {
  return { ...file, type };
}

export function textPart(field, text) {
  return { field, text };
}

// Builds the body by hand. Clients for multipart rewrite the names of files, and
// a name with a path in it has to reach the server as it is.
export function buildMultipart(parts) {
  const boundary = `----gradstudio-c7b-${randomBytes(12).toString('hex')}`;
  const pieces = parts.flatMap(({ field, name, type, bytes, text }) => {
    if (/["\r\n]/.test(`${field}${name ?? ''}`)) {
      throw new Error('A name of a part must not hold a quote or a line break.');
    }
    const lines = [
      `Content-Disposition: form-data; name="${field}"${name === undefined ? '' : `; filename="${name}"`}`,
    ];
    if (name !== undefined && type !== null) {
      lines.push(`Content-Type: ${type}`);
    }
    return [`--${boundary}\r\n${lines.join('\r\n')}\r\n\r\n`, bytes ?? text, '\r\n'];
  });
  return {
    type: `multipart/form-data; boundary=${boundary}`,
    bytes: Buffer.concat(
      [...pieces, `--${boundary}--\r\n`].map((piece) =>
        typeof piece === 'string' ? Buffer.from(piece, 'utf8') : piece,
      ),
    ),
  };
}

// --- Setup -------------------------------------------------------------------

// The text of any other error could hold a value, so only its code is shown.
function safeError(step, error) {
  const isOwn = ['ConfigError', 'SeedError', 'PreviewError'].includes(error?.name);
  const code = /^[A-Z0-9_]{3,40}$/.test(error?.code) ? error.code : 'unknown';
  return new Error(`${step} failed: ${isOwn ? error.message : `code ${code}`}`);
}

async function guarded(step, work) {
  try {
    return await work();
  } catch (error) {
    throw safeError(step, error);
  }
}

export function setUpC7b() {
  return setUpC2a();
}

// The upload folder of a scenario, from the scenario's own folder. A name such as
// ../../outside.jpg, or one with some more steps up, still ends in that folder.
const UPLOADS = 'a/b/c/d/up';

// Seeds the data into a new folder and passes the studio to the callback. The
// folder is removed afterwards. A file that no stored photo explains is left
// where it is and fails the scenario.
export async function withStudio(c7b, t, callback) {
  const configured = await guarded('Resolving the upload folder', () => resolveUploadRoot(c7b.config.uploadDir));
  const name = `c7b-${randomUUID().slice(0, 8)}`;
  const folder = path.join(configured, name);
  const uploadDir = path.join(folder, ...UPLOADS.split('/'));
  await guarded('Creating the folder of the scenario', async () => {
    await mkdir(configured, { recursive: true });
    // Fails when the folder exists, so everything in it is of this scenario.
    await mkdir(folder);
  });
  const studio = {
    pool: c7b.pool,
    config: { ...c7b.config, uploadDir },
    // Signs the tokens that must be refused.
    wrongSecret: c7b.wrongSecret,
    folder,
    // What no answer may show: secrets, and where files are stored.
    privateTexts: [...c7b.secrets, name, 'gradstudio-seed'],
  };

  let result;
  let failure;
  try {
    await guarded('Seeding', () => seed(studio.config));
    result = await callback(studio);
  } catch (error) {
    failure = { error };
  }
  let left;
  try {
    left = await guarded('Removing the files of the scenario', () => removeFiles(studio));
  } catch (error) {
    left = [error.message];
  }
  if (left.length > 0) {
    t.diagnostic(`left in ${name}: ${left.slice(0, 5).join(', ')}`);
  }
  if (failure) {
    throw failure.error;
  }
  if (left.length > 0) {
    throw new Error(`${left.length} files were left behind that no stored photo explains.`);
  }
  return result;
}

// Serves the real app of this studio with a pool of its own, and closes both.
export async function withApp(studio, callback) {
  const pool = createPool(studio.config.databaseUrl);
  try {
    const app = createApp({ config: studio.config, pool });
    return await withHttpServer(app, (client) => callback(createApi(studio, client)));
  } finally {
    await pool.end();
  }
}

export function withFreshApp(c7b, t, callback) {
  return withStudio(c7b, t, (studio) => withApp(studio, (api) => callback(api, studio)));
}

// --- Files on the disk -------------------------------------------------------

// Every file and folder below the folder of the scenario, with / between names.
// Links are listed and never followed.
async function listFolder(folder, prefix = '') {
  const files = [];
  const folders = [];
  for (const entry of await readdir(path.join(folder, prefix), { withFileTypes: true })) {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      const inner = await listFolder(folder, name);
      folders.push(...inner.folders, name);
      files.push(...inner.files);
    } else {
      files.push({ name, isPlainFile: entry.isFile() });
    }
  }
  return { files, folders };
}

async function readFiles(studio) {
  const contents = {};
  for (const { name, isPlainFile } of (await listFolder(studio.folder)).files) {
    contents[name] = isPlainFile ? sha256(await readFile(path.join(studio.folder, name))) : 'not a plain file';
  }
  return contents;
}

// A virus scanner may hold a file for a moment on Windows.
async function unlinkWithRetry(target) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await unlink(target);
      return;
    } catch (error) {
      if (attempt === 5 || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) {
        throw error;
      }
      await delay(100 * attempt);
    }
  }
}

// Removes the files that a stored photo names and that hold its bytes, and then
// the empty folders. Returns the names of all other files, which stay.
async function removeFiles(studio) {
  const { rows } = await studio.pool.query(
    `SELECT storage_key AS key, encode(sha256, 'hex') AS digest FROM gradstudio.photos`,
  );
  const known = new Map(rows.map(({ key, digest }) => [`${UPLOADS}/${key}`, digest]));
  const left = [];
  for (const [name, digest] of Object.entries(await readFiles(studio))) {
    if (known.get(name) === digest) {
      await unlinkWithRetry(path.join(studio.folder, name));
    } else {
      left.push(name);
    }
  }
  if (left.length === 0) {
    for (const name of (await listFolder(studio.folder)).folders) {
      await rmdir(path.join(studio.folder, name));
    }
    await rmdir(studio.folder);
  }
  return left;
}

// --- Requests ----------------------------------------------------------------

export function bearerOf(studio, user) {
  const claims = claimsFor(user);
  return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, studio.config.jwtSecret)}`;
}

// Keeps the bytes of any answer as they came, whatever type it declares.
function collectBytes(response, done) {
  const chunks = [];
  let size = 0;
  response.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_ANSWER_BYTES) {
      response.destroy(new Error('The answer is too long.'));
      return;
    }
    chunks.push(chunk);
  });
  response.on('error', done);
  response.on('end', () => done(null, Buffer.concat(chunks)));
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. An id goes into the path as it is, so it must be encoded already. The
// search is the query with its question mark. An answer is { status, headers,
// bytes }.
function createApi(studio, client) {
  const send = (request, caller, { type, bytes, headers = {} } = {}) => {
    const authorization = typeof caller === 'object' ? bearerOf(studio, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    request.set(headers).redirects(0).buffer(true).parse(collectBytes);
    if (type !== undefined) {
      request.set('Content-Type', type);
    }
    if (bytes !== undefined) {
      request.send(bytes);
    }
    // The error of a request can carry the raw answer, so only its code is passed on.
    return guarded('The HTTP request', async () => {
      const response = await request.timeout(REQUEST_TIMEOUT);
      return {
        status: response.status,
        headers: response.headers,
        bytes: Buffer.isBuffer(response.body) ? response.body : Buffer.alloc(0),
      };
    });
  };
  const sendBody = (caller, id, body, search = '') =>
    send(client.post(`/api/bookings/${id}/photos${search}`), caller, body);
  return {
    gallery: (caller, id, search = '') => send(client.get(`/api/bookings/${id}/photos${search}`), caller),
    upload: (caller, id, parts, search) => sendBody(caller, id, buildMultipart(parts), search),
    // body is { type, bytes }, each of them optional.
    sendBody,
    open: (caller, id, { search = '', headers } = {}) =>
      send(client.get(`/api/photos/${id}/file${search}`), caller, { headers }),
  };
}

// --- Observations ------------------------------------------------------------

// Every field name of the answers above. The value of any other field is not
// shown, because it could be one that must stay private. Its name is replaced,
// so an answer with a field too many never equals an expected one.
const KNOWN_FIELDS = new Set([
  'error',
  'code',
  'message',
  'fields',
  'photos',
  'bookingId',
  'limit',
  'selectedCount',
  'id',
  'fileName',
  'url',
  'selected',
]);
const PRIVATE_TEXT = /eyJ[\w-]+\.|postgres(?:ql)?:\/\//i;

function isPrivate(studio, text) {
  return PRIVATE_TEXT.test(text) || studio.privateTexts.some((item) => text.includes(item));
}

function clean(studio, value) {
  if (typeof value === 'string') {
    return isPrivate(studio, value) ? '<private text>' : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => clean(studio, item));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) =>
        KNOWN_FIELDS.has(name) ? [name, clean(studio, item)] : ['<unexpected field>', '<not shown>'],
      ),
    );
  }
  return value;
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return '<not JSON>';
  }
}

// An answer that must be JSON.
export function observe(studio, { status, headers, bytes }) {
  const text = bytes.toString('utf8');
  return {
    status,
    isJson: /^application\/json\b/.test(headers['content-type'] ?? ''),
    showsPrivate: isPrivate(studio, `${text}\n${JSON.stringify(headers)}`),
    body: clean(studio, parseJson(text)),
  };
}

// An answer that must be a picture. Its bytes are never shown.
export function observePicture(studio, response) {
  const { status, headers, bytes } = response;
  if (status !== 200) {
    return observe(studio, response);
  }
  return {
    status,
    type: headers['content-type'] ?? null,
    sniffing: headers['x-content-type-options'] ?? null,
    caching: headers['cache-control'] ?? null,
    size: bytes.length,
    digest: sha256(bytes),
  };
}

// --- Stored data -------------------------------------------------------------

async function readSnapshot(studio) {
  return { tables: await readState(studio), files: await guarded('Reading the files', () => readFiles(studio)) };
}

function compareFiles(before, after) {
  return Object.keys({ ...before, ...after })
    .filter((name) => before[name] !== after[name])
    .map((name) => {
      if (before[name] === undefined) {
        return `new ${name}`;
      }
      return `${after[name] === undefined ? 'removed' : 'changed'} ${name}`;
    })
    .sort();
}

// Sends requests that must change nothing, and compares every table and every
// file before and after each one. Each case is [name, expected answer, function
// that sends the request].
export async function collectUnchanged(studio, cases, show = observe) {
  const observations = [];
  let before = await readSnapshot(studio);
  for (const [name, expected, sendRequest] of cases) {
    const actual = show(studio, await sendRequest());
    const after = await readSnapshot(studio);
    observations.push({
      name,
      expected: { answer: expected, tables: [], files: [] },
      actual: {
        answer: actual,
        tables: changedTables(before.tables, after.tables),
        files: compareFiles(before.files, after.files),
      },
    });
    before = after;
  }
  return observations;
}

function readPhotos(studio) {
  return guarded('Reading the photos', async () => {
    const { rows } = await studio.pool.query(
      `SELECT id, booking_id AS "bookingId", number, file_name AS "fileName", storage_key AS "storageKey",
              media_type AS type, byte_size AS size, encode(sha256, 'hex') AS digest, selected
         FROM gradstudio.photos ORDER BY booking_id COLLATE "C", number`,
    );
    return rows;
  });
}

// Whether a storage key repeats a name the client sent. Very short names, such as
// a dot, are part of nearly every key.
function repeatsName(storageKey, sentNames) {
  return sentNames.some((name) => name.length >= 5 && storageKey.toLowerCase().includes(name.toLowerCase()));
}

async function describeStoredFile(studio, storageKey) {
  const root = studio.config.uploadDir;
  const target = path.resolve(root, storageKey);
  const relative = path.relative(root, target);
  const isInside =
    relative !== '' &&
    relative.split(path.sep)[0] !== '..' &&
    !path.isAbsolute(relative) &&
    !path.isAbsolute(storageKey);
  if (!isInside) {
    return { place: 'not inside the upload folder' };
  }
  const stats = await lstat(target).catch(() => null);
  if (!stats?.isFile()) {
    return { place: 'no plain file' };
  }
  return { place: 'inside the upload folder', digest: sha256(await readFile(target)) };
}

// Runs work(), which sends uploads, and describes everything that it changed:
// the tables, each new photo with its stored file, and every other file that is
// new, changed or gone. sent holds the files of the uploads.
export async function watchUploads(studio, sent, work) {
  const before = await readSnapshot(studio);
  const knownIds = new Set((await readPhotos(studio)).map(({ id }) => id));
  const result = await work();
  const after = await readSnapshot(studio);
  const added = (await readPhotos(studio)).filter(({ id }) => !knownIds.has(id));

  const sentNames = sent.flatMap(({ name, label }) => [name, label]);
  const stored = [];
  for (const { storageKey, ...row } of added) {
    stored.push({
      ...row,
      file: await guarded('Reading a stored file', () => describeStoredFile(studio, storageKey)),
      repeatsSentName: repeatsName(storageKey, sentNames),
    });
  }
  const explained = new Set(added.map(({ storageKey }) => `new ${UPLOADS}/${storageKey}`));
  return {
    result,
    stored,
    tables: changedTables(before.tables, after.tables),
    otherFiles: compareFiles(before.files, after.files).filter((change) => !explained.has(change)),
  };
}

// The stored form of these files, from the given number of the booking on.
export function storedPhotos(bookingId, firstNumber, files) {
  return files.map(({ label, type, size, digest }, index) => ({
    id: photoId(bookingId, firstNumber + index),
    bookingId,
    number: firstNumber + index,
    fileName: label,
    type,
    size,
    digest,
    selected: false,
    file: { place: 'inside the upload folder', digest },
    repeatsSentName: false,
  }));
}

// --- Two uploads at once -----------------------------------------------------

// Both results the contract allows when two uploads reach a booking without
// photos at once: one after the other, in either order. For each one, the answer
// to the first upload may show its own photos only, or already both uploads. The
// answer to the second one shows both.
export function raceOutcomes(bookingId, uploads) {
  return [
    [0, 1],
    [1, 0],
  ].map(([first, second]) => {
    const files = [...uploads[first], ...uploads[second]];
    const answers = [];
    answers[first] = [createdGallery(bookingId, uploads[first]), createdGallery(bookingId, files)];
    answers[second] = [createdGallery(bookingId, files)];
    return {
      firstUpload: first,
      files,
      answers,
      gallery: shownGallery(bookingId, files),
      stored: storedPhotos(bookingId, 1, files),
    };
  });
}

// The ids of the photos in the order of storedPhotos(), encoded for a path.
export function idsOf(bookingId, firstNumber, files) {
  return files.map((_, index) => photoId(bookingId, firstNumber + index));
}
