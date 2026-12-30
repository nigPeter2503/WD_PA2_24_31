import { useEffect, useRef, useState } from 'react';
import useApiAction from '../hooks/useApiAction.js';
import { formatMoney } from '../utils/format.js';

const ACTIONS = {
  not_received: {
    label: 'Chưa nhận tiền',
    explain:
      'Chỉ xác nhận sau khi đã tra trên cổng thanh toán và không thấy khoản tiền nào của giao dịch này. Khách sẽ thanh toán lại được.',
  },
  apply: {
    label: 'Áp dụng vào lịch hiện tại',
    explain:
      'Khoản tiền cổng đã xác nhận sẽ được tính cho booking theo lịch hiện tại. Hệ thống kiểm tra lại người và phòng trước khi giữ lịch.',
  },
  refunded: {
    label: 'Đã hoàn tiền',
    explain: 'Chỉ xác nhận sau khi studio đã hoàn tiền cho khách ngoài ứng dụng. Ứng dụng không tự chuyển tiền.',
  },
};

// What can be settled depends on what is stored, and the server checks it again.
function listActions({ outcome }) {
  if (outcome === 'review') return ['apply', 'refunded'];
  return outcome === 'applied' ? ['refunded', 'not_received'] : ['not_received'];
}

// The Admin's POST /api/payments/:id/settle for one payment that needs review.
function PaymentSettlementForm({ payment, onOutdated, onSettled }) {
  const { send, isSending, error, clearError } = useApiAction({ onOutdated });
  const [action, setAction] = useState(null);
  const alertRef = useRef(null);
  const stepRef = useRef(null);
  const hasChosenRef = useRef(false);
  const fieldError = error?.status === 400 ? error.fields.action : null;
  const errorId = `settle-${payment.id}-error`;

  // The alert area is hidden while empty, so it takes the focus once the message is in it.
  useEffect(() => {
    if (error) alertRef.current?.focus();
  }, [error]);

  // The pressed button is gone in the next step, so that step takes the focus.
  useEffect(() => {
    if (hasChosenRef.current) stepRef.current?.focus();
  }, [action]);

  const handleChoose = (next) => {
    hasChosenRef.current = true;
    clearError();
    setAction(next);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    send(`/api/payments/${encodeURIComponent(payment.id)}/settle`, { method: 'POST', body: { action } }, (answer) => {
      setAction(null);
      onSettled(answer);
    });
  };

  if (!action) {
    return (
      <div
        aria-label={`Đối soát giao dịch ${payment.id}`}
        className='page-actions'
        ref={stepRef}
        role='group'
        tabIndex={-1}
      >
        {listActions(payment).map((name) => (
          <button className='button button-secondary' key={name} onClick={() => handleChoose(name)} type='button'>
            {ACTIONS[name].label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <form className='management-confirmation management-stack' onSubmit={handleSubmit}>
      <p ref={stepRef} tabIndex={-1}>
        <strong>{ACTIONS[action].label}</strong>: giao dịch {payment.id}, {formatMoney(payment.amount)}.
      </p>
      <p>{ACTIONS[action].explain}</p>
      <p className='form-alert' ref={alertRef} role='alert' tabIndex={-1}>
        {error?.message}
      </p>
      {fieldError && (
        <p className='field-error' id={errorId}>
          {fieldError}
        </p>
      )}
      <div className='page-actions'>
        <button
          aria-describedby={fieldError ? errorId : undefined}
          className='button button-primary'
          disabled={isSending}
          type='submit'
        >
          {isSending ? 'Đang ghi nhận…' : 'Xác nhận đối soát'}
        </button>
        <button
          className='button button-secondary'
          disabled={isSending}
          onClick={() => handleChoose(null)}
          type='button'
        >
          Quay lại
        </button>
      </div>
    </form>
  );
}

export default PaymentSettlementForm;
