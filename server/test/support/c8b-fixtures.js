import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { seed } from '../../src/seed.js';
import { setUpC8a } from './c8a-fixtures.js';
import { withHttpServer } from './http.js';

const runFile = promisify(execFile);
const characters = ['Email', 'Trong tài khoản'];

function reminder(bookingId, sendAt, emailStatus, description) {
  return {
    id: bookingId + '-R1',
    bookingId,
    sendAt,
    channels: characters,
    emailStatus,
    text: 'Nhắc lịch ' + bookingId + ': ' + description,
  };
}

export const linh = reminder(
  'GS-1019',
  '2026-10-22T13:00:00+07:00',
  'Đã gửi',
  'makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 23/10/2026.',
);
export const history = reminder(
  'GS-1020',
  '2026-10-16T10:00:00+07:00',
  'Đã gửi',
  'chụp 10:00–11:00 với Hà tại Phòng A, ngày 17/10/2026.',
);
export const waiting = reminder(
  'GS-1022',
  '2026-10-23T16:30:00+07:00',
  'Chờ gửi',
  'chụp 16:30–17:30 với Tuấn tại Phòng A, ngày 24/10/2026.',
);
export const sent = { ...waiting, emailStatus: 'Đã gửi' };
export const moved = reminder(
  'GS-1022',
  '2026-10-23T18:00:00+07:00',
  'Chờ gửi',
  'chụp 18:00–19:00 với Tuấn tại Phòng A, ngày 24/10/2026.',
);

export const unauthorized = { error: { code: 'UNAUTHORIZED', message: 'Bạn cần đăng nhập để tiếp tục.' } };
export const forbidden = {
  error: { code: 'FORBIDDEN', message: 'Tài khoản của bạn không có quyền thực hiện thao tác này.' },
};

export async function scenario(work, appNow) {
  const studio = await setUpC8a();
  studio.config.appNow = appNow ?? studio.config.appNow;
  try {
    await seed(studio.config);
    const app = createApp({ config: studio.config, pool: studio.pool });
    await withHttpServer(app, async (client) => {
      const token = (id, role = 'customer', expiresIn = '8h') =>
        jwt.sign({ role }, studio.config.jwtSecret, { algorithm: 'HS256', subject: id, expiresIn });
      const request = (path, bearer) => {
        const call = client.get(path).timeout({ response: 5000, deadline: 8000 });
        return bearer ? call.set('Authorization', 'Bearer ' + bearer) : call;
      };
      const khanh = token('u-khanh');
      assert.equal((await request('/api/bookings/GS-1022', khanh)).status, 200, 'Seeded booking HTTP preflight');
      await work({
        ...studio,
        token,
        khanh,
        request,
        list: (bearer) => request('/api/reminders', bearer),
        async positive(rows = [history, waiting]) {
          const response = await request('/api/reminders', khanh);
          assert.equal(response.status, 200, 'Authorized GET /api/reminders status');
          assert.equal(response.type, 'application/json');
          assert.deepEqual(response.body, rows);
        },
      });
    });
  } finally {
    await studio.tearDown();
  }
}

export async function snapshot(studio, excluded = []) {
  const { rows } = await studio.pool.query(
    'SELECT * FROM gradstudio.reminders WHERE NOT (id = ANY($1::text[])) ORDER BY id',
    [excluded],
  );
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}

export async function state(studio) {
  const { rows } = await studio.pool.query(
    'SELECT state, stopped, hours_before FROM gradstudio.reminders WHERE id = $1',
    [waiting.id],
  );
  return rows[0];
}

export async function customerEmail(studio) {
  const { rows } = await studio.pool.query(
    'SELECT u.email FROM gradstudio.bookings b JOIN gradstudio.users u ON u.id = b.customer_id WHERE b.id = $1',
    [waiting.bookingId],
  );
  return rows[0].email.toLowerCase();
}

