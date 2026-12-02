import { useNavigate } from 'react-router-dom';
import useApiAction from '../hooks/useApiAction.js';
import { paymentRoute } from '../utils/payment.js';

function StartPaymentForm({ bookingId, kind, describedBy }) {
  const navigate = useNavigate();
  const { send, isSending, error } = useApiAction();
  const fieldError = error?.status === 400 ? error.fields.kind : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    send(
      `/api/bookings/${encodeURIComponent(bookingId)}/payments`,
      { method: 'POST', body: { kind } },
      ({ redirectUrl }) => navigate(paymentRoute(redirectUrl)),
    );
  };

  return (
    <form className='customer-booking-action' onSubmit={handleSubmit}>
      <div className='form-alert' role='alert'>{error?.message}</div>
      {fieldError && <p className='field-error' id={`payment-${kind}-error`}>{fieldError}</p>}
      <button
        aria-describedby={[describedBy, fieldError ? `payment-${kind}-error` : null].filter(Boolean).join(' ') || undefined}
        aria-invalid={fieldError ? true : undefined}
        className='button button-primary'
        disabled={isSending}
        type='submit'
      >
        {isSending ? 'Đang mở cổng thanh toán…' : (
          kind === 'deposit' ? 'Thanh toán cọc 30%' : 'Thanh toán phần còn lại 70%'
        )}
      </button>
    </form>
  );
}

export default StartPaymentForm;
