import { useId, useRef, useState } from 'react';
import useApiAction from '../hooks/useApiAction.js';
import { getPaymentOffer } from '../utils/payment.js';
import EmptyState from './EmptyState.jsx';
import StartPaymentForm from './StartPaymentForm.jsx';
import PrivatePreview from './PrivatePreview.jsx';
import ReadOnlyGallery from './ReadOnlyGallery.jsx';

function validateSelection(photoIds, { photos, limit }) {
  if (photoIds.length > limit) {
    return `Gói của bạn cho chọn tối đa ${limit} ảnh.`;
  }
  const unknownId = photoIds.find((id) => !photos.some((photo) => photo.id === id));
  if (unknownId !== undefined) {
    return `Ảnh ${unknownId} không thuộc booking này.`;
  }
  if (new Set(photoIds).size !== photoIds.length) {
    return 'Mỗi ảnh chỉ được chọn một lần.';
  }
  return '';
}

// paymentCheck, optional: why no payment can be offered yet, while the booking is not up to date.
function BookingPhotoSelection({
  booking,
  gallery,
  onSaved,
  onOutdated,
  onRefresh,
  onPreviewFailure,
  paymentCheck,
  previewReloadKey,
}) {
  const { send, isSending, error, clearError } = useApiAction({ onOutdated });
  const [draft, setDraft] = useState(null);
  const [clientError, setClientError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const firstPhoto = useRef(null);
  const groupId = useId();
  const { photos, limit, selectedCount } = gallery;
  const savedIds = photos.filter((photo) => photo.selected).map((photo) => photo.id);
  const photoIds = draft ?? savedIds;
  const canChoose = booking.status === 'Đã đặt lịch';
  const needsRemainder = canChoose && booking.paymentStatus === 'Đã cọc 30%';
  const remainder = getPaymentOffer(booking, 'remainder');
  const hasChanges = photoIds.length !== savedIds.length || photoIds.some((id) => !savedIds.includes(id));
  const fieldError = clientError || (error?.status === 400 ? error.fields.photoIds : '');
  const countId = `${groupId}-count`;
  const errorId = `${groupId}-error`;

  const handleChange = (event) => {
    const { value, checked } = event.target;
    const nextIds = checked ? [...photoIds, value] : photoIds.filter((id) => id !== value);
    const validationError = validateSelection(nextIds, gallery);
    clearError();
    setSavedMessage('');
    setClientError(validationError);
    if (!validationError) {
      setDraft(nextIds);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationError = validateSelection(photoIds, gallery);
    clearError();
    setSavedMessage('');
    setClientError(validationError);
    if (validationError) {
      firstPhoto.current?.focus();
      return;
    }
    send(
      `/api/bookings/${encodeURIComponent(booking.id)}/selection`,
      { method: 'PUT', body: { photoIds } },
      (nextGallery) => {
        onSaved(nextGallery);
        setDraft(null);
        setSavedMessage(`Đã lưu lựa chọn: ${nextGallery.selectedCount} ảnh.`);
      },
    );
  };

  if (photos.length === 0) {
    return (
      <div className='customer-booking-stack'>
        <EmptyState message='Booking này chưa có ảnh xem trước.' />
        {canChoose && (
          <div>
            <button className='button button-secondary' onClick={onRefresh} type='button'>
              Cập nhật ảnh xem trước
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {canChoose ? (
        <form className='customer-booking-stack' onSubmit={handleSubmit}>
          <div className='form-alert' role='alert'>
            {error?.message}
          </div>
          <fieldset className='customer-booking-stack customer-gallery-field'>
            <legend>Chọn ảnh để chỉnh sửa</legend>
            <p id={countId} role='status'>
              Đã chọn {draft ? photoIds.length : selectedCount}/{limit} ảnh
            </p>
            {fieldError && (
              <p className='field-error' id={errorId}>
                {fieldError}
              </p>
            )}
            <ul className='customer-gallery-grid'>
              {photos.map((photo, index) => {
                const inputId = `${groupId}-${photo.id}`;
                return (
                  <li className='customer-gallery-item' key={photo.id}>
                    <PrivatePreview onFailure={onPreviewFailure} photo={photo} reloadKey={previewReloadKey} />
                    <div className='customer-gallery-choice'>
                      <input
                        aria-describedby={fieldError ? `${countId} ${errorId}` : countId}
                        aria-invalid={fieldError ? true : undefined}
                        checked={photoIds.includes(photo.id)}
                        disabled={isSending}
                        id={inputId}
                        name='photoIds'
                        onChange={handleChange}
                        ref={index === 0 ? firstPhoto : null}
                        type='checkbox'
                        value={photo.id}
                      />
                      <label htmlFor={inputId}>{photo.fileName}</label>
                    </div>
                  </li>
                );
              })}
            </ul>
          </fieldset>
          <div className='customer-booking-action'>
            <button className='button button-secondary' disabled={isSending} type='submit'>
              {isSending ? 'Đang lưu lựa chọn…' : 'Lưu lựa chọn'}
            </button>
            {savedMessage && <p role='status'>{savedMessage}</p>}
          </div>
        </form>
      ) : (
        <>
          <p>
            Đã chọn {selectedCount}/{limit} ảnh
          </p>
          <ReadOnlyGallery onPreviewFailure={onPreviewFailure} photos={photos} reloadKey={previewReloadKey} />
        </>
      )}

      {needsRemainder &&
        (paymentCheck ? (
          <p role='status'>{paymentCheck}</p>
        ) : remainder.message ? (
          <p>{remainder.message}</p>
        ) : selectedCount > 0 && !hasChanges ? (
          <StartPaymentForm booking={booking} kind='remainder' onOutdated={onOutdated} />
        ) : (
          <p>Chọn và lưu ảnh trước khi thanh toán phần còn lại 70%.</p>
        ))}
    </>
  );
}

export default BookingPhotoSelection;
