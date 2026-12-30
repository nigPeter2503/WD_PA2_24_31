import { createHash } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { claimsFor, signToken } from './c1-fixtures.js';
import { CATALOG, changedTables, CONVERSATIONS, readState, success, USERS } from './c2a-fixtures.js';
import { AFTERNOON, AFTERNOON_PLAN, PORTRAIT, PORTRAIT_PLAN } from './c2b-fixtures.js';
import { afterMessage, HA, makeup, resetData, ROOM_A, ROOM_B, shoot, TUAN } from './c3-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c4-bookings.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/05-bookings.md,
// 06-payments.md and sections 3 and 5 of README.md. They never come from the
// seed module, from the database or from an answer of the server.

const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;

// --- Expected errors ---------------------------------------------------------

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  chatMissing: 'Vui lòng chọn cuộc trò chuyện.',
  chatUnknown: 'Không tìm thấy cuộc trò chuyện này.',
  extraUnknown: 'Dịch vụ thêm không có trong danh mục.',
  extraTooMany: 'Chọn tối đa 3 dịch vụ thêm.',
  extraTwice: 'Mỗi dịch vụ thêm chỉ được chọn một lần.',
  makeupIncluded: 'Gói này đã gồm makeup, không thể thêm dịch vụ makeup.',
  groupSize: 'Gói tính giá theo người, vui lòng nhập số người từ 10 đến 60.',
  noteTooLong: 'Ghi chú tối đa 1000 ký tự.',
  wrongType: 'Giá trị không đúng kiểu dữ liệu.',
};

function refusal(status, code, message) {
  return success(status, { error: { code, message } });
}

export const NOT_AGREED = refusal(409, 'NOT_AGREED', 'Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking.');

export function alreadyBooked(bookingId) {
  return refusal(409, 'ALREADY_EXISTS', `Cuộc trò chuyện này đã có booking ${bookingId}.`);
}

export function bookingNotFound(id) {
  return refusal(404, 'NOT_FOUND', `Không tìm thấy booking ${id}.`);
}

// --- People ------------------------------------------------------------------

export const QUYNH = { id: 'u-quynh', name: 'Quỳnh', role: 'admin' };
export const HA_STAFF = { ...HA, role: 'staff' };

// --- Expected bookings -------------------------------------------------------

const PACKAGES = CATALOG.services.flatMap(({ packages }) => packages);

function packageFields(packageId) {
  const { id, name, shootType, durationMinutes, editedPhotos } = PACKAGES.find((item) => item.id === packageId);
  return { packageId: id, packageName: name, shootType, durationMinutes, editedPhotos };
}

// The contract gives the extras of a booking no order, so they are compared by
// id. observe() puts those of an answer in the same order.
function byId(a, b) {
  return a.id < b.id ? -1 : Number(a.id > b.id);
}

function extrasOf(ids) {
  return CATALOG.extras
    .filter(({ id }) => ids.includes(id))
    .map(({ id, name, price }) => ({ id, name, price }))
    .sort(byId);
}

const PAID = {
  deposit: 'Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.',
  remainder: 'Thanh toán phần còn lại thành công.',
};

// A payment of the seed: made-up history that was applied.
function paid(bookingId, number, kind, amount) {
  return {
    id: `pay-${bookingId.slice('GS-'.length)}-${number}`,
    bookingId,
    kind,
    amount,
    status: 'Thành công',
    outcome: 'applied',
    needsReview: false,
    canRetry: false,
    expiresAt: null,
    message: PAID[kind],
  };
}

function seeded(
  id,
  customer,
  packageId,
  [status, paymentStatus],
  date,
  milestones,
  [price, deposit, remainder],
  note,
  { conversationId = null, extraIds = [], finalLink = null, payments = [] } = {},
) {
  return {
    id,
    status,
    paymentStatus,
    customerId: customer.id,
    customerName: customer.name,
    conversationId,
    ...packageFields(packageId),
    groupSize: null,
    extras: extrasOf(extraIds),
    date,
    milestones,
    price,
    deposit,
    remainder,
    note,
    finalLink,
    payments,
  };
}

const UNPAID = ['Chờ cọc 30%', 'Chưa thanh toán'];

