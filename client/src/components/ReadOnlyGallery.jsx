import EmptyState from './EmptyState.jsx';
import PrivatePreview from './PrivatePreview.jsx';

function ReadOnlyGallery({ photos, onPreviewFailure, reloadKey }) {
  if (photos.length === 0) return <EmptyState message='Booking này chưa có ảnh xem trước.' />;
  return (
    <ul className='customer-gallery-grid'>
      {photos.map((photo) => (
        <li className='customer-gallery-item' key={photo.id}>
          <PrivatePreview onFailure={onPreviewFailure} photo={photo} reloadKey={reloadKey} />
          <p>
            {photo.fileName}
            {photo.selected && ' · Đã chọn'}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default ReadOnlyGallery;
