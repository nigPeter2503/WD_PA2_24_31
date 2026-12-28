// The one module that talks to the API. Every request goes through apiRequest.
// Paths are relative ('/api/...'): Vite forwards /api to the server (vite.config.js).

import { readSession } from '../auth/session.js';

const LOGIN_PATH = '/api/auth/login';
const NETWORK_MESSAGE = 'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.';
const UNKNOWN_MESSAGE = 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.';

const unauthorizedListeners = new Set();

/** The one error type the app sees: the contract's error shape (docs/api/README.md, section 3). */
export class ApiError extends Error {
  constructor({ status, code, message, fields }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields ?? {};
  }
}

/**
 * Whether a refused change means that the screen shows old data: the record is gone or has another
 * state by now. A clash is about the values that were sent, so it stays with its form.
 */
export function isOutdated(error) {
  return error.status === 404 || (error.status === 409 && error.code !== 'SCHEDULE_CLASH');
}

/**
 * Registers a function called after a 401 from a request sent with the token of the session that
 * was current at that moment. It gets that session, which may have ended or been replaced since.
 * Returns a function that removes it (for an effect's cleanup).
 */
export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

async function readJson(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Sends one request to the API.
 * @param {string} path a path under /api, for example '/api/bookings'
 * @param {{ method?: string, body?: object | FormData, signal?: AbortSignal, token?: string | null, responseType?: 'json' | 'image' }} options
 * @returns the parsed JSON answer on 2xx; throws ApiError otherwise.
 * An aborted request rethrows the browser's AbortError, which callers ignore.
 */
export async function apiRequest(path, { method = 'GET', body, signal, token, responseType = 'json' } = {}) {
  const headers = {};
  let requestBody;
  // Taken before the request leaves, because another session may be current when the answer arrives.
  const session = readSession();
  const requestSession = token && session?.token === token ? session : null;

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, { method, headers, body: requestBody, signal });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: NETWORK_MESSAGE });
  }

  if (response.ok && responseType === 'image') {
    const blob = await response.blob();
    if (blob.type !== 'image/png' && blob.type !== 'image/jpeg') {
      throw new ApiError({ status: 502, code: 'INVALID_IMAGE', message: 'Không đọc được ảnh xem trước.' });
    }
    return blob;
  }

  const payload = await readJson(response);

  if (response.ok) {
    return payload;
  }

  if (response.status === 401 && path !== LOGIN_PATH && requestSession) {
    unauthorizedListeners.forEach((listener) => listener(requestSession));
  }

  const apiError = payload?.error;
  throw new ApiError({
    status: response.status,
    code: apiError?.code ?? 'HTTP_ERROR',
    message: apiError?.message ?? UNKNOWN_MESSAGE,
    fields: apiError?.fields,
  });
}
