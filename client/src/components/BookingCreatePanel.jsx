import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, isOutdated } from '../api/client.js';
import useAuth from '../auth/useAuth.js';
import useApiData from '../hooks/useApiData.js';
import { countCharacters, describeMilestone, formatDate, formatMoney } from '../utils/format.js';
import { listPackages, MAKEUP_EXTRA } from '../utils/schedule.js';
import BookingSummary from './BookingSummary.jsx';
import EmptyState from './EmptyState.jsx';
import ErrorState from './ErrorState.jsx';
import LoadingState from './LoadingState.jsx';

// Limits and messages of POST /api/bookings (docs/api/05-bookings.md).
const EXTRAS_MAX = 3;
const NOTE_MAX = 1000;
const GROUP_MIN = 10;
const GROUP_MAX = 60;
const FIELD_ORDER = ['extraIds', 'groupSize', 'note'];
const NOT_AGREED = 'Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking.';

function validate(values, extraIds, isPerPerson) {
  const errors = {};
  if (values.extraIds.some((id) => !extraIds.includes(id))) {
    errors.extraIds = 'Dịch vụ thêm không có trong danh mục.';
  } else if (values.extraIds.length > EXTRAS_MAX) {
    errors.extraIds = 'Chọn tối đa 3 dịch vụ thêm.';
  }
  if (isPerPerson) {
    const size = Number(values.groupSize);
    if (!/^\d+$/.test(values.groupSize) || size < GROUP_MIN || size > GROUP_MAX) {
      errors.groupSize = 'Gói tính giá theo người, vui lòng nhập số người từ 10 đến 60.';
    }
  }
  if (countCharacters(values.note.trim()) > NOTE_MAX) {
    errors.note = 'Ghi chú tối đa 1000 ký tự.';
  }
  return errors;
}

