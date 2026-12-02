import { useState } from 'react';

function useManagementFields(initialValues, validate, apiError, onEdit) {
  const [draft, setDraft] = useState(null);
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const values = draft ?? initialValues;
  const errors = hasTriedSubmit ? validate(values) : {};

  const handleChange = ({ target: { name, value } }) => {
    setDraft({ ...values, [name]: value });
    onEdit();
  };

  const field = (name) => ({
    name,
    value: values[name],
    onChange: handleChange,
    error: (apiError?.status === 400 ? apiError.fields[name] : undefined) ?? errors[name],
  });

  const check = () => {
    setHasTriedSubmit(true);
    return Object.keys(validate(values)).length === 0;
  };

  const reset = () => {
    setDraft(null);
    setHasTriedSubmit(false);
  };

  return { check, field, reset, values };
}

export default useManagementFields;
