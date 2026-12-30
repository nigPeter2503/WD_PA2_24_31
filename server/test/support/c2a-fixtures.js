import { createHash, randomBytes } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { createPool } from '../../src/db.js';
import { seed } from '../../src/seed.js';
import { claimsFor, createUnsignedToken, replaceClaims, signToken } from './c1-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c2a-conversations.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/02-catalog.md,
// 03-conversations.md and section 5 of README.md. They never come from the seed
// module, from the database or from an answer of the server.

const APP_NOW = '2026-10-23T17:00:00+07:00';
const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;

// Stands for the moment of a message that the test itself caused.
export const NEW_MOMENT = '<new moment>';

// --- Expected errors ---------------------------------------------------------

const MESSAGES = {
  VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
  UNAUTHORIZED: 'Bạn cần đăng nhập để tiếp tục.',
  FORBIDDEN: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
};

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  kindInvalid: 'Loại tin nhắn không hợp lệ.',
  kindCustomerOnly: 'Chỉ khách hàng mới gửi được yêu cầu đặt lịch.',
  textMissing: 'Vui lòng nhập nội dung tin nhắn.',
  textTooLong: 'Tin nhắn tối đa 1000 ký tự.',
  wrongType: 'Giá trị không đúng kiểu dữ liệu.',
  shootTypeMissing: 'Vui lòng chọn loại buổi chụp.',
  shootTypeUnknown: 'Loại buổi chụp không có trong danh mục.',
  date: 'Ngày không hợp lệ (dạng YYYY-MM-DD).',
  timeFormat: 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).',
  timeClosed: 'Giờ mong muốn phải trong giờ mở cửa 08:00–20:00.',
  extraUnknown: 'Dịch vụ thêm không có trong danh mục.',
  extraTooMany: 'Chọn tối đa 3 dịch vụ thêm.',
  extraTwice: 'Mỗi dịch vụ thêm chỉ được chọn một lần.',
};

function expectedError(status, code, message, fields) {
  return { status, isJson: true, body: { error: { code, message, ...(fields && { fields }) } } };
}

export const UNAUTHORIZED = expectedError(401, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED);
export const FORBIDDEN = expectedError(403, 'FORBIDDEN', MESSAGES.FORBIDDEN);

export function notFound(id) {
  return expectedError(404, 'NOT_FOUND', `Không tìm thấy cuộc trò chuyện ${id}.`);
}

export function invalid(fields) {
  return expectedError(400, 'VALIDATION_ERROR', MESSAGES.VALIDATION_ERROR, fields);
}

export function success(status, body) {
  return { status, isJson: true, body };
}

// --- Expected catalogue ------------------------------------------------------

function yearbook(id, name, price, durationMinutes, editedPhotos, includesMakeup, description) {
  return {
    id,
    name,
    shootType: 'Kỷ yếu lớp',
    price,
    priceUnit: 'người',
    durationMinutes,
    editedPhotos,
    includesMakeup,
    description,
  };
}

function studio(id, name, shootType, price, durationMinutes, editedPhotos, includesMakeup, description) {
  return { id, name, shootType, price, priceUnit: 'gói', durationMinutes, editedPhotos, includesMakeup, description };
}

function sample(id, title, alt) {
  return { id, title, imageUrl: `/samples/sample-${id}.svg`, alt };
}

