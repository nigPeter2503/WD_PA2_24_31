import { useId } from 'react';

function ManagementField({ label, error, hint, children, inputRef, ...inputProps }) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const props = {
    ...inputProps,
    id,
    ref: inputRef,
    'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
    'aria-invalid': error ? true : undefined,
    className: error ? 'input-error' : undefined,
  };

  return (
    <div className='form-field'>
      <label htmlFor={id}>{label}</label>
      {children ? <select {...props}>{children}</select> : <input {...props} />}
      {hint && (
        <p className='form-note' id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className='field-error' id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

export default ManagementField;
