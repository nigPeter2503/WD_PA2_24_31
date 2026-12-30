import { countCharacters, isMissing, isText } from './auth.js';
import { findBooking, findBookingWithPayments, listBookings } from './booking-reads.js';
import { lockConversation } from './conversations.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { refuseInvalid, trimNote } from './messages.js';
import { priceBooking } from './pricing.js';

// Creating a booking from an agreed proposal, and the two reads of bookings.
//
// A new booking holds nothing: it makes no job, so its time stays free until its
// deposit succeeds.

const EXTRAS_MAX = 3;
const NOTE_MAX = 1000;
const GROUP_MIN = 10;
const GROUP_MAX = 60;
const MAKEUP_EXTRA = 'ex-makeup';

const EXTRA_UNKNOWN = 'Dịch vụ thêm không có trong danh mục.';

// Without a named parameter, for the same reason as the paths in conversations.js:
// a malformed escape must not fail before the checks for 401 and 403.
export const BOOKING_PATH = /^\/api\/bookings\/[^/]+\/?$/i;

// An id that cannot be decoded names no booking, so it stays as it was sent.
export function readBookingId(req) {
  const segment = req.path.split('/')[3];
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

// --- Checks of the fields ----------------------------------------------------

// Each check returns the message for its field, or undefined. agreement is
// undefined while the package is not known, and then nothing that depends on the
// package is checked.

function checkConversationId(value, conversation) {
  if (isMissing(value)) {
    return 'Vui lòng chọn cuộc trò chuyện.';
  }
  return conversation ? undefined : 'Không tìm thấy cuộc trò chuyện này.';
}

// The limits in the order of the contract, so four ids are too many before one
// of them is unknown or repeated.
function checkExtraIds(value, catalogue, agreement) {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value) || !value.every(isText)) {
    return EXTRA_UNKNOWN;
  }
  if (value.length > EXTRAS_MAX) {
    return `Chọn tối đa ${EXTRAS_MAX} dịch vụ thêm.`;
  }
  if (!value.every((id) => catalogue.has(id))) {
    return EXTRA_UNKNOWN;
  }
  if (new Set(value).size < value.length) {
    return 'Mỗi dịch vụ thêm chỉ được chọn một lần.';
  }
  return agreement?.includesMakeup && value.includes(MAKEUP_EXTRA)
    ? 'Gói này đã gồm makeup, không thể thêm dịch vụ makeup.'
    : undefined;
}

function checkGroupSize(value, agreement) {
  if (!agreement?.isPerPerson) {
    return undefined;
  }
  return Number.isInteger(value) && value >= GROUP_MIN && value <= GROUP_MAX
    ? undefined
    : `Gói tính giá theo người, vui lòng nhập số người từ ${GROUP_MIN} đến ${GROUP_MAX}.`;
}

// Optional, and counted with the spaces at its ends.
function checkNote(value) {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isText(value)) {
    return 'Giá trị không đúng kiểu dữ liệu.';
  }
  return countCharacters(value) > NOTE_MAX ? `Ghi chú tối đa ${NOTE_MAX} ký tự.` : undefined;
}

// --- Creating ----------------------------------------------------------------

// Takes the lock that messages, proposals and answers take too, so that the
// agreement and the booking of the conversation cannot change until the
// transaction ends. Returns undefined when the id names no conversation: it comes
// from the body, so that is a wrong field and not a 404.
async function lockChosenConversation(client, id, user) {
  if (!isText(id) || isMissing(id)) {
    return undefined;
  }
  try {
    await lockConversation(client, id, user);
  } catch (error) {
    // Any other error is the server's and goes on.
    if (error instanceof ApiError && error.status === 404) {
      return undefined;
    }
    throw error;
  }
  // A statement of its own: it has to see what the holder of the lock before this
  // one has written.
  const {
    rows: [conversation],
  } = await client.query(
    `SELECT b.id AS "bookingId",
            CASE WHEN agreed.id IS NOT NULL THEN json_build_object(
              'proposalId', agreed.id,
              'packagePrice', package.price,
              'isPerPerson', package.price_unit = 'người',
              'includesMakeup', package.includes_makeup
            ) END AS agreement
       FROM gradstudio.conversations c
       LEFT JOIN gradstudio.bookings b ON b.conversation_id = c.id
       LEFT JOIN gradstudio.proposals agreed ON agreed.conversation_id = c.id AND agreed.status = 'Đã đồng ý'
       LEFT JOIN gradstudio.packages package ON package.id = agreed.package_id
      WHERE c.id = $1`,
    [id],
  );
  return conversation;
}

// The price of every extra by its id. The ids of the caller are looked up here
// and not in the query, so no text that PostgreSQL refuses can reach it.
async function readExtraPrices(client) {
  const { rows } = await client.query('SELECT id, price FROM gradstudio.extras');
  return new Map(rows.map(({ id, price }) => [id, price]));
}

