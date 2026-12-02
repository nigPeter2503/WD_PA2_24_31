import { Link, useParams } from 'react-router-dom';
import AdminBookingActions from '../components/AdminBookingActions.jsx';
import BookingSummary from '../components/BookingSummary.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/admin.css';
import '../styles/management.css';

function AdminBookingPage() {
  const { id } = useParams();
  const title = `Booking ${id}`;
  usePageTitle(title);
  const endpoint = `/api/bookings/${encodeURIComponent(id)}`;
  const booking = useApiData(endpoint);

  let content;
  if (booking.isLoading) {
    content = <LoadingState message='Đang tải chi tiết booking…' />;
  } else if (booking.error) {
    content = <ErrorState error={booking.error} onRetry={booking.retry} />;
  } else {
    content = (
      <div className='management-columns'>
        <section aria-labelledby='admin-booking-details-title' className='management-stack'>
          <h2 id='admin-booking-details-title'>Chi tiết lịch chụp</h2>
          <BookingSummary booking={booking.data} />
        </section>
        <AdminBookingActions booking={booking.data} endpoint={endpoint} key={id} onSaved={booking.setData} />
      </div>
    );
  }

  return (
    <div className='management-page'>
      <header className='management-stack'>
        <h1>{title}</h1>
        <div><Link className='nav-link' to='/admin/bookings'>Về danh sách booking</Link></div>
      </header>
      {content}
    </div>
  );
}

export default AdminBookingPage;
