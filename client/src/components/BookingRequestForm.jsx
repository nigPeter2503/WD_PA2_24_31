import { useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import useAuth from '../auth/useAuth.js';
import { countCharacters, formatMoney } from '../utils/format.js';
import { isRealDate, TIME_PATTERN, toTime } from '../utils/schedule.js';
import EmptyState from './EmptyState.jsx';

// POST /api/conversations/:id/messages checks the current opening hours.
// The contract does not expose those hours to customers.
const EXTRAS_MAX = 3;
const NOTE_MAX = 1000;
const EMPTY_VALUES = { shootType: '', date: '', time: '', extraIds: [], note: '' };
const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => toTime(index * 30));

function validate(values, shootTypes, extraIds) {
  const errors = {};
  if (values.shootType === '') {
    errors.shootType = 'Vui lòng chọn loại buổi chụp.';
  } else if (!shootTypes.includes(values.shootType)) {
    errors.shootType = 'Loại buổi chụp không có trong danh mục.';
  }
  if (!isRealDate(values.date)) {
    errors.date = 'Ngày không hợp lệ (dạng YYYY-MM-DD).';
  }
  if (!TIME_PATTERN.test(values.time)) {
    errors.time = 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';
  }
  if (values.extraIds.some((id) => !extraIds.includes(id))) {
    errors.extraIds = 'Dịch vụ thêm không có trong danh mục.';
  } else if (values.extraIds.length > EXTRAS_MAX) {
    errors.extraIds = 'Chọn tối đa 3 dịch vụ thêm.';
  }
  if (countCharacters(values.note.trim()) > NOTE_MAX) {
    errors.note = 'Tin nhắn tối đa 1000 ký tự.';
  }
  return errors;
}

const FIELD_ORDER = ['shootType', 'date', 'time', 'extraIds', 'note'];

