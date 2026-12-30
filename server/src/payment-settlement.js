import { isText } from './auth.js';
import { findBookingWithPayments, findPaymentBooking } from './booking-reads.js';
import { withTransaction } from './db.js';
import { invalidFields } from './errors.js';
import { applyReceipt } from './payment-confirmation.js';
import {
  conflict,
  depositSlotClashes,
  missingRemainderPrerequisite,
  pathId,
  paymentMissing,
  REMAINDER_PREREQUISITE_MESSAGES,
} from './payments.js';

// POST /api/payments/:id/settle: an Admin records what the studio found out about a
// payment that needs review. It never says that money was received: only a receipt
// from the gateway's verified result can be applied to a booking.

export const SETTLE_PAYMENT_PATH = /^\/api\/payments\/[^/]+\/settle\/?$/i;

const ACTIONS = ['not_received', 'apply', 'refunded'];

// 404 comes before the body is read.
export function createRequirePayment({ pool }) {
  return async (req, res, next) => {
    const id = pathId(req);
    const exists =
      isText(id) && (await pool.query('SELECT 1 FROM gradstudio.payments WHERE id = $1', [id])).rowCount === 1;
    if (!exists) throw paymentMissing(id);
    req.paymentId = id;
    next();
  };
}

function refuse(message) {
  conflict('INVALID_STATE', message);
}

// The oldest receipt that waits for a decision, or undefined.
async function findWaitingReceipt(client, paymentId) {
  const {
    rows: [receipt],
  } = await client.query(
    `SELECT r.result_id AS id FROM gradstudio.payment_receipts r
       JOIN gradstudio.payment_results result ON result.id = r.result_id
      WHERE r.payment_id = $1 AND r.review_reason IS NOT NULL AND result.settlement_id IS NULL
      ORDER BY r.result_id LIMIT 1`,
    [paymentId],
  );
  return receipt;
}

function checkSettlement({ id, outcome, needsReview }, action, receipt) {
  if (outcome === 'waiting') refuse('Giao dịch ' + id + ' còn hạn thanh toán, chưa thể đối soát.');
  if (!needsReview) refuse('Giao dịch ' + id + ' không cần đối soát.');
  if (action === 'not_received' && receipt) {
    refuse('Giao dịch ' + id + ' đã nhận tiền. Hãy áp dụng hoặc ghi nhận đã hoàn tiền.');
  }
  if (action !== 'not_received' && !receipt) {
    refuse('Giao dịch ' + id + ' chưa có khoản tiền nào cần xử lý.');
  }
}

// What a verified success needs, at the booking's current time. Why the money first
// waited no longer matters: applying it is the Admin's own decision.
async function checkApplicable(client, { id, status, paymentStatus }, kind) {
  if (status === 'Đã hủy') refuse('Booking ' + id + ' đã hủy.');
  if (status === 'Hoàn thành') refuse('Booking ' + id + ' đã hoàn thành.');
  if (kind === 'deposit') {
    if (paymentStatus !== 'Chưa thanh toán') refuse('Booking ' + id + ' đã thanh toán cọc.');
    if (await depositSlotClashes(client, id)) {
      conflict('SCHEDULE_CLASH', 'Giờ đã chốt không còn trống, hãy đổi giờ booking trước khi áp dụng khoản tiền.');
    }
    return;
  }
  if (paymentStatus !== 'Đã cọc 30%') refuse('Booking ' + id + ' đã thanh toán đủ.');
  const missing = await missingRemainderPrerequisite(client, id);
  if (missing) refuse(REMAINDER_PREREQUISITE_MESSAGES[missing]);
}

async function settlePayment(client, paymentId, action, admin) {
  // The same order of locks as a confirmation: the calendar, then the booking.
  await client.query('SELECT id FROM gradstudio.settings WHERE id = 1 FOR UPDATE');
  const {
    rows: [locked],
  } = await client.query(
    `SELECT b.id FROM gradstudio.bookings b JOIN gradstudio.payments p ON p.booking_id = b.id
      WHERE p.id = $1 FOR UPDATE OF b`,
    [paymentId],
  );
  if (!locked) throw paymentMissing(paymentId);
  const booking = await findBookingWithPayments(client, locked.id, admin);
  const payment = booking.payments.find(({ id }) => id === paymentId);
  const receipt = await findWaitingReceipt(client, paymentId);
  checkSettlement(payment, action, receipt);
  if (action === 'apply') await checkApplicable(client, booking, payment.kind);

  const {
    rows: [settlement],
  } = await client.query(
    'INSERT INTO gradstudio.payment_settlements (payment_id, action, admin_id, settled_at) VALUES ($1, $2, $3, now()) RETURNING id',
    [paymentId, action, admin.id],
  );
  if (action === 'apply') {
    await client.query('UPDATE gradstudio.payment_results SET settlement_id = $2 WHERE id = $1', [
      receipt.id,
      settlement.id,
    ]);
    await applyReceipt(client, booking, payment, receipt.id);
  } else {
    await client.query(
      `UPDATE gradstudio.payment_results result SET settlement_id = $2
        WHERE payment_id = $1 AND settlement_id IS NULL AND (result.result = 'warning' OR EXISTS (
          SELECT 1 FROM gradstudio.payment_receipts r WHERE r.result_id = result.id AND r.review_reason IS NOT NULL))`,
      [paymentId, settlement.id],
    );
    await client.query(
      "UPDATE gradstudio.payments SET status = 'Thất bại' WHERE id = $1 AND status = 'Chờ thanh toán'",
      [paymentId],
    );
  }
  return findPaymentBooking(client, paymentId, admin);
}

export function createSettlePayment({ pool }) {
  return async (req, res) => {
    const {
      body: { action },
      paymentId,
      user,
    } = req;
    if (!ACTIONS.includes(action)) {
      throw invalidFields({ action: 'Vui lòng chọn cách xử lý: not_received, apply hoặc refunded.' });
    }
    res.json(await withTransaction(pool, (client) => settlePayment(client, paymentId, action, user)));
  };
}
