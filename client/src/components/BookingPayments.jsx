import { Link } from 'react-router-dom';
import EmptyState from './EmptyState.jsx';
import PaymentSettlementForm from './PaymentSettlementForm.jsx';
import PaymentSummary from './PaymentSummary.jsx';

// onSettled is given on the Admin's screen only: it offers to settle what needs review.
function BookingPayments({ booking, canOpenPayment = false, onOutdated, onSettled }) {
  return (
    <section className='card customer-booking-stack' aria-label='Giao dịch thanh toán'>
      <h2>Giao dịch thanh toán</h2>
      {booking.payments.length === 0 ? (
        <EmptyState message='Chưa có giao dịch thanh toán.' />
      ) : (
        <ul className='customer-booking-list'>
          {booking.payments.map((payment) => (
            <li className='customer-booking-stack' key={payment.id}>
              <PaymentSummary booking={booking} payment={payment} />
              {onSettled && payment.needsReview && (
                <PaymentSettlementForm onOutdated={onOutdated} onSettled={onSettled} payment={payment} />
              )}
              {canOpenPayment && (
                <div>
                  <Link className='button button-secondary' to={'/payments/' + encodeURIComponent(payment.id)}>
                    Xem giao dịch {payment.id}
                  </Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default BookingPayments;
