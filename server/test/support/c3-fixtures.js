import { createHash } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { withTransaction } from '../../src/db.js';
import { seed } from '../../src/seed.js';
import { claimsFor, signToken } from './c1-fixtures.js';
import { changedTables, readState, success } from './c2a-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c3-schedule.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/03-conversations.md,
// 04-schedule.md and sections 3 and 5 of README.md. They never come from the
// seed module, from the database or from an answer of the server.

const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;

// The story's time. The tests run with it, and new messages carry it (DEC-27).
export const STORY_NOW = '2026-10-23T17:00:00+07:00';

// --- Expected errors ---------------------------------------------------------

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  date: 'Ngày không hợp lệ (dạng YYYY-MM-DD).',
  time: 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).',
  packageMissing: 'Vui lòng chọn gói chụp.',
  packageUnknown: 'Gói chụp không có trong danh mục.',
  artistMissing: 'Gói này có makeup, vui lòng chọn chuyên viên makeup.',
  artistWrong: 'Người này không phải chuyên viên makeup.',
  photographerMissing: 'Vui lòng chọn nhiếp ảnh gia.',
  photographerWrong: 'Người này không phải nhiếp ảnh gia.',
  roomMissing: 'Vui lòng chọn phòng chụp.',
  roomUnknown: 'Phòng chụp không tồn tại.',
  textTooLong: 'Tin nhắn tối đa 1000 ký tự.',
  wrongType: 'Giá trị không đúng kiểu dữ liệu.',
};

function conflict(code, message) {
  return success(409, { error: { code, message } });
}

export const PROPOSAL_WAITING = conflict('INVALID_STATE', 'Đang có đề xuất chờ khách trả lời.');
export const ALREADY_AGREED = conflict('INVALID_STATE', 'Khách đã chốt lịch, hãy đổi giờ trên booking.');
export const CHAT_FINISHED = conflict('INVALID_STATE', 'Cuộc trò chuyện đã hoàn thành.');

// The day is written as in the message: dd/mm/yyyy.
export function scheduleClash(time, day, reasons) {
  return conflict('SCHEDULE_CLASH', `Không thể đề xuất ${time} ngày ${day}: ${reasons.join(' ')}`);
}

// --- Expected calendar -------------------------------------------------------

export const TUAN = { id: 'u-tuan', name: 'Tuấn' };
export const HA = { id: 'u-ha', name: 'Hà' };
export const ROOM_A = { id: 'room-a', name: 'Phòng A' };
export const ROOM_B = { id: 'room-b', name: 'Phòng B' };

function busy(from, to, label, bookingId = null) {
  return { from, to, label, bookingId };
}

// A resource that is not named has a free day.
export function calendar(date, lists = {}, { openTime = '08:00', closeTime = '20:00' } = {}) {
  const { mai = [], tuan = [], ha = [], roomA = [], roomB = [] } = lists;
  return success(200, {
    date,
    openTime,
    closeTime,
    breaks: [{ from: '12:00', to: '13:00', label: 'Nghỉ trưa' }],
    staff: [
      { id: 'u-mai', name: 'Mai', skill: 'makeup', busy: mai },
      { ...TUAN, skill: 'photographer', busy: tuan },
      { ...HA, skill: 'photographer', busy: ha },
    ],
    rooms: [
      { ...ROOM_A, busy: roomA },
      { ...ROOM_B, busy: roomB },
    ],
  });
}

const NGOC = busy('09:00', '11:30', 'Gia đình · Ngọc');
const MINH_AN = busy('14:00', '16:00', 'Cặp đôi · Minh và An');
const GS_1022 = busy('16:30', '17:30', 'Chân dung/CV · Khánh', 'GS-1022');
const GS_1021 = busy('09:00', '10:30', 'Chân dung đôi · Trần Gia Hân', 'GS-1021');
const GS_1020 = busy('10:00', '11:00', 'Chân dung/CV · Khánh', 'GS-1020');