export const CATALOG = {
  services: [
    {
      id: 'yearbook',
      name: 'Kỷ yếu lớp',
      description: 'Lưu lại khoảnh khắc đáng nhớ cùng lớp qua bộ ảnh tập thể nhiều sắc màu.',
      fromPrice: 350_000,
      priceUnit: 'người',
      packages: [
        yearbook(
          'pk-yearbook-basic',
          'Gói Kỷ yếu Cơ bản',
          350_000,
          180,
          40,
          false,
          'Chụp tập thể và nhóm nhỏ, 40 ảnh chỉnh sửa cho cả lớp.',
        ),
        yearbook(
          'pk-yearbook-full',
          'Gói Kỷ yếu Trọn gói',
          450_000,
          240,
          60,
          true,
          'Thêm makeup nhẹ cho cả lớp, 60 ảnh chỉnh sửa.',
        ),
      ],
    },
    {
      id: 'graduation',
      name: 'Tốt nghiệp',
      description: 'Bộ ảnh ngày ra trường riêng, có thể trao đổi thêm về makeup.',
      fromPrice: 1_800_000,
      priceUnit: 'gói',
      packages: [
        studio(
          'pk-graduation-premium',
          'Gói Tốt nghiệp Premium',
          'Tốt nghiệp cá nhân',
          1_800_000,
          120,
          30,
          true,
          'Makeup trước giờ chụp, 2 giờ chụp tại phòng, 30 ảnh chỉnh sửa.',
        ),
        studio(
          'pk-graduation-group',
          'Gói Tốt nghiệp Nhóm',
          'Tốt nghiệp nhóm',
          3_200_000,
          180,
          50,
          false,
          'Cho nhóm đến 5 bạn, 3 giờ chụp tại phòng, 50 ảnh chỉnh sửa.',
        ),
      ],
    },
    {
      id: 'portrait-cv',
      name: 'Chân dung/CV',
      description: 'Ảnh chân dung chỉn chu cho hồ sơ, portfolio và những bước tiếp theo trong hành trình nghề nghiệp.',
      fromPrice: 690_000,
      priceUnit: 'gói',
      packages: [
        studio(
          'pk-portrait-cv-basic',
          'Gói Chân dung/CV Cơ bản',
          'Chân dung/CV',
          690_000,
          60,
          10,
          false,
          '1 giờ chụp cho ảnh hồ sơ, CV và portfolio, 10 ảnh chỉnh sửa.',
        ),
        studio(
          'pk-portrait-couple',
          'Gói Chân dung đôi',
          'Chân dung đôi',
          1_290_000,
          90,
          20,
          false,
          'Ảnh đôi cho bạn bè hoặc người thân, 90 phút chụp, 20 ảnh chỉnh sửa.',
        ),
      ],
    },
  ],
  extras: [
    {
      id: 'ex-makeup',
      name: 'Trang điểm (makeup)',
      price: 300_000,
      description: 'Makeup trong 60 phút trước giờ chụp, cho gói chưa có makeup.',
    },
    { id: 'ex-gown', name: 'Thuê áo cử nhân', price: 150_000, description: 'Áo, mũ cử nhân và dây tua theo màu khoa.' },
    { id: 'ex-ao-dai', name: 'Thuê áo dài', price: 200_000, description: 'Chọn mẫu áo dài tại studio trước giờ chụp.' },
  ],
  samples: [
    sample('warm-paper', 'Nắng trên trang giấy', 'Minh họa quyển sổ màu kem dưới vệt nắng vàng'),
    sample('blue-frame', 'Khung trời tháng mười', 'Minh họa khung cửa xanh mở ra bầu trời sáng'),
    sample('flower-study', 'Một nhành hoa nhỏ', 'Minh họa bình hoa đỏ bên chồng sách'),
    sample('paper-rosette', 'Dải ruy băng', 'Minh họa dải ruy băng tốt nghiệp trên nền giấy'),
    sample('terracotta-arch', 'Sắc gạch ấm', 'Minh họa mái vòm màu đất nung với họa tiết hình học'),
    sample('ink-notes', 'Ghi chú ngày vui', 'Minh họa những tấm thiệp và nét mực xanh'),
  ],
  reviews: [
    {
      id: 'rv-1',
      customerName: 'Trần Gia Hân',
      serviceId: 'portrait-cv',
      rating: 5,
      text: 'Ảnh đôi rất tự nhiên, studio hướng dẫn tạo dáng kỹ và giao ảnh đúng hẹn.',
      date: '2026-10-19',
    },
    {
      id: 'rv-2',
      customerName: 'Phạm Ngọc Anh',
      serviceId: 'graduation',
      rating: 4,
      text: 'Makeup nhẹ nhàng, bộ ảnh tốt nghiệp đẹp. Mong studio có thêm vài góc chụp ngoài trời.',
      date: '2026-07-02',
    },
    {
      id: 'rv-3',
      customerName: 'Đại diện lớp 12A1',
      serviceId: 'yearbook',
      rating: 5,
      text: 'Cả lớp được chụp nhanh gọn, ảnh tập thể rất có hồn.',
      date: '2026-06-15',
    },
  ],
};

// --- Expected conversations --------------------------------------------------

