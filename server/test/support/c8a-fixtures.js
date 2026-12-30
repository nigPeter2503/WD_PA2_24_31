import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { createPool } from '../../src/db.js';
import { seed } from '../../src/seed.js';
import { claimsFor, signToken } from './c1-fixtures.js';
import { changedTables, readState } from './c2a-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c8a-admin-settings.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/10-admin.md and from
// sections 3 and 5 of README.md. They never come from the seed module, from the
// database or from an answer of the server.
//
// Assertions compare the observations made here, never a raw answer or a raw
// row. A failure can therefore show a status or a text of the contract, but
// never a token, a password, a salt, a hash or the address of a seeded person.

const APP_NOW = '2026-10-23T17:00:00+07:00';
const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;
const SIGN_IN_LIFETIME_SECONDS = 28_800;

// Every address the tests make up ends in this domain, which nobody can own.
const SYNTHETIC_EMAIL = /^[^\s@]+@([a-z0-9-]+\.)*c8a\.test$/i;
const SEEDED_EMAIL = '<e-mail of the seed>';

// --- Expected errors ---------------------------------------------------------

const MESSAGES = {
  VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
  INVALID_CREDENTIALS: 'E-mail hoặc mật khẩu không đúng.',
  UNAUTHORIZED: 'Bạn cần đăng nhập để tiếp tục.',
  FORBIDDEN: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
  ALREADY_EXISTS: 'E-mail này đã được dùng cho một tài khoản khác.',
};

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  wrongType: 'Giá trị không đúng kiểu dữ liệu.',
  nameMissing: 'Vui lòng nhập họ tên.',
  nameTooLong: 'Họ tên tối đa 100 ký tự.',
  emailMissing: 'Vui lòng nhập e-mail.',
  emailInvalid: 'E-mail không hợp lệ.',
  passwordLength: 'Mật khẩu từ 8 đến 64 ký tự.',
  time: 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).',
  closeNotAfterOpen: 'Giờ đóng cửa phải sau giờ mở cửa.',
  reminderHours: 'Số giờ nhắc trước phải là số nguyên từ 1 đến 72.',
};

export function success(status, body) {
  return { status, isJson: true, showsSecret: false, body: mapTexts(body, shorten) };
}

function refusal(status, code, fields) {
  return success(status, { error: { code, message: MESSAGES[code], ...(fields && { fields }) } });
}

export const UNAUTHORIZED = refusal(401, 'UNAUTHORIZED');
export const FORBIDDEN = refusal(403, 'FORBIDDEN');
export const INVALID_CREDENTIALS = refusal(401, 'INVALID_CREDENTIALS');
export const ALREADY_EXISTS = refusal(409, 'ALREADY_EXISTS');

export function invalid(fields) {
  return refusal(400, 'VALIDATION_ERROR', fields);
}

// --- Expected data of the seed -------------------------------------------------

export const SEEDED_SETTINGS = { openTime: '08:00', closeTime: '20:00', reminderHoursBefore: 24 };

// The Admin list, oldest first: the two of the seed, then the given ones.
export function adminList(...created) {
  return success(200, [
    { id: 'u-thao', name: 'Thảo', email: SEEDED_EMAIL },
    { id: 'u-quynh', name: 'Quỳnh', email: SEEDED_EMAIL },
    ...created,
  ]);
}

function milestone(bookingId, date, kind, from, to, staffId, place) {
  return { bookingId, date, kind, from, to, staffId, place };
}

export const BOOKED_MILESTONES = [
  milestone('GS-1018', '2026-10-30', 'shoot', '10:00', '11:00', 'u-tuan', 'Phòng B'),
  milestone('GS-1019', '2026-10-23', 'makeup', '13:00', '14:00', 'u-mai', 'Khu makeup'),
  milestone('GS-1019', '2026-10-23', 'shoot', '14:00', '16:00', 'u-tuan', 'Phòng B'),
  milestone('GS-1020', '2026-10-17', 'shoot', '10:00', '11:00', 'u-ha', 'Phòng A'),
  milestone('GS-1021', '2026-10-10', 'shoot', '09:00', '10:30', 'u-tuan', 'Phòng B'),
  milestone('GS-1022', '2026-10-24', 'shoot', '16:30', '17:30', 'u-tuan', 'Phòng A'),
  milestone('GS-1023', '2026-10-31', 'shoot', '08:00', '11:00', 'u-ha', 'Phòng A'),
];

