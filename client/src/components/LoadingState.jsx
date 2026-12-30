function LoadingState({ message = 'Đang tải…' }) {
  return (
    <p className='data-state data-state-loading' role='status'>
      {message}
    </p>
  );
}

export default LoadingState;