export const USERS = {
  linh: { id: 'u-linh', name: 'Linh', role: 'customer' },
  khanh: { id: 'u-khanh', name: 'Khánh', role: 'customer' },
  minhChau: { id: 'u-minh-chau', name: 'Nguyễn Hoàng Minh Châu', role: 'customer' },
  quocBao: { id: 'u-quoc-bao', name: 'Phạm Quốc Bảo', role: 'customer' },
  giaHan: { id: 'u-gia-han', name: 'Trần Gia Hân', role: 'customer' },
  ducAnh: { id: 'u-duc-anh', name: 'Võ Đức Anh', role: 'customer' },
  // The one customer of the seed without a conversation.
  giaHuy: { id: 'u-gia-huy', name: 'Hoàng Gia Huy', role: 'customer' },
  thao: { id: 'u-thao', name: 'Thảo', role: 'admin' },
  mai: { id: 'u-mai', name: 'Mai', role: 'staff' },
  tuan: { id: 'u-tuan', name: 'Tuấn', role: 'staff' },
  superadmin: { id: 'u-superadmin', name: 'Quản trị hệ thống', role: 'superadmin' },
};

// A long text is compared and shown by its length and digest.
function shorten(text) {
  const length = [...text].length;
  return length > 300
    ? `<${length} characters, sha256 ${createHash('sha256').update(text).digest('hex').slice(0, 16)}>`
    : text;
}

export function message(id, kind, sender, text, sentAt, { request = null, proposal = null } = {}) {
  return {
    id,
    kind,
    senderId: sender.id,
    senderName: sender.name,
    senderRole: sender.role,
    text: text === null ? null : shorten(text),
    sentAt,
    request,
    proposal,
  };
}

function shootProposal(id, status, date, packageId, packageName, from, to) {
  return {
    id,
    status,
    date,
    packageId,
    packageName,
    milestones: [{ kind: 'shoot', from, to, staffId: 'u-tuan', staffName: 'Tuấn', roomId: 'room-b', place: 'Phòng B' }],
  };
}

function conversation(id, customer, topic, status, messages, { bookingId = null, agreedProposalId = null } = {}) {
  const { text, sentAt } = messages.at(-1);
  return {
    id,
    customerId: customer.id,
    customerName: customer.name,
    topic,
    status,
    bookingId,
    agreedProposalId,
    lastMessage: text,
    lastMessageAt: sentAt,
    messages,
  };
}

const MINH_CHAU_PROPOSAL = shootProposal(
  'c-minh-chau-p1',
  'Chờ trả lời',
  '2026-10-31',
  'pk-portrait-cv-basic',
  'Gói Chân dung/CV Cơ bản',
  '15:00',
  '16:00',
);
const GIA_HAN_PROPOSAL = shootProposal(
  'c-gia-han-p1',
  'Đã đồng ý',
  '2026-10-10',
  'pk-portrait-couple',
  'Gói Chân dung đôi',
  '09:00',
  '10:30',
);

