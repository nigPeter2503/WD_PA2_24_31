import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { actors, assertBody, assertError, assertStart, depositBooking, scenario } from './c6a-fixtures.js';

export {
  actors,
  ageAttempt,
  assertBody,
  assertError,
  assertStart,
  changedTables,
  createStoryBooking,
  errors,
  readState,
  scenario,
} from './c6a-fixtures.js';

export const successMessage = 'Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.';
export const reviewMessage =
  'Đã nhận tiền nhưng cần kiểm tra lại các giao dịch của booking. Studio sẽ đối soát và liên hệ với bạn.';
export const extraReceiptMessage =
  'Đã nhận thêm một khoản tiền cho phần đã thanh toán. Studio sẽ đối soát và liên hệ với bạn.';
export const warningMessage = 'Kết quả thanh toán đang chờ studio đối soát. Vui lòng không thanh toán lại.';
export const slotTakenMessage = 'Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.';

export const notVerified = {
  code: 'PAYMENT_NOT_VERIFIED',
  message: 'Không xác minh được kết quả thanh toán.',
  fields: { gatewayResult: 'Kết quả không có chữ ký hợp lệ hoặc không khớp với giao dịch.' },
};

export const hiddenPayment = {
  code: 'NOT_FOUND',
  message: 'Không tìm thấy giao dịch này trong tài khoản của bạn.',
};

export const pending = {
  code: 'PAYMENT_PENDING',
  message:
    'Cổng thanh toán chưa trả kết quả cuối cùng cho giao dịch này. Vui lòng không thanh toán lại, studio sẽ đối soát.',
};

export const contradiction = { code: 'INVALID_STATE', message: 'Giao dịch này đã kết thúc.' };

export const resultField = {
  missing: 'Thiếu kết quả từ cổng thanh toán.',
  type: 'Giá trị không đúng kiểu dữ liệu.',
  long: 'Kết quả từ cổng thanh toán quá dài.',
  format: 'Kết quả từ cổng thanh toán không đúng định dạng.',
};

export function validation(message) {
  return {
    code: 'VALIDATION_ERROR',
    message: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
    fields: { gatewayResult: message },
  };
}

export function sendBody(api, body, actor = actors.linh) {
  return api.request('post', '/api/payments/confirm', actor).send(body);
}

export function confirm(api, text, actor = actors.linh) {
  return sendBody(api, { gatewayResult: text }, actor);
}

// Provider-shaped fixtures signed only with this scenario's synthetic key.
// The returned values are authored here independently of any server result parser.
export function result(studio, started, overrides = {}, key = studio.config.vnpay.hashSecret) {
  const fields = {
    vnp_Amount: String(started.payment.amount * 100),
    vnp_TmnCode: studio.config.vnpay.tmnCode,
    vnp_TxnRef: started.reference,
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
    vnp_TransactionNo: '410001',
    vnp_OrderInfo: 'GradStudio payment ' + started.payment.id,
    vnp_BankCode: 'NCB',
    ...overrides,
  };
  const query = new URLSearchParams(Object.entries(fields).filter(([, value]) => value !== undefined));
  query.sort();
  query.set('vnp_SecureHash', createHmac('sha512', key).update(query.toString()).digest('hex'));
  return query.toString();
}

export function otherKey() {
  return randomBytes(32).toString('hex');
}

export function withoutSignature(text) {
  const query = new URLSearchParams(text);
  query.delete('vnp_SecureHash');
  return query.toString();
}

