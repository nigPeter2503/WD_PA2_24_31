import { createHmac, randomBytes } from 'node:crypto';
import { isText } from './auth.js';
import { findBookingWithPayments, findPaymentBooking } from './booking-reads.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { isCalendarDate, isTime, refuseInvalid } from './messages.js';
import { INVALID_DATE } from './resources.js';

export const START_PAYMENT_PATH = /^\/api\/bookings\/[^/]+\/payments\/?$/i;
export const PAYMENT_PATH = /^\/api\/payments\/[^/]+\/?$/i;

const LIFETIME_MS = 15 * 60 * 1000;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const GATEWAY_HOSTS = new Set(['sandbox.vnpaytest.vn', 'sandbox.vnpayment.vn']);

export function pathId(req) {
  const segment = req.path.split('/')[3];
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function bookingMissing(id) {
  return new ApiError(404, 'NOT_FOUND', 'Không tìm thấy booking ' + id + '.');
}

export function paymentMissing(id) {
  return new ApiError(404, 'NOT_FOUND', 'Không tìm thấy giao dịch ' + id + '.');
}

export function conflict(code, message) {
  throw new ApiError(409, code, message);
}

// This check precedes the body parser. The transaction checks ownership again
// once it has locked the booking, before working out any payment state.
export function createRequirePaymentBooking({ pool }) {
  return async (req, res, next) => {
    const id = pathId(req);
    const owned =
      isText(id) &&
      (await pool.query('SELECT 1 FROM gradstudio.bookings WHERE id = $1 AND customer_id = $2', [id, req.user.id]))
        .rowCount === 1;
    if (!owned) throw bookingMissing(id);
    req.paymentBookingId = id;
    next();
  };
}

function gatewaySettings(vnpay) {
  if (
    !vnpay?.hashSecret ||
    !/^[A-Za-z0-9]{8}$/.test(vnpay.tmnCode ?? '') ||
    !URL.canParse(vnpay.payUrl ?? '') ||
    vnpay.returnUrl !== 'http://localhost:4173/payment-return.html'
  ) {
    throw new Error('The VNPay sandbox configuration is unavailable.');
  }
  const url = new URL(vnpay.payUrl);
  if (
    url.protocol !== 'https:' ||
    !GATEWAY_HOSTS.has(url.hostname) ||
    url.pathname !== '/paymentv2/vpcpay.html' ||
    url.port ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  ) {
    throw new Error('The configured VNPay sandbox address is invalid.');
  }
  return { ...vnpay, payUrl: url.href };
}

function gatewayDate(time) {
  return new Date(time + VIETNAM_OFFSET_MS).toISOString().slice(0, 19).replace(/\D/g, '');
}

function prepareAttempt(draft, gateway) {
  const startedAt = Math.floor(Date.now() / 1000) * 1000;
  const expiresAt = startedAt + LIFETIME_MS;
  const reference = randomBytes(16).toString('hex');

  const parameters = new URLSearchParams({
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: gateway.tmnCode,
    vnp_Amount: String(draft.amount * 100),
    vnp_CurrCode: 'VND',
    vnp_TxnRef: reference,
    vnp_OrderInfo: 'GradStudio payment ' + draft.id,
    vnp_OrderType: 'other',
    vnp_Locale: 'vn',
    vnp_ReturnUrl: gateway.returnUrl,
    vnp_IpAddr: '127.0.0.1',
    vnp_CreateDate: gatewayDate(startedAt),
    vnp_ExpireDate: gatewayDate(expiresAt),
  });
  parameters.sort();
  const signature = createHmac('sha512', gateway.hashSecret).update(parameters.toString()).digest('hex');
  parameters.set('vnp_SecureHash', signature);
  return {
    ...draft,
    reference,
    startedAt,
    expiresAt,
    merchant: gateway.tmnCode,
    redirectUrl: gateway.payUrl + '?' + parameters.toString(),
  };
}

// date and time name the schedule on the customer's screen. They are optional, but
// only together. null counts as left out.
function readStart({ kind, date, time }) {
  const hasSeen = [date, time].some((value) => value !== undefined && value !== null);
  refuseInvalid({
    kind:
      kind === 'deposit' || kind === 'remainder' ? undefined : 'Vui lòng chọn loại thanh toán: deposit hoặc remainder.',
    date: hasSeen && !isCalendarDate(date) ? INVALID_DATE : undefined,
    time: hasSeen && !isTime(time) ? 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).' : undefined,
  });
  return { kind, seen: hasSeen ? { date, time } : null };
}

