import { formatMoney, formatMoment, statusClass } from '../utils/format.js';
import { paymentKindLabels } from '../utils/payment.js';

function PaymentSummary({ payment, booking }) {
  // The message of an applied deposit says that the slot is held. After a cancellation it is not.
  const isReleased = booking.status === 'Đã hủy' && payment.outcome === 'applied';

  return (
    <>
      <p className='customer-booking-status'>
        <strong>{paymentKindLabels[payment.kind]}</strong>
        <span className={`status-chip ${statusClass(payment.status)}`}>{payment.status}</span>
      </p>
      <dl className='customer-booking-facts'>
        <div>
          <dt>Mã giao dịch</dt>
          <dd>{payment.id}</dd>
        </div>
        <div>
          <dt>Số tiền</dt>
          <dd className='price'>{formatMoney(payment.amount)}</dd>
        </div>
        <div>
          <dt>Booking</dt>
          <dd>{booking.id}</dd>
        </div>
        <div>
          <dt>Trạng thái booking</dt>
          <dd>{booking.status}</dd>
        </div>
        <div>
          <dt>Trạng thái thanh toán</dt>
          <dd>{booking.paymentStatus}</dd>
        </div>
      </dl>
      {payment.needsReview && <p role='status'>Đang chờ studio đối soát giao dịch.</p>}
      {payment.expiresAt && payment.outcome === 'waiting' && (
        <p>
          Hạn tiếp tục giao dịch: <time dateTime={payment.expiresAt}>{formatMoment(payment.expiresAt)}</time>
        </p>
      )}
      {isReleased ? (
        <p>Studio đã nhận khoản tiền này. Booking đã hủy nên lịch không còn được giữ.</p>
      ) : (
        payment.message && <p>{payment.message}</p>
      )}
    </>
  );
}

export default PaymentSummary;