export function expectedSettlement(started, outcome, options = {}) {
  const { expiresAt = started.payment.expiresAt, needsReview = outcome === 'review', message } = options;
  const applied = outcome === 'applied';
  const failed = outcome === 'failed';
  const warning = outcome === 'warning';
  const previousOutcome = options.previousOutcome ?? 'waiting';
  const body = {
    payment: {
      ...started.payment,
      status:
        applied || outcome === 'review'
          ? 'Thành công'
          : failed || (warning && previousOutcome === 'failed')
            ? 'Thất bại'
            : 'Chờ thanh toán',
      outcome: warning ? previousOutcome : outcome,
      expiresAt,
      needsReview: warning || needsReview,
      canRetry: failed && !needsReview,
      message:
        message ??
        (applied
          ? successMessage
          : failed
            ? 'Thanh toán chưa thành công, bạn có thể thử lại.'
            : warning
              ? warningMessage
              : reviewMessage),
    },
    booking: {
      ...depositBooking,
      id: started.payment.bookingId,
      ...(applied || options.isAlreadyPaid ? { status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%' } : {}),
    },
  };
  return body;
}

export function assertSettlement(response, started, outcome, options) {
  assert.equal(response.status, 200, 'Authorized E18 signed deposit result status');
  const expected = expectedSettlement(started, outcome, options);
  assertBody(response, 200, expected, 'E18 ' + outcome);
  return expected;
}

export async function settleSeeded(studio) {
  const started = assertStart(await studio.api.start());
  const text = result(studio, started);
  const expected = assertSettlement(await confirm(studio.api, text), started, 'applied');
  return { started, text, expected };
}

export async function effects(studio, bookingId) {
  const {
    rows: [state],
  } = await studio.pool.query(
    `SELECT
       (SELECT count(*)::integer FROM gradstudio.payments p WHERE p.booking_id = $1) AS attempts,
       (SELECT count(*)::integer FROM gradstudio.payment_results r
        JOIN gradstudio.payments p ON p.id = r.payment_id WHERE p.booking_id = $1 AND r.result = 'failure') AS failures,
       (SELECT count(*)::integer FROM gradstudio.payment_receipts r
        JOIN gradstudio.payments p ON p.id = r.payment_id WHERE p.booking_id = $1) AS receipts,
       (SELECT count(*)::integer FROM gradstudio.payment_applications a WHERE a.booking_id = $1) AS applications,
       (SELECT coalesce(json_agg(json_build_object(
         'id', j.id, 'kind', j.kind, 'date', to_char(j.work_date, 'YYYY-MM-DD'),
         'staffId', j.staff_id, 'roomId', j.room_id, 'place', j.place, 'status', j.status,
         'from', to_char(j.starts_at, 'HH24:MI'), 'to', to_char(j.ends_at, 'HH24:MI')
       ) ORDER BY j.starts_at), '[]'::json) FROM gradstudio.jobs j WHERE j.booking_id = $1) AS jobs,
       (SELECT coalesce(json_agg(json_build_object(
         'id', r.id, 'state', r.state, 'stopped', r.stopped, 'hours', r.hours_before,
         'sendAt', to_char(r.send_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"'),
         'text', r.text, 'channels', r.channels
       ) ORDER BY r.id), '[]'::json) FROM gradstudio.reminders r WHERE r.booking_id = $1) AS reminders`,
    [bookingId],
  );
  return state;
}

export async function assertReviewHold(studio, started, expected, actor = actors.linh) {
  await studio.withApp(async (api) => {
    const bookingId = started.payment.bookingId;
    assertBody(
      await api.read(started.payment.id, actor),
      200,
      expected,
      'E17 reads persisted review after app recreation',
    );
    const read = await api.request('get', '/api/bookings/' + bookingId, actor);
    assert.equal(read.status, 200, 'Booking read during review');
    assert.ok(
      read.body.payments.length > 0 && read.body.payments.every(({ canRetry }) => canRetry === false),
      'No installment can retry while review is pending',
    );
    assertError(await api.start(bookingId, actor), 409, {
      code: 'PAYMENT_IN_REVIEW',
      message: 'Booking ' + bookingId + ' có khoản thanh toán đang chờ studio đối soát.',
    });
  });
}

// Adds an existing studio job after E16, without changing the booking or
// invoking the blocked booking-move endpoint. The caller cleans it up.
export async function occupySeededStaff(studio, { roomOnly = false } = {}) {
  await studio.pool.query(
    `INSERT INTO gradstudio.jobs
       (id, staff_id, kind, title, work_date, starts_at, ends_at, room_id, place, status)
     VALUES ($1, $2, 'shoot', 'Test-only occupied slot', '2026-10-30', '10:00', '11:00', $3, $4, 'Chưa bắt đầu')`,
    [
      'c6b-test-external-job',
      roomOnly ? 'u-ha' : 'u-tuan',
      roomOnly ? 'room-b' : 'room-a',
      roomOnly ? 'Phòng B' : 'Phòng A',
    ],
  );
}

export async function releaseSeededStaff(studio) {
  const { rowCount } = await studio.pool.query('DELETE FROM gradstudio.jobs WHERE id = $1 AND booking_id IS NULL', [
    'c6b-test-external-job',
  ]);
  assert.equal(rowCount, 1, 'Remove only the test-owned external job');
}

export async function alignSecondPendingBooking(studio) {
  // A persisted pair of pending, independently owned bookings can share an
  // agreed slot. Only confirmation may allocate it.
  await studio.pool.query(
    `UPDATE gradstudio.bookings SET shoot_date = '2026-10-30' WHERE id = $1 AND status = 'Chờ cọc 30%'`,
    ['GS-1023'],
  );
  await studio.pool.query(
    `UPDATE gradstudio.booking_milestones
        SET staff_id = 'u-tuan', room_id = 'room-b', place = 'Phòng B'
      WHERE booking_id = $1 AND kind = 'shoot'`,
    ['GS-1023'],
  );
}
