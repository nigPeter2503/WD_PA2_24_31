import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatDate, formatMoment, statusClass } from '../utils/format.js';
import '../styles/customer-bookings.css';

// A reminder keeps the text that was sent, also when its booking is moved or cancelled later.
function describeChange(reminder, booking) {
  if (booking?.status === 'Đã hủy') {
    return `Booking ${booking.id} đã hủy, bạn không cần đến theo lời nhắc này.`;
  }
  if (!booking || booking.milestones.length === 0) {
    return null;
  }
  const isCurrent =
    reminder.text.includes(`ngày ${formatDate(booking.date)}`) &&
    booking.milestones.every(({ from, to }) => reminder.text.includes(`${from}–${to}`));
  return isCurrent
    ? null
    : `Lịch đã đổi sau lời nhắc này. Giờ hiện tại: ${booking.milestones[0].from} ngày ${formatDate(booking.date)}.`;
}

function CustomerBookingsPage() {
  usePageTitle('Lịch chụp của tôi');
  const bookings = useApiData('/api/bookings');
  const reminders = useApiData('/api/reminders');
  const [hasRetried, setHasRetried] = useState(false);
  const titleRef = useRef(null);

  const isLoading = bookings.isLoading || reminders.isLoading;
  const hasError = Boolean(bookings.error || reminders.error);
  const hasRecovered = hasRetried && !isLoading && !hasError;

  // The Retry button leaves the screen after a recovery. Its keyboard focus goes to the title.
  useEffect(() => {
    if (hasRecovered && document.activeElement === document.body) {
      titleRef.current.focus();
    }
  }, [hasRecovered]);

  // One Thử lại loads both lists again, also the one that did not fail.
  const handleRetry = () => {
    if (isLoading) {
      return;
    }
    setHasRetried(true);
    bookings.retry();
    reminders.retry();
  };

  let bookingList;
  if (bookings.isLoading) {
    bookingList = <LoadingState message='Đang tải lịch chụp…' />;
  } else if (bookings.error) {
    bookingList = <p className='data-state data-state-error'>Chưa tải được danh sách booking.</p>;
  } else if (bookings.data.length === 0) {
    bookingList = <EmptyState message='Bạn chưa có booking nào.' />;
  } else {
    bookingList = (
      <ul className='customer-booking-list'>
        {bookings.data.map((booking) => (
          <li className='card customer-booking-stack' key={booking.id}>
            <h3>{booking.packageName}</h3>
            <p>
              {booking.shootType} · <time dateTime={booking.date}>{formatDate(booking.date)}</time>
            </p>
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
    reminderList = <p className='data-state data-state-error'>Chưa tải được nhắc lịch.</p>;
  } else if (reminders.data.length === 0) {
    reminderList = <EmptyState message='Bạn chưa có nhắc lịch nào.' />;
  } else {
    reminderList = (
      <ul className='customer-booking-list'>
        {reminders.data
          .map((reminder) => ({
            ...reminder,
            change: describeChange(
              reminder,
              bookings.data?.find(({ id }) => id === reminder.bookingId),
            ),
          }))
          .map((reminder) => (
            <li className='card customer-booking-stack' key={reminder.id}>
              <h3>Booking {reminder.bookingId}</h3>
              <p>{reminder.text}</p>
              {reminder.change && (
                <p>
                  <strong>{reminder.change}</strong>
                </p>
              )}
              <dl className='customer-booking-facts'>
                <div>
                  <dt>Thời điểm gửi</dt>
                  <dd>
                    <time dateTime={reminder.sendAt}>{formatMoment(reminder.sendAt)}</time>
                  </dd>
                </div>
                <div>
                  <dt>Kênh gửi</dt>
                  <dd>
                    {reminder.channels.length ? (
                      reminder.channels.join(', ')
                    ) : (
                      <EmptyState message='Chưa có kênh gửi.' />
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Trạng thái e-mail</dt>
                  <dd>{reminder.emailStatus}</dd>
                </div>
              </dl>
            </li>
          ))}
      </ul>
    );
  }

  return (
    <div className='customer-booking-page'>
      <header className='customer-booking-stack'>
        <h1 ref={titleRef} tabIndex={-1}>
          Lịch chụp của tôi
        </h1>
        <div>
          <Link className='nav-link' to='/customer'>
            Về Tài khoản khách hàng
          </Link>
        </div>
      </header>
      {(hasError || (hasRetried && isLoading)) && (
        <div className='data-state data-state-error'>
          <div className='customer-booking-stack' role='alert'>
            {bookings.error && <p>Booking của tôi: {bookings.error.message}</p>}
            {reminders.error && <p>Nhắc lịch: {reminders.error.message}</p>}
          </div>
          {/* aria-disabled, not disabled: the button keeps the keyboard focus while both lists load. */}
          <button
            aria-disabled={isLoading}
            className={`button ${isLoading ? 'button-disabled' : 'button-secondary'}`}
            onClick={handleRetry}
            type='button'
          >
            {isLoading ? 'Đang tải…' : 'Thử lại'}
          </button>
        </div>
      )}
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
