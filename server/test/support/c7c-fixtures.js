import { createApp } from '../../src/app.js';
import { withHttpServer } from './http.js';
import { bearerOf, buildMultipart, shownGallery, withStudio } from './c7b-fixtures.js';

const KNOWN_FIELDS = new Set([
  'bookingId',
  'limit',
  'selectedCount',
  'photos',
  'id',
  'fileName',
  'url',
  'selected',
  'error',
  'code',
  'message',
  'fields',
  'photoIds',
  'body',
]);
const PRIVATE = /eyJ[\w-]+\.|postgres(?:ql)?:\/\/|[^\s@]+@[^\s@]+/i;
const VALIDATION_MESSAGE = 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.';

export const MESSAGES = {
  list: 'Vui lòng gửi danh sách ảnh đã chọn.',
  duplicate: 'Mỗi ảnh chỉ được chọn một lần.',
  json: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
};
export function result(status, body) {
  return { status, isJson: true, showsPrivate: false, body };
}
export function error(status, code, message, fields) {
  return result(status, { error: { code, message, ...(fields && { fields }) } });
}
export function invalid(message, field = 'photoIds') {
  return error(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, { [field]: message });
}
export function missing(id) {
  return error(404, 'NOT_FOUND', 'Không tìm thấy booking ' + id + '.');
}
export function notThisBooking(id) {
  return invalid('Ảnh ' + id + ' không thuộc booking này.');
}
export function gallery(id, selected) {
  const body = shownGallery(id).body;
  return result(200, {
    ...body,
    selectedCount: selected.length,
    photos: body.photos.map((photo) => ({ ...photo, selected: selected.includes(photo.id) })),
  });
}
export function ids(id, count) {
  return Array.from({ length: count }, (_, i) => id + '-P' + String(i + 1).padStart(2, '0'));
}
function clean(studio, value) {
  if (typeof value === 'string') {
    return PRIVATE.test(value) || studio.privateTexts.some((text) => value.includes(text)) ? '<private text>' : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => clean(studio, item));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        KNOWN_FIELDS.has(key) ? clean(studio, item) : '<unexpected field>',
      ]),
    );
  }
  return value;
}
export function observe(studio, response) {
  const text = response.bytes.toString('utf8');
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = '<not JSON>';
  }
  return {
    status: response.status,
    isJson: /^application\/json\b/.test(response.headers['content-type'] ?? ''),
    showsPrivate: PRIVATE.test(text) || studio.privateTexts.some((value) => text.includes(value)),
    body: clean(studio, body),
  };
}
function collect(response, done) {
  const chunks = [];
  let size = 0;
  response.on('data', (chunk) => {
    size += chunk.length;
    if (size > 131072) {
      response.destroy(new Error('The JSON answer exceeds the probe limit.'));
      return;
    }
    chunks.push(chunk);
  });
  response.on('error', done);
  response.on('end', () => done(null, Buffer.concat(chunks)));
}
// Keep request details out of test output.
function safeRequestError(failure) {
  const code = /^[A-Z0-9_]+$/.test(failure.code) ? failure.code : 'request error';
  return new Error('HTTP request failed: ' + code);
}
function createApi(studio, client) {
  async function send(request, caller, body, type) {
    const authorization = caller && typeof caller === 'object' ? bearerOf(studio, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (type) {
      request.set('Content-Type', type);
    }
    if (body !== undefined) {
      request.send(body);
    }
    try {
      const response = await request
        .redirects(0)
        .buffer(true)
        .parse(collect)
        .timeout({ response: 10000, deadline: 15000 });
      return { status: response.status, headers: response.headers, bytes: response.body };
    } catch (failure) {
      throw safeRequestError(failure);
    }
  }
  return {
    select: (caller, id, body, search = '') =>
      send(client.put('/api/bookings/' + id + '/selection' + search), caller, JSON.stringify(body), 'application/json'),
    raw: (caller, id, body, search = '') =>
      send(client.put('/api/bookings/' + id + '/selection' + search), caller, body, 'application/json'),
    gallery: (caller, id) => send(client.get('/api/bookings/' + id + '/photos'), caller),
    upload: (caller, id, parts) => {
      const body = buildMultipart(parts);
      return send(client.post('/api/bookings/' + id + '/photos'), caller, body.bytes, body.type);
    },
  };
}
export async function withApp(studio, callback) {
  const app = createApp({ config: studio.config, pool: studio.pool });
  return withHttpServer(app, (client) => callback(createApi(studio, client)));
}
export function withFreshApp(setup, t, callback) {
  return withStudio(setup, t, (studio) => withApp(studio, (api) => callback(api, studio)));
}