export const CONVERSATIONS = {
  linh: conversation('c-linh', USERS.linh, 'Tốt nghiệp cá nhân', 'Chưa trả lời', [
    message(
      'c-linh-m1',
      'text',
      USERS.linh,
      'Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?',
      '2026-10-20T17:20:00+07:00',
    ),
  ]),
  minhChau: conversation('c-minh-chau', USERS.minhChau, 'Chân dung cá nhân', 'Đang tư vấn', [
    message(
      'c-minh-chau-m1',
      'text',
      USERS.minhChau,
      'Studio có chụp chân dung cá nhân phong cách tối giản không ạ?',
      '2026-10-20T15:40:00+07:00',
    ),
    message(
      'c-minh-chau-m2',
      'proposal',
      USERS.thao,
      'Chào Minh Châu, studio đề xuất chụp 15:00–16:00 ngày 31/10/2026 với Tuấn tại Phòng B, gói Chân dung/CV Cơ bản.',
      '2026-10-20T16:10:00+07:00',
      { proposal: MINH_CHAU_PROPOSAL },
    ),
  ]),
  khanh: conversation('c-khanh', USERS.khanh, 'Tốt nghiệp cá nhân', 'Chưa trả lời', [
    message(
      'c-khanh-m1',
      'text',
      USERS.khanh,
      'Mình muốn chụp thêm một bộ ảnh tốt nghiệp cá nhân, studio tư vấn giúp mình nhé.',
      '2026-10-20T14:05:00+07:00',
    ),
  ]),
  quocBao: conversation('c-quoc-bao', USERS.quocBao, 'Ảnh hồ sơ', 'Chưa trả lời', [
    message(
      'c-quoc-bao-m1',
      'text',
      USERS.quocBao,
      'Mình cần ảnh hồ sơ xin việc trong tuần này, studio còn lịch buổi tối không?',
      '2026-10-20T08:45:00+07:00',
    ),
  ]),
  giaHan: conversation(
    'c-gia-han',
    USERS.giaHan,
    'Chân dung đôi',
    'Hoàn thành',
    [
      message(
        'c-gia-han-m1',
        'text',
        USERS.giaHan,
        'Mình muốn chụp ảnh đôi với bạn thân, mặc áo dài được không ạ?',
        '2026-10-02T19:00:00+07:00',
      ),
      message(
        'c-gia-han-m2',
        'proposal',
        USERS.thao,
        'Studio đề xuất chụp 09:00–10:30 ngày 10/10/2026 với Tuấn tại Phòng B, có thuê áo dài.',
        '2026-10-02T19:20:00+07:00',
        { proposal: GIA_HAN_PROPOSAL },
      ),
      message(
        'c-gia-han-m3',
        'answer',
        USERS.giaHan,
        'Dạ được ạ, hẹn studio ngày 10/10.',
        '2026-10-02T19:25:00+07:00',
        { proposal: GIA_HAN_PROPOSAL },
      ),
      message('c-gia-han-m4', 'text', USERS.giaHan, 'Ảnh đẹp lắm, cảm ơn studio!', '2026-10-19T21:00:00+07:00'),
    ],
    { bookingId: 'GS-1021', agreedProposalId: 'c-gia-han-p1' },
  ),
  ducAnh: conversation('c-duc-anh', USERS.ducAnh, 'Gia đình', 'Đang tư vấn', [
    message(
      'c-duc-anh-m1',
      'text',
      USERS.ducAnh,
      'Studio có nhận chụp ảnh gia đình 6 người vào cuối tuần không?',
      '2026-10-18T19:10:00+07:00',
    ),
    message(
      'c-duc-anh-m2',
      'text',
      USERS.thao,
      'Chào anh Đức Anh, phòng chụp của studio phù hợp nhóm tối đa 5 người. Anh cho studio biết thêm ngày mong muốn nhé.',
      '2026-10-18T19:30:00+07:00',
    ),
  ]),
};

// What the lists show: a conversation without its messages.
export function summaryOf(conversation) {
  const summary = { ...conversation };
  delete summary.messages;
  return summary;
}

// The expected conversation after one more message.
export function afterMessage(before, status, kind, sender, text, request = null) {
  const added = message(`${before.id}-m${before.messages.length + 1}`, kind, sender, text, NEW_MOMENT, { request });
  return {
    ...before,
    status,
    lastMessage: added.text,
    lastMessageAt: NEW_MOMENT,
    messages: [...before.messages, added],
  };
}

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

export async function setUpC2a() {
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
    secrets: [config.jwtSecret, wrongSecret, config.databaseUrl],
    async tearDown() {
      await pool.end();
    },
  };
}

// Serves the real app on a fresh seed, so that no scenario needs another one.
// prepare(pool) may change the seeded data before the server starts.
export async function withFreshApp(c2a, callback, prepare) {
  await guarded('Seeding', () => seed(c2a.config));
  if (prepare) {
    await guarded('Preparing the data', () => prepare(c2a.pool));
  }
  const app = createApp({ config: c2a.config, pool: c2a.pool });
  return withHttpServer(app, (client) => callback(createApi(c2a, client)));
}

// --- Tokens ------------------------------------------------------------------

function claimsOf(user) {
  const claims = claimsFor(user);
  return { ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS };
}

function bearerOf(c2a, user) {
  return `Bearer ${signToken(claimsOf(user), c2a.config.jwtSecret)}`;
}

