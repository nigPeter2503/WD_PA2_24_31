import { findConversation, isAdmin, lockConversation } from './conversations.js';
import { withTransaction } from './db.js';
import { invalidFields } from './errors.js';

// Sending a text or a booking request in a conversation. A booking request is
// only a message: it holds no time and has no price. Other modules that write to
// a conversation or read a date use the checks and addMessage from here.

const TEXT_MAX = 1000;
const EXTRAS_MAX = 3;

const WRONG_TYPE = 'Giá trị không đúng kiểu dữ liệu.';
const TEXT_TOO_LONG = 'Tin nhắn tối đa 1000 ký tự.';
const EXTRA_UNKNOWN = 'Dịch vụ thêm không có trong danh mục.';

// --- Checks of the fields ----------------------------------------------------

// Each check returns the message for its field, or undefined.

function isMissing(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function isText(value) {
  return typeof value === 'string' && !value.includes('\u0000');
}

// A string counts its characters in code points when it is spread.
function countCharacters(text) {
  return [...text].length;
}

function checkKind(value, user) {
  if (value !== 'text' && value !== 'request') {
    return 'Loại tin nhắn không hợp lệ.';
  }
  if (value === 'request' && isAdmin(user)) {
    return 'Chỉ khách hàng mới gửi được yêu cầu đặt lịch.';
  }
  return undefined;
}

function checkText(value) {
  if (isMissing(value)) {
    return 'Vui lòng nhập nội dung tin nhắn.';
  }
  if (!isText(value)) {
    return WRONG_TYPE;
  }
  return countCharacters(value.trim()) > TEXT_MAX ? TEXT_TOO_LONG : undefined;
}

// The note of a request or a proposal is optional, and counted with the spaces
// at its ends.
export function checkNote(value) {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isText(value)) {
    return WRONG_TYPE;
  }
  return countCharacters(value) > TEXT_MAX ? TEXT_TOO_LONG : undefined;
}

// What is stored of a valid note: null when nothing is left.
export function trimNote(value) {
  return value?.trim() || null;
}

function checkShootType(value, shootTypes) {
  if (isMissing(value)) {
    return 'Vui lòng chọn loại buổi chụp.';
  }
  return shootTypes.includes(value) ? undefined : 'Loại buổi chụp không có trong danh mục.';
}

// The day has to come back unchanged from a UTC date, which has no clock
// changes. setUTCFullYear reads the year 96 as written, not as 1996.
export function isCalendarDate(value) {
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return year >= 1 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function isTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):(00|30)$/.test(value);
}

// Times of the form HH:MM are in the order of their text.
function checkTime(value, { openTime, closeTime }) {
  if (!isTime(value)) {
    return 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';
  }
  return value < openTime || value >= closeTime
    ? `Giờ mong muốn phải trong giờ mở cửa ${openTime}–${closeTime}.`
    : undefined;
}

function checkExtraIds(value, extraIds) {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value) || !value.every(isText)) {
    return EXTRA_UNKNOWN;
  }
  if (value.length > EXTRAS_MAX) {
    return `Chọn tối đa ${EXTRAS_MAX} dịch vụ thêm.`;
  }
  if (!value.every((id) => extraIds.includes(id))) {
    return EXTRA_UNKNOWN;
  }
  return new Set(value).size < value.length ? 'Mỗi dịch vụ thêm chỉ được chọn một lần.' : undefined;
}

export function refuseInvalid(errors) {
  const fields = Object.fromEntries(Object.entries(errors).filter(([, message]) => message !== undefined));
  if (Object.keys(fields).length > 0) {
    throw invalidFields(fields);
  }
}

// What a request may choose from. The values of the caller are compared here and
// not in the query, so no text that PostgreSQL refuses can reach it.
async function readChoices(pool) {
  const {
    rows: [choices],
  } = await pool.query(
    `SELECT ARRAY(SELECT DISTINCT shoot_type FROM gradstudio.packages) AS "shootTypes",
            ARRAY(SELECT id FROM gradstudio.extras) AS "extraIds",
            to_char(open_time, 'HH24:MI') AS "openTime",
            to_char(close_time, 'HH24:MI') AS "closeTime"
       FROM gradstudio.settings`,
  );
  return choices;
}

