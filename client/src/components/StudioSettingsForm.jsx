import { useRef, useState } from 'react';
import useApiAction from '../hooks/useApiAction.js';
import useManagementFields from '../hooks/useManagementFields.js';
import { TIME_PATTERN } from '../utils/schedule.js';
import ManagementField from './ManagementField.jsx';

const TIME_ERROR = 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';

function validate({ openTime, closeTime, reminderHoursBefore }) {
  const errors = {};
  if (!TIME_PATTERN.test(openTime)) {
    errors.openTime = TIME_ERROR;
  }
  if (!TIME_PATTERN.test(closeTime)) {
    errors.closeTime = TIME_ERROR;
  } else if (!errors.openTime && closeTime <= openTime) {
    errors.closeTime = 'Giờ đóng cửa phải sau giờ mở cửa.';
  }
  const hours = Number(reminderHoursBefore);
  if (!Number.isInteger(hours) || hours < 1 || hours > 72) {
    errors.reminderHoursBefore = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 72.';
  }
  return errors;
}

function StudioSettingsForm({ settings, onSaved }) {
  const { send, isSending, error, clearError } = useApiAction();
  const alertRef = useRef(null);
  const [notice, setNotice] = useState('');
  const clearFeedback = () => {
    clearError();
    setNotice('');
  };
  const form = useManagementFields(settings, validate, error, clearFeedback);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSending) return;
    clearFeedback();
    if (!form.check()) return;

    const { openTime, closeTime, reminderHoursBefore } = form.values;
    const body = { openTime, closeTime, reminderHoursBefore: Number(reminderHoursBefore) };
    send(
      '/api/settings',
      { method: 'PUT', body },
      (savedSettings) => {
        onSaved(savedSettings);
        form.reset();
        setNotice('Đã lưu cài đặt hệ thống.');
      },
      (failure) => form.focusAfterError(failure, alertRef),
    );
  };

  return (
    <form className='card management-stack management-form' noValidate onSubmit={handleSubmit}>
      <div className='management-columns'>
        <ManagementField label='Giờ mở cửa' readOnly={isSending} step='1800' type='time' {...form.field('openTime')} />
        <ManagementField
          label='Giờ đóng cửa'
          readOnly={isSending}
          step='1800'
          type='time'
          {...form.field('closeTime')}
        />
      </div>
      <p className='form-note'>
        Booking đã có vẫn giữ giờ cũ khi giờ mở cửa thay đổi. Booking chưa cọc nằm ngoài giờ mới sẽ không thanh toán cọc
        được, nên hãy báo Admin kiểm tra và đổi lịch cho các booking đó.
      </p>
      <ManagementField
        hint='Tính từ mốc đầu tiên của lịch chụp.'
        label='Nhắc trước (giờ)'
        max='72'
        min='1'
        readOnly={isSending}
        type='number'
        {...form.field('reminderHoursBefore')}
      />
      <p className='form-alert' ref={alertRef} role='alert' tabIndex={-1}>
        {error?.message}
      </p>
      <div>
        <button className='button button-primary' disabled={isSending} type='submit'>
          {isSending ? 'Đang lưu…' : 'Lưu cài đặt'}
        </button>
      </div>
      {notice && (
        <p className='management-success' role='status'>
          {notice}
        </p>
      )}
    </form>
  );
}

export default StudioSettingsForm;
