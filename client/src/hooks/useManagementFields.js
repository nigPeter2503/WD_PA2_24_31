import { useEffect, useRef, useState } from 'react';

function useManagementFields(initialValues, validate, apiError, onEdit) {
  const [draft, setDraft] = useState(null);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  // Each field's element, keyed by name, in page order, so focus can go to the first error.
  const fieldRefs = useRef({});
  // After a failed request: { fields, alertRef }, a new object each time.
  const [focusRequest, setFocusRequest] = useState(null);
  const values = draft ?? initialValues;
  const errors = hasTriedSubmit ? validate(values) : {};

  // Runs after the render that shows the API's message: the alert area is hidden while empty,
  // so it can take focus only once the message is in it.
  useEffect(() => {
    if (!focusRequest) {
      return;
    }
    const { fields, alertRef } = focusRequest;
    const first = Object.keys(fieldRefs.current).find((name) => fields?.[name] && fieldRefs.current[name]);
    (first ? fieldRefs.current[first] : alertRef.current)?.focus();
  }, [focusRequest]);

  const handleChange = ({ target: { name, value } }) => {
    setDraft({ ...values, [name]: value });
    onEdit();
  };

  const field = (name) => ({
    name,
    value: values[name],
    onChange: handleChange,
    error: (apiError?.status === 400 ? apiError.fields[name] : undefined) ?? errors[name],
    inputRef: (element) => {
      fieldRefs.current[name] = element;
    },
  });

  /** Validates; when a field has a message, focus moves to the first such field (in page order). */
  const check = () => {
    setHasTriedSubmit(true);
    const nextErrors = validate(values);
    const first = Object.keys(fieldRefs.current).find((name) => nextErrors[name] && fieldRefs.current[name]);
    fieldRefs.current[first]?.focus();
    return Object.keys(nextErrors).length === 0;
  };

  /** After a failed request: focus the first field a 400 names, otherwise the form's alert area. */
  const focusAfterError = (failure, alertRef) => {
    setFocusRequest({ fields: failure.status === 400 ? failure.fields : null, alertRef });
  };

  const reset = () => {
    setDraft(null);
    setHasTriedSubmit(false);
  };

  return { check, field, focusAfterError, reset, values };
}

export default useManagementFields;
