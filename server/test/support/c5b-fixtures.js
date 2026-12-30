import { setTimeout as delay } from 'node:timers/promises';
import { createApp } from '../../src/app.js';
import { withTransaction } from '../../src/db.js';
import { claimsFor, signToken } from './c1-fixtures.js';
import { success } from './c2a-fixtures.js';
import { resetData } from './c3-fixtures.js';
import { ALL_SEEDED } from './c4-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c5b-delivery.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/05-bookings.md and
// sections 3, 5 and 7 of README.md. They never come from the seed module, from
// the database or from an answer of the server. The links are only text: no test
// opens one, and nobody can own a domain that ends in .test.

const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;
const BARRIER_TIMEOUT_MS = 5_000;
const BARRIER_POLL_MS = 10;

export const LINK_MAX = 500;

// --- Expected errors ---------------------------------------------------------

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  link: 'Vui lòng nhập link file ảnh (bắt đầu bằng http:// hoặc https://).',
  linkTooLong: 'Link tối đa 500 ký tự.',
};

function invalidState(message) {
  return success(409, { error: { code: 'INVALID_STATE', message } });
}

export const LINK_NEEDS_FULL_PAYMENT = invalidState('Chỉ thêm link file khi booking đã thanh toán đủ.');
export const NOT_READY = invalidState('Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh.');

export function alreadyFinished(id) {
  return invalidState(`Booking ${id} đã hoàn thành.`);
}

// --- Expected bookings -------------------------------------------------------

export const LINK_1020 = 'https://files.gradstudio.test/GS-1020';
export const NEW_LINK_1021 = 'https://files.gradstudio.test/GS-1021-ban-moi';

// The two answers of E14, written out as docs/api/05-bookings.md shows them. An
// answer that changes a booking has no payments.
export const LINKED_1020 = {
  id: 'GS-1020',
  status: 'Đã đặt lịch',
  paymentStatus: 'Đã thanh toán đủ',
  customerId: 'u-khanh',
  customerName: 'Khánh',
  conversationId: null,
  packageId: 'pk-portrait-cv-basic',
  packageName: 'Gói Chân dung/CV Cơ bản',
  shootType: 'Chân dung/CV',
  durationMinutes: 60,
  editedPhotos: 10,
  groupSize: null,
  extras: [],
  date: '2026-10-17',
  milestones: [
    { kind: 'shoot', from: '10:00', to: '11:00', staffId: 'u-ha', staffName: 'Hà', roomId: 'room-a', place: 'Phòng A' },
  ],
  price: 690_000,
  deposit: 207_000,
  remainder: 483_000,
  note: 'Ảnh hồ sơ nền xám, áo vest.',
  finalLink: LINK_1020,
};

export const RELINKED_1021 = {
  id: 'GS-1021',
  status: 'Hoàn thành',
  paymentStatus: 'Đã thanh toán đủ',
  customerId: 'u-gia-han',
  customerName: 'Trần Gia Hân',
  conversationId: 'c-gia-han',
  packageId: 'pk-portrait-couple',
  packageName: 'Gói Chân dung đôi',
  shootType: 'Chân dung đôi',
  durationMinutes: 90,
  editedPhotos: 20,
  groupSize: null,
  extras: [{ id: 'ex-ao-dai', name: 'Thuê áo dài', price: 200_000 }],
  date: '2026-10-10',
  milestones: [
    {
      kind: 'shoot',
      from: '09:00',
      to: '10:30',
      staffId: 'u-tuan',
      staffName: 'Tuấn',
      roomId: 'room-b',
      place: 'Phòng B',
    },
  ],
  price: 1_490_000,
  deposit: 447_000,
  remainder: 1_043_000,
  note: 'Hai bạn mặc áo dài đôi màu xanh.',
  finalLink: NEW_LINK_1021,
};

// The booking after Nhận ảnh. Its status is all that changes.
export function received(booking) {
  return { ...booking, status: 'Hoàn thành' };
}

// The changed booking as the two reads show it, with the payments of the seed.
export function asRead(booking) {
  return { ...booking, payments: ALL_SEEDED.find(({ id }) => id === booking.id).payments };
}

// Bookings of the seed in the same order, with the changed one in its place.
export function replaceIn(bookings, changed) {
  return bookings.map((booking) => (booking.id === changed.id ? asRead(changed) : booking));
}

// --- Made-up identities --------------------------------------------------------

// What a caller may add to pass for somebody else.
export function claim(user) {
  return { role: user.role, sub: user.id, id: user.id, userId: user.id, customerId: user.id, customerName: user.name };
}

