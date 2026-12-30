import { isText } from './auth.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { refuseInvalid } from './messages.js';

// The work of the signed-in staff member, and the status of each job.
//
// Every query takes the staff member's id from the verified token and holds the
// ownership check itself. A status changes nothing but the job: its time stays
// busy, and its booking and payments stay as they are, also after the booking is
// finished.

const STATUSES = ['Chưa bắt đầu', 'Đang thực hiện', 'Đã xong'];

// Without a named parameter, for the same reason as the paths in conversations.js:
// a malformed escape must not fail before the checks for 401 and 403.
export const JOB_PATH = /^\/api\/jobs\/[^/]+\/?$/i;

// An id that cannot be decoded names no job, so it stays as it was sent.
function readJobId(req) {
  const segment = req.path.split('/')[3];
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function jobNotFound(id) {
  return new ApiError(404, 'NOT_FOUND', `Không tìm thấy công việc ${id}.`);
}

// The jobs of one staff member as the API shows them, by date and start time.
// With an id, only that one. db is the pool or the client of a transaction.
async function findJobs(db, staffId, id = null) {
  const { rows } = await db.query(
    `SELECT id,
            booking_id AS "bookingId",
            kind,
            title,
            to_char(work_date, 'YYYY-MM-DD') AS date,
            to_char(starts_at, 'HH24:MI') AS "from",
            to_char(ends_at, 'HH24:MI') AS "to",
            place,
            status
       FROM gradstudio.jobs
      WHERE staff_id = $1 AND ($2::text IS NULL OR id = $2)
      ORDER BY work_date, starts_at, id COLLATE "C"`,
    [staffId, id],
  );
  return rows;
}

// The booking of a job, null for a job without one. Undefined when the job does
// not exist or belongs to another staff member.
async function findBookingId(db, id, staffId) {
  // PostgreSQL refuses U+0000 in a parameter, and no stored id holds it.
  if (!isText(id)) {
    return undefined;
  }
  const {
    rows: [job],
  } = await db.query('SELECT booking_id AS "bookingId" FROM gradstudio.jobs WHERE id = $1 AND staff_id = $2', [
    id,
    staffId,
  ]);
  return job?.bookingId;
}

// GET /api/jobs
export function createListJobs({ pool }) {
  return async (req, res) => {
    res.json(await findJobs(pool, req.user.id));
  };
}

// Sets req.jobId, or answers 404. Mount it after the checks of the caller and
// before the body is read, because 404 comes before 400.
export function createRequireJob({ pool }) {
  return async (req, res, next) => {
    const id = readJobId(req);
    if ((await findBookingId(pool, id, req.user.id)) === undefined) {
      throw jobNotFound(id);
    }
    req.jobId = id;
    next();
  };
}

// PATCH /api/jobs/:id. Mount it after the check of the job and the reading of the
// body, so that no lock waits for the caller.
//
// Whoever changes a booking, its jobs, its choice of photos or its payments locks
// the booking first and its jobs after it. A change of the calendar locks the
// settings before both. This request never takes the settings, so the order is
// always settings, booking, job.
export function createUpdateJob({ pool }) {
  return async (req, res) => {
    const {
      body: { status },
      jobId,
      user,
    } = req;
    refuseInvalid({
      status: STATUSES.includes(status) ? undefined : 'Trạng thái phải là Chưa bắt đầu, Đang thực hiện hoặc Đã xong.',
    });

    const job = await withTransaction(pool, async (client) => {
      const bookingId = await findBookingId(client, jobId, user.id);
      if (bookingId) {
        await client.query('SELECT 1 FROM gradstudio.bookings WHERE id = $1 FOR UPDATE', [bookingId]);
      }
      // Locks the job, and checks again whose it is and which booking it has. The
      // job may have been removed while this request waited for either lock.
      const { rowCount } = await client.query(
        `UPDATE gradstudio.jobs SET status = $4
          WHERE id = $1 AND staff_id = $2 AND booking_id IS NOT DISTINCT FROM $3`,
        [jobId, user.id, bookingId, status],
      );
      if (rowCount === 0) {
        throw jobNotFound(jobId);
      }
      // Under the lock, so it shows this change and not the next one.
      const [updated] = await findJobs(client, user.id, jobId);
      return updated;
    });
    // The transaction is committed.
    res.json(job);
  };
}
