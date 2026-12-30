import { setTimeout as delay } from 'node:timers/promises';
import { createApp } from '../../src/app.js';
import { withTransaction } from '../../src/db.js';
import { claimsFor, signToken } from './c1-fixtures.js';
import { changedTables, readState, success } from './c2a-fixtures.js';
import { resetData } from './c3-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c5a-booking-changes.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/04-schedule.md,
// 05-bookings.md, 07-jobs.md, 09-reminders.md and sections 3, 5 and 7 of
// README.md. They never come from the seed module, from the database or from an
// answer of the server.

const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;
const BARRIER_TIMEOUT_MS = 5_000;
const BARRIER_POLL_MS = 10;

// --- Expected errors ---------------------------------------------------------

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  date: 'Ngày không hợp lệ (dạng YYYY-MM-DD).',
  nothingAsked: 'Vui lòng chọn ngày và giờ mới, hoặc hủy booking.',
  time: 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).',
  status: 'Chỉ có thể đổi trạng thái sang Đã hủy.',
  bothAsked: 'Không thể vừa đổi giờ vừa hủy booking.',
};

function conflict(code, message) {
  return success(409, { error: { code, message } });
}

export function clash(...reasons) {
  return conflict('SCHEDULE_CLASH', `Không đổi được giờ: ${reasons.join(' ')}`);
}

export function jumpRefused(id, status) {
  return conflict('INVALID_STATE', `Không thể chuyển booking ${id} sang ${status}.`);
}

export function alreadyFinished(id) {
  return conflict('INVALID_STATE', `Booking ${id} đã hoàn thành, không thể đổi giờ hoặc hủy.`);
}

export function alreadyCancelled(id) {
  return conflict('INVALID_STATE', `Booking ${id} đã hủy, không thể đổi giờ hoặc hủy.`);
}

// --- Expected bookings -------------------------------------------------------

export function movedTo(booking, date, milestones) {
  return { ...booking, date, milestones };
}

// Everything else of the booking stays, its payment status and payments included.
export function cancelled(booking) {
  return { ...booking, status: 'Đã hủy' };
}

// The answer of a request that changes a booking has no payments.
export function asChanged(stored) {
  const booking = { ...stored };
  delete booking.payments;
  return booking;
}

// --- Expected rows behind a booking --------------------------------------------

// The jobs of a booking in Đã đặt lịch: one for each milestone.
export function jobsOf({ id, date, milestones, shootType, customerName }, status) {
  return milestones.map((stored) => {
    const milestone = { ...stored };
    delete milestone.staffName;

    return {
      ...milestone,
      id: `${id}-${milestone.kind}`,
      title: `${shootType} · ${customerName}`,
      date,
      status,
    };
  });
}
export function reminderOf({ id }, sendAt, text, { state = 'waiting', stopped = false } = {}) {
  return {
    id: `${id}-R1`,
    sendAt,
    hoursBefore: 24,
    channels: ['Email', 'Trong tài khoản'],
    text: `Nhắc lịch ${id}: ${text}`,
    state,
    stopped,
    isClaimed: false,
  };
}

// The rows of an expected booking. A booking without its deposit has neither
// jobs nor a reminder.
export function storedBooking({ status, paymentStatus, date, milestones }, { jobs = [], reminder = null } = {}) {
  return {
    status,
    paymentStatus,
    date,
    milestones: milestones.map((stored) => {
      const milestone = { ...stored };
      delete milestone.staffName;
      return milestone;
    }),
    jobs,
    reminder,
  };
}

// The contract does not say which status a finished job has after a move, so
// that one value is left out of the comparison.
export function withoutJobStatus(stored) {
  return {
    ...stored,
    jobs: stored.jobs.map((current) => {
      const job = { ...current };
      delete job.status;
      return job;
    }),
  };
}

// --- Setup -------------------------------------------------------------------

// Report only a validated error code.
function safeError(step, error) {
  const code = /^[A-Z0-9_]{3,40}$/.test(error?.code) ? error.code : 'unknown';
  return new Error(`${step} failed: code ${code}`);
}

async function guarded(step, work) {
  try {
    return await work();
  } catch (error) {
    throw safeError(step, error);
  }
}

// Serves the real app on a fresh seed, so that no scenario needs another one.
export async function withFreshApp(c5a, callback) {
  await resetData(c5a);
  const app = createApp({ config: c5a.config, pool: c5a.pool });
  return withHttpServer(app, (client) => callback(createApi(c5a, client)));
}

