import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { formatDate, statusClass } from '../utils/format.js';
import '../styles/management.css';

function AdminBookingsPage() {
  usePageTitle('Quản lý booking');
  const bookings = useApiData('/api/bookings');

  let content;
  if (bookings.isLoading) {
    content = <LoadingState message='Đang tải danh sách booking…' />;
  } else if (bookings.error) {
    content = <ErrorState error={bookings.error} onRetry={bookings.retry} />;
  } else if (bookings.data.length === 0) {
    content = <EmptyState message='Chưa có booking nào.' />;
  } else {
    content = (
      <ul className='management-list management-grid'>
        {bookings.data.map(({ id, customerName, date, status, paymentStatus }) => (
          <li className='card management-stack' key={id}>
            <h2>{id}</h2>
            <dl className='management-facts'>
              <div><dt>Khách hàng</dt><dd>{customerName}</dd></div>
              <div><dt>Ngày chụp</dt><dd><time dateTime={date}>{formatDate(date)}</time></dd></div>
              <div><dt>Trạng thái booking</dt><dd><span className={`status-chip ${statusClass(status)}`}>{status}</span></dd></div>
              <div><dt>Thanh toán</dt><dd>{paymentStatus}</dd></div>
            </dl>
            <div>
              <Link className='button button-secondary' to={`/admin/bookings/${encodeURIComponent(id)}`}>
                Xem booking {id}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className='management-page'>
      <header className='management-stack'>
        <h1>Quản lý booking</h1>
        <div><Link className='nav-link' to='/admin'>Về trang Admin</Link></div>
      </header>
      {content}
    </div>
  );
}

export default AdminBookingsPage;
