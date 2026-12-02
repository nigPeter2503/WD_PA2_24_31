import { Link, useParams } from 'react-router-dom';
import BookingPhotoSelection from '../components/BookingPhotoSelection.jsx';
import CustomerBookingSchedule from '../components/CustomerBookingSchedule.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import FinalPhotosPanel from '../components/FinalPhotosPanel.jsx';
import LoadingState from '../components/LoadingState.jsx';
import StartPaymentForm from '../components/StartPaymentForm.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatMoney, statusClass } from '../utils/format.js';
import '../styles/customer-bookings.css';

function CustomerBookingPage() {
  const { id } = useParams();
  const bookingPath = `/api/bookings/${encodeURIComponent(id)}`;
  const bookingRead = useApiData(bookingPath);
  const gallery = useApiData(`${bookingPath}/photos`);
  const booking = bookingRead.data;
  usePageTitle(`Booking ${id}`);

  let content;
  if (bookingRead.isLoading) {
    content = <LoadingState message='Đang tải thông tin booking…' />;
  } else if (bookingRead.error) {
    const handleRetry = () => {
      bookingRead.retry();
      if (gallery.error) {
        gallery.retry();
      }
    };
    content = <ErrorState error={bookingRead.error} onRetry={handleRetry} />;
  } else {
    const canPayDeposit = booking.status === 'Chờ cọc 30%' && booking.paymentStatus === 'Chưa thanh toán';
    let galleryContent;
    if (gallery.isLoading) {
      galleryContent = <LoadingState message='Đang tải ảnh xem trước…' />;
    } else if (gallery.error) {
      galleryContent = <ErrorState error={gallery.error} onRetry={gallery.retry} />;
    } else {
      galleryContent = (
        <BookingPhotoSelection booking={booking} gallery={gallery.data} onSaved={gallery.setData} onRefresh={gallery.retry} />
      );
    }

    content = (
      <>
        <div className='customer-booking-columns'>
          <section className='card customer-booking-stack' aria-labelledby='customer-booking-package-title'>
            <header className='customer-booking-stack'>
              <h2 id='customer-booking-package-title'>{booking.packageName}</h2>
              <p className='customer-booking-status' role='status'>
                <span className={`status-chip ${statusClass(booking.status)}`}>{booking.status}</span>
                <span>{booking.paymentStatus}</span>
              </p>
            </header>
            <dl className='customer-booking-facts'>
              <div><dt>Loại buổi chụp</dt><dd>{booking.shootType}</dd></div>
              <div><dt>Thời lượng</dt><dd>{booking.durationMinutes} phút</dd></div>
              <div><dt>Ảnh chỉnh sửa theo gói</dt><dd>{booking.editedPhotos} ảnh</dd></div>
              {booking.groupSize !== null && <div><dt>Số người</dt><dd>{booking.groupSize}</dd></div>}
              <div>
                <dt>Dịch vụ thêm</dt>
                <dd>
                  {booking.extras.length === 0 ? (
                    <EmptyState message='Không có dịch vụ thêm.' />
                  ) : (
                    <ul className='customer-booking-list'>
                      {booking.extras.map((extra) => <li key={extra.id}>{extra.name} · {formatMoney(extra.price)}</li>)}
                    </ul>
                  )}
                </dd>
              </div>
              {booking.note && <div><dt>Ghi chú của studio</dt><dd>{booking.note}</dd></div>}
            </dl>
            <dl className='customer-booking-facts customer-booking-amounts'>
              <div><dt>Tổng giá</dt><dd className='price'>{formatMoney(booking.price)}</dd></div>
              <div><dt>Cọc 30%</dt><dd className='price'>{formatMoney(booking.deposit)}</dd></div>
              <div><dt>Còn lại 70%</dt><dd className='price'>{formatMoney(booking.remainder)}</dd></div>
            </dl>
            {canPayDeposit && (
              <>
                <p id='customer-booking-deposit-note'>Studio chỉ giữ lịch sau khi bạn thanh toán cọc 30% thành công.</p>
                <StartPaymentForm bookingId={booking.id} describedBy='customer-booking-deposit-note' kind='deposit' />
              </>
            )}
          </section>
          <CustomerBookingSchedule date={booking.date} milestones={booking.milestones} />
        </div>
        <section className='card customer-booking-stack' aria-labelledby='customer-gallery-title'>
          <h2 id='customer-gallery-title'>Ảnh xem trước</h2>
          {galleryContent}
        </section>
        <FinalPhotosPanel booking={booking} onReceived={bookingRead.setData} onRefresh={bookingRead.retry} />
      </>
    );
  }

  return (
    <div className='customer-booking-page'>
      <header className='customer-booking-stack'>
        <h1>Booking {id}</h1>
        <div><Link className='nav-link' to='/customer/bookings'>Về Lịch chụp của tôi</Link></div>
      </header>
      {content}
    </div>
  );
}

export default CustomerBookingPage;
