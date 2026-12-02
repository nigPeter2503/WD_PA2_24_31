import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatDate, formatMoment, statusClass } from '../utils/format.js';
import '../styles/customer-bookings.css';

function CustomerBookingsPage() {
  usePageTitle('Lịch chụp của tôi');
  const bookings = useApiData('/api/bookings');
  const reminders = useApiData('/api/reminders');

  let bookingList;
  if (bookings.isLoading) {
    bookingList = <LoadingState message='Đang tải lịch chụp…' />;
  } else if (bookings.error) {
    bookingList = <ErrorState error={bookings.error} onRetry={bookings.retry} />;
  } else if (bookings.data.length === 0) {
    bookingList = <EmptyState message='Bạn chưa có booking nào.' />;
  } else {
    bookingList = (
      <ul className='customer-booking-list'>
        {bookings.data.map((booking) => (
          <li className='card customer-booking-stack' key={booking.id}>
            <h3>{booking.packageName}</h3>
            <p>{booking.shootType} · <time dateTime={booking.date}>{formatDate(booking.date)}</time></p>
            <p className='customer-booking-status'>
              <span className={`status-chip ${statusClass(booking.status)}`}>{booking.status}</span>
              <span>{booking.paymentStatus}</span>
            </p>
            <div>
              <Link className='button button-secondary' to={`/customer/bookings/${encodeURIComponent(booking.id)}`}>
                Xem booking {booking.id}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  let reminderList;
  if (reminders.isLoading) {
    reminderList = <LoadingState message='Đang tải nhắc lịch…' />;
  } else if (reminders.error) {
    reminderList = <ErrorState error={reminders.error} onRetry={reminders.retry} />;
  } else if (reminders.data.length === 0) {
    reminderList = <EmptyState message='Bạn chưa có nhắc lịch nào.' />;
  } else {
    reminderList = (
      <ul className='customer-booking-list'>
        {reminders.data.map((reminder) => (
          <li className='card customer-booking-stack' key={reminder.id}>
            <h3>Booking {reminder.bookingId}</h3>
            <p>{reminder.text}</p>
            <dl className='customer-booking-facts'>
              <div><dt>Thời điểm gửi</dt><dd><time dateTime={reminder.sendAt}>{formatMoment(reminder.sendAt)}</time></dd></div>
              <div>
                <dt>Kênh gửi</dt>
                <dd>{reminder.channels.length ? reminder.channels.join(', ') : <EmptyState message='Chưa có kênh gửi.' />}</dd>
              </div>
              <div><dt>Trạng thái e-mail</dt><dd>{reminder.emailStatus}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className='customer-booking-page'>
      <header className='customer-booking-stack'>
        <h1>Lịch chụp của tôi</h1>
        <div><Link className='nav-link' to='/customer'>Về Tài khoản khách hàng</Link></div>
      </header>
      <div className='customer-booking-columns'>
        <section className='customer-booking-stack' aria-labelledby='customer-bookings-title'>
          <h2 id='customer-bookings-title'>Booking của tôi</h2>
          {bookingList}
        </section>
        <section className='customer-booking-stack' aria-labelledby='customer-reminders-title'>
          <h2 id='customer-reminders-title'>Nhắc lịch</h2>
          {reminderList}
        </section>
      </div>
    </div>
  );
}

export default CustomerBookingsPage;