// Section 5 of README.md, as GET /api/bookings/:id shows them.
export const BOOKINGS = {
  gs1018: seeded(
    'GS-1018',
    USERS.linh,
    'pk-portrait-cv-basic',
    UNPAID,
    '2026-10-30',
    [shoot('10:00', '11:00', TUAN, ROOM_B)],
    [690_000, 207_000, 483_000],
    'Ảnh thẻ và ảnh CV nền xanh nhạt.',
  ),
  gs1019: seeded(
    'GS-1019',
    USERS.linh,
    'pk-graduation-premium',
    ['Đã đặt lịch', 'Đã cọc 30%'],
    '2026-10-23',
    [makeup('13:00', '14:00'), shoot('14:00', '16:00', TUAN, ROOM_B)],
    [1_800_000, 540_000, 1_260_000],
    'Chụp cùng áo cử nhân của khoa.',
    { payments: [paid('GS-1019', 1, 'deposit', 540_000)] },
  ),
  gs1020: seeded(
    'GS-1020',
    USERS.khanh,
    'pk-portrait-cv-basic',
    ['Đã đặt lịch', 'Đã thanh toán đủ'],
    '2026-10-17',
    [shoot('10:00', '11:00', HA, ROOM_A)],
    [690_000, 207_000, 483_000],
    'Ảnh hồ sơ nền xám, áo vest.',
    { payments: [paid('GS-1020', 1, 'deposit', 207_000), paid('GS-1020', 2, 'remainder', 483_000)] },
  ),
  gs1021: seeded(
    'GS-1021',
    USERS.giaHan,
    'pk-portrait-couple',
    ['Hoàn thành', 'Đã thanh toán đủ'],
    '2026-10-10',
    [shoot('09:00', '10:30', TUAN, ROOM_B)],
    [1_490_000, 447_000, 1_043_000],
    'Hai bạn mặc áo dài đôi màu xanh.',
    {
      conversationId: 'c-gia-han',
      extraIds: ['ex-ao-dai'],
      finalLink: 'https://files.gradstudio.test/GS-1021',
      payments: [paid('GS-1021', 1, 'deposit', 447_000), paid('GS-1021', 2, 'remainder', 1_043_000)],
    },
  ),
  gs1022: seeded(
    'GS-1022',
    USERS.khanh,
    'pk-portrait-cv-basic',
    ['Đã đặt lịch', 'Đã cọc 30%'],
    '2026-10-24',
    [shoot('16:30', '17:30', TUAN, ROOM_A)],
    [690_000, 207_000, 483_000],
    'Ảnh CV nền trắng, áo sơ mi.',
    { payments: [paid('GS-1022', 1, 'deposit', 207_000)] },
  ),
  gs1023: seeded(
    'GS-1023',
    USERS.giaHuy,
    'pk-graduation-group',
    UNPAID,
    '2026-10-31',
    [shoot('08:00', '11:00', HA, ROOM_A)],
    [3_350_000, 1_005_000, 2_345_000],
    'Nhóm 5 bạn, cần thêm 1 áo cử nhân.',
    { extraIds: ['ex-gown'] },
  ),
};

const { gs1018, gs1019, gs1020, gs1021, gs1022, gs1023 } = BOOKINGS;

// Highest number first.
export const ALL_SEEDED = [gs1023, gs1022, gs1021, gs1020, gs1019, gs1018];
export const SEEDED_OF_LINH = [gs1019, gs1018];
export const SEEDED_OF_KHANH = [gs1022, gs1020];

// The booking of step G6, written out as docs/api/05-bookings.md shows it.
export const GS_1024 = {
  id: 'GS-1024',
  status: 'Chờ cọc 30%',
  paymentStatus: 'Chưa thanh toán',
  customerId: 'u-linh',
  customerName: 'Linh',
  conversationId: 'c-linh',
  packageId: 'pk-graduation-premium',
  packageName: 'Gói Tốt nghiệp Premium',
  shootType: 'Tốt nghiệp cá nhân',
  durationMinutes: 120,
  editedPhotos: 30,
  groupSize: null,
  extras: [],
  date: '2026-10-24',
  milestones: [
    {
      kind: 'makeup',
      from: '13:00',
      to: '14:00',
      staffId: 'u-mai',
      staffName: 'Mai',
      roomId: null,
      place: 'Khu makeup',
    },
    {
      kind: 'shoot',
      from: '14:00',
      to: '16:00',
      staffId: 'u-tuan',
      staffName: 'Tuấn',
      roomId: 'room-b',
      place: 'Phòng B',
    },
  ],
  price: 1_800_000,
  deposit: 540_000,
  remainder: 1_260_000,
  note: 'Khách mang thêm một bộ áo dài cá nhân. Chuẩn bị áo cử nhân và bằng tốt nghiệp cho buổi chụp.',
  finalLink: null,
};

// What the two reads show of a booking for which nothing was paid yet.
export function asRead(booking) {
  return { ...booking, payments: [] };
}

// --- Expected agreements -----------------------------------------------------

// A day without any work.
const FREE_DAY = '2026-10-26';

function studioPlan(packageId, to) {
  return {
    body: { date: FREE_DAY, time: '14:00', packageId, photographerId: 'u-tuan', roomId: 'room-b' },
    milestones: [shoot('14:00', to, TUAN, ROOM_B)],
  };
}