// An attempt pays for the schedule the customer saw.
function checkSeenSchedule({ date, milestones }, seen) {
  const { from } = milestones.find(({ kind }) => kind === 'shoot');
  if (seen && (seen.date !== date || seen.time !== from)) {
    conflict(
      'INVALID_STATE',
      'Lịch chụp đã đổi sang ' +
        from +
        ' ngày ' +
        date.split('-').reverse().join('/') +
        '. Vui lòng xem lại lịch mới trước khi thanh toán.',
    );
  }
}

function checkStartState(booking, kind, open) {
  if (booking.status === 'Đã hủy') {
    conflict('INVALID_STATE', 'Booking ' + booking.id + ' đã hủy.');
  }
  if (booking.status === 'Hoàn thành') {
    conflict('INVALID_STATE', 'Booking ' + booking.id + ' đã hoàn thành.');
  }
  if (kind === 'deposit') {
    if (
      booking.status !== 'Chờ cọc 30%' ||
      booking.paymentStatus !== 'Chưa thanh toán' ||
      booking.payments.some((payment) => payment.kind === 'deposit' && payment.outcome === 'applied')
    ) {
      conflict('INVALID_STATE', 'Booking ' + booking.id + ' đã thanh toán cọc.');
    }
  } else {
    if (
      booking.paymentStatus === 'Đã thanh toán đủ' ||
      booking.payments.some((payment) => payment.kind === 'remainder' && payment.outcome === 'applied')
    ) {
      conflict('INVALID_STATE', 'Booking ' + booking.id + ' đã thanh toán đủ.');
    }
    if (booking.status !== 'Đã đặt lịch' || booking.paymentStatus !== 'Đã cọc 30%') {
      conflict('INVALID_STATE', 'Cần thanh toán cọc 30% trước khi thanh toán phần còn lại.');
    }
  }
  if (booking.hasWarning || booking.payments.some(({ needsReview, outcome }) => needsReview && outcome !== 'unknown')) {
    conflict('PAYMENT_IN_REVIEW', 'Booking ' + booking.id + ' có khoản thanh toán đang chờ studio đối soát.');
  }
  const unresolved = booking.payments.find(({ outcome }) => outcome === 'unknown');
  if (unresolved) {
    conflict(
      'PAYMENT_PENDING',
      'Giao dịch ' +
        unresolved.id +
        ' chưa có kết quả từ cổng thanh toán. Vui lòng không thanh toán lại, studio sẽ đối soát.',
    );
  }
  if (open && open.scheduleVersion !== booking.scheduleVersion) {
    conflict(
      'PAYMENT_PENDING',
      'Lịch chụp đã thay đổi khi giao dịch ' +
        open.id +
        ' chưa có kết quả. Chưa thể bắt đầu thanh toán mới, vui lòng liên hệ studio.',
    );
  }
}

export const REMAINDER_PREREQUISITE_MESSAGES = {
  shoot: 'Cần hoàn thành buổi chụp trước khi thanh toán phần còn lại.',
  choice: 'Cần chọn ảnh trước khi thanh toán phần còn lại.',
};

// Both callers hold the booking lock, which orders this read with changes
// to the shoot job and photo choice.
export async function missingRemainderPrerequisite(client, bookingId) {
  const {
    rows: [state],
  } = await client.query(
    `SELECT EXISTS (
       SELECT 1 FROM gradstudio.jobs WHERE booking_id = $1 AND kind = 'shoot' AND status = 'Đã xong'
     ) AS shoot_done, EXISTS (
       SELECT 1 FROM gradstudio.photos WHERE booking_id = $1 AND selected
     ) AS has_choice`,
    [bookingId],
  );
  if (!state.shoot_done) return 'shoot';
  return state.has_choice ? null : 'choice';
}

export async function depositSlotClashes(client, bookingId) {
  const {
    rows: [calendar],
  } = await client.query(
    `SELECT EXISTS (
       SELECT 1 FROM gradstudio.bookings b
       JOIN gradstudio.booking_milestones m ON m.booking_id = b.id
       CROSS JOIN gradstudio.settings s
       WHERE b.id = $1 AND s.id = 1 AND (
         m.starts_at < s.open_time OR m.ends_at > s.close_time
         OR EXISTS (SELECT 1 FROM gradstudio.daily_breaks d
                     WHERE m.starts_at < d.ends_at AND d.starts_at < m.ends_at)
         OR EXISTS (SELECT 1 FROM gradstudio.jobs j
                     WHERE j.work_date = b.shoot_date
                       AND (j.staff_id = m.staff_id OR j.room_id = m.room_id)
                       AND m.starts_at < j.ends_at AND j.starts_at < m.ends_at)
       )
     ) AS clashes`,
    [bookingId],
  );
  return calendar.clashes;
}

async function nextAttemptNumber(client, bookingId) {
  const {
    rows: [attempt],
  } = await client.query(
    'SELECT COALESCE(MAX(number), 0) + 1 AS number FROM gradstudio.payments WHERE booking_id = $1',
    [bookingId],
  );
  return attempt.number;
}