// G6 on the Admin's conversation screen: the booking form. Tạo booking stays disabled, with the
// reason next to it, until the conversation has an agreed proposal; then POST /api/bookings
// creates the booking (Chờ cọc 30%) and the panel shows it, linked to the conversation.
// A conversation that already has a booking shows it from GET /api/bookings/:id.
function BookingCreatePanel({ conversation, catalog, onCreated, onOutdated }) {
  const { token } = useAuth();
  const fieldRefs = useRef({});
  const [createdBooking, setCreatedBooking] = useState(null);
  const [values, setValues] = useState({ extraIds: [], groupSize: '', note: '' });
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [apiFieldErrors, setApiFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSending, setIsSending] = useState(false);

  const bookingId = conversation.bookingId;
  const shouldLoadBooking = bookingId && createdBooking?.id !== bookingId;
  const savedBooking = useApiData(shouldLoadBooking ? `/api/bookings/${encodeURIComponent(bookingId)}` : null);

  const agreedProposal = conversation.agreedProposalId
    ? (conversation.messages.find((message) => message.proposal?.id === conversation.agreedProposalId)?.proposal ??
      null)
    : null;
  const isAgreed = Boolean(conversation.agreedProposalId);
  const agreedPackage = agreedProposal
    ? listPackages(catalog).find((item) => item.id === agreedProposal.packageId)
    : null;
  const isPerPerson = agreedPackage?.priceUnit === 'người';
  const extraIds = catalog.extras.map((extra) => extra.id);
  // The server accepts both cases, so these are reminders and never stop the booking.
  const hasArtist = Boolean(agreedProposal?.milestones.some(({ kind }) => kind === 'makeup'));
  const sellsMakeup = values.extraIds.includes(MAKEUP_EXTRA);
  let makeupWarning = null;
  if (agreedPackage && !agreedPackage.includesMakeup && sellsMakeup !== hasArtist) {
    makeupWarning = sellsMakeup
      ? 'Giờ đã chốt chưa có chuyên viên makeup. Nếu vẫn thêm dịch vụ này, khách trả tiền makeup nhưng chưa ai được giao việc.'
      : 'Giờ đã chốt có chuyên viên makeup nhưng booking chưa tính dịch vụ makeup.';
  }

  const clientErrors = hasTriedSubmit ? validate(values, extraIds, isPerPerson) : {};
  const errors = {};
  FIELD_ORDER.forEach((field) => {
    const message = clientErrors[field] ?? apiFieldErrors[field];
    if (message) {
      errors[field] = message;
    }
  });

  const fieldProps = (field, hintId) => ({
    'aria-describedby':
      [hintId, errors[field] ? `booking-${field}-error` : null].filter(Boolean).join(' ') || undefined,
    'aria-invalid': errors[field] ? 'true' : undefined,
    className: errors[field] ? 'input-error' : undefined,
  });
  const fieldError = (field) =>
    errors[field] ? (
      <p className='field-error' id={`booking-${field}-error`}>
        {errors[field]}
      </p>
    ) : null;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setApiFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleExtraChange = (event) => {
    const { value, checked } = event.target;
    setValues((current) => ({
      ...current,
      extraIds: checked ? [...current.extraIds, value] : current.extraIds.filter((id) => id !== value),
    }));
    setApiFieldErrors((current) => ({ ...current, extraIds: undefined }));
  };

  const focusFirstError = (fieldErrors) => {
    const first = FIELD_ORDER.find((field) => fieldErrors[field]);
    fieldRefs.current[first]?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSending || !isAgreed) {
      return;
    }
    setHasTriedSubmit(true);
    setFormError('');
    setApiFieldErrors({});
    const nextErrors = validate(values, extraIds, isPerPerson);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    setIsSending(true);
    try {
      const body = { conversationId: conversation.id, extraIds: values.extraIds, note: values.note.trim() };
      if (isPerPerson) {
        body.groupSize = Number(values.groupSize);
      }
      const booking = await apiRequest('/api/bookings', { method: 'POST', token, body });
      setCreatedBooking(booking);
      onCreated(booking);
    } catch (error) {
      if (isOutdated(error)) {
        onOutdated(error);
        return;
      }
      if (error.status === 400) {
        const { conversationId: conversationError, ...fields } = error.fields;
        setApiFieldErrors(fields);
        focusFirstError(fields);
        setFormError(conversationError ? `${error.message} ${conversationError}` : error.message);
      } else {
        setFormError(error.message);
      }
    } finally {
      setIsSending(false);
    }
  };

  let content;
  if (bookingId) {
    let booking = null;
    if (createdBooking?.id === bookingId) {
      booking = createdBooking;
    } else if (savedBooking.data) {
      booking = savedBooking.data;
    }
    if (booking) {
      content = (
        <>
          <p className='booking-created' role='status'>
            {booking === createdBooking ? 'Đã tạo booking' : 'Cuộc trò chuyện này đã có booking'} {booking.id} (
            {booking.status}).
            {booking.status === 'Chờ cọc 30%' && ' Lịch chỉ được giữ sau khi khách đặt cọc 30% thành công.'}
            {booking.status === 'Đã hủy' && ' Khách có thể mở cuộc trò chuyện mới để đặt lại.'}
          </p>
          <BookingSummary booking={booking} />
          <div>
            <Link className='button button-secondary' to={`/admin/bookings/${encodeURIComponent(booking.id)}`}>
              Xem booking {booking.id}
            </Link>
          </div>
        </>
      );
    } else if (savedBooking.error) {
      content = <ErrorState error={savedBooking.error} onRetry={savedBooking.retry} />;
    } else {
      content = <LoadingState message={`Đang tải booking ${bookingId}…`} />;
    }
  } else {
    content = (
      <form aria-labelledby='booking-title' className='booking-create-form' noValidate onSubmit={handleSubmit}>
        <div className='form-alert' role='alert'>
          {formError}
        </div>

        <div className='booking-agreed'>
          <p className='check-label'>Giờ đã thống nhất</p>
          {agreedProposal ? (
            <>
              <p>
                {conversation.customerName} đã đồng ý: {agreedProposal.packageName}, ngày{' '}
                <time dateTime={agreedProposal.date}>{formatDate(agreedProposal.date)}</time>
                {agreedPackage && ` · ${formatMoney(agreedPackage.price)}/${agreedPackage.priceUnit}`}.
              </p>
              {agreedProposal.milestones.length === 0 ? (
                <EmptyState message='Đề xuất này chưa có mốc thời gian.' />
              ) : (
                <ul className='check-list'>
                  {agreedProposal.milestones.map((milestone) => (
                    <li key={`${milestone.kind}-${milestone.from}`}>{describeMilestone(milestone)}.</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p>Chưa có giờ nào được khách đồng ý. Gói, ngày và các mốc lấy từ đề xuất khách đồng ý.</p>
          )}
        </div>

        <fieldset className='request-extras'>
          <legend>Dịch vụ thêm (không bắt buộc)</legend>
          {catalog.extras.length === 0 ? (
            <EmptyState message='Danh mục chưa có dịch vụ thêm.' />
          ) : (
            <ul className='request-extra-list'>
              {catalog.extras.map((extra, index) => (
                <li key={extra.id}>
                  <input
                    checked={values.extraIds.includes(extra.id)}
                    id={`booking-extra-${extra.id}`}
                    name='extraIds'
                    onChange={handleExtraChange}
                    ref={
                      index === 0
                        ? (element) => {
                            fieldRefs.current.extraIds = element;
                          }
                        : undefined
                    }
                    type='checkbox'
                    value={extra.id}
                    {...fieldProps('extraIds', 'booking-extras-hint')}
                  />
                  <label htmlFor={`booking-extra-${extra.id}`}>
                    {extra.name} · <span className='price'>{formatMoney(extra.price)}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <p className='form-note' id='booking-extras-hint'>
            Chọn tối đa 3 dịch vụ thêm; giá được cộng vào booking. Gói đã gồm makeup thì không cần chọn makeup.
          </p>
          {fieldError('extraIds')}
          {makeupWarning && (
            <p className='form-alert' role='status'>
              {makeupWarning}
            </p>
          )}
        </fieldset>

        {isPerPerson && (
          <div className='form-field'>
            <label htmlFor='booking-groupSize'>Số người</label>
            <input
              id='booking-groupSize'
              inputMode='numeric'
              name='groupSize'
              onChange={handleChange}
              ref={(element) => {
                fieldRefs.current.groupSize = element;
              }}
              type='text'
              value={values.groupSize}
              {...fieldProps('groupSize', 'booking-groupSize-hint')}
            />
            <p className='form-note' id='booking-groupSize-hint'>
              Gói tính giá theo người: từ 10 đến 60 người.
            </p>
            {fieldError('groupSize')}
          </div>
        )}

        <div className='form-field'>
          <label htmlFor='booking-note'>Ghi chú từ tư vấn (không bắt buộc)</label>
          <textarea
            id='booking-note'
            name='note'
            onChange={handleChange}
            ref={(element) => {
              fieldRefs.current.note = element;
            }}
            rows='3'
            value={values.note}
            {...fieldProps('note', 'booking-note-hint')}
          />
          <p className='form-note' id='booking-note-hint'>
            Tối đa 1000 ký tự.
          </p>
          {fieldError('note')}
        </div>

        <div className='booking-submit'>
          <button
            aria-describedby='booking-submit-reason'
            className='button button-primary'
            disabled={!isAgreed || isSending}
            type='submit'
          >
            {isSending ? 'Đang tạo booking…' : 'Tạo booking'}
          </button>
          <p className={isAgreed ? 'form-note' : 'booking-disabled-reason'} id='booking-submit-reason'>
            {isAgreed
              ? 'Booking mới ở trạng thái Chờ cọc 30%. Lịch chỉ được giữ sau khi khách đặt cọc 30% thành công.'
              : `Tạo booking đang tắt: ${NOT_AGREED}`}
          </p>
        </div>
      </form>
    );
  }

  return (
    <section aria-labelledby='booking-title' className='admin-section admin-booking'>
      <h2 id='booking-title'>Booking của cuộc trò chuyện</h2>
      {content}
    </section>
  );
}

export default BookingCreatePanel;
