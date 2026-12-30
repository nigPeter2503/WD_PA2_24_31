function ErrorState({ error, onRetry }) {
  return (
    <div className='data-state data-state-error' role='alert'>
      <p>{error?.message ?? 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.'}</p>
      <button className='button button-secondary' type='button' onClick={onRetry}>
        Thử lại
      </button>
    </div>
  );
}

export default ErrorState;
