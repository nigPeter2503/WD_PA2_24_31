import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import useAuth from '../auth/useAuth.js';
import { PRIVATE_PREVIEW_PATH } from '../utils/photos.js';

// A new reloadKey loads a preview that failed again, and leaves the others as they are.
function PrivatePreview({ photo, onFailure, reloadKey = 0 }) {
  const { token } = useAuth();
  const { url, fileName } = photo;
  const [result, setResult] = useState(null);
  const [seenReloadKey, setSeenReloadKey] = useState(reloadKey);
  const [attempt, setAttempt] = useState(0);

  if (seenReloadKey !== reloadKey) {
    setSeenReloadKey(reloadKey);
    if (result?.error) {
      setResult(null);
      setAttempt(attempt + 1);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    const failed = (message) => {
      if (controller.signal.aborted) return;
      setResult({ url, token, error: message });
      onFailure(message);
    };

    // In development, the first effect setup may be cleaned up immediately.
    const scheduled = window.setTimeout(async () => {
      if (!token || !PRIVATE_PREVIEW_PATH.test(url)) {
        failed('Không thể mở ảnh xem trước.');
        return;
      }
      try {
        const blob = await apiRequest(url, { token, signal: controller.signal, responseType: 'image' });
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setResult({ url, token, objectUrl });
      } catch (error) {
        if (!controller.signal.aborted) failed(error.message || 'Không tải được ảnh xem trước.');
      }
    }, 0);

    return () => {
      window.clearTimeout(scheduled);
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attempt, onFailure, token, url]);

  const current = result?.url === url && result.token === token ? result : null;
  const handleImageError = () => {
    const message = 'Không đọc được ảnh xem trước.';
    onFailure(message);
    setResult({ url, token, error: message });
  };

  if (current?.error) return <p className='data-state-error'>{current.error}</p>;
  if (!current?.objectUrl)
    return (
      <p className='data-state' role='status'>
        Đang tải ảnh…
      </p>
    );
  return <img alt={'Ảnh xem trước ' + fileName} loading='lazy' onError={handleImageError} src={current.objectUrl} />;
}

export default PrivatePreview;