function reminder(bookingId, sendAt, text) {
  return { id: `${bookingId}-R1`, bookingId, sendAt, hoursBefore: 24, text: `Nhắc lịch ${bookingId}: ${text}` };
}

export const REMINDERS = [
  reminder(
    'GS-1019',
    '2026-10-22T13:00:00+07:00',
    'makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 23/10/2026.',
  ),
  reminder('GS-1020', '2026-10-16T10:00:00+07:00', 'chụp 10:00–11:00 với Hà tại Phòng A, ngày 17/10/2026.'),
  reminder('GS-1021', '2026-10-09T09:00:00+07:00', 'chụp 09:00–10:30 với Tuấn tại Phòng B, ngày 10/10/2026.'),
  reminder('GS-1022', '2026-10-23T16:30:00+07:00', 'chụp 16:30–17:30 với Tuấn tại Phòng A, ngày 24/10/2026.'),
];

// --- Setup -------------------------------------------------------------------

// Only the messages of the project's own errors are known to be free of values.
// Keep raw exceptions out of test output.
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

export async function setUpC8a() {
  const settings = await guarded('Reading the settings', loadConfig);
  const config = {
    ...settings,
    jwtSecret: randomBytes(48).toString('base64url'),
    appNow: APP_NOW,
    // The private folder of the project when the setting is blank.
    uploadDir: settings.uploadDir ?? './uploads',
  };
  const wrongSecret = randomBytes(48).toString('base64url');
  const pool = createPool(config.databaseUrl);
  return {
    config,
    pool,
    wrongSecret,
    // Grows with every password the tests make up.
    secrets: [config.jwtSecret, wrongSecret, config.databaseUrl],
    async tearDown() {
      await pool.end();
    },
  };
}

// Serves the real app on the data as it is, like a server that starts again.
export function withApp(c8a, callback) {
  const app = createApp({ config: c8a.config, pool: c8a.pool });
  return withHttpServer(app, (client) => callback(createApi(c8a, client)));
}

// Serves the real app on a fresh seed, so that no scenario needs another one.
export async function withFreshApp(c8a, callback) {
  await guarded('Seeding', () => seed(c8a.config));
  return withApp(c8a, callback);
}

// --- Made-up input -------------------------------------------------------------

function randomText(length) {
  return randomBytes(length).toString('base64url').slice(0, length);
}

// A password that differs in every run. build(randomText) may add characters,
// for example spaces at the ends.
export function makePassword(c8a, build = (random) => random(24)) {
  const password = build(randomText);
  // A shorter text could turn up in an answer by chance.
  c8a.secrets.push(...[password, password.trim()].filter((secret) => secret.length >= 7));
  return password;
}