// What the Admin proposes and the milestones that follow from it.
export const PLANS = {
  // Linh's plan of docs/api/05-bookings.md.
  premium: { body: AFTERNOON, milestones: AFTERNOON_PLAN },
  portrait: { body: PORTRAIT, milestones: PORTRAIT_PLAN },
  couple: studioPlan('pk-portrait-couple', '15:30'),
  group: studioPlan('pk-graduation-group', '17:00'),
  yearbook: studioPlan('pk-yearbook-basic', '17:00'),
  yearbookFull: {
    body: { ...studioPlan('pk-yearbook-full').body, makeupArtistId: 'u-mai' },
    milestones: [makeup('13:00', '14:00'), shoot('14:00', '18:00', TUAN, ROOM_B)],
  },
};

// The conversation after one more proposal of Thảo, which has the next number.
export function afterProposal(before, { body, milestones }) {
  const { date, packageId, text = null } = body;
  const number = before.messages.filter(({ kind }) => kind === 'proposal').length + 1;
  const proposal = {
    id: `${before.id}-p${number}`,
    status: 'Chờ trả lời',
    date,
    packageId,
    packageName: packageFields(packageId).packageName,
    milestones,
  };
  return afterMessage(before, 'Đang tư vấn', { kind: 'proposal', sender: USERS.thao, text, proposal });
}

// A booking made from the agreement of a conversation. The money is written in
// the test: [price, deposit, remainder].
export function newBooking(
  id,
  chat,
  { body: { date, packageId }, milestones },
  [price, deposit, remainder],
  { extraIds = [], groupSize = null, note = null } = {},
) {
  return {
    id,
    status: 'Chờ cọc 30%',
    paymentStatus: 'Chưa thanh toán',
    customerId: chat.customerId,
    customerName: chat.customerName,
    conversationId: chat.id,
    ...packageFields(packageId),
    groupSize,
    extras: extrasOf(extraIds),
    date,
    milestones,
    price,
    deposit,
    remainder,
    note: note === null ? null : shorten(note),
    finalLink: null,
  };
}