export const BUSY = {
  '2026-10-24': {
    mai: [
      busy('08:00', '09:00', 'Lớp 12A3 · Kỷ yếu lớp'),
      busy('09:00', '10:00', 'Bảo 12A'),
      busy('10:00', '12:00', 'Tốt nghiệp'),
    ],
    tuan: [GS_1022],
    ha: [NGOC, MINH_AN],
    roomA: [NGOC, MINH_AN, GS_1022],
  },
  '2026-10-23': {
    mai: [busy('13:00', '14:00', 'Tốt nghiệp cá nhân · Linh', 'GS-1019')],
    tuan: [busy('14:00', '16:00', 'Tốt nghiệp cá nhân · Linh', 'GS-1019')],
    roomB: [busy('14:00', '16:00', 'Tốt nghiệp cá nhân · Linh', 'GS-1019')],
  },
  '2026-10-17': { ha: [GS_1020], roomA: [GS_1020] },
  '2026-10-10': { tuan: [GS_1021], roomB: [GS_1021] },
};

// --- Expected plans ----------------------------------------------------------

export function makeup(from, to) {
  return { kind: 'makeup', from, to, staffId: 'u-mai', staffName: 'Mai', roomId: null, place: 'Khu makeup' };
}

export function shoot(from, to, photographer, room) {
  return {
    kind: 'shoot',
    from,
    to,
    staffId: photographer.id,
    staffName: photographer.name,
    roomId: room.id,
    place: room.name,
  };
}

// Suggestions without make-up. Each time is [start, end] of the shoot.
export function offers(photographer, room, ...times) {
  return times.map(([from, to]) => ({
    time: from,
    text: `Chụp ${from}–${to} với ${photographer.name} tại ${room.name}.`,
  }));
}

// Suggestions with Mai. Each time is [start of the make-up, start, end of the shoot].
export function offersWithMai(photographer, room, ...times) {
  return times.map(([makeupFrom, from, to]) => ({
    time: from,
    text: `Makeup ${makeupFrom}–${from} với Mai, chụp ${from}–${to} với ${photographer.name} tại ${room.name}.`,
  }));
}

// The answer of a check. A time without a reason is free and has no suggestion.
export function checked({ date, time }, milestones, reasons = [], suggestions = []) {
  return success(200, { date, time, clash: reasons.length > 0, milestones, reasons, suggestions });
}

// --- Expected conversations --------------------------------------------------

// A long text is compared and shown by its length and digest.
function shorten(text) {
  const { length } = [...text];
  return length > 600
    ? `<${length} characters, sha256 ${createHash('sha256').update(text).digest('hex').slice(0, 16)}>`
    : text;
}

const PACKAGE_NAMES = {
  'pk-graduation-premium': 'Gói Tốt nghiệp Premium',
  'pk-portrait-cv-basic': 'Gói Chân dung/CV Cơ bản',
};

// The conversation after one more message, which has the next number and the
// story's time.
export function afterMessage(before, status, { kind, sender, text, request = null, proposal = null }) {
  const added = {
    id: `${before.id}-m${before.messages.length + 1}`,
    kind,
    senderId: sender.id,
    senderName: sender.name,
    senderRole: sender.role,
    text: text === null ? null : shorten(text),
    sentAt: STORY_NOW,
    request,
    proposal,
  };
  return {
    ...before,
    status,
    lastMessage: added.text,
    lastMessageAt: STORY_NOW,
    messages: [...before.messages, added],
  };
}

// The conversation after its first proposal, sent by the given Admin.
export function afterProposal(before, sender, { date, packageId }, milestones, text = null) {
  const proposal = {
    id: `${before.id}-p1`,
    status: 'Chờ trả lời',
    date,
    packageId,
    packageName: PACKAGE_NAMES[packageId],
    milestones,
  };
  return afterMessage(before, 'Đang tư vấn', { kind: 'proposal', sender, text, proposal });
}

