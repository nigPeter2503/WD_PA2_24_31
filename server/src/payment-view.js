// The payment object of docs/api/06-payments.md, worked out from what is stored at
// the moment an answer is made. It reads nothing and changes nothing.

const APPLIED_MESSAGES = {
  deposit: 'Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.',
  remainder: 'Thanh toán phần còn lại thành công.',
};

const SECOND_RECEIPT = 'Đã nhận thêm một khoản tiền cho phần đã thanh toán. Studio sẽ đối soát và liên hệ với bạn.';
const NEEDS_CHECK =
  'Đã nhận tiền nhưng cần kiểm tra lại các giao dịch của booking. Studio sẽ đối soát và liên hệ với bạn.';

// By the review_reason of a receipt that no Admin has settled.
const REVIEW_MESSAGES = {
  booking_cancelled: 'Đã nhận tiền nhưng booking đã hủy. Studio sẽ đối soát và liên hệ với bạn.',
  already_paid: SECOND_RECEIPT,
  needs_check: NEEDS_CHECK,
  schedule_changed:
    'Đã nhận tiền nhưng lịch chụp đã thay đổi sau khi bắt đầu thanh toán. Studio sẽ đối soát và liên hệ với bạn.',
  slot_taken: 'Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.',
  not_ready:
    'Đã nhận tiền nhưng buổi chụp chưa hoàn thành hoặc chưa có ảnh được chọn. Studio sẽ đối soát và liên hệ với bạn.',
};

// An open attempt without an expiry never had a gateway page to go back to, so
// it is not offered as one that can be continued.
function readOutcome({ status, isApplied, reviewReasons, expiresAt }, now) {
  if (status === 'Thất bại') {
    return 'failed';
  }
  if (status === 'Thành công') {
    // Money received is not the same as money applied to the booking. Without a
    // receipt that still waits, it was given back.
    if (isApplied) return 'applied';
    return reviewReasons.length > 0 ? 'review' : 'refunded';
  }
  return expiresAt !== null && now <= Date.parse(expiresAt) ? 'waiting' : 'unknown';
}

const WARNING_MESSAGE = 'Kết quả thanh toán đang chờ studio đối soát. Vui lòng không thanh toán lại.';

function needsReview({ outcome, reviewReasons, hasWarning }) {
  return (
    hasWarning || outcome === 'unknown' || outcome === 'review' || (outcome === 'applied' && reviewReasons.length > 0)
  );
}

// Whether the pay button of this kind may be pressed again. It is about the
// installment as it is now, so an old payment follows the newer ones.
function canRetry(kind, booking, payments) {
  const isPaid = payments.some((payment) => payment.kind === kind && payment.outcome === 'applied');
  const hasOldAttempt = payments.some(
    (payment) =>
      payment.kind === kind &&
      payment.status === 'Chờ thanh toán' &&
      payment.scheduleVersion !== booking.scheduleVersion,
  );
  return (
    booking.status !== 'Đã hủy' &&
    booking.status !== 'Hoàn thành' &&
    !isPaid &&
    !hasOldAttempt &&
    !payments.some(needsReview)
  );
}

// The order of the reasons is the contract's: cancelled, under review, moved.
function describeWaiting({ scheduleVersion, hasWarning }, booking, payments) {
  if (booking.status === 'Đã hủy') {
    return 'Booking đã hủy nên không thể tiếp tục giao dịch này. Nếu bạn đã thanh toán, vui lòng liên hệ studio.';
  }
  if (hasWarning) return WARNING_MESSAGE;
  if (payments.some(needsReview)) {
    return 'Booking đang có khoản thanh toán chờ studio đối soát. Vui lòng không tiếp tục giao dịch này.';
  }
  return scheduleVersion === booking.scheduleVersion
    ? null
    : 'Lịch chụp đã thay đổi nên không thể tiếp tục giao dịch này. Nếu bạn đã thanh toán, vui lòng liên hệ studio.';
}

function describe(payment, isRetryable, booking, payments) {
  switch (payment.outcome) {
    case 'waiting':
      return describeWaiting(payment, booking, payments);
    case 'unknown':
      if (payment.hasWarning) return WARNING_MESSAGE;
      return 'Chưa có kết quả từ cổng thanh toán. Vui lòng không thanh toán lại, studio sẽ đối soát.';
    case 'applied':
      return APPLIED_MESSAGES[payment.kind];
    case 'failed':
      if (payment.hasWarning) return WARNING_MESSAGE;
      return isRetryable
        ? 'Thanh toán chưa thành công, bạn có thể thử lại.'
        : 'Thanh toán chưa thành công. Hiện không thể bắt đầu thanh toán mới cho khoản này.';
    case 'refunded':
      return 'Studio đã hoàn lại khoản tiền này.' + (isRetryable ? ' Bạn có thể thanh toán lại.' : '');
    default:
      // The newest receipt says why its money waits.
      return REVIEW_MESSAGES[payment.reviewReasons.at(-1)] ?? NEEDS_CHECK;
  }
}

// Takes the booking's status and scheduleVersion and all its stored payments, in
// their order: whether one can be retried also depends on the others. now is the
// real clock in milliseconds, never APP_NOW. Only the listed fields leave here.
export function showPayments(booking, storedPayments, now) {
  const payments = storedPayments.map((payment) => ({ ...payment, outcome: readOutcome(payment, now) }));
  return payments.map((payment) => {
    const isRetryable = canRetry(payment.kind, booking, payments);
    return {
      id: payment.id,
      bookingId: payment.bookingId,
      kind: payment.kind,
      amount: payment.amount,
      status: payment.status,
      outcome: payment.outcome,
      needsReview: needsReview(payment),
      canRetry: isRetryable,
      expiresAt: payment.expiresAt,
      message: describe(payment, isRetryable, booking, payments),
    };
  });
}
