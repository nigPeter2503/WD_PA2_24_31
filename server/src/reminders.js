import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import { createPool, withTransaction } from './db.js';
import { ConfigError, loadConfig } from './config.js';
import { checkEmail } from './auth.js';
import { findBooking } from './booking-reads.js';
import { moveReminder, writeReminderText } from './booking-reminders.js';

export function createListReminders({ pool }) {
  return async (req, res) => {
    const { rows } = await pool.query(
      `SELECT r.id, r.booking_id AS "bookingId",
       to_char(r.send_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"') AS "sendAt",
       r.channels, CASE WHEN r.state = 'sent' THEN 'Đã gửi' ELSE 'Chờ gửi' END AS "emailStatus",
       r.text FROM gradstudio.reminders AS r
       JOIN gradstudio.bookings AS b ON b.id = r.booking_id
       WHERE b.customer_id = $1
       AND (r.state = 'sent' OR (NOT r.stopped AND b.status NOT IN ('Đã hủy', 'Hoàn thành')))
       ORDER BY r.send_at, r.id`,
      [req.user.id],
    );
    return res.json(rows);
  };
}

async function findDueReminders(pool, appNow) {
  const { rows } = await pool.query(
    `SELECT r.id FROM gradstudio.reminders AS r JOIN gradstudio.bookings AS b ON b.id = r.booking_id
     WHERE NOT r.stopped AND b.status NOT IN ('Đã hủy', 'Hoàn thành') AND r.send_at <= $1
     AND (r.state IN ('waiting', 'refused')
     OR (r.state = 'claimed' AND r.claim_expires_at <= clock_timestamp()))
     ORDER BY r.send_at, r.id`,
    [appNow],
  );
  return rows;
}

async function claimReminder(pool, id, appNow) {
  const token = randomUUID();
  const { rows } = await pool.query(
    `UPDATE gradstudio.reminders SET state = 'claimed', claim_token = $2,
     claim_expires_at = clock_timestamp() + INTERVAL '30 seconds'
     WHERE id = $1 AND NOT stopped AND send_at <= $3
     AND (state IN ('waiting', 'refused')
     OR (state = 'claimed' AND claim_expires_at <= clock_timestamp()))
     RETURNING booking_id, version`,
    [id, token, appNow],
  );
  if (rows.length === 0) return undefined;
  return { id, token, bookingId: rows[0].booking_id, version: rows[0].version };
}

async function startDelivery(pool, claim, appNow) {
  // Lock booking first, then the reminder. Commit the sending state before any SMTP contact.
  return withTransaction(pool, async (client) => {
    const { rows: bookings } = await client.query(
      `SELECT b.status, u.email FROM gradstudio.bookings AS b
       JOIN gradstudio.users AS u ON u.id = b.customer_id
       WHERE b.id = $1 FOR UPDATE OF b`,
      [claim.bookingId],
    );
    if (bookings.length === 0 || ['Đã hủy', 'Hoàn thành'].includes(bookings[0].status)) return undefined;

    const { rows } = await client.query(
      `UPDATE gradstudio.reminders SET state = 'sending',
       claim_expires_at = clock_timestamp() + INTERVAL '2 minutes'
       WHERE id = $1 AND claim_token = $2 AND version = $3 AND state = 'claimed'
       AND NOT stopped AND send_at <= $4 AND claim_expires_at > clock_timestamp() RETURNING text`,
      [claim.id, claim.token, claim.version, appNow],
    );
    if (rows.length === 0) return undefined;
    return { email: bookings[0].email, text: rows[0].text };
  });
}

function wasDefinitelyRefused(error) {
  // An explicit negative SMTP reply proves refusal, including after DATA.
  if (error.responseCode >= 400 && error.responseCode <= 599) return true;
  // Nodemailer can report CONN after losing the socket while waiting for the
  // final DATA reply. Only a confirmed connection or DNS failure is retryable.
  const beforeData = /^(EHLO|HELO|STARTTLS|AUTH|MAIL FROM|RCPT TO)(?:\s|$)/;
  return error.syscall === 'connect' || error.code === 'EDNS' || beforeData.test(error.command ?? '');
}

