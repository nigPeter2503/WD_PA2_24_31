import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BookingPayments from '../components/BookingPayments.jsx';
import BookingPhotoSelection from '../components/BookingPhotoSelection.jsx';
import CustomerBookingSchedule from '../components/CustomerBookingSchedule.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { getPaymentOffer } from '../utils/payment.js';
import FinalPhotosPanel from '../components/FinalPhotosPanel.jsx';
import LoadingState from '../components/LoadingState.jsx';
import OutdatedNotice from '../components/OutdatedNotice.jsx';
import StartPaymentForm from '../components/StartPaymentForm.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatMoney, statusClass } from '../utils/format.js';
import '../styles/customer-bookings.css';

function CustomerBookingPage() {
  const { id } = useParams();
  const bookingPath = `/api/bookings/${encodeURIComponent(id)}`;
  const bookingRead = useApiData(bookingPath, { keepData: true });
  const gallery = useApiData(`${bookingPath}/photos`, { keepData: true });
  const booking = bookingRead.data;
  const [previewError, setPreviewError] = useState(null);
  const [previewReloadKey, setPreviewReloadKey] = useState(0);
  const [refusal, setRefusal] = useState(null);
  const error = bookingRead.error?.message || gallery.error?.message || previewError;
  const isLoading = bookingRead.isLoading || gallery.isLoading;
  usePageTitle(`Booking ${id}`);

  // A payment is offered only from a booking that has just been read.
  let paymentCheck = null;
  if (bookingRead.isLoading) {
    paymentCheck = 'Đang kiểm tra trạng thái thanh toán…';
  } else if (bookingRead.error) {
    paymentCheck = 'Chưa kiểm tra được trạng thái thanh toán. Vui lòng bấm Thử lại.';
  }

  // Photos that are ticked but not saved stay, because both reads keep their data.
  const handleOutdated = (error) => {
    setRefusal(error);
    bookingRead.retry();
    gallery.retry();
  };

  const handleRetry = () => {
    if (isLoading) return;
    setRefusal(null);
    setPreviewError(null);
    setPreviewReloadKey((key) => key + 1);
    bookingRead.retry();
    gallery.retry();
  };

  const handleSelectionSaved = (saved) => {
    setRefusal(null);
    gallery.setData(saved);
    bookingRead.retry();
  };

  const handleReceived = (saved) => {
    setRefusal(null);
    bookingRead.setData((previous) => ({ ...saved, payments: previous.payments }));
    bookingRead.retry();
  };

  let content;
  if (!booking && bookingRead.isLoading) {
    content = <LoadingState message='Đang tải thông tin booking…' />;
  } else if (booking) {
    const needsDeposit = booking.status === 'Chờ cọc 30%' && booking.paymentStatus === 'Chưa thanh toán';
    const deposit = getPaymentOffer(booking, 'deposit');
    const isCancelled = booking.status === 'Đã hủy';
    const isInReview = booking.payments?.some((payment) => payment.needsReview);
    let galleryContent;
    if (!gallery.data) {
      galleryContent = gallery.isLoading ? (
        <LoadingState message='Đang tải ảnh xem trước…' />
      ) : (
        <p className='data-state-error'>Chưa tải được danh sách ảnh xem trước.</p>
      );
    } else {
      galleryContent = (
        <BookingPhotoSelection
          booking={booking}
          gallery={gallery.data}
          key={id}
          onOutdated={handleOutdated}
          onPreviewFailure={setPreviewError}
          onRefresh={handleRetry}
          onSaved={handleSelectionSaved}
          paymentCheck={paymentCheck}
          previewReloadKey={previewReloadKey}
        />
      );
    }

    content = (
      <>
        {(isCancelled || isInReview) && (
          <section className='card customer-booking-stack' aria-labelledby='customer-booking-next-title'>
            <h2 id='customer-booking-next-title'>{isCancelled ? 'Booking đã hủy' : 'Giao dịch đang chờ đối soát'}</h2>
            <p>
              {isCancelled
                ? 'Studio không còn giữ lịch này. Nếu bạn đã thanh toán, hãy nhắn studio để thống nhất về khoản tiền đó. Bạn cũng có thể gửi yêu cầu đặt lịch mới trong trang chat.'
                : 'Studio đang kiểm tra khoản thanh toán của booking này. Hãy nhắn studio nếu bạn cần đổi giờ hoặc hỏi về giao dịch.'}
            </p>
            <div>
              <Link className='button button-primary' to='/customer/chat'>
                Chat với studio
              </Link>
            </div>
          </section>
        )}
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
              <div>
                <dt>Loại buổi chụp</dt>
                <dd>{booking.shootType}</dd>
              </div>
              <div>
                <dt>Thời lượng</dt>
                <dd>{booking.durationMinutes} phút</dd>
              </div>
              <div>
                <dt>Ảnh chỉnh sửa theo gói</dt>
                <dd>{booking.editedPhotos} ảnh</dd>
              </div>
              {booking.groupSize !== null && (
                <div>
                  <dt>Số người</dt>
                  <dd>{booking.groupSize}</dd>
                </div>
              )}
              <div>
                <dt>Dịch vụ thêm</dt>
                <dd>
                  {booking.extras.length === 0 ? (
                    <EmptyState message='Không có dịch vụ thêm.' />
                  ) : (
                    <ul className='customer-booking-list'>
                      {booking.extras.map((extra) => (
                        <li key={extra.id}>
                          {extra.name} · {formatMoney(extra.price)}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
              {booking.note && (
                <div>
                  <dt>Ghi chú của studio</dt>
                  <dd>{booking.note}</dd>
                </div>
              )}
            </dl>
            <dl className='customer-booking-facts customer-booking-amounts'>
              <div>
                <dt>Tổng giá</dt>
                <dd className='price'>{formatMoney(booking.price)}</dd>
              </div>
              <div>
                <dt>Cọc 30%</dt>
                <dd className='price'>{formatMoney(booking.deposit)}</dd>
              </div>
              <div>
                <dt>Còn lại 70%</dt>
                <dd className='price'>{formatMoney(booking.remainder)}</dd>
              </div>
            </dl>
            {needsDeposit &&
              (paymentCheck ? (
                <p role='status'>{paymentCheck}</p>
              ) : deposit.message ? (
                <p>{deposit.message}</p>
              ) : (
                <>
                  <p id='customer-booking-deposit-note'>
                    Studio chỉ giữ lịch sau khi bạn thanh toán cọc 30% thành công.
                  </p>
                  <StartPaymentForm
                    booking={booking}
                    describedBy='customer-booking-deposit-note'
                    kind='deposit'
                    onOutdated={handleOutdated}
                  />
                </>
              ))}
          </section>
          <CustomerBookingSchedule date={booking.date} milestones={booking.milestones} />
        </div>
        <section className='card customer-booking-stack' aria-labelledby='customer-gallery-title'>
          <h2 id='customer-gallery-title'>Ảnh xem trước</h2>
          {galleryContent}
        </section>
        {Array.isArray(booking.payments) && <BookingPayments booking={booking} canOpenPayment />}
        <FinalPhotosPanel
          booking={booking}
          onOutdated={handleOutdated}
          onReceived={handleReceived}
          onRefresh={handleRetry}
        />
      </>
    );
  }

  return (
    <div className='customer-booking-page'>
      <header className='customer-booking-stack'>
        <h1>Booking {id}</h1>
        <div>
          <Link className='nav-link' to='/customer/bookings'>
            Về Lịch chụp của tôi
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
      {content}
    </div>
  );
}

export default CustomerBookingPage;
