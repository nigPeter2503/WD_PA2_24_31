import { countCharacters, isText } from './auth.js';
import { findBooking } from './booking-reads.js';
import { isAdmin, lockConversation } from './conversations.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { refuseInvalid } from './messages.js';

// The last two steps of a booking: the Admin's link to the final files, and the
// customer who receives them (Nhận ảnh).
//
// A link is only text here. The server never opens or rewrites it.
//
// Both steps lock the booking, so they and every other change of it happen one
// after the other. A step that also changes the conversation locks that first,
// as everyone who writes to a conversation does.

const LINK_MAX = 500;
const LINK_INVALID = 'Vui lòng nhập link file ảnh (bắt đầu bằng http:// hoặc https://).';

// Without a named parameter, for the same reason as the paths in conversations.js:
// a malformed escape must not fail before the checks for 401 and 403.
export const FINAL_LINK_PATH = /^\/api\/bookings\/[^/]+\/final-link\/?$/i;
export const RECEIVE_PATH = /^\/api\/bookings\/[^/]+\/receive\/?$/i;

// --- Finding the booking -----------------------------------------------------

// An id that cannot be decoded names no booking, so it stays as it was sent.
function readBookingId(req) {
  const segment = req.path.split('/')[3];
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function bookingNotFound(id) {
  return new ApiError(404, 'NOT_FOUND', `Không tìm thấy booking ${id}.`);
}

function invalidState(message) {
  return new ApiError(409, 'INVALID_STATE', message);
}

// Sets req.bookingId, or answers 404: a booking of another customer looks like a
// missing one. Mount it after the checks of the caller and before the body is
// read, because 404 comes before 400.
export function createRequireBooking({ pool }) {
  return async (req, res, next) => {
    const id = readBookingId(req);
    // PostgreSQL refuses U+0000 in a parameter, and no stored id holds it.
    if (!isText(id)) {
      throw bookingNotFound(id);
    }
    const { rowCount } = await pool.query(
      'SELECT 1 FROM gradstudio.bookings WHERE id = $1 AND ($2::boolean OR customer_id = $3)',
      [id, isAdmin(req.user), req.user.id],
    );
    if (rowCount === 0) {
      throw bookingNotFound(id);
    }
    req.bookingId = id;
    next();
  };
}

// Locks the booking until the transaction ends and returns its state as the
// holder of the lock before this one left it. Whether the caller may see the
// booking is checked again under the lock.
async function lockBooking(client, id, user) {
  const {
    rows: [booking],
  } = await client.query(
    `SELECT status, payment_status AS "paymentStatus", final_link AS "finalLink", conversation_id AS "conversationId"
       FROM gradstudio.bookings
      WHERE id = $1 AND ($2::boolean OR customer_id = $3) FOR UPDATE`,
    [id, isAdmin(user), user.id],
  );
  if (!booking) {
    throw bookingNotFound(id);
  }
  if (booking.status === 'Đã hủy') {
    throw invalidState(`Booking ${id} đã hủy.`);
  }
  return booking;
}

// --- The final link ----------------------------------------------------------

// Returns the message for the field, or undefined. The limits come in the order
// of the contract: the start of the link, its length, then no space inside.
function checkFinalLink(value) {
  const link = isText(value) ? value.trim() : '';
  if (!/^https?:\/\/./s.test(link)) {
    return LINK_INVALID;
  }
  if (countCharacters(link) > LINK_MAX) {
    return `Link tối đa ${LINK_MAX} ký tự.`;
  }
  return /\s/.test(link) ? LINK_INVALID : undefined;
}

// PUT /api/bookings/:id/final-link. Mount it after the check of the booking and
// the reading of the body, so that no lock waits for the caller. A finished
// booking takes a new link too, and nothing but the link changes.
export function createSetFinalLink({ pool }) {
  return async (req, res) => {
    const {
      body: { finalLink },
      bookingId,
      user,
    } = req;
    refuseInvalid({ finalLink: checkFinalLink(finalLink) });

    const booking = await withTransaction(pool, async (client) => {
      const { status, paymentStatus } = await lockBooking(client, bookingId, user);
      if (paymentStatus !== 'Đã thanh toán đủ' || !['Đã đặt lịch', 'Hoàn thành'].includes(status)) {
        throw invalidState('Chỉ thêm link file khi booking đã thanh toán đủ.');
      }
      await client.query('UPDATE gradstudio.bookings SET final_link = $2 WHERE id = $1', [bookingId, finalLink.trim()]);
      return findBooking(client, bookingId, user);
    });
    // The transaction is committed.
    res.json(booking);
  };
}

// --- Nhận ảnh ----------------------------------------------------------------

// Locks the conversation of the booking, when it has one, and then the booking.
// Returns the state of the booking.
async function lockBookingAndChat(client, id, user) {
  const {
    rows: [found],
  } = await client.query(
    'SELECT conversation_id AS "conversationId" FROM gradstudio.bookings WHERE id = $1 AND customer_id = $2',
    [id, user.id],
  );
  if (!found) {
    throw bookingNotFound(id);
  }
  if (found.conversationId !== null) {
    try {
      await lockConversation(client, found.conversationId, user);
    } catch (error) {
      // The caller asked for a booking, so the 404 names that and not the chat.
      throw error instanceof ApiError ? bookingNotFound(id) : error;
    }
  }
  const booking = await lockBooking(client, id, user);
  // A booking keeps its conversation. Any other one would not be locked here.
  if (booking.conversationId !== found.conversationId) {
    throw new Error('The booking changed its conversation.');
  }
  return booking;
}

// POST /api/bookings/:id/receive. Mount it after the check of the booking and
// without a body parser: the request has no body, and whatever comes is ignored.
export function createReceivePhotos({ pool }) {
  return async (req, res) => {
    const { bookingId, user } = req;

    const booking = await withTransaction(pool, async (client) => {
      const { status, paymentStatus, finalLink, conversationId } = await lockBookingAndChat(client, bookingId, user);
      if (status === 'Hoàn thành') {
        throw invalidState(`Booking ${bookingId} đã hoàn thành.`);
      }
      if (status !== 'Đã đặt lịch' || paymentStatus !== 'Đã thanh toán đủ' || finalLink === null) {
        throw invalidState('Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh.');
      }
      await client.query("UPDATE gradstudio.bookings SET status = 'Hoàn thành' WHERE id = $1", [bookingId]);
      if (conversationId !== null) {
        await client.query("UPDATE gradstudio.conversations SET status = 'Hoàn thành' WHERE id = $1", [conversationId]);
      }
      return findBooking(client, bookingId, user);
    });
    // The transaction is committed.
    res.json(booking);
  };
}
