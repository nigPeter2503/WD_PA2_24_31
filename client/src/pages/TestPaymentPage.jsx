import { Link, useParams } from 'react-router-dom';
import CompletePaymentForm from '../components/CompletePaymentForm.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PaymentSummary from '../components/PaymentSummary.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/customer-bookings.css';

function TestPaymentPage() {
  const { paymentId } = useParams();
  const path = `/api/payments/${encodeURIComponent(paymentId)}`;
  const { data, isLoading, error, retry } = useApiData(path);
  usePageTitle('Thanh toán thử nghiệm');

  let content;
  if (isLoading) {
    content = <LoadingState message='Đang tải giao dịch…' />;
  } else if (error) {
    content = <ErrorState error={error} onRetry={retry} />;
  } else {
    const { payment, booking } = data;
    content = (
      <section className='card customer-booking-stack' aria-labelledby='test-payment-details-title'>
        <h2 id='test-payment-details-title'>Thông tin giao dịch</h2>
        <PaymentSummary payment={payment} booking={booking} />
        {payment.status === 'Chờ thanh toán' ? (
          <CompletePaymentForm paymentId={payment.id} onRefresh={retry} />
        ) : (
          <div><Link className='button button-primary' to={`/payments/${encodeURIComponent(payment.id)}`}>Xem kết quả</Link></div>
        )}
        <div><Link className='nav-link' to={`/customer/bookings/${encodeURIComponent(booking.id)}`}>Về booking {booking.id}</Link></div>
      </section>
    );
  }

  return (
    <div className='page'>
      <header className='customer-booking-stack'>
        <h1>Thanh toán thử nghiệm</h1>
        <p className='page-lead'>Cổng thử nghiệm. Giao dịch ở đây không trừ tiền thật.</p>
      </header>
      {content}
      <div><Link className='nav-link' to='/customer/bookings'>Về Lịch chụp của tôi</Link></div>
    </div>
  );
}

export default TestPaymentPage;
