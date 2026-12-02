import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import useAuth from '../auth/useAuth.js';

function useApiAction() {
  const { token } = useAuth();
  const pending = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => () => pending.current?.abort(), []);

  // onError(error), optional: called when the request fails, for example to move focus to the message.
  const send = async (path, options, onSuccess, onError) => {
    if (pending.current) {
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setError(null);
    setIsSending(true);
    try {
      const data = await apiRequest(path, { ...options, token, signal: controller.signal });
      if (!controller.signal.aborted) {
        onSuccess(data);
      }
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setError(requestError);
        onError?.(requestError);
      }
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) {
        setIsSending(false);
      }
    }
  };

  return { send, isSending, error, clearError: () => setError(null) };
}

export default useApiAction;
