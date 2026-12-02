import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useApiAction from '../hooks/useApiAction.js';
import { paymentRoute } from '../utils/payment.js';

function CompletePaymentForm({ paymentId, onRefresh }) {
  const navigate = useNavigate();
  const { send, isSending, error } = useApiAction();
  const [hasInvalidResult, setHasInvalidResult] = useState(false);
  const fieldError = (error?.status === 400 && error.fields.result)
    || (hasInvalidResult && 'Vui lòng chọn kết quả: success hoặc failed.');
  const resultProps = {
    'aria-describedby': fieldError ? 'test-payment-result-error' : undefined,
    'aria-invalid': fieldError ? true : undefined,
    disabled: isSending,
    name: 'result',
    type: 'submit',
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = event.nativeEvent.submitter?.value;
    if (result !== 'success' && result !== 'failed') {
      setHasInvalidResult(true);
      return;
    }
    setHasInvalidResult(false);
    send(
      `/api/payments/${encodeURIComponent(paymentId)}/complete`,
      { method: 'POST', body: { result } },
      ({ returnUrl }) => navigate(paymentRoute(returnUrl), { replace: true }),
    );
  };

  return (
    <form className='customer-booking-stack' onSubmit={handleSubmit}>
      <div className='form-alert' role='alert'>{error?.message}</div>
      {fieldError && <p className='field-error' id='test-payment-result-error'>{fieldError}</p>}
      {error?.status === 409 ? (
        <div><button className='button button-secondary' onClick={onRefresh} type='button'>Thử lại</button></div>
      ) : (
        <div className='page-actions'>
          <button className='button button-primary' value='success' {...resultProps}>Thanh toán thành công</button>
          <button className='button button-secondary' value='failed' {...resultProps}>Thanh toán thất bại</button>
        </div>
      )}
      {isSending && <p role='status'>Đang xử lý giao dịch…</p>}
    </form>
  );
}

export default CompletePaymentForm;