// The rows behind the first proposal of a conversation, sent by Thảo.
export function storedProposal(conversationId, messageNumber, { date, packageId }, milestones, text = null) {
  return {
    id: `${conversationId}-p1`,
    number: 1,
    status: 'Chờ trả lời',
    date,
    packageId,
    milestones: milestones.map((stored) => {
      const milestone = { ...stored };
      delete milestone.staffName;
      return milestone;
    }),
    messages: [
      {
        id: `${conversationId}-m${messageNumber}`,
        number: messageNumber,
        kind: 'proposal',
        senderId: 'u-thao',
        text: text === null ? null : shorten(text),
        sentAt: STORY_NOW,
      },
    ],
  };
}

// --- Setup -------------------------------------------------------------------

// Only the messages of the project's own errors are known to be free of values.
// Keep raw exceptions out of test output.
function safeError(step, error) {
  const isOwn = ['ConfigError', 'SeedError', 'PreviewError', 'FixtureError'].includes(error?.name);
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

export function resetData(c3) {
  return guarded('Seeding', () => seed(c3.config));
}

// Serves the real app on a fresh seed, so that no scenario needs another one.
// prepare(pool) may change the seeded data before the server starts.
export async function withFreshApp(c3, callback, prepare) {
  await resetData(c3);
  if (prepare) {
    await guarded('Preparing the data', () => prepare(c3.pool));
  }
  const app = createApp({ config: c3.config, pool: c3.pool });
  return withHttpServer(app, (client) => callback(createApi(c3, client)));
}

function requireRows(result, expected) {
  if (result.rowCount !== expected) {
    const error = new Error(`${result.rowCount} rows instead of ${expected}.`);
    error.name = 'FixtureError';
    throw error;
  }
}

// Writes the jobs of the early morning again with the values they have. They
// now lie behind the later ones in the table, so only a sorted list is in order.
export async function moveEarlyJobsBack(pool) {
  requireRows(
    await pool.query('UPDATE gradstudio.jobs SET title = title WHERE work_date = $1 AND starts_at < $2', [
      '2026-10-24',
      '10:00',
    ]),
    3,
  );
}

// The two statuses that agreeing to the seeded proposal of c-minh-chau leaves.
// Only for the refusal of a new proposal: the answer endpoint comes later, and
// its message is not made up here.
export function agreeSeededProposal(pool) {
  return withTransaction(pool, async (client) => {
    requireRows(
      await client.query(
        'UPDATE gradstudio.proposals SET status = $1 WHERE id = $2 AND conversation_id = $3 AND status = $4',
        ['Đã đồng ý', 'c-minh-chau-p1', 'c-minh-chau', 'Chờ trả lời'],
      ),
      1,
    );
    requireRows(
      await client.query('UPDATE gradstudio.conversations SET status = $1 WHERE id = $2 AND status = $3', [
        'Đã chốt lịch',
        'c-minh-chau',
        'Đang tư vấn',
      ]),
      1,
    );
  });
}

// --- Requests ----------------------------------------------------------------

export function onDate(date) {
  return `?date=${encodeURIComponent(date)}`;
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. An id goes into the path as it is, so it must be encoded already. A
// string is sent as the body as it is, also when it is not JSON.
function createApi(c3, client) {
  const bearerOf = (user) => {
    const claims = claimsFor(user);
    return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, c3.config.jwtSecret)}`;
  };
  // A supertest error can carry the raw answer, so only its code is passed on.
  const send = (request, caller, body) => {
    const authorization = typeof caller === 'object' ? bearerOf(caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (body !== undefined) {
      request.set('Content-Type', 'application/json').send(typeof body === 'string' ? body : JSON.stringify(body));
    }
    return guarded('The HTTP request', async () => request.timeout(REQUEST_TIMEOUT));
  };
  return {
    resources: (caller, search) => send(client.get(`/api/resources${search}`), caller),
    check: (caller, body, search = '') => send(client.post(`/api/schedule/check${search}`), caller, body),
    propose: (caller, id, body, search = '') =>
      send(client.post(`/api/conversations/${id}/proposals${search}`), caller, body),
    list: (caller) => send(client.get('/api/conversations'), caller),
    read: (caller, id) => send(client.get(`/api/conversations/${id}`), caller),
    write: (caller, id, body) => send(client.post(`/api/conversations/${id}/messages`), caller, body),
    writeSettings: (caller, body) => send(client.put('/api/settings'), caller, body),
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
  'date',
  'openTime',
  'closeTime',
  'reminderHoursBefore',
  'breaks',
  'staff',
  'rooms',
  'busy',
  'from',
  'to',
  'label',
  'bookingId',
  'id',
  'name',
  'skill',
  'time',
  'clash',
  'milestones',
  'reasons',
  'suggestions',
  'text',
  'kind',
  'staffId',
  'staffName',
  'roomId',
  'place',
  'packageId',
  'makeupArtistId',
  'photographerId',
  'customerId',
  'customerName',
  'topic',
  'status',
  'agreedProposalId',
  'lastMessage',
  'lastMessageAt',
  'messages',
  'senderId',
  'senderName',
  'senderRole',
  'sentAt',
  'request',
  'proposal',
  'shootType',
  'extras',
  'packageName',
  // Only in the stored rows.
  'number',
]);
const PRIVATE_TEXT = /eyJ[\w-]+\.|postgres(?:ql)?:\/\/|[^\s@]+@[^\s@]+/i;

function clean(c3, value) {
  if (typeof value === 'string') {
    return PRIVATE_TEXT.test(value) || c3.secrets.some((secret) => value.includes(secret))
      ? '<private text>'
      : shorten(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => clean(c3, item));
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) => [
        name,
        KNOWN_FIELDS.has(name) ? clean(c3, item) : '<unexpected field>',
      ]),
    );
  }
  return value;
}

export function observe(c3, response) {
  return {
    status: response.status,
    isJson: /^application\/json\b/.test(response.headers['content-type'] ?? ''),
    body: clean(c3, response.body),
  };
}

// Sends refused requests and compares every table before and after each one.
// Each case is [name, expected answer, function that sends the request].
export async function collectRefusals(c3, cases) {
  const refusals = [];
  let before = await readState(c3);
  for (const [name, expected, sendRequest] of cases) {
    const actual = observe(c3, await sendRequest());
    const after = await readState(c3);
    refusals.push({ name, expected, actual, changed: changedTables(before, after) });
    before = after;
  }
  return refusals;
}

// --- Stored data -------------------------------------------------------------

// The proposals of a conversation with their milestones and messages.
export function readStoredProposals(c3, conversationId) {
  return guarded('Reading the proposals', async () => {
    const { rows } = await c3.pool.query(
      `SELECT p.id, p.number, p.status, to_char(p.shoot_date, 'YYYY-MM-DD') AS date, p.package_id AS "packageId",
              (SELECT coalesce(json_agg(json_build_object(
                        'kind', s.kind, 'from', to_char(s.starts_at, 'HH24:MI'), 'to', to_char(s.ends_at, 'HH24:MI'),
                        'staffId', s.staff_id, 'roomId', s.room_id, 'place', s.place) ORDER BY s.starts_at), '[]')
                 FROM gradstudio.proposal_milestones s WHERE s.proposal_id = p.id) AS milestones,
              (SELECT coalesce(json_agg(json_build_object(
                        'id', m.id, 'number', m.number, 'kind', m.kind, 'senderId', m.sender_id, 'text', m.text,
                        'sentAt', to_char(m.sent_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"')
                      ) ORDER BY m.number), '[]')
                 FROM gradstudio.messages m WHERE m.proposal_id = p.id) AS messages
         FROM gradstudio.proposals p WHERE p.conversation_id = $1 ORDER BY p.number`,
      [conversationId],
    );
    return clean(c3, rows);
  });
}
