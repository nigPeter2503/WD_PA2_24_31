import { withTransaction } from './db.js';
import { invalidFields } from './errors.js';

// The system settings: one row, which only the Superadmin reads and replaces.
// Bookings and reminders keep the values they were made with.

const REMINDER_HOURS_MAX = 72;

const INVALID_TIME = 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';

// --- Checks of the fields ----------------------------------------------------

// A missing value or one of another type gets the same message as a wrong time.
function isTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):(00|30)$/.test(value);
}

// Times of the form HH:MM are in the order of their text. Without a valid
// opening time there is nothing to compare with.
function checkCloseTime(value, openTime) {
  if (!isTime(value)) {
    return INVALID_TIME;
  }
  return isTime(openTime) && value <= openTime ? 'Giờ đóng cửa phải sau giờ mở cửa.' : undefined;
}

function checkReminderHours(value) {
  return Number.isInteger(value) && value >= 1 && value <= REMINDER_HOURS_MAX
    ? undefined
    : 'Số giờ nhắc trước phải là số nguyên từ 1 đến 72.';
}

// Returns only what will be stored.
function readNewSettings({ openTime, closeTime, reminderHoursBefore }) {
  const errors = {
    openTime: isTime(openTime) ? undefined : INVALID_TIME,
    closeTime: checkCloseTime(closeTime, openTime),
    reminderHoursBefore: checkReminderHours(reminderHoursBefore),
  };
  if (Object.values(errors).some(Boolean)) {
    // JSON leaves out the fields without a message.
    throw invalidFields(errors);
  }
  return { openTime, closeTime, reminderHoursBefore };
}

// --- Reading and writing -----------------------------------------------------

// The seed makes the row and nothing removes it. A database without it is
// broken, which is a 500 and never an empty answer.
function requireRow({ rows: [settings] }) {
  if (!settings) {
    throw new Error('The settings row is missing.');
  }
  return settings;
}

// GET /api/settings
export function createReadSettings({ pool }) {
  return async (req, res) => {
    const settings = requireRow(
      await pool.query(
        `SELECT to_char(open_time, 'HH24:MI') AS "openTime",
              to_char(close_time, 'HH24:MI') AS "closeTime",
              reminder_hours_before AS "reminderHoursBefore"
         FROM gradstudio.settings WHERE id = 1`,
      ),
    );
    res.json(settings);
  };
}

// PUT /api/settings
export function createReplaceSettings({ pool }) {
  return async (req, res) => {
    const { openTime, closeTime, reminderHoursBefore } = readNewSettings(req.body);

    const settings = await withTransaction(pool, async (client) => {
      // Every change of the calendar locks this row first, so that none of them
      // works with opening hours that change under it.
      requireRow(await client.query('SELECT id FROM gradstudio.settings WHERE id = 1 FOR UPDATE'));
      return requireRow(
        await client.query(
          `UPDATE gradstudio.settings
            SET open_time = $1, close_time = $2, reminder_hours_before = $3
          WHERE id = 1
         RETURNING to_char(open_time, 'HH24:MI') AS "openTime",
                   to_char(close_time, 'HH24:MI') AS "closeTime",
                   reminder_hours_before AS "reminderHoursBefore"`,
          [openTime, closeTime, reminderHoursBefore],
        ),
      );
    });
    // The transaction is committed.
    res.json(settings);
  };
}
