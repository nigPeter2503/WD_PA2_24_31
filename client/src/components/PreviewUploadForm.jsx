import { useEffect, useRef, useState } from 'react';
import useApiAction from '../hooks/useApiAction.js';
import ManagementField from './ManagementField.jsx';

const MAX_FILES = 10;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const SIGNATURES = {
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'image/jpeg': [0xff, 0xd8, 0xff],
};
const TYPE_ERROR = 'Chỉ nhận ảnh PNG hoặc JPEG.';

async function validatePhotos(files) {
  if (files.length === 0) {
    return 'Vui lòng chọn ít nhất một ảnh.';
  }
  if (files.length > MAX_FILES) {
    return 'Mỗi lần tải tối đa 10 ảnh.';
  }
  for (const file of files) {
    const signature = SIGNATURES[file.type];
    if (!signature) {
      return TYPE_ERROR;
    }
    if (file.size > MAX_FILE_BYTES) {
      return 'Mỗi ảnh tối đa 5 MB.';
    }
    const bytes = new Uint8Array(await file.slice(0, signature.length).arrayBuffer());
    if (!signature.every((byte, index) => bytes[index] === byte)) {
      return TYPE_ERROR;
    }
  }
  return '';
}

function PreviewUploadForm({ endpoint, onOutdated, onSaved }) {
  const { send, isSending, error, clearError } = useApiAction({ onOutdated });
  const validation = useRef(null);
  const [isChecking, setIsChecking] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const [clientError, setClientError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  // Where focus goes after a failed attempt: { target: 'photos' | 'alert' }, a new object each time.
  const [focusRequest, setFocusRequest] = useState(null);
  const inputRef = useRef(null);
  const alertRef = useRef(null);
  const isBusy = isChecking || isSending;
  const fieldError = clientError || (error?.status === 400 ? error.fields.photos : undefined);

  useEffect(
    () => () => {
      validation.current = null;
    },
    [],
  );

  // The file input is disabled while busy, so focus moves only after the render that enables it again.
  useEffect(() => {
    if (focusRequest) {
      (focusRequest.target === 'photos' ? inputRef : alertRef).current?.focus();
    }
  }, [focusRequest]);

  const handleChange = () => {
    clearError();
    setClientError('');
    setSavedMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (validation.current || isSending) {
      return;
    }
    const files = Array.from(event.currentTarget.elements.photos.files);
    const attempt = {};
    validation.current = attempt;
    handleChange();
    setIsChecking(true);
    let message;
    try {
      message = await validatePhotos(files);
    } catch {
      message = 'Không đọc được ảnh đã chọn. Vui lòng chọn lại ảnh.';
    }
    if (validation.current !== attempt) {
      return;
    }
    validation.current = null;
    setIsChecking(false);
    if (message) {
      setClientError(message);
      setFocusRequest({ target: 'photos' });
      return;
    }
    const body = new FormData();
    files.forEach((file) => body.append('photos', file));
    send(
      endpoint,
      { method: 'POST', body },
      (gallery) => {
        onSaved(gallery);
        setInputKey((key) => key + 1);
        setSavedMessage('Đã tải ảnh xem trước.');
      },
      (failure) => {
        setFocusRequest({ target: failure.status === 400 && failure.fields?.photos ? 'photos' : 'alert' });
      },
    );
  };

  return (
    <section aria-labelledby='preview-upload-title' className='card management-stack'>
      <h2 id='preview-upload-title'>Tải ảnh xem trước</h2>
      <form className='management-stack' encType='multipart/form-data' noValidate onSubmit={handleSubmit}>
        <ManagementField
          accept='image/png,image/jpeg'
          disabled={isBusy}
          error={fieldError}
          hint='Mỗi lần tải từ 1 đến 10 ảnh PNG hoặc JPEG, tối đa 5 MB mỗi ảnh.'
          inputRef={inputRef}
          key={inputKey}
          label='Ảnh xem trước'
          multiple
          name='photos'
          required
          onChange={handleChange}
          type='file'
        />
        <p className='form-alert' ref={alertRef} role='alert' tabIndex={-1}>
          {error?.message}
        </p>
        <div>
          <button className='button button-primary' disabled={isBusy} type='submit'>
            {isBusy ? 'Đang xử lý ảnh…' : 'Tải ảnh lên'}
          </button>
        </div>
        {savedMessage && (
          <p className='management-success' role='status'>
            {savedMessage}
          </p>
        )}
      </form>
    </section>
  );
}

export default PreviewUploadForm;