// Every Authorization header the server must refuse. Each one differs in the
// named way only from the valid header of the same user.
export function refusedHeaders(c2a, user) {
  const { jwtSecret } = c2a.config;
  const claims = claimsOf(user);
  const valid = signToken(claims, jwtSecret);
  const claimsWithoutUser = { ...claims };
  delete claimsWithoutUser.sub;
  const expiredAt = claims.iat - 60;
  return {
    'no header': undefined,
    'no token after Bearer': 'Bearer',
    'token without Bearer': valid,
    'another scheme': `Basic ${valid}`,
    'a made-up token': `Bearer token-${user.id}`,
    'token without its signature part': `Bearer ${valid.split('.').slice(0, 2).join('.')}`,
    expired: `Bearer ${signToken({ ...claims, iat: expiredAt - TOKEN_LIFETIME_SECONDS, exp: expiredAt }, jwtSecret)}`,
    'staff token edited to this user': `Bearer ${replaceClaims(signToken(claimsOf(USERS.mai), jwtSecret), claims)}`,
    'alg none': `Bearer ${createUnsignedToken(claims)}`,
    'another secret': `Bearer ${signToken(claims, c2a.wrongSecret)}`,
    HS384: `Bearer ${signToken(claims, jwtSecret, 'HS384')}`,
    HS512: `Bearer ${signToken(claims, jwtSecret, 'HS512')}`,
    'unknown user': `Bearer ${signToken({ ...claims, sub: 'u-c2a-nobody' }, jwtSecret)}`,
    'no user': `Bearer ${signToken(claimsWithoutUser, jwtSecret)}`,
  };
}

// --- Requests ----------------------------------------------------------------

// The caller is a user of USERS, a whole Authorization header, or undefined for
// a visitor. An id goes into the path as it is, so it must be encoded already.
// A string is sent as the body as it is, also when it is not JSON.
function createApi(c2a, client) {
  // A supertest error can carry the raw answer, so only its code is passed on.
  const send = (request, caller) => {
    const authorization = typeof caller === 'object' ? bearerOf(c2a, caller) : caller;
    const signed = authorization === undefined ? request : request.set('Authorization', authorization);
    return guarded('The HTTP request', async () => signed.timeout(REQUEST_TIMEOUT));
  };
  return {
    catalog: (caller) => send(client.get('/api/catalog'), caller),
    list: (caller, query = {}) => send(client.get('/api/conversations').query(query), caller),
    read: (caller, id, query = {}) => send(client.get(`/api/conversations/${id}`).query(query), caller),
    write: (caller, id, body, query = {}) =>
      send(
        client
          .post(`/api/conversations/${id}/messages`)
          .query(query)
          .set('Content-Type', 'application/json')
          .send(typeof body === 'string' ? body : JSON.stringify(body)),
        caller,
      ),
  };
}

// --- Observations ------------------------------------------------------------

// Every field name of the answers above. The value of any other field is not
// shown, because it could be one that must stay private.
const KNOWN_FIELDS = new Set([
  'error',
  'code',
  'message',
  'fields',
  'body',
  'services',
  'extras',
  'samples',
  'reviews',
  'packages',
  'id',
  'name',
  'description',
  'fromPrice',
  'priceUnit',
  'shootType',
  'price',
  'durationMinutes',
  'editedPhotos',
  'includesMakeup',
  'title',
  'imageUrl',
  'alt',
  'customerName',
  'serviceId',
  'rating',
  'text',
  'date',
  'customerId',
  'topic',
  'status',
  'bookingId',
  'agreedProposalId',
  'lastMessage',
  'lastMessageAt',
  'messages',
  'kind',
  'senderId',
  'senderName',
  'senderRole',
  'sentAt',
  'request',
  'proposal',
  'time',
  'extraIds',
  'packageId',
  'packageName',
  'milestones',
  'from',
  'to',
  'staffId',
  'staffName',
  'roomId',
  'place',
]);
const PRIVATE_TEXT = /eyJ[\w-]+\.|postgres(?:ql)?:\/\/|[^\s@]+@[^\s@]+/i;

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clean(c2a, value) {
  if (typeof value === 'string') {
    return PRIVATE_TEXT.test(value) || c2a.secrets.some((secret) => value.includes(secret))
      ? '<private text>'
      : shorten(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => clean(c2a, item));
  }
  if (isObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) => [
        name,
        KNOWN_FIELDS.has(name) ? clean(c2a, item) : '<unexpected field>',
      ]),
    );
  }
  return value;
}

export function observe(c2a, response) {
  return {
    status: response.status,
    isJson: /^application\/json\b/.test(response.headers['content-type'] ?? ''),
    body: clean(c2a, response.body),
  };
}

// An ISO 8601 moment with the offset of Vietnam that exists in the calendar.
function isMoment(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?\+07:00$/.test(value)) {
    return false;
  }
  const instant = Date.parse(value);
  return (
    !Number.isNaN(instant) && new Date(instant + 7 * 60 * 60 * 1000).toISOString().slice(0, 19) === value.slice(0, 19)
  );
}

