import { useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import useAuth from '../auth/useAuth.js';
import { SCHEDULE_FIELDS, toScheduleBody, validateSchedule } from '../utils/schedule.js';
import ScheduleCheckResult from './ScheduleCheckResult.jsx';
import ScheduleFields from './ScheduleFields.jsx';

// The clash check (G5): POST /api/schedule/check for a date, a start time, a package,
// the people and the room. The answer says whether it clashes, why and which times are free.
// onChecked(result) lets the calendar mark what clashes; onUseTime(values, text) fills the proposal.
function ScheduleCheckForm({ initialValues, packages, resources, resourcesNote, canPropose, onChecked, onUseTime }) {
  const { token } = useAuth();
  const fieldRefs = useRef({});
  const [values, setValues] = useState(initialValues);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [apiFieldErrors, setApiFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [checkedValues, setCheckedValues] = useState(null);

  const clientErrors = hasTriedSubmit ? validateSchedule(values, packages) : {};
  const errors = {};
  SCHEDULE_FIELDS.forEach((field) => {
    const message = clientErrors[field] ?? apiFieldErrors[field];
    if (message) {
      errors[field] = message;
    }
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setApiFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const focusFirstError = (fieldErrors) => {
    const first = SCHEDULE_FIELDS.find((field) => fieldErrors[field]);
    fieldRefs.current[first]?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isChecking) {
      return;
    }
    setHasTriedSubmit(true);
    setFormError('');
    setApiFieldErrors({});
    const nextErrors = validateSchedule(values, packages);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    setIsChecking(true);
    try {
      const answer = await apiRequest('/api/schedule/check', {
        method: 'POST',
        token,
        body: toScheduleBody(values),
      });
      setResult(answer);
      setCheckedValues(values);
      onChecked(answer);
    } catch (error) {
      if (error.status === 400) {
        setApiFieldErrors(error.fields);
        focusFirstError(error.fields);
      }
      setFormError(error.message);
    } finally {
      setIsChecking(false);
    }
  };

  const handleUseTime = (time, text) => {
    onUseTime({ ...checkedValues, time }, text);
  };

  return (
    <section aria-labelledby='check-title' className='admin-card'>
      <h3 id='check-title'>Kiểm tra trùng lịch</h3>
      <p className='form-note'>Chọn giờ, gói, nhân viên và phòng. Kết quả cho biết có trùng không, vì sao, và giờ nào còn trống.</p>
      <form aria-labelledby='check-title' className='schedule-form' noValidate onSubmit={handleSubmit}>
        <div className='form-alert' role='alert'>{formError}</div>
        <ScheduleFields
          errors={errors}
          fieldRefs={fieldRefs}
          idPrefix='check'
          onChange={handleChange}
          packages={packages}
          resources={resources}
          resourcesNote={resourcesNote}
          values={values}
        />
        <button className='button button-primary' disabled={isChecking} type='submit'>
          {isChecking ? 'Đang kiểm tra…' : 'Kiểm tra trùng lịch'}
        </button>
      </form>
      <div aria-live='polite'>
        {result && <ScheduleCheckResult canPropose={canPropose} onUseTime={handleUseTime} result={result} />}
      </div>
    </section>
  );
}

export default ScheduleCheckForm;
