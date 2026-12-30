import { createApp } from '../../src/app.js';
import { claimsFor, signToken } from './c1-fixtures.js';
import { changedTables, readState, success, USERS } from './c2a-fixtures.js';
import { resetData } from './c3-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c7a-jobs.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/07-jobs.md and
// sections 3 and 5 of README.md. They never come from the seed module, from the
// database or from an answer of the server.

const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;

export const NOT_STARTED = 'Chưa bắt đầu';
export const IN_PROGRESS = 'Đang thực hiện';
export const DONE = 'Đã xong';

// --- Expected errors ---------------------------------------------------------

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  status: 'Trạng thái phải là Chưa bắt đầu, Đang thực hiện hoặc Đã xong.',
};

export function jobNotFound(id) {
  return success(404, { error: { code: 'NOT_FOUND', message: `Không tìm thấy công việc ${id}.` } });
}

// --- Expected jobs -----------------------------------------------------------

// The three lists of docs/api/07-jobs.md on a fresh seed, by the id of the staff
// member, in the order of the answer.
const SEEDED_JOBS = {
  'u-mai': [
    {
      id: 'GS-1019-makeup',
      bookingId: 'GS-1019',
      kind: 'makeup',
      title: 'Tốt nghiệp cá nhân · Linh',
      date: '2026-10-23',
      from: '13:00',
      to: '14:00',
      place: 'Khu makeup',
      status: 'Đã xong',
    },
    {
      id: 'j-12a3-makeup',
      bookingId: null,
      kind: 'makeup',
      title: 'Lớp 12A3 · Kỷ yếu lớp',
      date: '2026-10-24',
      from: '08:00',
      to: '09:00',
      place: 'Khu makeup',
      status: 'Chưa bắt đầu',
    },
    {
      id: 'j-bao-makeup',
      bookingId: null,
      kind: 'makeup',
      title: 'Bảo 12A',
      date: '2026-10-24',
      from: '09:00',
      to: '10:00',
      place: 'Khu makeup',
      status: 'Chưa bắt đầu',
    },
    {
      id: 'j-totnghiep-makeup',
      bookingId: null,
      kind: 'makeup',
      title: 'Tốt nghiệp',
      date: '2026-10-24',
      from: '10:00',
      to: '12:00',
      place: 'Khu makeup',
      status: 'Chưa bắt đầu',
    },
  ],
  'u-tuan': [
    {
      id: 'GS-1021-shoot',
      bookingId: 'GS-1021',
      kind: 'shoot',
      title: 'Chân dung đôi · Trần Gia Hân',
      date: '2026-10-10',
      from: '09:00',
      to: '10:30',
      place: 'Phòng B',
      status: 'Đã xong',
    },
    {
      id: 'GS-1019-shoot',
      bookingId: 'GS-1019',
      kind: 'shoot',
      title: 'Tốt nghiệp cá nhân · Linh',
      date: '2026-10-23',
      from: '14:00',
      to: '16:00',
      place: 'Phòng B',
      status: 'Đã xong',
    },
    {
      id: 'GS-1022-shoot',
      bookingId: 'GS-1022',
      kind: 'shoot',
      title: 'Chân dung/CV · Khánh',
      date: '2026-10-24',
      from: '16:30',
      to: '17:30',
      place: 'Phòng A',
      status: 'Chưa bắt đầu',
    },
  ],
  'u-ha': [
    {
      id: 'GS-1020-shoot',
      bookingId: 'GS-1020',
      kind: 'shoot',
      title: 'Chân dung/CV · Khánh',
      date: '2026-10-17',
      from: '10:00',
      to: '11:00',
      place: 'Phòng A',
      status: 'Đã xong',
    },
    {
      id: 'j-ngoc-shoot',
      bookingId: null,
      kind: 'shoot',
      title: 'Gia đình · Ngọc',
      date: '2026-10-24',
      from: '09:00',
      to: '11:30',
      place: 'Phòng A',
      status: 'Chưa bắt đầu',
    },
    {
      id: 'j-minh-an-shoot',
      bookingId: null,
      kind: 'shoot',
      title: 'Cặp đôi · Minh và An',
      date: '2026-10-24',
      from: '14:00',
      to: '16:00',
      place: 'Phòng A',
      status: 'Chưa bắt đầu',
    },
  ],
};

const ROOM_IDS = { 'Khu makeup': null, 'Phòng A': 'room-a', 'Phòng B': 'room-b' };

// In all functions below, statuses holds the new status of each changed job by
// its id. Every other job and every other field is as in the seed.

export function jobsOf(staff, statuses = {}) {
  return SEEDED_JOBS[staff.id].map((job) => ({ ...job, status: statuses[job.id] ?? job.status }));
}

export function jobWith(id, status) {
  return {
    ...Object.values(SEEDED_JOBS)
      .flat()
      .find((job) => job.id === id),
    status,
  };
}