// The lock of a conversation does not order bookings of different conversations,
// so everyone who takes a number waits here, until the transaction ends. Take it
// after the lock of the conversation and keep it short.
async function takeNextNumber(client) {
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended('gradstudio booking number', 0))");
  // A statement of its own: it has to see the number taken before this one. A
  // refused or failed request leaves no booking, so it uses up no number.
  const {
    rows: [{ number }],
  } = await client.query('SELECT coalesce(max(number), 0) + 1 AS number FROM gradstudio.bookings');
  return number;
}

// Copies the customer, package, date and milestones from the agreement, and keeps
// the price of each extra as it is now. Returns the id of the new booking.
async function storeBooking(client, { number, proposalId, groupSize, note, extras, amounts }) {
  const id = `GS-${number}`;
  await client.query(
    `INSERT INTO gradstudio.bookings (id, number, customer_id, conversation_id, package_id, group_size, shoot_date,
                                      price, deposit, remainder, status, payment_status, note)
     SELECT $1, $2, c.customer_id, c.id, agreed.package_id, $4, agreed.shoot_date,
            $5, $6, $7, 'Chờ cọc 30%', 'Chưa thanh toán', $8
       FROM gradstudio.proposals agreed
       JOIN gradstudio.conversations c ON c.id = agreed.conversation_id
      WHERE agreed.id = $3`,
    [id, number, proposalId, groupSize, amounts.price, amounts.deposit, amounts.remainder, note],
  );
  await client.query(
    `INSERT INTO gradstudio.booking_milestones (booking_id, kind, starts_at, ends_at, staff_id, room_id, place)
     SELECT $1, kind, starts_at, ends_at, staff_id, room_id, place
       FROM gradstudio.proposal_milestones WHERE proposal_id = $2`,
    [id, proposalId],
  );
  if (extras.length > 0) {
    await client.query(
      `INSERT INTO gradstudio.booking_extras (booking_id, extra_id, position, price)
       SELECT $1, chosen.id, chosen.position, chosen.price
         FROM unnest($2::text[], $3::integer[]) WITH ORDINALITY AS chosen (id, price, position)`,
      [id, extras.map((extra) => extra.id), extras.map((extra) => extra.price)],
    );
  }
  return id;
}

// POST /api/bookings. Mount it after the reading of the body, so that no lock
// waits for the caller. Every field that the contract does not list is ignored,
// so an amount, a customer or a date in the body changes nothing.
export function createCreateBooking({ pool }) {
  return async (req, res) => {
    const {
      body: { conversationId, extraIds, groupSize, note },
      user,
    } = req;

    const booking = await withTransaction(pool, async (client) => {
      const conversation = await lockChosenConversation(client, conversationId, user);
      const agreement = conversation?.agreement ?? undefined;
      const extraPrices = await readExtraPrices(client);
      refuseInvalid({
        conversationId: checkConversationId(conversationId, conversation),
        extraIds: checkExtraIds(extraIds, extraPrices, agreement),
        groupSize: checkGroupSize(groupSize, agreement),
        note: checkNote(note),
      });
      if (!agreement) {
        throw new ApiError(409, 'NOT_AGREED', 'Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking.');
      }
      if (conversation.bookingId !== null) {
        throw new ApiError(409, 'ALREADY_EXISTS', `Cuộc trò chuyện này đã có booking ${conversation.bookingId}.`);
      }

      const extras = (extraIds ?? []).map((id) => ({ id, price: extraPrices.get(id) }));
      const people = agreement.isPerPerson ? groupSize : null;
      const id = await storeBooking(client, {
        number: await takeNextNumber(client),
        proposalId: agreement.proposalId,
        groupSize: people,
        note: trimNote(note),
        extras,
        amounts: priceBooking({
          packagePrice: agreement.packagePrice,
          groupSize: people,
          extraPrices: extras.map(({ price }) => price),
        }),
      });
      return findBooking(client, id, user);
    });
    // The transaction is committed.
    res.status(201).json(booking);
  };
}

// --- Reading -----------------------------------------------------------------

// GET /api/bookings
export function createListBookings({ pool }) {
  return async (req, res) => {
    res.json(await listBookings(pool, req.user));
  };
}

// GET /api/bookings/:id. A booking of another customer looks like a missing one.
export function createReadBooking({ pool }) {
  return async (req, res) => {
    const id = readBookingId(req);
    // PostgreSQL refuses U+0000 in a parameter, and no stored id holds it.
    const booking = isText(id) ? await findBookingWithPayments(pool, id, req.user) : undefined;
    if (!booking) {
      throw new ApiError(404, 'NOT_FOUND', `Không tìm thấy booking ${id}.`);
    }
    res.json(booking);
  };
}