// --- Requests ----------------------------------------------------------------

function bearerOf(c5a, user) {
  const claims = claimsFor(user);
  return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, c5a.config.jwtSecret)}`;
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. An id goes into the path as it is, so it must be encoded already. A
// string is sent as the body as it is, also when it is not JSON. The search is
// the query with its question mark.
function createApi(c5a, client) {
  // A supertest error can carry the raw answer, so only its code is passed on.
  const send = (request, caller, body) => {
    const authorization = typeof caller === 'object' ? bearerOf(c5a, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (body !== undefined) {
      request.set('Content-Type', 'application/json').send(typeof body === 'string' ? body : JSON.stringify(body));
    }
    return guarded('The HTTP request', async () => request.timeout(REQUEST_TIMEOUT));
  };
  return {
    change: (caller, id, body, search = '') => send(client.patch(`/api/bookings/${id}${search}`), caller, body),
    bookings: (caller) => send(client.get('/api/bookings'), caller),
    booking: (caller, id) => send(client.get(`/api/bookings/${id}`), caller),
    resources: (caller, date) => send(client.get(`/api/resources?date=${date}`), caller),
    check: (caller, body) => send(client.post('/api/schedule/check'), caller, body),
    writeSettings: (caller, body) => send(client.put('/api/settings'), caller, body),
    propose: (caller, id, body) => send(client.post(`/api/conversations/${id}/proposals`), caller, body),
    answer: (caller, id, body) => send(client.post(`/api/proposals/${id}/answer`), caller, body),
    book: (caller, body) => send(client.post('/api/bookings'), caller, body),
  };
}

// --- Stored data -------------------------------------------------------------

// The rows that a change of the booking may touch. The two versions stand apart:
// the contract says when they change, but not to which number.
function readStored(c5a, id) {
  return guarded('Reading the booking', async () => {
    const {
      rows: [stored],
    } = await c5a.pool.query(
      `SELECT b.schedule_version AS "scheduleVersion",
              (SELECT r.version FROM gradstudio.reminders r WHERE r.booking_id = b.id) AS "reminderVersion",
              json_build_object(
                'status', b.status,
                'paymentStatus', b.payment_status,
                'date', to_char(b.shoot_date, 'YYYY-MM-DD'),
                'milestones', (SELECT coalesce(json_agg(json_build_object(
                    'kind', s.kind, 'from', to_char(s.starts_at, 'HH24:MI'), 'to', to_char(s.ends_at, 'HH24:MI'),
                    'staffId', s.staff_id, 'roomId', s.room_id, 'place', s.place
                  ) ORDER BY s.starts_at), '[]') FROM gradstudio.booking_milestones s WHERE s.booking_id = b.id),
                'jobs', (SELECT coalesce(json_agg(json_build_object(
                    'id', j.id, 'kind', j.kind, 'title', j.title, 'date', to_char(j.work_date, 'YYYY-MM-DD'),
                    'from', to_char(j.starts_at, 'HH24:MI'), 'to', to_char(j.ends_at, 'HH24:MI'),
                    'staffId', j.staff_id, 'roomId', j.room_id, 'place', j.place, 'status', j.status
                  ) ORDER BY j.starts_at), '[]') FROM gradstudio.jobs j WHERE j.booking_id = b.id),
                'reminder', (SELECT json_build_object(
                    'id', r.id,
                    'sendAt', to_char(r.send_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"'),
                    'hoursBefore', r.hours_before, 'channels', r.channels, 'text', r.text, 'state', r.state,
                    'stopped', r.stopped, 'isClaimed', r.claim_token IS NOT NULL OR r.claim_expires_at IS NOT NULL
                  ) FROM gradstudio.reminders r WHERE r.booking_id = b.id)
              ) AS rows
         FROM gradstudio.bookings b WHERE b.id = $1`,
      [id],
    );
    return stored;
  });
}

// One digest per table over the rows that do not belong to the booking, for the
// tables that a change may write to.
function readOthers(c5a, id) {
  return guarded('Reading the other bookings', async () => {
    const {
      rows: [digests],
    } = await c5a.pool.query(
      `SELECT (SELECT md5(string_agg(t::text, E'\\n' ORDER BY t::text COLLATE "C"))
                 FROM gradstudio.bookings t WHERE t.id <> $1) AS bookings,
              (SELECT md5(string_agg(t::text, E'\\n' ORDER BY t::text COLLATE "C"))
                 FROM gradstudio.booking_milestones t WHERE t.booking_id <> $1) AS booking_milestones,
              (SELECT md5(string_agg(t::text, E'\\n' ORDER BY t::text COLLATE "C"))
                 FROM gradstudio.jobs t WHERE t.booking_id IS DISTINCT FROM $1) AS jobs,
              (SELECT md5(string_agg(t::text, E'\\n' ORDER BY t::text COLLATE "C"))
                 FROM gradstudio.reminders t WHERE t.booking_id <> $1) AS reminders`,
      [id],
    );
    return digests;
  });
}

async function takeSnapshot(c5a, ids) {
  const tables = await readState(c5a);
  const bookings = {};
  for (const id of ids) {
    bookings[id] = { stored: await readStored(c5a, id), others: await readOthers(c5a, id) };
  }
  return { tables, bookings };
}

// Runs work() and returns its result, the tables it changed and, for each of the
// bookings, its rows before and after and the tables in which rows of other
// bookings changed.
export async function watchBookings(c5a, ids, work) {
  const before = await takeSnapshot(c5a, ids);
  const result = await work();
  const after = await takeSnapshot(c5a, ids);
  return {
    result,
    changed: changedTables(before.tables, after.tables),
    bookings: Object.fromEntries(
      ids.map((id) => [
        id,
        {
          before: before.bookings[id].stored,
          after: after.bookings[id].stored,
          changedOthers: changedTables(before.bookings[id].others, after.bookings[id].others),
        },
      ]),
    ),
  };
}

// How many pairs of jobs hold the same person or the same room at the same time.
export function countDoubleOccupancy(c5a) {
  return guarded('Comparing the jobs', async () => {
    const {
      rows: [{ count }],
    } = await c5a.pool.query(
      `SELECT count(*)::int AS count
         FROM gradstudio.jobs a JOIN gradstudio.jobs b
           ON a.id < b.id AND a.work_date = b.work_date AND a.starts_at < b.ends_at AND b.starts_at < a.ends_at
          AND (a.staff_id = b.staff_id OR a.room_id = b.room_id)`,
    );
    return count;
  });
}

// --- Two changes at once -------------------------------------------------------

async function countWaitingSessions(pool) {
  const {
    rows: [{ count }],
  } = await pool.query(
    `SELECT count(*)::int AS count FROM pg_stat_activity
      WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0`,
  );
  return count;
}

// Holds the settings row, which every change of the calendar locks first, and
// the rows of the bookings while sendAll() starts the requests, so that none of
// them can finish its write before the others began. Lets go when all of them
// wait, when one is answered already, or after the time limit. It returns the
// responses in the order sent and how many requests it saw waiting. That number
// is only reported: how the server waits is its own choice.
export async function changeAtOnce(c5a, bookingIds, sendAll) {
  let outcomes = [];
  let waiting = 0;
  try {
    await guarded('Holding the rows', () =>
      withTransaction(c5a.pool, async (client) => {
        await client.query("SET LOCAL lock_timeout = '5s'");
        await client.query('SELECT 1 FROM gradstudio.settings WHERE id = 1 FOR UPDATE');
        await client.query('SELECT 1 FROM gradstudio.bookings WHERE id = ANY($1) ORDER BY id FOR UPDATE', [bookingIds]);

        const requests = sendAll();
        // Takes every error at once, so that none is left without a handler.
        outcomes = Promise.allSettled(requests);
        let isAnswered = false;
        Promise.race(requests)
          .catch(() => {})
          .finally(() => {
            isAnswered = true;
          });

        const giveUpAt = Date.now() + BARRIER_TIMEOUT_MS;
        while (!isAnswered && waiting < requests.length && Date.now() < giveUpAt) {
          await delay(BARRIER_POLL_MS);
          waiting = Math.max(waiting, await countWaitingSessions(c5a.pool));
        }
      }),
    );
  } finally {
    // The rows are free again, so every request ends, also after an error above.
    outcomes = await outcomes;
  }
  const responses = outcomes.map(({ value, reason }) => {
    if (reason) {
      throw reason;
    }
    return value;
  });
  return { responses, waiting };
}
