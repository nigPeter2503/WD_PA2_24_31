import { useRef, useState } from 'react';
import { apiRequest, isOutdated } from '../api/client.js';
import useAuth from '../auth/useAuth.js';
import {
  SCHEDULE_FIELDS,
  tieResourceErrors,
  toScheduleBody,
  validateProposalText,
  validateSchedule,
} from '../utils/schedule.js';
import ScheduleFields from './ScheduleFields.jsx';

const FIELD_ORDER = [...SCHEDULE_FIELDS, 'text'];

// The proposal form (G5): POST /api/conversations/:id/proposals. The values live in the parent
// so a suggested time from the clash check can fill them. A clash comes back as a 409 whose
// message gives every reason; it is shown as it is. wantsMakeup: the customer's request names
// the make-up extra. The server allows a time without an artist, so this is a reminder only.
function ProposalForm({
  conversationId,
  values,
  onValuesChange,
  packages,
  resources,
  resourcesNote,
  onOutdated,
  onProposed,
  titleRef,
  wantsMakeup,
}) {
  const { token } = useAuth();
  const fieldRefs = useRef({});
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [apiFieldErrors, setApiFieldErrors] = useState({});
  // The form-level message belongs to the values it was sent with, so a suggestion that refills
  // the form hides an old clash message.
  const [formError, setFormError] = useState({ message: '', values: null });
  const [isSending, setIsSending] = useState(false);

  const validate = () => {
    const errors = validateSchedule(values, packages);
    const textError = validateProposalText(values.text);
    return textError ? { ...errors, text: textError } : errors;
  };

  const clientErrors = hasTriedSubmit ? validate() : {};
  const fieldErrors = {};
  FIELD_ORDER.forEach((field) => {
    const message = clientErrors[field] ?? apiFieldErrors[field];
    if (message) {
      fieldErrors[field] = message;
    }
  });
  const errors = tieResourceErrors(fieldErrors, resources, resourcesNote);

  const handleChange = (event) => {
    const { name, value } = event.target;
    onValuesChange((current) => ({ ...current, [name]: value }));
    setApiFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const focusFirstError = (fieldErrors) => {
    const first = FIELD_ORDER.find((field) => fieldErrors[field]);
    fieldRefs.current[first]?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSending) {
      return;
    }
    setHasTriedSubmit(true);
    setFormError({ message: '', values: null });
    setApiFieldErrors({});
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(tieResourceErrors(nextErrors, resources, resourcesNote));
      return;
    }

    setIsSending(true);
    try {
      const conversation = await apiRequest(`/api/conversations/${encodeURIComponent(conversationId)}/proposals`, {
        method: 'POST',
        token,
        body: { ...toScheduleBody(values), text: values.text.trim() },
      });
      setHasTriedSubmit(false);
      onProposed(conversation);
    } catch (error) {
      if (isOutdated(error)) {
        onOutdated(error);
        return;
      }
      if (error.status === 400) {
        setApiFieldErrors(error.fields);
        focusFirstError(error.fields);
      }
      setFormError({ message: error.message, values });
    } finally {
      setIsSending(false);
    }
  };

  const textDescribedBy = ['proposal-text-hint', errors.text ? 'proposal-text-error' : null].filter(Boolean).join(' ');

  return (
    <section aria-labelledby='proposal-title' className='admin-card'>
      <h3 id='proposal-title' ref={titleRef} tabIndex={-1}>
        Đề xuất giờ cho khách
      </h3>
      <p className='form-note'>
        Đề xuất được gửi vào cuộc trò chuyện để khách đồng ý hoặc từ chối. Đề xuất chưa giữ lịch: lịch chỉ được giữ sau
        khi khách đặt cọc 30% thành công.
      </p>
      <form aria-labelledby='proposal-title' className='schedule-form' noValidate onSubmit={handleSubmit}>
        <div className='form-alert' role='alert'>
          {formError.values === values ? formError.message : ''}
        </div>
        <ScheduleFields
          errors={errors}
          fieldRefs={fieldRefs}
          idPrefix='proposal'
          onChange={handleChange}
          packages={packages}
          resources={resources}
          resourcesNote={resourcesNote}
          values={values}
        />
        <div className='form-field'>
          <label htmlFor='proposal-text'>Tin nhắn kèm đề xuất (không bắt buộc)</label>
          <textarea
            aria-describedby={textDescribedBy}
            aria-invalid={errors.text ? 'true' : undefined}
            className={errors.text ? 'input-error' : undefined}
            id='proposal-text'
            name='text'
            onChange={handleChange}
            ref={(element) => {
              fieldRefs.current.text = element;
            }}
            rows='3'
            value={values.text}
          />
          <p className='form-note' id='proposal-text-hint'>
            Tối đa 1000 ký tự.
          </p>
          {errors.text && (
            <p className='field-error' id='proposal-text-error'>
              {errors.text}
            </p>
          )}
        </div>
        {wantsMakeup && !values.makeupArtistId && (
          <p className='form-alert' role='status'>
            Khách có xin makeup nhưng đề xuất chưa có chuyên viên. Sau khi khách đồng ý thì không thêm được người, nên
            hãy chọn chuyên viên makeup trước khi gửi.
          </p>
        )}
        <button className='button button-primary' disabled={isSending} type='submit'>
          {isSending ? 'Đang gửi…' : 'Gửi đề xuất'}
        </button>
      </form>
    </section>
  );
}

export default ProposalForm;
