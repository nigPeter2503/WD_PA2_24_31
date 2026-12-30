import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { findBookingWithPayments, findPaymentBooking } from './booking-reads.js';
import { withTransaction } from './db.js';
import { ApiError, invalidFields } from './errors.js';
import { depositSlotClashes, missingRemainderPrerequisite } from './payments.js';

const FINAL_FAILURES = new Set(['09', '10', '11', '12', '13', '24', '51', '65', '75', '79']);
const TWO_DIGITS = /^[0-9]{2}$/;
const MALFORMED = 'Kết quả từ cổng thanh toán không đúng định dạng.';

function notVerified() {
  return new ApiError(400, 'PAYMENT_NOT_VERIFIED', 'Không xác minh được kết quả thanh toán.', {
    gatewayResult: 'Kết quả không có chữ ký hợp lệ hoặc không khớp với giao dịch.',
  });
}

function readResult(raw) {
  if (raw === undefined || raw === '') throw invalidFields({ gatewayResult: 'Thiếu kết quả từ cổng thanh toán.' });
  if (typeof raw !== 'string') throw invalidFields({ gatewayResult: 'Giá trị không đúng kiểu dữ liệu.' });
  if (raw.length > 4096) throw invalidFields({ gatewayResult: 'Kết quả từ cổng thanh toán quá dài.' });
  if (!/^[\x21-\x7e]+$/.test(raw) || raw.startsWith('?')) throw invalidFields({ gatewayResult: MALFORMED });

  const values = new URLSearchParams();
  try {
    for (const pair of raw.split('&')) {
      const separator = pair.indexOf('=');
      if (separator <= 0) throw new Error('Missing name or separator');
      const name = decodeURIComponent(pair.slice(0, separator).replaceAll('+', ' '));
      const value = decodeURIComponent(pair.slice(separator + 1).replaceAll('+', ' '));
      if (!name || values.has(name)) throw new Error('Duplicate or empty name');
      values.set(name, value);
    }
  } catch {
    throw invalidFields({ gatewayResult: MALFORMED });
  }
  return values;
}

function verifyResult(values, config) {
  const signature = values.get('vnp_SecureHash');
  if (!/^[a-f0-9]{128}$/i.test(signature ?? '')) throw notVerified();
  if (!config?.hashSecret || !config?.tmnCode)
    throw new Error('The payment verification configuration is unavailable.');
  values.delete('vnp_SecureHash');
  values.delete('vnp_SecureHashType');
  values.sort();
  const signed = values.toString();
  const expected = createHmac('sha512', config.hashSecret).update(signed).digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) throw notVerified();

  const merchant = values.get('vnp_TmnCode');
  const reference = values.get('vnp_TxnRef');
  if (merchant !== config.tmnCode || !/^[A-Za-z0-9]{1,100}$/.test(reference ?? '')) throw notVerified();

  return {
    merchant,
    reference,
    amount: values.get('vnp_Amount'),
    currency: values.get('vnp_CurrCode'),
    response: values.get('vnp_ResponseCode'),
    status: values.get('vnp_TransactionStatus'),
    transaction: normalizeTransaction(values.get('vnp_TransactionNo')),
    digest: createHash('sha256').update(signed).digest(),
  };
}

function normalizeTransaction(value) {
  return /^[0-9]+$/.test(value ?? '') ? value.replace(/^0+/, '') || null : null;
}

function classify(result, receipt, paymentId) {
  const belongsElsewhere = receipt && receipt.payment_id !== paymentId;
  if (result.response === '00' && result.status === '00' && result.transaction && !belongsElsewhere) return 'success';
  if (result.response === '07' || result.response === '00' || result.status === '00' || belongsElsewhere)
    return 'warning';
  if (!TWO_DIGITS.test(result.response ?? '') || !TWO_DIGITS.test(result.status ?? '')) throw notVerified();
  if (result.status === '02' && FINAL_FAILURES.has(result.response)) return 'failure';
  throw new ApiError(
    409,
    'PAYMENT_PENDING',
    'Cổng thanh toán chưa trả kết quả cuối cùng cho giao dịch này. Vui lòng không thanh toán lại, studio sẽ đối soát.',
  );
}