// The contract does not say which clock a message uses. It only has to be a
// real moment that fits the order of the messages.
function describeMoment(value, previous) {
  if (!isMoment(value)) {
    return `<not a moment: ${typeof value === 'string' ? value : typeof value}>`;
  }
  return Date.parse(value) < Date.parse(previous) ? '<earlier than the message before>' : NEW_MOMENT;
}

// A conversation in which only the messages of `seeded` have known moments.
export function observeConversation(c2a, response, seeded) {
  const observed = observe(c2a, response);
  const { body } = observed;
  if (!isObject(body) || !Array.isArray(body.messages) || !body.messages.every(isObject)) {
    return observed;
  }
  const seededIds = new Set(seeded.messages.map(({ id }) => id));
  const messages = body.messages.map((item, index) =>
    seededIds.has(item.id) ? item : { ...item, sentAt: describeMoment(item.sentAt, body.messages[index - 1]?.sentAt) },
  );
  const isNewestMoment = body.lastMessageAt === body.messages.at(-1)?.sentAt;
  return {
    ...observed,
    body: { ...body, lastMessageAt: isNewestMoment ? messages.at(-1)?.sentAt : body.lastMessageAt, messages },
  };
}

// The status of the conversation and its last message, for tests that send many.
export function observeNewest(c2a, response, seeded) {
  const { status, body } = observeConversation(c2a, response, seeded);
  return Array.isArray(body?.messages)
    ? { status, conversationStatus: body.status, lastMessage: body.lastMessage, message: body.messages.at(-1) }
    : { status, body };
}

export function expectedNewest({ status, lastMessage, messages }) {
  return { status: 201, conversationStatus: status, lastMessage, message: messages.at(-1) };
}

// A list in which the conversation of `written` has a newer last message.
export function observeList(c2a, response, written) {
  const observed = observe(c2a, response);
  if (!Array.isArray(observed.body)) {
    return observed;
  }
  return {
    ...observed,
    body: observed.body.map((item) =>
      isObject(item) && item.id === written.id
        ? { ...item, lastMessageAt: describeMoment(item.lastMessageAt, written.lastMessageAt) }
        : item,
    ),
  };
}

// --- Stored data -------------------------------------------------------------

// One digest per table over its rows in a fixed order. PostgreSQL itself quotes
// the table names, which come from its own catalogue.
export function readState(c2a) {
  return guarded('Reading the state', async () => {
    const { rows } = await c2a.pool.query(
      `SELECT c.relname AS name, encode(sha256(convert_to(query_to_xml(
                format('SELECT t::text AS line FROM gradstudio.%I t ORDER BY t::text COLLATE "C"', c.relname),
                true, false, '')::text, 'UTF8')), 'hex') AS digest
         FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'gradstudio' AND c.relkind = 'r'
        ORDER BY c.relname`,
    );
    return Object.fromEntries(rows.map(({ name, digest }) => [name, digest]));
  });
}

export function changedTables(before, after) {
  return Object.keys({ ...before, ...after })
    .filter((name) => before[name] !== after[name])
    .sort();
}

export function setStatus(c2a, conversationId, status) {
  return guarded('Changing the status', () =>
    c2a.pool.query('UPDATE gradstudio.conversations SET status = $1 WHERE id = $2', [status, conversationId]),
  );
}

// The messages of a conversation after the first ones, as they are stored.
export function readStoredMessages(c2a, conversationId, afterNumber) {
  return guarded('Reading the messages', async () => {
    const { rows } = await c2a.pool.query(
      `SELECT m.id, m.kind, m.sender_id AS "senderId", m.text, r.shoot_type AS "shootType",
              r.preferred_date::text AS date, to_char(r.preferred_time, 'HH24:MI') AS time,
              ARRAY(SELECT e.extra_id FROM gradstudio.message_request_extras e
                     WHERE e.message_id = m.id ORDER BY e.position) AS "extraIds"
         FROM gradstudio.messages m LEFT JOIN gradstudio.message_requests r ON r.message_id = m.id
        WHERE m.conversation_id = $1 AND m.number > $2
        ORDER BY m.number`,
      [conversationId, afterNumber],
    );
    return rows;
  });
}