// Every row of the table, by id.
export function storedJobs(statuses = {}) {
  return Object.keys(SEEDED_JOBS)
    .flatMap((staffId) =>
      jobsOf({ id: staffId }, statuses).map((job) => ({ ...job, staffId, roomId: ROOM_IDS[job.place] })),
    )
    .sort((a, b) => (a.id < b.id ? -1 : 1));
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
// prepare(pool) may touch the seeded rows before the server starts.
export async function withFreshApp(c7a, callback, prepare) {
  await resetData(c7a);
  if (prepare) {
    await guarded('Preparing the data', () => prepare(c7a.pool));
  }
  const app = createApp({ config: c7a.config, pool: c7a.pool });
  return withHttpServer(app, (client) => callback(createApi(c7a, client)));
}

// --- Requests ----------------------------------------------------------------

function bearerOf(c7a, user) {
  const claims = claimsFor(user);
  return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, c7a.config.jwtSecret)}`;
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. An id goes into the path as it is, so it must be encoded already. A
// string is sent as the body as it is, also when it is not JSON. The search is
// the query with its question mark.
function createApi(c7a, client) {
  // A supertest error can carry the raw answer, so only its code is passed on.
  const send = (request, caller, body) => {
    const authorization = typeof caller === 'object' ? bearerOf(c7a, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (body !== undefined) {
      request.set('Content-Type', 'application/json').send(typeof body === 'string' ? body : JSON.stringify(body));
    }
    return guarded('The HTTP request', async () => request.timeout(REQUEST_TIMEOUT));
  };
  return {
    jobs: (caller, search = '', body = undefined) => send(client.get(`/api/jobs${search}`), caller, body),
    update: (caller, id, body, search = '') => send(client.patch(`/api/jobs/${id}${search}`), caller, body),
    booking: (caller, id) => send(client.get(`/api/bookings/${id}`), caller),
    resources: (caller, date) => send(client.get(`/api/resources?date=${date}`), caller),
    check: (caller, body) => send(client.post('/api/schedule/check'), caller, body),
  };
}

// --- Observations ------------------------------------------------------------

// Every field name of the answers above. The value of any other field is not
// shown, because it could be one that must stay private. Its name stays, so an
// answer with a field too many never equals an expected one.
const KNOWN_FIELDS = new Set(['error', 'code', 'message', 'fields', 'body', ...Object.keys(SEEDED_JOBS['u-mai'][0])]);
const PRIVATE_TEXT = /eyJ[\w-]+\.|postgres(?:ql)?:\/\/|[^\s@]+@[^\s@]+/i;

function clean(c7a, value) {
  if (typeof value === 'string') {
    return PRIVATE_TEXT.test(value) || c7a.secrets.some((secret) => value.includes(secret)) ? '<private text>' : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => clean(c7a, item));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) => [
        name,
        KNOWN_FIELDS.has(name) ? clean(c7a, item) : '<unexpected field>',
      ]),
    );
  }
  return value;
}

// An answer of the two endpoints of jobs.
export function observe(c7a, response) {
  return {
    status: response.status,
    isJson: /^application\/json\b/.test(response.headers['content-type'] ?? ''),
    body: clean(c7a, response.body),
  };
}

// Sends refused requests and compares every table before and after each one.
// Each case is [name, expected answer, function that sends the request].
export async function collectRefusals(c7a, cases) {
  const refusals = [];
  let before = await readState(c7a);
  for (const [name, expected, sendRequest] of cases) {
    const actual = observe(c7a, await sendRequest());
    const after = await readState(c7a);
    refusals.push({ name, expected, actual, changed: changedTables(before, after) });
    before = after;
  }
  return refusals;
}

// Every stored job with its staff member and room, in the form of storedJobs().
export function readStoredJobs(c7a) {
  return guarded('Reading the jobs', async () => {
    const { rows } = await c7a.pool.query(
      `SELECT id, booking_id AS "bookingId", kind, title, to_char(work_date, 'YYYY-MM-DD') AS date,
              to_char(starts_at, 'HH24:MI') AS "from", to_char(ends_at, 'HH24:MI') AS "to", place, status,
              staff_id AS "staffId", room_id AS "roomId"
         FROM gradstudio.jobs ORDER BY id COLLATE "C"`,
    );
    return rows;
  });
}

// --- Forged identities -------------------------------------------------------

// What a caller may add to a request to pass for somebody else.
export function claim(user) {
  return {
    role: user.role,
    sub: user.id,
    id: user.id,
    userId: user.id,
    staffId: user.id,
    staffName: user.name,
    user: user.id,
  };
}

export function searchOf(values) {
  return `?${new URLSearchParams(values)}`;
}

// The roles that never call these endpoints, without a second Admin.
export const OTHER_ROLES = [USERS.linh, USERS.khanh, USERS.thao, USERS.superadmin];