async function recordResult(client, paymentId, type, digest) {
  const {
    rows: [result],
  } = await client.query(
    'INSERT INTO gradstudio.payment_results (payment_id, result, signed_values_sha256, recorded_at) VALUES ($1, $2, $3, now()) RETURNING id',
    [paymentId, type, digest],
  );
  return result.id;
}

async function receiptReviewReason(client, booking, attempt, scheduleVersion) {
  if (booking.status === 'Đã hủy') return 'booking_cancelled';
  const deposit = attempt.kind === 'deposit';
  if (deposit ? booking.paymentStatus !== 'Chưa thanh toán' : booking.paymentStatus === 'Đã thanh toán đủ') {
    return 'already_paid';
  }
  const otherHold = booking.payments.some(
    ({ id, needsReview, outcome }) => needsReview && (id !== attempt.id || outcome === 'review'),
  );
  if (booking.status === 'Hoàn thành' || attempt.status === 'Thất bại' || attempt.has_warning || otherHold)
    return 'needs_check';
  if (attempt.schedule_version !== scheduleVersion) return 'schedule_changed';
  if (deposit) return (await depositSlotClashes(client, booking.id)) ? 'slot_taken' : null;
  if (
    booking.status !== 'Đã đặt lịch' ||
    booking.paymentStatus !== 'Đã cọc 30%' ||
    (await missingRemainderPrerequisite(client, booking.id))
  )
    return 'not_ready';
  return null;
}

async function applyDeposit(client, booking) {
  await client.query(
    "UPDATE gradstudio.bookings SET status = 'Đã đặt lịch', payment_status = 'Đã cọc 30%' WHERE id = $1",
    [booking.id],
  );

  await client.query(
    `INSERT INTO gradstudio.jobs
       (id, booking_id, staff_id, kind, title, work_date, starts_at, ends_at, room_id, place, status)
     SELECT b.id || '-' || m.kind, b.id, m.staff_id, m.kind, $2, b.shoot_date, m.starts_at, m.ends_at,
            m.room_id, m.place, 'Chưa bắt đầu'
       FROM gradstudio.bookings b JOIN gradstudio.booking_milestones m ON m.booking_id = b.id
      WHERE b.id = $1`,
    [booking.id, booking.shootType + ' · ' + booking.customerName],
  );
  const description = booking.milestones
    .map((step) => {
      const action = step.kind === 'makeup' ? 'makeup' : 'chụp';
      const place = step.kind === 'shoot' ? ' tại ' + step.place : '';
      return action + ' ' + step.from + '–' + step.to + ' với ' + step.staffName + place;
    })
    .join(', ');
  const date = booking.date.split('-').reverse().join('/');
  const text = 'Nhắc lịch ' + booking.id + ': ' + description + ', ngày ' + date + '.';
  await client.query(
    `INSERT INTO gradstudio.reminders (id, booking_id, send_at, hours_before, channels, text, state)
     SELECT b.id || '-R1', b.id,
            ((b.shoot_date + slot.starts_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')
              - make_interval(hours => s.reminder_hours_before),
            s.reminder_hours_before, $3, $2, 'waiting'
       FROM gradstudio.bookings b CROSS JOIN gradstudio.settings s
       CROSS JOIN LATERAL (
         SELECT MIN(starts_at) AS starts_at FROM gradstudio.booking_milestones WHERE booking_id = b.id
       ) slot WHERE b.id = $1 AND s.id = 1`,
    [booking.id, text, ['Email', 'Trong tài khoản']],
  );
}

