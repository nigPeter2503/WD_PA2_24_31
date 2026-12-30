import { Link, useParams } from 'react-router-dom';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PaymentSummary from '../components/PaymentSummary.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/customer-bookings.css';

function PaymentResultPage() {
  const { paymentId } = useParams();
  const { data, isLoading, error, retry } = useApiData(`/api/payments/${encodeURIComponent(paymentId)}`);
  usePageTitle('Kết quả thanh toán');

  let content;
  if (isLoading) {
    content = <LoadingState message='Đang tải kết quả thanh toán…' />;
  } else if (error) {
    content = <ErrorState error={error} onRetry={retry} />;
  } else {
    const { payment, booking } = data;
    content = (
      <section className='card customer-booking-stack' aria-labelledby='payment-result-details-title'>
        <h2 id='payment-result-details-title'>Thông tin giao dịch</h2>
        <PaymentSummary payment={payment} booking={booking} />
        <div className='page-actions'>
          <Link className='button button-primary' to={`/customer/bookings/${encodeURIComponent(booking.id)}`}>
            Về booking {booking.id}
          </Link>
          {(payment.needsReview || booking.status === 'Đã hủy') && (
            <Link className='button button-secondary' to='/customer/chat'>
              Chat với studio
            </Link>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className='page'>
      <h1>Kết quả thanh toán</h1>
      {content}
      <div>
        <Link className='nav-link' to='/customer/bookings'>
          Về Lịch chụp của tôi
        </Link>
      </div>
    </div>
  );
}

export default PaymentResultPage;
