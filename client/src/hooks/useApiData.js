import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import useAuth from '../auth/useAuth.js';

/**
 * Loads one GET path from the API: one request per path, cancelled in the effect's cleanup.
 * Returns { data, isLoading, error, retry, setData }.
 * - retry() loads the path again without reloading the page.
 * - setData(next) replaces the data after a mutation, or accepts an updater for list changes.
 * Pass null as the path to load nothing yet.
 */
// keepData keeps the same account and path visible while a fresh read is pending, and after
// one that got no answer. error is then set next to the older data. A refusal takes the data away.
function useApiData(path, { keepData = false } = {}) {
  const { token } = useAuth();
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const requestKey = path ? `${path}|${token ?? ''}|${reloadCount}` : null;

  useEffect(() => {
    if (!requestKey) {
      return undefined;
    }
    const controller = new AbortController();
    apiRequest(path, { signal: controller.signal, token })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, path, token, data, error: null });
      })
      .catch((error) => {
        if (controller.signal.aborted || error.name === 'AbortError') {
          return;
        }
        const isUnanswered = error.status === 0 || error.status >= 500;
        setResult((previous) => ({
          key: requestKey,
          path,
          token,
          data: keepData && isUnanswered && previous.path === path && previous.token === token ? previous.data : null,
          error,
        }));
      });
    return () => {
      controller.abort();
    };
  }, [path, token, requestKey, keepData]);

  const isCurrent = requestKey !== null && result.key === requestKey;
  const canKeepData = keepData && path !== null && result.path === path && result.token === token;

  const retry = () => {
    setReloadCount((count) => count + 1);
  };

  const setData = (data) => {
    setResult((current) => ({
      key: requestKey,
      path,
      token,
      data: typeof data === 'function' ? data(current.data) : data,
      error: null,
    }));
  };

  return {
    data: isCurrent || canKeepData ? result.data : null,
    isLoading: requestKey !== null && !isCurrent,
    error: isCurrent ? result.error : null,
    retry,
    setData,
  };
}

export default useApiData;
