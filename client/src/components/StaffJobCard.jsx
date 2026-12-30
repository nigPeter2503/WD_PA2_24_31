import { useState } from 'react';
import { Link } from 'react-router-dom';
import useApiAction from '../hooks/useApiAction.js';
import { formatDate } from '../utils/format.js';
import ManagementField from './ManagementField.jsx';

// The accepted PATCH choices from docs/api/07-jobs.md.
const jobStatuses = ['Chưa bắt đầu', 'Đang thực hiện', 'Đã xong'];

function StaffJobCard({ job, onOutdated, onSaved }) {
  const { id, title, date, from, to, place, bookingId, status } = job;
  const [draft, setDraft] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const { send, isSending, error, clearError } = useApiAction({ onOutdated });

  const nextStatus = draft ?? status;

  const handleChange = (event) => {
    setDraft(event.target.value);
    setErrorMessage('');
    setSavedMessage('');
    clearError();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!jobStatuses.includes(nextStatus)) {
      setErrorMessage('Trạng thái phải là Chưa bắt đầu, Đang thực hiện hoặc Đã xong.');
      return;
    }
    send(`/api/jobs/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status: nextStatus } }, (savedJob) => {
      onSaved(savedJob);
      setDraft(null);
      setSavedMessage(`Đã cập nhật công việc: ${savedJob.status}.`);
    });
  };

  return (
    <article className='card management-stack'>
      <h2>{title}</h2>
      <dl className='management-facts'>
        <div>
          <dt>Ngày</dt>
          <dd>
            <time dateTime={date}>{formatDate(date)}</time>
          </dd>
        </div>
        <div>
          <dt>Giờ</dt>
          <dd className='time-value'>
            <time dateTime={from}>{from}</time>–<time dateTime={to}>{to}</time>
          </dd>
        </div>
        <div>
          <dt>Địa điểm</dt>
          <dd>{place}</dd>
        </div>
        <div>
          <dt>Booking</dt>
          <dd>{bookingId ?? 'Không có booking'}</dd>
        </div>
        <div>
          <dt>Trạng thái hiện tại</dt>
          <dd>{status}</dd>
        </div>
      </dl>
      <form className='management-stack' noValidate onSubmit={handleSubmit}>
        <ManagementField
          disabled={isSending}
          error={errorMessage || (error?.status === 400 ? error.fields.status : undefined)}
          label='Trạng thái công việc'
          name='status'
          onChange={handleChange}
          value={nextStatus}
        >
          {jobStatuses.map((choice) => (
            <option key={choice} value={choice}>
              {choice}
            </option>
          ))}
        </ManagementField>
        <p className='form-alert' role='alert'>
          {error?.message}
        </p>
        <div className='page-actions'>
          <button className='button button-primary' disabled={isSending} type='submit'>
            {isSending ? 'Đang lưu…' : 'Lưu trạng thái'}
          </button>
          {bookingId && (
            <Link className='button button-secondary' to={`/staff/bookings/${encodeURIComponent(bookingId)}/photos`}>
              Ảnh xem trước {bookingId}
            </Link>
          )}
        </div>
        {savedMessage && (
          <p className='management-success' role='status'>
            {savedMessage}
          </p>
        )}
      </form>
    </article>
  );
}

export default StaffJobCard;