// Returns only what will be stored of a booking request.
export async function readRequest({ text, shootType, date, time, extraIds }, pool) {
  const choices = await readChoices(pool);
  refuseInvalid({
    text: checkNote(text),
    shootType: checkShootType(shootType, choices.shootTypes),
    date: isCalendarDate(date) ? undefined : 'Ngày không hợp lệ (dạng YYYY-MM-DD).',
    time: checkTime(time, choices),
    extraIds: checkExtraIds(extraIds, choices.extraIds),
  });
  return { kind: 'request', text: trimNote(text), request: { shootType, date, time, extraIds: extraIds ?? [] } };
}

// Without a valid kind the other fields cannot be judged, and a text ignores the
// fields of a request.
async function readMessage(body, user, pool) {
  const { kind, text } = body;
  refuseInvalid({ kind: checkKind(kind, user) });
  if (kind === 'text') {
    refuseInvalid({ text: checkText(text) });
    return { kind, text: text.trim(), request: null };
  }
  return readRequest(body, pool);
}

// --- Writing -----------------------------------------------------------------

async function storeMessage(client, { id, conversationId, number, senderId, sentAt, message }) {
  const { kind, text, request, proposalId = null } = message;
  await client.query(
    `INSERT INTO gradstudio.messages (id, conversation_id, number, kind, sender_id, text, sent_at, proposal_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, conversationId, number, kind, senderId, text, sentAt, proposalId],
  );
  if (!request) {
    return;
  }
  await client.query(
    `INSERT INTO gradstudio.message_requests (message_id, shoot_type, preferred_date, preferred_time)
     VALUES ($1, $2, $3, $4)`,
    [id, request.shootType, request.date, request.time],
  );
  await client.query(
    `INSERT INTO gradstudio.message_request_extras (message_id, extra_id, position)
     SELECT $1, chosen.id, chosen.position
       FROM unnest($2::text[]) WITH ORDINALITY AS chosen (id, position)`,
    [id, request.extraIds],
  );
}

// Adds the message of the verified user with the next number, and updates the
// status. The client must hold the lock of lockConversation.
export async function addMessage(client, { appNow, conversationId, user, message }) {
  // A statement of its own: it has to see what the holder of the lock before
  // this one has written.
  const {
    rows: [{ number }],
  } = await client.query(
    'SELECT coalesce(max(number), 0) + 1 AS number FROM gradstudio.messages WHERE conversation_id = $1',
    [conversationId],
  );
  await storeMessage(client, {
    id: `${conversationId}-m${number}`,
    conversationId,
    number,
    senderId: user.id,
    sentAt: (appNow === undefined ? new Date() : new Date(appNow)).toISOString(),
    message,
  });
  // An agreed or finished conversation keeps its status.
  await client.query(
    `UPDATE gradstudio.conversations SET status = $2
      WHERE id = $1 AND status IN ('Chưa trả lời', 'Đang tư vấn')`,
    [conversationId, isAdmin(user) ? 'Đang tư vấn' : 'Chưa trả lời'],
  );
}

// POST /api/conversations/:id/messages. Mount it after the check of the
// conversation and the reading of the body, so that no lock waits for the caller.
//
// appNow is the story's time for new messages. Without it the real clock counts.
export function createSendMessage({ appNow, pool }) {
  return async (req, res) => {
    const { conversationId, user } = req;
    const message = await readMessage(req.body, user, pool);

    const conversation = await withTransaction(pool, async (client) => {
      await lockConversation(client, conversationId, user);
      await addMessage(client, { appNow, conversationId, user, message });
      return findConversation(client, conversationId, user);
    });
    // The transaction is committed.
    res.status(201).json(conversation);
  };
}