// A small loopback SMTP peer. Capture envelopes and DATA in memory only.
export async function withSmtp(work) {
  const sockets = new Set();
  const deliveries = [];
  const attempts = [];
  let mode = 'accept';
  let release = () => {};
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    socket.setTimeout(10000, () => socket.destroy());
    socket.setEncoding('utf8');
    socket.write('220 localhost test SMTP\r\n');
    let buffer = '';
    let lines = null;
    let sender;
    let recipients = [];
    socket.on('data', (chunk) => {
      buffer += chunk;
      if (buffer.length > 65536) {
        socket.destroy();
        return;
      }
      let end;
      while ((end = buffer.indexOf('\r\n')) !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        let reply;
        if (lines !== null) {
          if (line !== '.') {
            lines.push(line.startsWith('..') ? line.slice(1) : line);
            if (lines.length > 1000) {
              socket.destroy();
              return;
            }
            continue;
          }
          const message = { sender, recipients, wire: lines.join('\r\n') };
          lines = null;
          attempts.push(message);
          if (mode === 'disconnect') {
            socket.destroy();
            return;
          }
          if (mode === 'refuse') reply = '550 Mail refused';
          else if (mode === 'hold') {
            release = () => {
              deliveries.push(message);
              socket.write('250 Accepted\r\n');
              release = () => {};
            };
            continue;
          } else {
            deliveries.push(message);
            reply = '250 Accepted';
          }
        } else if (/^(EHLO|HELO) /i.test(line)) reply = '250 localhost';
        else if (/^MAIL FROM:</i.test(line)) {
          sender = line.match(/<([^>]*)>/)?.[1];
          recipients = [];
          reply = '250 Sender OK';
        } else if (/^RCPT TO:</i.test(line)) {
          recipients.push(line.match(/<([^>]*)>/)?.[1]);
          reply = '250 Recipient OK';
        } else if (line === 'DATA' && sender && recipients.length) {
          lines = [];
          reply = '354 End with dot';
        } else if (line === 'RSET') {
          sender = undefined;
          recipients = [];
          reply = '250 Reset';
        } else if (line === 'QUIT') {
          socket.end('221 Bye\r\n');
          return;
        } else reply = '503 Unexpected command';
        socket.write(reply + '\r\n');
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await work({
      port: server.address().port,
      deliveries,
      attempts,
      setMode(value) {
        mode = value;
      },
      release() {
        release();
      },
    });
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

export const mailFrom = 'reminder@gradstudio.test';

// Report the exit code without forwarding child-process output.
function safeReminderError(error) {
  const code = Number.isInteger(error.code) ? error.code : 'unavailable';
  return new Error('Reminder command failed (exit ' + code + ')');
}

export async function command(studio, smtp, appNow = studio.config.appNow) {
  const npm = process.env.npm_execpath;
  assert.ok(npm, 'Invoke these tests through npm to resolve its CLI');
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    PORT: String(studio.config.port),
    DATABASE_URL: studio.config.databaseUrl,
    JWT_SECRET: studio.config.jwtSecret,
    UPLOAD_DIR: studio.config.uploadDir,
    APP_NOW: appNow,
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(smtp.port),
    MAIL_FROM: mailFrom,
  };
  try {
    const { stdout, stderr } = await runFile(process.execPath, [npm, 'run', 'reminders'], {
      cwd: new URL('../../', import.meta.url),
      env,
      timeout: 12000,
      maxBuffer: 32768,
      windowsHide: true,
    });
    return stdout + stderr;
  } catch (error) {
    throw safeReminderError(error);
  }
}

// Decode the text/plain part independently of transfer encoding and MIME headers.
function plainText(wire) {
  const separator = wire.indexOf('\r\n\r\n');
  const headers = wire.slice(0, separator).replace(/\r\n[ \t]+/g, ' ');
  const body = wire.slice(separator + 4);
  const boundary = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(headers);
  if (boundary) {
    return body
      .split('--' + (boundary[1] ?? boundary[2]))
      .filter((part) => /^\s*Content-Type: text\/plain\b/im.test(part))
      .map((part) => plainText(part.trimStart()))
      .join('\n');
  }
  const encoding = /^Content-Transfer-Encoding:\s*(\S+)/im.exec(headers)?.[1]?.toLowerCase();
  if (encoding === 'base64') return Buffer.from(body, 'base64').toString('utf8');
  if (encoding === 'quoted-printable') {
    const decoded = body
      .replace(/=\r\n/g, '')
      .replace(/=([a-f\d]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    return Buffer.from(decoded, 'latin1').toString('utf8');
  }
  return body;
}

export async function assertDelivery(studio, message, expected = waiting) {
  assert.ok(message, 'A message reached SMTP DATA');
  assert.ok(message.sender?.toLowerCase() === mailFrom, 'Correct envelope sender');
  assert.ok(
    message.recipients.length === 1 && message.recipients[0]?.toLowerCase() === (await customerEmail(studio)),
    'Only the booking customer is an envelope recipient',
  );
  const text = plainText(message.wire).replace(/\s+/g, ' ');
  assert.ok(text.includes(expected.text), 'Body contains the complete reminder text');
}

export async function assertPrivateOutput(studio, output) {
  assert.ok(!output.includes(await customerEmail(studio)), 'No recipient in console output');
  assert.ok(
    ![mailFrom, waiting.text, studio.config.jwtSecret, studio.config.databaseUrl].some((value) =>
      output.includes(value),
    ),
    'No mail content or credentials in console output',
  );
}