async function insertAttempt(client, booking, attempt) {
  await client.query(
    `INSERT INTO gradstudio.payments (
       id, booking_id, number, customer_id, kind, amount, status, schedule_version,
       merchant_code, merchant_reference, started_at, expires_at, redirect_url
     ) VALUES ($1, $2, $3, $4, $12, $5, 'Chờ thanh toán', $6, $7, $8, $9, $10, $11)`,
    [
      attempt.id,
      booking.id,
      attempt.number,
      booking.customerId,
      attempt.amount,
      attempt.scheduleVersion,
      attempt.merchant,
      attempt.reference,
      new Date(attempt.startedAt),
      new Date(attempt.expiresAt),
      attempt.redirectUrl,
      attempt.kind,
    ],
  );
}

async function decideStart(client, user, bookingId, { kind, seen }, config, prepared) {
  // Calendar writers take this settings row before the booking. Starts only
  // read the calendar, so different bookings can share the settings row lock.
  await client.query('SELECT id FROM gradstudio.settings WHERE id = 1 FOR SHARE');
  const {
    rows: [locked],
  } = await client.query(
    `SELECT number, schedule_version AS "scheduleVersion",
            EXISTS (SELECT 1 FROM gradstudio.payment_results r JOIN gradstudio.payments p ON p.id = r.payment_id
                     WHERE p.booking_id = bookings.id AND r.result = 'warning'
                       AND r.settlement_id IS NULL) AS "hasWarning"
       FROM gradstudio.bookings WHERE id = $1 AND customer_id = $2 FOR UPDATE`,
    [bookingId, user.id],
  );
  if (!locked) throw bookingMissing(bookingId);
  const booking = { ...(await findBookingWithPayments(client, bookingId, user)), ...locked };
  const {
    rows: [open],
  } = await client.query(
    `SELECT id, schedule_version AS "scheduleVersion", redirect_url AS "redirectUrl"
       FROM gradstudio.payments WHERE booking_id = $1 AND kind = $2 AND status = 'Chờ thanh toán'`,
    [bookingId, kind],
  );
  checkStartState(booking, kind, open);
  checkSeenSchedule(booking, seen);
  if (kind === 'remainder') {
    const missing = await missingRemainderPrerequisite(client, bookingId);
    if (missing) conflict('INVALID_STATE', REMAINDER_PREREQUISITE_MESSAGES[missing]);
  } else if (await depositSlotClashes(client, bookingId)) {
    conflict('SCHEDULE_CLASH', 'Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.');
  }
  const gateway = gatewaySettings(config);
  if (open) {
    const payment = booking.payments.find(({ id }) => id === open.id);
    if (!open.redirectUrl) throw new Error('The open attempt has no saved gateway address.');
    return { reply: { status: 200, payment, redirectUrl: open.redirectUrl } };
  }

  const number = await nextAttemptNumber(client, bookingId);
  const draft = {
    id: 'pay-' + booking.number + '-' + number,
    number,
    kind,
    amount: kind === 'deposit' ? booking.deposit : booking.remainder,
    scheduleVersion: booking.scheduleVersion,
  };
  if (
    prepared?.id !== draft.id ||
    prepared.amount !== draft.amount ||
    prepared.scheduleVersion !== draft.scheduleVersion ||
    prepared.expiresAt <= Date.now()
  ) {
    return { draft, gateway };
  }
  await insertAttempt(client, booking, prepared);
  const saved = await findBookingWithPayments(client, bookingId, user);
  const payment = saved.payments.find(({ id }) => id === prepared.id);
  return { reply: { status: 201, payment, redirectUrl: prepared.redirectUrl } };
}

export function createStartPayment({ pool, vnpay }) {
  return async (req, res) => {
    const start = readStart(req.body);

    let prepared;
    for (let round = 0; round < 3; round += 1) {
      const decision = await withTransaction(pool, (client) =>
        decideStart(client, req.user, req.paymentBookingId, start, vnpay, prepared),
      );
      if (decision.reply) {
        const { status, payment, redirectUrl } = decision.reply;
        return res.status(status).json({ payment, redirectUrl });
      }
      // Signing happens outside the transaction. Before writing we recheck
      // ownership, availability, the booking version and the attempt number.
      prepared = prepareAttempt(decision.draft, decision.gateway);
    }
    throw new Error('The payment could not be prepared against a stable booking.');
  };
}

export function createReadPayment({ pool }) {
  return async (req, res) => {
    const id = pathId(req);
    const stored = isText(id) && (await findPaymentBooking(pool, id, req.user));
    if (!stored) throw paymentMissing(id);
    return res.json(stored);
  };
}