// No part of the address is longer than an address allows, only the whole.
export function emailOfLength(length) {
  const start = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.`;
  const end = '.c8a.test';
  return `${start}${'d'.repeat(length - start.length - end.length)}${end}`;
}

// The address of a seeded person, only to send it. It is never shown.
export function readSeededEmail(c8a, userId) {
  return guarded('Reading an address', async () => {
    const {
      rows: [user],
    } = await c8a.pool.query('SELECT email FROM gradstudio.users WHERE id = $1', [userId]);
    return user.email;
  });
}

// --- Requests ----------------------------------------------------------------

function bearerOf(c8a, user) {
  const claims = claimsFor(user);
  return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, c8a.config.jwtSecret)}`;
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. A string is sent as the body as it is, also when it is not JSON.
function createApi(c8a, client) {
  // A supertest error can carry the raw answer, so only its code is passed on.
  const send = (request, caller, body) => {
    const authorization = typeof caller === 'object' ? bearerOf(c8a, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (body !== undefined) {
      request.set('Content-Type', 'application/json').send(typeof body === 'string' ? body : JSON.stringify(body));
    }
    return guarded('The HTTP request', async () => request.timeout(REQUEST_TIMEOUT));
  };
  return {
    signIn: (body) => send(client.post('/api/auth/login'), undefined, body),
    listAdmins: (caller, query = {}) => send(client.get('/api/admins').query(query), caller),
    createAdmin: (caller, body, query = {}) => send(client.post('/api/admins').query(query), caller, body),
    readSettings: (caller, query = {}) => send(client.get('/api/settings').query(query), caller),
    writeSettings: (caller, body, query = {}) => send(client.put('/api/settings').query(query), caller, body),
    sendRequest: (caller, conversationId, body) =>
      send(client.post(`/api/conversations/${conversationId}/messages`), caller, body),
  };
}

// --- Observations ------------------------------------------------------------

const KNOWN_FIELDS = new Set([
  'error',
  'code',
  'message',
  'fields',
  'body',
  'id',
  'name',
  'email',
  'password',
  'openTime',
  'closeTime',
  'reminderHoursBefore',
]);
const PRIVATE_TEXT = /eyJ[\w-]+\.|postgres(?:ql)?:\/\//i;

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// A long text is compared and shown by its length and digest.
function shorten(text) {
  const { length } = [...text];
  return length > 80
    ? `<${length} characters, sha256 ${createHash('sha256').update(text).digest('hex').slice(0, 16)}>`
    : text;
}

function mapTexts(value, change) {
  if (typeof value === 'string') {
    return change(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => mapTexts(item, change));
  }
  return isObject(value)
    ? Object.fromEntries(Object.entries(value).map(([name, item]) => [name, mapTexts(item, change)]))
    : value;
}

function cleanText(c8a, text) {
  if (PRIVATE_TEXT.test(text) || c8a.secrets.some((secret) => text.includes(secret))) {
    return '<private text>';
  }
  if (text.includes('@') && !SYNTHETIC_EMAIL.test(text)) {
    return SEEDED_EMAIL;
  }
  return shorten(text);
}

function hideUnknownFields(value) {
  if (Array.isArray(value)) {
    return value.map(hideUnknownFields);
  }
  return isObject(value)
    ? Object.fromEntries(
        Object.entries(value).map(([name, item]) =>
          KNOWN_FIELDS.has(name) ? [name, hideUnknownFields(item)] : ['<unexpected field>', '<not shown>'],
        ),
      )
    : value;
}

function observeAnswer(c8a, response) {
  const sent = `${response.text ?? ''}\n${JSON.stringify(response.headers)}`;
  return {
    status: response.status,
    isJson: /^application\/json\b/.test(response.headers['content-type'] ?? ''),
    showsSecret: c8a.secrets.some((secret) => sent.includes(secret)),
  };
}

export function observe(c8a, response) {
  return {
    ...observeAnswer(c8a, response),
    body: mapTexts(hideUnknownFields(response.body), (text) => cleanText(c8a, text)),
  };
}

// For an address sent in mixed case: the contract does not say in which case it
// comes back, only that upper and lower case are the same.
export function withLowerCaseEmail(observed) {
  const { body } = observed;
  return typeof body?.email === 'string'
    ? { ...observed, body: { ...body, email: body.email.toLowerCase() } }
    : observed;
}

function observeToken(c8a, token) {
  try {
    const { header, payload } = jwt.verify(token, c8a.config.jwtSecret, { algorithms: ['HS256'], complete: true });
    return {
      alg: header.alg,
      sub: cleanText(c8a, String(payload.sub)),
      role: cleanText(c8a, String(payload.role)),
      lifetimeSeconds: payload.exp - payload.iat,
    };
  } catch {
    return 'no valid token';
  }
}

export function observeSignIn(c8a, response) {
  const { body } = response;
  if (response.status !== 200 || !isObject(body)) {
    return observe(c8a, response);
  }
  const { token, user, ...others } = body;
  return {
    ...observeAnswer(c8a, response),
    user: mapTexts(user, (text) => cleanText(c8a, text)),
    token: observeToken(c8a, token),
    otherFields: Object.keys(others).length,
  };
}

export function expectedSignIn({ id, name }) {
  return {
    status: 200,
    isJson: true,
    showsSecret: false,
    user: { id, name: shorten(name), role: 'admin' },
    token: { alg: 'HS256', sub: id, role: 'admin', lifetimeSeconds: SIGN_IN_LIFETIME_SECONDS },
    otherFields: 0,
  };
}

// Of a booking request (E05) only what the opening hours decide.
export function observeRequest(c8a, response) {
  const { error, messages } = response.body ?? {};
  return {
    status: response.status,
    time: (Array.isArray(messages) && messages.at(-1)?.request?.time) || null,
    fields: isObject(error?.fields) ? mapTexts(error.fields, (text) => cleanText(c8a, text)) : null,
  };
}

// "404" or "401 x14, 403 x12", for the diagnostics.
export function countStatuses(observations) {
  const counts = new Map();
  for (const { status } of observations) {
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return [...counts].map(([status, count]) => (count === 1 ? `${status}` : `${status} x${count}`)).join(', ');
}

// --- Stored data -------------------------------------------------------------

// Sends refused requests and compares every table before and after each one.
// Each case is [name, expected answer, function that sends the request].
export async function collectRefusals(c8a, cases) {
  const refusals = [];
  let before = await readState(c8a);
  for (const [name, expected, sendRequest] of cases) {
    const actual = observe(c8a, await sendRequest());
    const after = await readState(c8a);
    refusals.push({ name, expected, actual, changed: changedTables(before, after) });
    before = after;
  }
  return refusals;
}

// Runs work() and returns its result with the tables it changed.
export async function watchTables(c8a, work) {
  const before = await readState(c8a);
  const result = await work();
  return { result, changed: changedTables(before, await readState(c8a)) };
}

// Accounts the tests made, oldest first. Only for ids with a made-up address.
export function readStoredAccounts(c8a, ids) {
  return guarded('Reading the accounts', async () => {
    const { rows } = await c8a.pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.skill,
              (SELECT count(*)::int FROM gradstudio.user_credentials c WHERE c.user_id = u.id) AS "credentialRows"
         FROM gradstudio.users u WHERE u.id = ANY($1) ORDER BY u.created_order`,
      [ids],
    );
    return mapTexts(rows, (text) => cleanText(c8a, text));
  });
}

// What the stored credentials of these accounts have in common. PostgreSQL does
// the comparing, so that no salt or hash leaves it.
export function describeCredentials(c8a, ids, password) {
  return guarded('Checking the credentials', async () => {
    const {
      rows: [facts],
    } = await c8a.pool.query(
      `SELECT count(*)::int AS "rows",
              count(DISTINCT c.salt)::int AS "distinctSalts",
              count(DISTINCT c.password_hash)::int AS "distinctHashes",
              bool_and(octet_length(c.salt) >= 16) AS "hasLongSalts",
              bool_and(octet_length(c.password_hash) >= 32) AS "hasLongHashes",
              bool_or(position(convert_to($2::text, 'UTF8') IN c.password_hash) > 0
                OR position(convert_to($2::text, 'UTF8') IN c.salt) > 0
                OR strpos(u::text, $2::text) > 0) AS "holdsPassword"
         FROM gradstudio.users u JOIN gradstudio.user_credentials c ON c.user_id = u.id
        WHERE u.id = ANY($1)`,
      [ids, password],
    );
    return facts;
  });
}

export function readStoredSettings(c8a) {
  return guarded('Reading the settings row', async () => {
    const { rows } = await c8a.pool.query(
      `SELECT to_char(open_time, 'HH24:MI') AS "openTime", to_char(close_time, 'HH24:MI') AS "closeTime",
              reminder_hours_before AS "reminderHoursBefore"
         FROM gradstudio.settings ORDER BY id`,
    );
    return rows;
  });
}

export function readBookedMilestones(c8a) {
  return guarded('Reading the milestones', async () => {
    const { rows } = await c8a.pool.query(
      `SELECT m.booking_id AS "bookingId", b.shoot_date::text AS date, m.kind,
              to_char(m.starts_at, 'HH24:MI') AS "from", to_char(m.ends_at, 'HH24:MI') AS "to",
              m.staff_id AS "staffId", m.place
         FROM gradstudio.booking_milestones m JOIN gradstudio.bookings b ON b.id = m.booking_id
        ORDER BY m.booking_id COLLATE "C", m.kind COLLATE "C"`,
    );
    return rows;
  });
}

export function readReminders(c8a) {
  return guarded('Reading the reminders', async () => {
    const { rows } = await c8a.pool.query(
      `SELECT id, booking_id AS "bookingId",
              to_char(send_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"') AS "sendAt",
              hours_before AS "hoursBefore", text
         FROM gradstudio.reminders ORDER BY id COLLATE "C"`,
    );
    return rows;
  });
}
