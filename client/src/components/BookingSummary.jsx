import { describeMilestone, formatDate, formatMoney, statusClass } from '../utils/format.js';
import EmptyState from './EmptyState.jsx';

// A booking as the API returns it (docs/api/05-bookings.md): id, status, payment status,
// package, date, milestones, extras, price, 30% deposit and remainder.
function BookingSummary({ booking }) {
  return (
    <div className='booking-summary'>
      <p className='booking-summary-id'>
        Booking <strong>{booking.id}</strong>
        {' · '}
        <span className={`status-chip ${statusClass(booking.status)}`}>{booking.status}</span>
        {' · '}
        <span>{booking.paymentStatus}</span>
      </p>
      <dl className='booking-summary-details'>
        <div>
          <dt>Khách hàng</dt>
          <dd>{booking.customerName}</dd>
        </div>
        <div>
          <dt>Cuộc trò chuyện</dt>
          <dd>{booking.conversationId ?? 'Đặt tại studio'}</dd>
        </div>
        <div>
          <dt>Loại buổi chụp</dt>
          <dd>{booking.shootType}</dd>
        </div>
        <div>
          <dt>Gói</dt>
          <dd>
            {booking.packageName} · {booking.durationMinutes} phút · {booking.editedPhotos} ảnh chỉnh sửa
          </dd>
        </div>
        <div>
          <dt>Ngày chụp</dt>
          <dd>
            <time dateTime={booking.date}>{formatDate(booking.date)}</time>
          </dd>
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
              <EmptyState message='Booking này không có dịch vụ thêm.' />
            ) : (
              booking.extras.map((extra) => `${extra.name} (${formatMoney(extra.price)})`).join(', ')
            )}
          </dd>
        </div>
        <div>
          <dt>Tổng tiền</dt>
          <dd className='price'>{formatMoney(booking.price)}</dd>
        </div>
        <div>
          <dt>Cọc 30%</dt>
          <dd className='price'>{formatMoney(booking.deposit)}</dd>
        </div>
        <div>
          <dt>Còn lại</dt>
          <dd className='price'>{formatMoney(booking.remainder)}</dd>
        </div>
        {booking.note && (
          <div>
            <dt>Ghi chú</dt>
            <dd>{booking.note}</dd>
          </div>
        )}
      </dl>
      <p className='check-label'>Các mốc đã thống nhất</p>
      {booking.milestones.length === 0 ? (
        <EmptyState message='Booking này chưa có mốc thời gian.' />
      ) : (
        <ul className='check-list'>
          {booking.milestones.map((milestone) => (
            <li key={`${milestone.kind}-${milestone.from}`}>{describeMilestone(milestone)}.</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default BookingSummary;
