import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingState from '../components/LoadingState.jsx';
import PreviewUploadForm from '../components/PreviewUploadForm.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { previewUrl } from '../utils/photos.js';
import '../styles/customer-bookings.css';
import '../styles/management.css';

function StaffBookingPhotosPage() {
  const { id } = useParams();
  const title = `Ảnh xem trước · Booking ${id}`;
  usePageTitle(title);
  const endpoint = `/api/bookings/${encodeURIComponent(id)}/photos`;
  const gallery = useApiData(endpoint);

  let content;
  if (gallery.isLoading) {
    content = <LoadingState message='Đang tải ảnh xem trước…' />;
  } else if (gallery.error) {
    content = <ErrorState error={gallery.error} onRetry={gallery.retry} />;
  } else {
    const { photos } = gallery.data;
    content = (
      <div className='management-columns'>
        <section aria-labelledby='staff-gallery-title' className='card management-stack'>
          <h2 id='staff-gallery-title'>Ảnh đã tải lên</h2>
          {photos.length === 0 ? (
            <EmptyState message='Booking này chưa có ảnh xem trước.' />
          ) : (
            <ul className='customer-gallery-grid'>
              {photos.map((photo) => (
                <li className='customer-gallery-item' key={photo.id}>
                  <img alt={`Ảnh xem trước ${photo.fileName}`} loading='lazy' src={previewUrl(photo.url)} />
                  <p>{photo.fileName}{photo.selected && ' · Đã chọn'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <PreviewUploadForm endpoint={endpoint} key={id} onSaved={gallery.setData} />
      </div>
    );
  }

  return (
    <div className='management-page'>
      <header className='management-stack'>
        <h1>{title}</h1>
        <div><Link className='nav-link' to='/staff'>Về Công việc của tôi</Link></div>
      </header>
      {content}
    </div>
  );
}

export default StaffBookingPhotosPage;
