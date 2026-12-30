import { useEffect, useRef, useState } from 'react';
import useApiAction from '../hooks/useApiAction.js';
import useManagementFields from '../hooks/useManagementFields.js';
import { countCharacters } from '../utils/format.js';
import { isRealDate, TIME_PATTERN } from '../utils/schedule.js';
import ManagementField from './ManagementField.jsx';

function validateSchedule({ date, time }) {
  const errors = {};
  if (!isRealDate(date)) {
    errors.date = 'Ngày không hợp lệ (dạng YYYY-MM-DD).';
  }
  if (!TIME_PATTERN.test(time)) {
    errors.time = 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';
  }
  return errors;
}

function validateFinalLink({ finalLink }) {
  const link = finalLink.trim();
  if (!/^https?:\/\/\S+$/.test(link)) {
    return { finalLink: 'Vui lòng nhập link file ảnh (bắt đầu bằng http:// hoặc https://).' };
  }
  if (countCharacters(link) > 500) {
    return { finalLink: 'Link tối đa 500 ký tự.' };
  }
  return {};
}

function AdminBookingActions({ booking, endpoint, onOutdated, onSaved }) {
  const { send, isSending, error, clearError } = useApiAction({ onOutdated });
  const [action, setAction] = useState('');
  const [notice, setNotice] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const scheduleAlertRef = useRef(null);
  const linkAlertRef = useRef(null);
  const cancelAlertRef = useRef(null);
  const shoot = booking.milestones.find(({ kind }) => kind === 'shoot');
  const canChange = booking.status === 'Chờ cọc 30%' || booking.status === 'Đã đặt lịch';
  const isCancelled = booking.status === 'Đã hủy';
  const cancelFieldError = action === 'cancel' && error?.status === 400 ? error.fields.status : undefined;
  const messageFor = (name) => (action === name ? error?.message : undefined);

  const clearFeedback = (name) => {
    if (action === name) {
      clearError();
      setNotice('');
    }
  };

  const schedule = useManagementFields(
    { date: booking.date, time: shoot?.from ?? '' },
    validateSchedule,
    action === 'schedule' ? error : null,
    () => clearFeedback('schedule'),
  );
  const link = useManagementFields(
    { finalLink: booking.finalLink ?? '' },
    validateFinalLink,
    action === 'link' ? error : null,
    () => clearFeedback('link'),
  );

  // A failed cancel has no field to focus, so focus goes to its message once it is shown
  // (the alert area is hidden while empty).
  useEffect(() => {
    if (action === 'cancel' && error) {
      cancelAlertRef.current?.focus();
    }
  }, [action, error]);

  const handleChangeSchedule = (event) => {
    event.preventDefault();
    if (isSending) return;
    clearFeedback('schedule');
    if (!schedule.check()) return;

    setAction('schedule');
    send(
      endpoint,
      { method: 'PATCH', body: schedule.values },
      (savedBooking) => {
        onSaved(savedBooking);
        schedule.reset();
        setNotice('Đã lưu lịch chụp mới.');
      },
      (failure) => schedule.focusAfterError(failure, scheduleAlertRef),
    );
  };

  const handleCancel = (event) => {
    event.preventDefault();
    if (isSending) return;
    if (!isConfirming) {
      setIsConfirming(true);
      return;
    }

    setAction('cancel');
    setNotice('');
    send(endpoint, { method: 'PATCH', body: { status: 'Đã hủy' } }, (savedBooking) => {
      onSaved(savedBooking);
      setIsConfirming(false);
      setNotice(`Đã hủy booking ${savedBooking.id}.`);
    });
  };

  const handleKeepBooking = () => {
    setIsConfirming(false);
    clearFeedback('cancel');
  };

  const handleSaveLink = (event) => {
    event.preventDefault();
    if (isSending) return;
    clearFeedback('link');
    if (!link.check()) return;

    setAction('link');
    send(
      `${endpoint}/final-link`,
      { method: 'PUT', body: { finalLink: link.values.finalLink.trim() } },
      (savedBooking) => {
        onSaved(savedBooking);
        link.reset();
        setNotice('Đã lưu link file ảnh.');
      },
      (failure) => link.focusAfterError(failure, linkAlertRef),
    );
  };

  return (
    <div className='management-stack'>
      {notice && (
        <p className='management-success' role='status'>
          {notice}
        </p>
      )}
      <section aria-labelledby='admin-reschedule-title' className='card management-stack'>
        <h2 id='admin-reschedule-title'>Đổi lịch chụp</h2>
        {canChange ? (
          <form className='management-stack' noValidate onSubmit={handleChangeSchedule}>
            <ManagementField label='Ngày chụp' type='date' readOnly={isSending} {...schedule.field('date')} />
            <ManagementField
              label='Giờ bắt đầu chụp'
              type='time'
              step='1800'
              readOnly={isSending}
              {...schedule.field('time')}
            />
            <p className='form-alert' ref={scheduleAlertRef} role='alert' tabIndex={-1}>
              {messageFor('schedule')}
            </p>
            <div>
              <button className='button button-primary' disabled={isSending} type='submit'>
                {isSending && action === 'schedule' ? 'Đang kiểm tra lịch…' : 'Lưu lịch mới'}
              </button>
            </div>
          </form>
        ) : (
          <p>{isCancelled ? 'Booking đã hủy không thể đổi lịch.' : 'Booking đã hoàn thành không thể đổi lịch.'}</p>
        )}
      </section>

      <section aria-labelledby='admin-final-link-title' className='card management-stack'>
        <h2 id='admin-final-link-title'>Link file ảnh</h2>
        {booking.finalLink && (
          <div>
            <a className='nav-link' href={booking.finalLink} rel='noreferrer' target='_blank'>
              Mở link file ảnh hiện tại
            </a>
          </div>
        )}
        {isCancelled ? (
          <p>Booking đã hủy không thể cập nhật link file ảnh.</p>
        ) : (
          <form className='management-stack' noValidate onSubmit={handleSaveLink}>
            <ManagementField
              hint='Chỉ thêm hoặc thay link khi booking đã thanh toán đủ.'
              label='Đường dẫn file ảnh'
              readOnly={isSending}
              type='url'
              {...link.field('finalLink')}
            />
            <p className='form-alert' ref={linkAlertRef} role='alert' tabIndex={-1}>
              {messageFor('link')}
            </p>
            <div>
              <button className='button button-secondary' disabled={isSending} type='submit'>
                {isSending && action === 'link' ? 'Đang lưu…' : 'Lưu link file ảnh'}
              </button>
            </div>
          </form>
        )}
      </section>

      {canChange && (
        <section aria-labelledby='admin-cancel-title' className='card management-stack'>
          <h2 id='admin-cancel-title'>Hủy booking</h2>
          <form className='management-stack' onSubmit={handleCancel}>
            {isConfirming ? (
              <div className='management-confirmation management-stack'>
                <p>
                  Xác nhận hủy booking {booking.id} của {booking.customerName}?
                </p>
                <p className='form-alert' ref={cancelAlertRef} role='alert' tabIndex={-1}>
                  {messageFor('cancel')}
                </p>
                {cancelFieldError && (
                  <p className='field-error' id='booking-cancel-error'>
                    {cancelFieldError}
                  </p>
                )}
                <div className='page-actions'>
                  <button
                    aria-describedby={cancelFieldError ? 'booking-cancel-error' : undefined}
                    className='button button-primary'
                    disabled={isSending}
                    type='submit'
                  >
                    {isSending && action === 'cancel' ? 'Đang hủy…' : 'Xác nhận hủy booking'}
                  </button>
                  <button
                    className='button button-secondary'
                    disabled={isSending && action === 'cancel'}
                    onClick={handleKeepBooking}
                    type='button'
                  >
                    Giữ booking
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <button className='button button-secondary' disabled={isSending} type='submit'>
                  Hủy booking
                </button>
              </div>
            )}
          </form>
        </section>
      )}
    </div>
  );
}

export default AdminBookingActions;