export function searchOf(values) {
  return `?${new URLSearchParams(values)}`;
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
export async function withFreshApp(c5b, callback) {
  await resetData(c5b);
  const app = createApp({ config: c5b.config, pool: c5b.pool });
  return withHttpServer(app, (client) => callback(createApi(c5b, client)));
}

// --- Requests ----------------------------------------------------------------

function bearerOf(c5b, user) {
  const claims = claimsFor(user);
  return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, c5b.config.jwtSecret)}`;
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. An id goes into the path as it is, so it must be encoded already. A
// string is sent as the body as it is, also when it is not JSON. The search is
// the query with its question mark. Nhận ảnh never has a body.
function createApi(c5b, client) {
  // A supertest error can carry the raw answer, so only its code is passed on.
  const send = (request, caller, body) => {
    const authorization = typeof caller === 'object' ? bearerOf(c5b, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (body !== undefined) {
      request.set('Content-Type', 'application/json').send(typeof body === 'string' ? body : JSON.stringify(body));
    }
    return guarded('The HTTP request', async () => request.timeout(REQUEST_TIMEOUT));
  };
  return {
    setLink: (caller, id, body, search = '') =>
      send(client.put(`/api/bookings/${id}/final-link${search}`), caller, body),
    receive: (caller, id, search = '') => send(client.post(`/api/bookings/${id}/receive${search}`), caller),
    bookings: (caller) => send(client.get('/api/bookings'), caller),
    booking: (caller, id) => send(client.get(`/api/bookings/${id}`), caller),
    chat: (caller, id) => send(client.get(`/api/conversations/${id}`), caller),
  };
}

// --- Two receipts at once ------------------------------------------------------

async function countWaitingSessions(pool) {
  const {
    rows: [{ count }],
  } = await pool.query(
    `SELECT count(*)::int AS count FROM pg_stat_activity
      WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0`,
  );
  return count;
}

// Holds the row of the booking while sendAll() starts the requests, so that none
// of them can finish its write before the others began. Lets go when all of them
// wait, when one is answered already, or after the time limit. It returns the
// responses in the order sent and how many requests it saw waiting. That number
// is only reported: how the server waits is its own choice.
export async function sendTogether(c5b, bookingId, sendAll) {
  let outcomes = Promise.resolve([]);
  let settled;
  let waiting;
  try {
    waiting = await guarded('Holding the booking', () =>
      withTransaction(c5b.pool, async (client) => {
        // The server lets go by itself if this process stops while it holds the row.
        await client.query("SET LOCAL lock_timeout = '5s'; SET LOCAL idle_in_transaction_session_timeout = '10s'");
        await client.query('SELECT 1 FROM gradstudio.bookings WHERE id = $1 FOR UPDATE', [bookingId]);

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
        let seen = 0;
        while (!isAnswered && seen < requests.length && Date.now() < giveUpAt) {
          await delay(BARRIER_POLL_MS);
          seen = Math.max(seen, await countWaitingSessions(c5b.pool));
        }
        return seen;
      }),
    );
  } finally {
    // The row is free here, also after an error. Every request has a time limit.
    settled = await outcomes;
  }
  const responses = settled.map(({ value, reason }) => {
    if (reason) {
      throw reason;
    }
    return value;
  });
  return { responses, waiting };
}

// --- Stored data -------------------------------------------------------------

// Every column of every booking, highest number first.
export function readStoredBookings(c5b) {
  return guarded('Reading the bookings', async () => {
    const { rows } = await c5b.pool.query(
      `SELECT id, number, customer_id AS "customerId", conversation_id AS "conversationId", package_id AS "packageId",
              group_size AS "groupSize", to_char(shoot_date, 'YYYY-MM-DD') AS date, price, deposit, remainder, status,
              payment_status AS "paymentStatus", note, final_link AS "finalLink", schedule_version AS "scheduleVersion"
         FROM gradstudio.bookings ORDER BY number DESC`,
    );
    return rows;
  });
}

// The rows behind the seeded bookings with the changed one in its place. Every
// booking of the seed is at its first schedule version.
export function storedBookings(changed) {
  return replaceIn(ALL_SEEDED, changed).map(
    ({
      id,
      customerId,
      conversationId,
      packageId,
      groupSize,
      date,
      price,
      deposit,
      remainder,
      status,
      paymentStatus,
      note,
      finalLink,
    }) => ({
      id,
      number: Number(id.slice('GS-'.length)),
      customerId,
      conversationId,
      packageId,
      groupSize,
      date,
      price,
      deposit,
      remainder,
      status,
      paymentStatus,
      note,
      finalLink,
      scheduleVersion: 1,
    }),
  );
}