// The tables a new booking writes to. The conversation's booking is worked out
// from the booking, so the conversation itself does not change.
export function tablesOfBooking({ extras }) {
  return [...(extras.length > 0 ? ['booking_extras'] : []), 'booking_milestones', 'bookings'];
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
export async function withFreshApp(c4, callback) {
  await resetData(c4);
  const app = createApp({ config: c4.config, pool: c4.pool });
  return withHttpServer(app, (client) => callback(createApi(c4, client)));
}

// --- Requests ----------------------------------------------------------------

function bearerOf(c4, user) {
  const claims = claimsFor(user);
  return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, c4.config.jwtSecret)}`;
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. An id goes into the path as it is, so it must be encoded already. A
// string is sent as the body as it is, also when it is not JSON. The search is
// the query with its question mark.
function createApi(c4, client) {
  // A supertest error can carry the raw answer, so only its code is passed on.
  const send = (request, caller, body) => {
    const authorization = typeof caller === 'object' ? bearerOf(c4, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (body !== undefined) {
      request.set('Content-Type', 'application/json').send(typeof body === 'string' ? body : JSON.stringify(body));
    }
    return guarded('The HTTP request', async () => request.timeout(REQUEST_TIMEOUT));
  };
  return {
    book: (caller, body, search = '') => send(client.post(`/api/bookings${search}`), caller, body),
    bookings: (caller, search = '', body = undefined) => send(client.get(`/api/bookings${search}`), caller, body),
    booking: (caller, id, search = '', body = undefined) =>
      send(client.get(`/api/bookings/${id}${search}`), caller, body),
    propose: (caller, id, body) => send(client.post(`/api/conversations/${id}/proposals`), caller, body),
    answer: (caller, id, body) => send(client.post(`/api/proposals/${id}/answer`), caller, body),
    chat: (caller, id) => send(client.get(`/api/conversations/${id}`), caller),
    chats: (caller) => send(client.get('/api/conversations'), caller),
    resources: (caller, date) => send(client.get(`/api/resources?date=${date}`), caller),
    check: (caller, body) => send(client.post('/api/schedule/check'), caller, body),
  };
}

// --- Observations ------------------------------------------------------------

// Every field name of the answers above. The value of any other field is not
// shown, because it could be one that must stay private. Its name stays, so an
// answer with a field too many never equals an expected one.
const KNOWN_FIELDS = new Set([
  'error',
  'code',
  'message',
  'fields',
  'body',
  'conversationId',
  'extraIds',
  'groupSize',
  'note',
  ...Object.keys(BOOKINGS.gs1022),
  ...Object.keys(BOOKINGS.gs1022.payments[0]),
  ...Object.keys(BOOKINGS.gs1022.milestones[0]),
  ...Object.keys(BOOKINGS.gs1023.extras[0]),
  ...Object.keys(CONVERSATIONS.linh),
  ...Object.keys(CONVERSATIONS.linh.messages[0]),
  ...Object.keys(CONVERSATIONS.minhChau.messages[1].proposal),
  'openTime',
  'closeTime',
  'breaks',
  'staff',
  'rooms',
  'busy',
  'label',
  'skill',
  'time',
  'clash',
  'reasons',
  'suggestions',
  // Only in the stored rows.
  'number',
  'jobs',
  'reminders',
  'photos',
]);
const PRIVATE_TEXT = /eyJ[\w-]+\.|postgres(?:ql)?:\/\/|[^\s@]+@[^\s@]+/i;

// A long text is compared and shown by its length and digest.
function shorten(text) {
  const { length } = [...text];
  return length > 600
    ? `<${length} characters, sha256 ${createHash('sha256').update(text).digest('hex').slice(0, 16)}>`
    : text;
}

function clean(c4, value) {
  if (typeof value === 'string') {
    return PRIVATE_TEXT.test(value) || c4.secrets.some((secret) => value.includes(secret))
      ? '<private text>'
      : shorten(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => clean(c4, item));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) => [
        name,
        KNOWN_FIELDS.has(name) ? clean(c4, item) : '<unexpected field>',
      ]),
    );
  }
  return value;
}

function sortExtras(booking) {
  return Array.isArray(booking?.extras) ? { ...booking, extras: [...booking.extras].sort(byId) } : booking;
}

export function observe(c4, response) {
  const body = clean(c4, response.body);
  return {
    status: response.status,
    isJson: /^application\/json\b/.test(response.headers['content-type'] ?? ''),
    body: Array.isArray(body) ? body.map(sortExtras) : sortExtras(body),
  };
}

// Sends refused requests and compares every table before and after each one.
// Each case is [name, expected answer, function that sends the request].
export async function collectRefusals(c4, cases) {
  const refusals = [];
  let before = await readState(c4);
  for (const [name, expected, sendRequest] of cases) {
    const actual = observe(c4, await sendRequest());
    const after = await readState(c4);
    refusals.push({ name, expected, actual, changed: changedTables(before, after) });
    before = after;
  }
  return refusals;
}

// --- Stored data -------------------------------------------------------------

// Every booking of a conversation with its rows in the other tables. Jobs,
// payments, reminders and photos are only counted.
export function readStoredBookings(c4, conversationId) {
  return guarded('Reading the bookings', async () => {
    const { rows } = await c4.pool.query(
      `SELECT b.id, b.number, b.customer_id AS "customerId", b.conversation_id AS "conversationId",
              b.package_id AS "packageId", b.group_size AS "groupSize", to_char(b.shoot_date, 'YYYY-MM-DD') AS date,
              b.price, b.deposit, b.remainder, b.status, b.payment_status AS "paymentStatus", b.note,
              b.final_link AS "finalLink",
              (SELECT coalesce(json_agg(json_build_object('id', e.extra_id, 'price', e.price)
                                        ORDER BY e.extra_id COLLATE "C"), '[]')
                 FROM gradstudio.booking_extras e WHERE e.booking_id = b.id) AS extras,
              (SELECT coalesce(json_agg(json_build_object(
                        'kind', s.kind, 'from', to_char(s.starts_at, 'HH24:MI'), 'to', to_char(s.ends_at, 'HH24:MI'),
                        'staffId', s.staff_id, 'roomId', s.room_id, 'place', s.place) ORDER BY s.starts_at), '[]')
                 FROM gradstudio.booking_milestones s WHERE s.booking_id = b.id) AS milestones,
              (SELECT count(*)::int FROM gradstudio.jobs j WHERE j.booking_id = b.id) AS jobs,
              (SELECT count(*)::int FROM gradstudio.payments p WHERE p.booking_id = b.id) AS payments,
              (SELECT count(*)::int FROM gradstudio.reminders r WHERE r.booking_id = b.id) AS reminders,
              (SELECT count(*)::int FROM gradstudio.photos f WHERE f.booking_id = b.id) AS photos
         FROM gradstudio.bookings b WHERE b.conversation_id = $1 ORDER BY b.number`,
      [conversationId],
    );
    return clean(c4, rows);
  });
}

// The rows behind an expected new booking.
export function storedBooking(expected) {
  const { id, customerId, conversationId, packageId, groupSize, date, price, deposit, remainder } = expected;
  const { status, paymentStatus, note, finalLink, extras, milestones } = expected;
  return {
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
    extras: extras.map((extra) => ({ id: extra.id, price: extra.price })),
    milestones: milestones.map((stored) => {
      const milestone = { ...stored };
      delete milestone.staffName;
      return milestone;
    }),
    jobs: 0,
    payments: 0,
    reminders: 0,
    photos: 0,
  };
}