async function sendReminder(transport, from, bookingId, message) {
  if (checkEmail(message.email)) return 'refused';
  try {
    const result = await transport.sendMail({
      from,
      to: { name: '', address: message.email },
      subject: 'Nhắc lịch ' + bookingId,
      text: message.text,
    });
    return result.accepted.length === 1 ? 'sent' : 'needs_review';
  } catch (error) {
    return wasDefinitelyRefused(error) ? 'refused' : 'needs_review';
  }
}

async function finishDelivery(pool, claim, state) {
  // A late explicit SMTP answer can settle its own review record, even if the
  // reservation expired or the booking changed during SMTP delivery.
  await withTransaction(pool, async (client) => {
    await client.query('SELECT id FROM gradstudio.bookings WHERE id = $1 FOR UPDATE', [claim.bookingId]);
    const { rows } = await client.query(
      `UPDATE gradstudio.reminders SET state = $3, claim_token = NULL, claim_expires_at = NULL
       WHERE id = $1 AND claim_token = $2 AND state IN ('sending', 'needs_review')
       RETURNING text, stopped`,
      [claim.id, claim.token, state],
    );
    if (rows.length !== 1) throw new Error('The reminder delivery record changed before it could be finalized.');
    if (state === 'refused' && !rows[0].stopped) {
      const booking = await findBooking(client, claim.bookingId, { role: 'admin' });
      if (booking && rows[0].text !== writeReminderText(booking)) await moveReminder(client, booking);
    }
  });
}

async function listReviewBookings(pool) {
  // Keep the token until the original process settles its result, if it ever returns.
  await pool.query(
    `UPDATE gradstudio.reminders SET state = 'needs_review' WHERE state = 'sending'
     AND (claim_expires_at IS NULL OR claim_expires_at <= clock_timestamp())`,
  );
  const { rows } = await pool.query(
    "SELECT booking_id FROM gradstudio.reminders WHERE state = 'needs_review' ORDER BY booking_id",
  );
  // Only display public booking identifiers, never untrusted text from the database.
  return rows.map(({ booking_id: id }) => (/^GS-\d+$/.test(id) ? id : '[invalid booking ID]'));
}

export async function runReminders({ pool, transport, mailFrom, appNow }) {
  let sent = 0;
  let refused = 0;
  for (const { id } of await findDueReminders(pool, appNow)) {
    const claim = await claimReminder(pool, id, appNow);
    if (!claim) continue;
    const message = await startDelivery(pool, claim, appNow);
    if (!message) continue;

    const state = await sendReminder(transport, mailFrom, claim.bookingId, message);
    await finishDelivery(pool, claim, state);
    if (state === 'sent') sent += 1;
    if (state === 'refused') refused += 1;
  }
  return { sent, refused, review: await listReviewBookings(pool) };
}

function validateReminderConfig({ appNow, smtp, mailFrom }) {
  if (!appNow || !Number.isFinite(Date.parse(appNow))) {
    throw new ConfigError('APP_NOW must specify a valid reminder clock.');
  }
  if (!smtp.host || !smtp.port || !mailFrom) {
    throw new ConfigError('SMTP_HOST, SMTP_PORT and MAIL_FROM are required for reminders.');
  }
  if (Boolean(smtp.user) !== Boolean(smtp.pass)) {
    throw new ConfigError('Set both SMTP_USER and SMTP_PASS, or leave both blank.');
  }
}

export async function runReminderCommand() {
  const config = loadConfig();
  validateReminderConfig(config);
  const { host, port, user, pass } = config.smtp;
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user ? { user, pass } : undefined,
    requireTLS: Boolean(user) && port !== 465,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  const pool = createPool(config.databaseUrl);
  try {
    const { sent, refused, review } = await runReminders({
      pool,
      transport,
      mailFrom: config.mailFrom,
      appNow: config.appNow,
    });
    console.log(
      'Sent: %d. Refused: %d. Bookings needing review: %s.',
      sent,
      refused,
      review.length ? review.join(', ') : 'none',
    );
  } finally {
    transport.close();
    await pool.end();
  }
}