// The caller holds the settings row and the booking, and has checked the conditions.
export async function applyReceipt(client, booking, attempt, receiptId) {
  await client.query(
    'INSERT INTO gradstudio.payment_applications (payment_id, booking_id, kind, receipt_id, applied_at) VALUES ($1, $2, $3, $4, now())',
    [attempt.id, booking.id, attempt.kind, receiptId],
  );
  if (attempt.kind === 'deposit') {
    await applyDeposit(client, booking);
  } else {
    await client.query("UPDATE gradstudio.bookings SET payment_status = 'Đã thanh toán đủ' WHERE id = $1", [
      booking.id,
    ]);
  }
}

async function settlePayment(client, result, user) {
  // Calendar writers lock settings before bookings. Taking the exclusive
  // lock also serializes transaction-number ownership across bookings.
  await client.query('SELECT id FROM gradstudio.settings WHERE id = 1 FOR UPDATE');
  const {
    rows: [attempt],
  } = await client.query(
    `SELECT p.*, b.schedule_version AS booking_version,
            EXISTS (SELECT 1 FROM gradstudio.payment_results r
                     WHERE r.payment_id = p.id AND r.result = 'warning' AND r.settlement_id IS NULL) AS has_warning
       FROM gradstudio.payments p JOIN gradstudio.bookings b ON b.id = p.booking_id
      WHERE p.merchant_reference = $1 AND p.customer_id = $2 AND b.customer_id = $2
        FOR UPDATE OF b`,
    [result.reference, user.id],
  );
  if (!attempt) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy giao dịch này trong tài khoản của bạn.');
  if (
    attempt.merchant_code !== result.merchant ||
    String(attempt.amount * 100) !== result.amount ||
    (result.currency !== null && result.currency !== attempt.currency)
  )
    throw notVerified();
  const reply = () => findPaymentBooking(client, attempt.id, user);
  const replay = await client.query(
    'SELECT 1 FROM gradstudio.payment_results WHERE payment_id = $1 AND signed_values_sha256 = $2',
    [attempt.id, result.digest],
  );
  if (replay.rowCount) return reply();

  const {
    rows: [receipt],
  } = await client.query('SELECT payment_id FROM gradstudio.payment_receipts WHERE transaction_number = $1', [
    result.transaction,
  ]);
  const type = classify(result, receipt, attempt.id);
  if (type === 'warning') {
    await recordResult(client, attempt.id, type, result.digest);
    return reply();
  }
  if (type === 'failure') {
    if (attempt.status === 'Thành công') throw new ApiError(409, 'INVALID_STATE', 'Giao dịch này đã kết thúc.');
    if (attempt.status === 'Chờ thanh toán') {
      await recordResult(client, attempt.id, type, result.digest);
      await client.query("UPDATE gradstudio.payments SET status = 'Thất bại' WHERE id = $1", [attempt.id]);
    }
    return reply();
  }
  if (receipt) return reply();

  const booking = await findBookingWithPayments(client, attempt.booking_id, user);
  const reason = await receiptReviewReason(client, booking, attempt, attempt.booking_version);
  const receiptId = await recordResult(client, attempt.id, type, result.digest);
  await client.query(
    `INSERT INTO gradstudio.payment_receipts
       (result_id, payment_id, transaction_number, amount, currency, review_reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [receiptId, attempt.id, result.transaction, attempt.amount, attempt.currency, reason],
  );
  await client.query("UPDATE gradstudio.payments SET status = 'Thành công' WHERE id = $1", [attempt.id]);
  if (reason === null) await applyReceipt(client, booking, attempt, receiptId);
  return reply();
}

export function createConfirmPayment({ pool, vnpay }) {
  return async (req, res) => {
    // Parse, authenticate the gateway text and hash signed values before acquiring locks.
    const result = verifyResult(readResult(req.body.gatewayResult), vnpay);
    return res.json(await withTransaction(pool, (client) => settlePayment(client, result, req.user)));
  };
}
