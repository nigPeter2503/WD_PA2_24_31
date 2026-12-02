// GradStudio mock API for PA#3. Answers the contract in docs/api/.
//
//   node mock/server.mjs                 listens on PORT, 3001 by default
//   MOCK_MODE=normal|slow|error|empty    how it answers (read once at start)
//
// Node built-in modules only. State is loaded from mock/data/ at start and kept in memory;
// a restart starts over. Nothing is written to disk.

import http from 'node:http';
import { db, userById } from './store.mjs';
import { ApiError, notFound, serverError } from './util.mjs';
import * as h from './handlers.mjs';

const MODES = { normal: 150, slow: 2000, error: 150, empty: 150 };
const PORT = Number(process.env.PORT) || 3001;
let MODE = (process.env.MOCK_MODE || 'normal').trim().toLowerCase();
if (!(MODE in MODES)) {
  console.warn(`Warning: unknown MOCK_MODE "${process.env.MOCK_MODE}", running as normal.`);
  MODE = 'normal';
}
const DELAY_MS = MODES[MODE];

// ------------------------------------------------------------ routes

const ROUTES = [
  ['POST', '/api/auth/login', h.login],
  ['GET', '/api/catalog', h.getCatalog],
  ['GET', '/api/conversations', h.listConversations],
  ['GET', '/api/conversations/:id', h.getConversation],
  ['POST', '/api/conversations/:id/messages', h.postMessage],
  ['POST', '/api/conversations/:id/proposals', h.postProposal],
  ['POST', '/api/proposals/:id/answer', h.answerProposal],
  ['GET', '/api/resources', h.getResources],
  ['POST', '/api/schedule/check', h.checkSchedule],
  ['POST', '/api/bookings', h.createBooking],
  ['GET', '/api/bookings', h.listBookings],
  ['GET', '/api/bookings/:id', h.getBooking],
  ['PATCH', '/api/bookings/:id', h.patchBooking],
  ['PUT', '/api/bookings/:id/final-link', h.putFinalLink],
  ['POST', '/api/bookings/:id/receive', h.receivePhotos],
  ['POST', '/api/bookings/:id/payments', h.startPayment],
  ['GET', '/api/payments/:id', h.getPayment],
  ['POST', '/api/payments/:id/complete', h.completePayment],
  ['GET', '/api/jobs', h.listJobs],
  ['PATCH', '/api/jobs/:id', h.patchJob],
  ['GET', '/api/bookings/:id/photos', h.getPhotos],
  ['POST', '/api/bookings/:id/photos', h.uploadPhotos],
  ['PUT', '/api/bookings/:id/selection', h.putSelection],
  ['GET', '/api/reminders', h.listReminders],
  ['GET', '/api/admins', h.listAdmins],
  ['POST', '/api/admins', h.createAdmin],
  ['GET', '/api/settings', h.getSettings],
  ['PUT', '/api/settings', h.putSettings],
];

function safeDecode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** The route for a method and a path, with its path parameters; null when none matches. */
function matchRoute(method, pathname) {
  const segments = pathname.split('/');
  for (const [routeMethod, pattern, handler] of ROUTES) {
    if (routeMethod !== method) continue;
    const parts = pattern.split('/');
    if (parts.length !== segments.length) continue;
    const params = {};
    const ok = parts.every((part, i) => {
      if (part.startsWith(':')) {
        params[part.slice(1)] = safeDecode(segments[i]);
        return segments[i] !== '';
      }
      return part === segments[i];
    });
    if (ok) return { handler, params };
  }
  return null;
}

// ------------------------------------------------------------ request helpers

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** The JSON body as an object; {} when there is none or it is not a JSON object. */
function jsonBody(raw, contentType) {
  if (!raw.length || /multipart\/form-data/i.test(contentType || '')) return {};
  try {
    const value = JSON.parse(raw.toString('utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

/** The user the `Authorization: Bearer token-<user id>` header names, or null. */
function userFromHeader(header) {
  const match = /^Bearer\s+token-(\S+)$/i.exec((header || '').trim());
  return match ? userById(match[1]) : null;
}

/** MOCK_MODE=empty: every list, at any depth, becomes []. */
function emptyLists(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, emptyLists(v)]));
  }
  return value;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ------------------------------------------------------------ server

async function handle(req, res) {
  const method = req.method.toUpperCase();
  let status;
  let body;
  try {
    const raw = await readBody(req);
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
    const isLogin = method === 'POST' && pathname === '/api/auth/login';
    if (MODE === 'error' && !isLogin) throw serverError();
    const route = matchRoute(method, pathname);
    if (!route) throw notFound(`Không tìm thấy địa chỉ ${method} ${pathname}.`);
    const ctx = {
      user: userFromHeader(req.headers.authorization),
      params: route.params,
      query: url.searchParams,
      headers: req.headers,
      rawBody: raw,
      body: jsonBody(raw, req.headers['content-type']),
    };
    [status, body] = route.handler(ctx);
  } catch (err) {
    const error = err instanceof ApiError ? err : serverError();
    if (!(err instanceof ApiError)) console.error(err);
    status = error.status;
    body = error.toBody();
  }
  if (MODE === 'empty') body = emptyLists(body);
  await wait(DELAY_MS);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
  console.log(`${method} ${req.url} ${status}`);
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(serverError().toBody()));
  });
});

server.on('error', (err) => {
  console.error(`The mock could not start: ${err.message}`);
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`GradStudio mock listening on http://localhost:${PORT} (MOCK_MODE=${MODE}, ${db.users.length} users loaded from mock/data/)`);
});
