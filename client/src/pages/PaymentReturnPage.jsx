import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { readSession } from '../auth/session.js';
import useAuth from '../auth/useAuth.js';
import LoadingState from '../components/LoadingState.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { clearPaymentReturn, getPaymentHint, isPaymentId, readPaymentReturn } from '../utils/payment.js';

const RETRY_MESSAGE = 'Chưa nhận được kết quả xác minh. Vui lòng thử lại.';

function PaymentReturnPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState({ state: 'loading' });
  usePageTitle('Xác minh thanh toán');

  useEffect(() => {
    const controller = new AbortController();
    let deadline;

    // Deferring to the next task lets effects settle before starting the request,
    // including React's development mount and cleanup cycle.
    const scheduled = window.setTimeout(async () => {
      const record = readPaymentReturn();
      if (!record) {
        setView({ state: 'empty' });
        return;
      }

      const session = readSession();
      deadline = window.setTimeout(
        () => {
          controller.abort();
          setView({ state: 'retry', message: RETRY_MESSAGE });
        },
        Math.min(15000, record.remaining),
      );
      try {
        const answer = await apiRequest('/api/payments/confirm', {
          method: 'POST',
          body: { gatewayResult: record.text },
          token,
          signal: controller.signal,
        });
        if (controller.signal.aborted || readSession() !== session) return;
        if (!isPaymentId(answer?.payment?.id)) {
          setView({ state: 'retry', message: RETRY_MESSAGE });
          return;
        }
        clearPaymentReturn(record);
        navigate('/payments/' + encodeURIComponent(answer.payment.id), { replace: true });
      } catch (error) {
        if (controller.signal.aborted || readSession() !== session || error.status === 401) return;
        if (error.status === 400 || error.status === 409) {
          const hint = getPaymentHint();
          clearPaymentReturn(record);
          setView({ state: 'terminal', message: error.message, hint });
        } else if (error.status === 404) {
          setView({ state: 'hidden', message: 'Không tìm thấy giao dịch này trong tài khoản của bạn.' });
        } else if (error.status === 403) {
          setView({ state: 'hidden', message: 'Tài khoản của bạn không có quyền thực hiện thao tác này.' });
        } else {
          setView({ state: 'retry', message: error.message ?? RETRY_MESSAGE });
        }
      } finally {
        window.clearTimeout(deadline);
      }
    }, 0);

    return () => {
      window.clearTimeout(scheduled);
      window.clearTimeout(deadline);
      controller.abort();
    };
  }, [attempt, navigate, token]);

  const handleRetry = () => {
    if (view.state !== 'retry') return;
    setView({ state: 'loading' });
    setAttempt((current) => current + 1);
  };

  const { state, message, hint } = view;
  return (
    <div className='page'>
      <h1>Xác minh thanh toán</h1>
      {state === 'loading' && <LoadingState message='Đang xác minh kết quả thanh toán…' />}
      {state === 'empty' && <p>Không có kết quả thanh toán để xác minh.</p>}
      {message && (
        <p className='form-alert' role='alert'>
          {message}
        </p>
      )}
      <div className='page-actions'>
        {state === 'retry' && (
          <button className='button button-secondary' onClick={handleRetry} type='button'>
            Thử lại
          </button>
        )}
        {hint && (
          <>
            <Link className='button button-secondary' to={'/payments/' + encodeURIComponent(hint.id)}>
              Xem giao dịch
            </Link>
            <Link className='button button-secondary' to={'/customer/bookings/' + encodeURIComponent(hint.bookingId)}>
              Về booking
            </Link>
          </>
        )}
        <Link className='nav-link' to='/customer/bookings'>
          Về Lịch chụp của tôi
        </Link>
      </div>
    </div>
  );
}

export default PaymentReturnPage;
