import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LoadingState from '../components/LoadingState.jsx';
import PreviewUploadForm from '../components/PreviewUploadForm.jsx';
import ReadOnlyGallery from '../components/ReadOnlyGallery.jsx';
import useApiData from '../hooks/useApiData.js';
import usePageTitle from '../hooks/usePageTitle.js';
import '../styles/customer-bookings.css';
import '../styles/management.css';

function StaffBookingPhotosPage() {
  const { id } = useParams();
  const title = 'Ảnh xem trước · Booking ' + id;
  usePageTitle(title);
  const endpoint = '/api/bookings/' + encodeURIComponent(id) + '/photos';
  const gallery = useApiData(endpoint);
  const [previewError, setPreviewError] = useState(null);
  const error = gallery.error?.message || previewError;

  const handleRetry = () => {
    if (gallery.isLoading) return;
    setPreviewError(null);
    gallery.retry();
  };

  return (
    <div className='management-page'>
      <header className='management-stack'>
        <h1>{title}</h1>
        <div><Link className='nav-link' to='/staff'>Về Công việc của tôi</Link></div>
      </header>
      {error && (
        <div className='data-state data-state-error' role='alert'>
          <p>{error}</p>
          <button className='button button-secondary' onClick={handleRetry} type='button'>Thử lại</button>
        </div>
      )}
      {gallery.isLoading && <LoadingState message='Đang tải ảnh xem trước…' />}
      {gallery.data && (
        <div className='management-columns'>
          <section aria-labelledby='staff-gallery-title' className='card management-stack'>
            <h2 id='staff-gallery-title'>Ảnh đã tải lên</h2>
            <ReadOnlyGallery onPreviewFailure={setPreviewError} photos={gallery.data.photos} />
          </section>
          <PreviewUploadForm endpoint={endpoint} key={id} onSaved={gallery.setData} />
        </div>
      )}
    </div>
  );
}

export default StaffBookingPhotosPage;
