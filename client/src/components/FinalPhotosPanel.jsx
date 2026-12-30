import useApiAction from '../hooks/useApiAction.js';

function FinalPhotosPanel({ booking, onOutdated, onReceived, onRefresh }) {
  const { send, isSending, error } = useApiAction({ onOutdated });
  const { id, finalLink, status, paymentStatus } = booking;
  const isFullyPaid = paymentStatus === 'Đã thanh toán đủ';
  const canReceive = status === 'Đã đặt lịch' && isFullyPaid && Boolean(finalLink);

  const handleSubmit = (event) => {
    event.preventDefault();
    send(`/api/bookings/${encodeURIComponent(id)}/receive`, { method: 'POST' }, onReceived);
  };

  return (
    <section className='card customer-booking-stack' aria-labelledby='customer-final-photos-title'>
      <h2 id='customer-final-photos-title'>File ảnh hoàn chỉnh</h2>
      {finalLink ? (
        <>
          <div>
            <a className='button button-secondary' href={finalLink} target='_blank' rel='noreferrer'>
              Mở link file ảnh
            </a>
          </div>
          {canReceive && (
            <form className='customer-booking-action' onSubmit={handleSubmit}>
              <div className='form-alert' role='alert'>
                {error?.message}
              </div>
              <button className='button button-primary' disabled={isSending} type='submit'>
                {isSending ? 'Đang xác nhận đã nhận ảnh…' : 'Nhận ảnh'}
              </button>
            </form>
          )}
          {status === 'Hoàn thành' && <p role='status'>Bạn đã nhận ảnh. Booking {status}.</p>}
        </>
      ) : status === 'Đã hủy' ? (
        <p>Booking đã hủy.</p>
      ) : (
        <>
          <p>
            {isFullyPaid
              ? 'Studio chưa gửi link file ảnh.'
              : 'Link file ảnh sẽ có sau khi thanh toán đủ và studio hoàn tất ảnh.'}
          </p>
          {status === 'Đã đặt lịch' && isFullyPaid && (
            <div>
              <button className='button button-secondary' type='button' onClick={onRefresh}>
                Kiểm tra link ảnh
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default FinalPhotosPanel;
