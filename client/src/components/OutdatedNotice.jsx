import { useEffect, useRef } from 'react';

// Shows a refusal that said the screen was out of date, while the page reads its data again.
// It stands outside the form that sent the request, because that form may be gone afterwards.
// refusal: the ApiError, or null. A new one takes the focus.
function OutdatedNotice({ refusal }) {
  const noticeRef = useRef(null);

  useEffect(() => {
    if (refusal) noticeRef.current.focus();
  }, [refusal]);

  // An empty .form-alert is hidden, so no text may stand in it without a refusal.
  return (
    <div className='form-alert' ref={noticeRef} role='alert' tabIndex={-1}>
      {refusal && <p>{refusal.message} Dữ liệu trên màn hình được tải lại.</p>}
    </div>
  );
}

export default OutdatedNotice;