// The booking request form (G3): shoot type and extras from GET /api/catalog. Without a
// conversationId the request opens a new conversation (POST /api/conversations). When another one
// is open already, onShowOpen leads there. The form stays until then, so nothing typed is lost.
function BookingRequestForm({ catalog, conversationId, onSent, onShowOpen }) {
  const { token } = useAuth();
  const fieldRefs = useRef({});
  const [values, setValues] = useState(EMPTY_VALUES);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [apiFieldErrors, setApiFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [hasOpenConversation, setHasOpenConversation] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const shootTypes = [
    ...new Set(catalog.services.flatMap((service) => service.packages.map((item) => item.shootType))),
  ];
  const extraIds = catalog.extras.map((extra) => extra.id);
  const clientErrors = hasTriedSubmit ? validate(values, shootTypes, extraIds) : {};
  const errors = {};
  FIELD_ORDER.forEach((field) => {
    const message = clientErrors[field] ?? apiFieldErrors[field];
    if (message) {
      errors[field] = message;
    }
  });

  const fieldProps = (field, hintId) => ({
    'aria-describedby':
      [hintId, errors[field] ? `request-${field}-error` : null].filter(Boolean).join(' ') || undefined,
    'aria-invalid': errors[field] ? 'true' : undefined,
    className: errors[field] ? 'input-error' : undefined,
  });

  const fieldError = (field) =>
    errors[field] ? (
      <p className='field-error' id={`request-${field}-error`}>
        {errors[field]}
      </p>
    ) : null;

  const clearFieldError = (field) => {
    setApiFieldErrors((current) => ({ ...current, [field]: undefined }));
    setSentMessage('');
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    clearFieldError(name);
  };

  const handleExtraChange = (event) => {
    const { value, checked } = event.target;
    setValues((current) => ({
      ...current,
      extraIds: checked ? [...current.extraIds, value] : current.extraIds.filter((id) => id !== value),
    }));
    clearFieldError('extraIds');
  };

  const focusFirstError = (fieldErrors) => {
    const first = FIELD_ORDER.find((field) => fieldErrors[field]);
    if (first && fieldRefs.current[first]) {
      fieldRefs.current[first].focus();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSending) {
      return;
    }
    setHasTriedSubmit(true);
    setFormError('');
    setSentMessage('');
    setApiFieldErrors({});
    const nextErrors = validate(values, shootTypes, extraIds);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    setIsSending(true);
    try {
      const path = conversationId
        ? `/api/conversations/${encodeURIComponent(conversationId)}/messages`
        : '/api/conversations';
      const conversation = await apiRequest(path, {
        method: 'POST',
        token,
        body: {
          ...(conversationId ? { kind: 'request' } : {}),
          text: values.note.trim(),
          shootType: values.shootType,
          date: values.date,
          time: values.time,
          extraIds: values.extraIds,
        },
      });
      onSent(conversation);
      setValues(EMPTY_VALUES);
      setHasTriedSubmit(false);
      setSentMessage(
        'Đã gửi yêu cầu đặt lịch. Yêu cầu hiện trong cuộc trò chuyện; studio sẽ kiểm tra lịch và đề xuất giờ.',
      );
    } catch (error) {
      if (error.status === 400) {
        const { text, kind, ...fields } = error.fields;
        const mapped = text ? { ...fields, note: text } : fields;
        setApiFieldErrors(mapped);
        focusFirstError(mapped);
        setFormError(kind ? `${error.message} ${kind}` : error.message);
      } else {
        setFormError(error.message);
        setHasOpenConversation(error.code === 'ALREADY_EXISTS');
      }
    } finally {
      setIsSending(false);
    }
  };

  if (shootTypes.length === 0) {
    return <EmptyState message='Danh mục chưa có loại buổi chụp nào, nên chưa thể gửi yêu cầu đặt lịch.' />;
  }

  return (
    <form aria-labelledby='request-title' className='request-form' noValidate onSubmit={handleSubmit}>
      <div className='form-alert' role='alert'>
        {formError}
      </div>
      {hasOpenConversation && (
        <div>
          <button className='button button-secondary' onClick={onShowOpen} type='button'>
            Mở cuộc trò chuyện đó
          </button>
        </div>
      )}

      <div className='form-field'>
        <label htmlFor='request-shootType'>Loại buổi chụp</label>
        <select
          id='request-shootType'
          name='shootType'
          onChange={handleChange}
          ref={(element) => {
            fieldRefs.current.shootType = element;
          }}
          value={values.shootType}
          {...fieldProps('shootType')}
        >
          <option value=''>Chọn loại buổi chụp</option>
          {shootTypes.map((shootType) => (
            <option key={shootType} value={shootType}>
              {shootType}
            </option>
          ))}
        </select>
        {fieldError('shootType')}
      </div>

      <div className='request-form-row'>
        <div className='form-field'>
          <label htmlFor='request-date'>Ngày mong muốn</label>
          <input
            id='request-date'
            name='date'
            onChange={handleChange}
            ref={(element) => {
              fieldRefs.current.date = element;
            }}
            type='date'
            value={values.date}
            {...fieldProps('date')}
          />
          {fieldError('date')}
        </div>

        <div className='form-field'>
          <label htmlFor='request-time'>Giờ bắt đầu chụp</label>
          <select
            id='request-time'
            name='time'
            onChange={handleChange}
            ref={(element) => {
              fieldRefs.current.time = element;
            }}
            value={values.time}
            {...fieldProps('time', 'request-time-hint')}
          >
            <option value=''>Chọn giờ</option>
            {TIME_OPTIONS.map((time) => (
              <option key={time} value={time}>
                {time}
              </option>
            ))}
          </select>
          <p className='form-note' id='request-time-hint'>
            Chọn giờ chẵn hoặc rưỡi. Studio kiểm tra giờ mở cửa hiện tại khi bạn gửi yêu cầu.
          </p>
          {fieldError('time')}
        </div>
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
                  id={`request-extra-${extra.id}`}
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
                  {...fieldProps('extraIds', 'request-extras-hint')}
                />
                <label htmlFor={`request-extra-${extra.id}`}>
                  {extra.name} · <span className='price'>{formatMoney(extra.price)}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <p className='form-note' id='request-extras-hint'>
          Chọn tối đa 3 dịch vụ thêm. Giá cuối cùng do studio báo khi tạo booking.
        </p>
        {fieldError('extraIds')}
      </fieldset>

      <div className='form-field'>
        <label htmlFor='request-note'>Ghi chú (không bắt buộc)</label>
        <textarea
          id='request-note'
          name='note'
          onChange={handleChange}
          ref={(element) => {
            fieldRefs.current.note = element;
          }}
          rows='3'
          value={values.note}
          {...fieldProps('note', 'request-note-hint')}
        />
        <p className='form-note' id='request-note-hint'>
          Tối đa 1000 ký tự.
        </p>
        {fieldError('note')}
      </div>

      <button className='button button-primary' disabled={isSending} type='submit'>
        {isSending ? 'Đang gửi…' : 'Gửi yêu cầu đặt lịch'}
      </button>
      <p className='request-sent' role='status'>
        {sentMessage}
      </p>
    </form>
  );
}

export default BookingRequestForm;
