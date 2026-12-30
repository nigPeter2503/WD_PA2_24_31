import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdminBookingActions from '../components/AdminBookingActions.jsx';
import BookingPayments from '../components/BookingPayments.jsx';
import BookingSummary from '../components/BookingSummary.jsx';
import LoadingState from '../components/LoadingState.jsx';
import OutdatedNotice from '../components/OutdatedNotice.jsx';
import ReadOnlyGallery from '../components/ReadOnlyGallery.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/admin.css';
import '../styles/customer-bookings.css';
import '../styles/management.css';

function AdminBookingPage() {
  const { id } = useParams();
  const title = 'Booking ' + id;
  usePageTitle(title);
  const endpoint = '/api/bookings/' + encodeURIComponent(id);
  const booking = useApiData(endpoint, { keepData: true });
  const gallery = useApiData(endpoint + '/photos');
  const [previewError, setPreviewError] = useState(null);
  const [settledNotice, setSettledNotice] = useState('');
  const [refusal, setRefusal] = useState(null);
  const error = booking.error?.message || gallery.error?.message || previewError;
  const isLoading = booking.isLoading || gallery.isLoading;

  const handleOutdated = (error) => {
    setRefusal(error);
    setSettledNotice('');
    booking.retry();
  };

  const handleRetry = () => {
    if (isLoading) return;
    setRefusal(null);
    setPreviewError(null);
    booking.retry();
    gallery.retry();
  };

  const handleBookingSaved = (saved) => {
    setRefusal(null);
    setSettledNotice('');
    booking.setData((previous) => ({ ...saved, payments: previous.payments }));
    booking.retry();
  };

  // Applying money changes the booking, its jobs and its reminder, so it is read again.
  const handleSettled = ({ payment }) => {
    setRefusal(null);
    setSettledNotice(`Đã ghi nhận đối soát giao dịch ${payment.id}.`);
    booking.retry();
  };

  return (
    <div className='management-page'>
      <header className='management-stack'>
        <h1>{title}</h1>
        <div>
          <Link className='nav-link' to='/admin/bookings'>
            Về danh sách booking
          </Link>
        </div>
      </header>
      {error && (
        <div className='data-state data-state-error' role='alert'>
          <p>{error}</p>
          <button className='button button-secondary' disabled={isLoading} onClick={handleRetry} type='button'>
            Thử lại
          </button>
        </div>
      )}
      <OutdatedNotice refusal={refusal} />
      {booking.isLoading && <LoadingState message='Đang tải chi tiết booking…' />}
      {booking.data && (
        <>
          <div className='management-columns'>
            <section aria-labelledby='admin-booking-details-title' className='management-stack'>
              <h2 id='admin-booking-details-title'>Chi tiết lịch chụp</h2>
              <BookingSummary booking={booking.data} />
            </section>
            <AdminBookingActions
              booking={booking.data}
              endpoint={endpoint}
              key={id}
              onOutdated={handleOutdated}
              onSaved={handleBookingSaved}
            />
          </div>
          {settledNotice && (
            <p className='management-success' role='status'>
              {settledNotice}
            </p>
          )}
          {Array.isArray(booking.data.payments) && (
            <BookingPayments booking={booking.data} onOutdated={handleOutdated} onSettled={handleSettled} />
          )}
          <section aria-labelledby='admin-preview-title' className='card customer-booking-stack'>
            <h2 id='admin-preview-title'>Ảnh xem trước</h2>
            {gallery.isLoading && <LoadingState message='Đang tải ảnh xem trước…' />}
            {gallery.data && <ReadOnlyGallery onPreviewFailure={setPreviewError} photos={gallery.data.photos} />}
          </section>
        </>
      )}
    </div>
  );
}

export default AdminBookingPage;
