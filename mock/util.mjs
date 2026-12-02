// Shared helpers: the error shape, validation checks, times and dates, multipart parsing.

export const MESSAGES = {
  VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
  UNAUTHORIZED: 'Bạn cần đăng nhập để tiếp tục.',
  FORBIDDEN: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
  SERVER_ERROR: 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.',
};

export const MSG_DATE = 'Ngày không hợp lệ (dạng YYYY-MM-DD).';
export const MSG_TIME = 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';

/** An error answer: { error: { code, message, fields? } }. */
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  toBody() {
    const error = { code: this.code, message: this.message };
    if (this.fields) error.fields = this.fields;
    return { error };
  }
}

export const unauthorized = () => new ApiError(401, 'UNAUTHORIZED', MESSAGES.UNAUTHORIZED);
export const forbidden = () => new ApiError(403, 'FORBIDDEN', MESSAGES.FORBIDDEN);
export const notFound = (message) => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (code, message) => new ApiError(409, code, message);
export const serverError = () => new ApiError(500, 'SERVER_ERROR', MESSAGES.SERVER_ERROR);

/** Throws a 400 when at least one field has a message. */
export function checkFields(fields) {
  if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', MESSAGES.VALIDATION_ERROR, fields);
}

// ------------------------------------------------------------ value checks

export const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
export const isPresent = (v) => v !== undefined && v !== null;
/** Length in characters (code points), not UTF-16 units. */
export const charCount = (s) => [...s].length;

export function isDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** HH:MM, 24-hour clock, minutes 00 or 30. */
export const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):(00|30)$/.test(v);

export const isEmail = (v) => typeof v === 'string' && v.length <= 254 && /^[^\s@]+@[^\s@]+$/.test(v);

// ------------------------------------------------------------ times and moments

/** "HH:MM" → minutes after midnight. */
export function toMinutes(hhmm) {
  const m = /^(-?)(\d+):(\d{2})$/.exec(hhmm);
  const value = Number(m[2]) * 60 + Number(m[3]);
  return m[1] ? -value : value;
}

/** Minutes after midnight → "HH:MM". */
export function fromMinutes(total) {
  const sign = total < 0 ? '-' : '';
  const abs = Math.abs(total);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** "2026-10-24" → "24/10/2026". */
export const dateVN = (date) => date.split('-').reverse().join('/');

const VN_OFFSET_MS = 7 * 3600 * 1000;

/** Milliseconds since the epoch → "YYYY-MM-DDTHH:MM:SS+07:00". */
export const formatMoment = (ms) => `${new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 19)}+07:00`;

export const nowMoment = () => formatMoment(Date.now());

/** A date and a time of day in Vietnam → milliseconds since the epoch. */
export const momentOf = (date, hhmm) => Date.parse(`${date}T00:00:00+07:00`) + toMinutes(hhmm) * 60000;

export const clone = (v) => JSON.parse(JSON.stringify(v));

// ------------------------------------------------------------ multipart/form-data

/**
 * Splits a multipart/form-data body into parts: { name, filename, type, data }.
 * Returns [] when the body is not multipart or has no parts.
 */
export function parseMultipart(buffer, contentType) {
  const ct = contentType || '';
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(ct);
  if (!/^multipart\/form-data/i.test(ct) || !match) return [];
  const boundary = Buffer.from(`--${match[1] || match[2]}`);
  const nextBoundary = Buffer.concat([Buffer.from('\r\n'), boundary]);
  const parts = [];
  let pos = buffer.indexOf(boundary);
  while (pos >= 0) {
    pos += boundary.length;
    if (buffer[pos] === 0x2d && buffer[pos + 1] === 0x2d) break; // "--": the last boundary
    if (buffer[pos] === 0x0d && buffer[pos + 1] === 0x0a) pos += 2;
    const headEnd = buffer.indexOf('\r\n\r\n', pos);
    if (headEnd < 0) break;
    const end = buffer.indexOf(nextBoundary, headEnd + 4);
    if (end < 0) break;
    const headers = {};
    for (const line of buffer.subarray(pos, headEnd).toString('utf8').split('\r\n')) {
      const colon = line.indexOf(':');
      if (colon > 0) headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
    }
    const disposition = headers['content-disposition'] || '';
    parts.push({
      name: /(?:^|;)\s*name="([^"]*)"/i.exec(disposition)?.[1] ?? null,
      filename: /(?:^|;)\s*filename="([^"]*)"/i.exec(disposition)?.[1] ?? null,
      type: (headers['content-type'] || '').split(';')[0].trim().toLowerCase(),
      data: buffer.subarray(headEnd + 4, end),
    });
    pos = end + 2;
  }
  return parts;
}
