import { isText } from './auth.js';
import { findBooking } from './booking-reads.js';
import { moveReminder, stopReminder } from './booking-reminders.js';
import { readBookingId } from './bookings.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { isCalendarDate, isTime, refuseInvalid } from './messages.js';
import { INVALID_DATE, readDay } from './resources.js';
import { checkPlan } from './schedule.js';

// PATCH /api/bookings/:id: moving a booking to another time, or cancelling it.
//
// Only a booking in Đã đặt lịch has jobs, and only jobs make people and rooms
// busy. Payments are never touched: a new schedule version is what separates an
// earlier attempt from the new time.

const HELD = 'Đã đặt lịch';
const CANCELLED = 'Đã hủy';
const FINISHED = 'Hoàn thành';
const BOOKING_STATUSES = ['Chờ cọc 30%', HELD, FINISHED, CANCELLED];

function bookingNotFound(id) {
  return new ApiError(404, 'NOT_FOUND', `Không tìm thấy booking ${id}.`);
}

function invalidState(message) {
  return new ApiError(409, 'INVALID_STATE', message);
}

// Sets req.bookingId, or answers 404. Mount it after the checks of the caller and
// before the body is read, because 404 comes before 400.
export function createRequireBooking({ pool }) {
  return async (req, res, next) => {
    const id = readBookingId(req);
    // PostgreSQL refuses U+0000 in a parameter, and no stored id holds it.
    const { rowCount } = isText(id)
      ? await pool.query('SELECT 1 FROM gradstudio.bookings WHERE id = $1', [id])
      : { rowCount: 0 };
    if (rowCount === 0) {
      throw bookingNotFound(id);
    }
    req.bookingId = id;
    next();
  };
}

// --- Checks of the fields ----------------------------------------------------

function isSent(value) {
  return value !== undefined && value !== null;
}

function checkStatus(status, movesToo) {
  if (!BOOKING_STATUSES.includes(status)) {
    return 'Chỉ có thể đổi trạng thái sang Đã hủy.';
  }
  return movesToo ? 'Không thể vừa đổi giờ vừa hủy booking.' : undefined;
}

// The fields that were sent decide what is asked for. A new time needs both of
// its fields. Next to a status only the sent ones are checked.
function checkChange({ date, time, status }) {
  const changesStatus = isSent(status);
  const changesTime = isSent(date) || isSent(time);
  if (!changesStatus && !changesTime) {
    refuseInvalid({ date: 'Vui lòng chọn ngày và giờ mới, hoặc hủy booking.' });
  }
  const isChecked = (value) => !changesStatus || isSent(value);
  refuseInvalid({
    status: changesStatus ? checkStatus(status, changesTime) : undefined,
    date: isChecked(date) && !isCalendarDate(date) ? INVALID_DATE : undefined,
    time: isChecked(time) && !isTime(time) ? 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).' : undefined,
  });
}

// --- The state under the locks -------------------------------------------------

// Every change of the calendar locks the settings row first, so that two of them
// never decide on the same free time. The booking comes second.
async function lockBooking(client, id) {
  await client.query('SELECT id FROM gradstudio.settings WHERE id = 1 FOR UPDATE');
  const { rowCount } = await client.query('SELECT id FROM gradstudio.bookings WHERE id = $1 FOR UPDATE', [id]);
  if (rowCount === 0) {
    throw bookingNotFound(id);
  }
}

// A statement of its own after the locks: it has to see what their holders before
// this one have written. The people and the room come from the stored milestones.
async function readPlannedBooking(client, id) {
  const {
    rows: [booking],
  } = await client.query(
    `SELECT b.id,
            b.status,
            to_char(b.shoot_date, 'YYYY-MM-DD') AS date,
            to_char(shoot.starts_at, 'HH24:MI') AS time,
            package.duration_minutes AS "durationMinutes",
            json_build_object('id', photographer.id, 'name', photographer.name) AS photographer,
            json_build_object('id', room.id, 'name', room.name) AS room,
            (SELECT json_build_object('id', artist.id, 'name', artist.name)
               FROM gradstudio.booking_milestones step
               JOIN gradstudio.users artist ON artist.id = step.staff_id
              WHERE step.booking_id = b.id AND step.kind = 'makeup') AS "makeupArtist"
       FROM gradstudio.bookings b
       JOIN gradstudio.packages package ON package.id = b.package_id
       JOIN gradstudio.booking_milestones shoot ON shoot.booking_id = b.id AND shoot.kind = 'shoot'
       JOIN gradstudio.users photographer ON photographer.id = shoot.staff_id
       JOIN gradstudio.rooms room ON room.id = shoot.room_id
      WHERE b.id = $1`,
    [id],
  );
  if (!booking) {
    throw new Error('The booking has no shoot.');
  }
  return booking;
}

function requireChangeable({ id, status }) {
  if (status === FINISHED) {
    throw invalidState(`Booking ${id} đã hoàn thành, không thể đổi giờ hoặc hủy.`);
  }
  if (status === CANCELLED) {
    throw invalidState(`Booking ${id} đã hủy, không thể đổi giờ hoặc hủy.`);
  }
}

// --- The two changes -------------------------------------------------------------

async function cancelBooking(client, { id }) {
  await client.query('UPDATE gradstudio.bookings SET status = $2 WHERE id = $1', [id, CANCELLED]);
  await client.query('DELETE FROM gradstudio.jobs WHERE booking_id = $1', [id]);
  await stopReminder(client, id);
}

// A job keeps its id and its person. Its work starts again, because what was done
// at the old time does not count for the new one.
async function moveJobs(client, { id, date, milestones }) {
  for (const { kind, from, to } of milestones) {
    const { rowCount } = await client.query(
      `UPDATE gradstudio.jobs SET work_date = $3, starts_at = $4, ends_at = $5, status = 'Chưa bắt đầu'
        WHERE booking_id = $1 AND kind = $2`,
      [id, kind, date, from, to],
    );
    // Without its job the new time would not be held.
    if (rowCount !== 1) {
      throw new Error('A booking that is held has no job for a milestone.');
    }
  }
}

async function moveBooking(client, booking, { date, time }) {
  const day = await readDay(client, date, { exceptBookingId: booking.id });
  const { milestones, reasons } = checkPlan({ ...booking, time }, day);
  if (reasons.length > 0) {
    throw new ApiError(409, 'SCHEDULE_CLASH', `Không đổi được giờ: ${reasons.join(' ')}`);
  }
  // The same time is not a move. A new schedule version would end an open payment.
  if (date === booking.date && time === booking.time) {
    return;
  }

  const moved = { id: booking.id, date, milestones };
  await client.query(
    'UPDATE gradstudio.bookings SET shoot_date = $2, schedule_version = schedule_version + 1 WHERE id = $1',
    [booking.id, date],
  );
  for (const { kind, from, to } of milestones) {
    await client.query(
      'UPDATE gradstudio.booking_milestones SET starts_at = $3, ends_at = $4 WHERE booking_id = $1 AND kind = $2',
      [booking.id, kind, from, to],
    );
  }
  if (booking.status === HELD) {
    await moveJobs(client, moved);
    await moveReminder(client, moved);
  }
}

// PATCH /api/bookings/:id. Mount it after the check of the booking and the reading
// of the body, so that no lock waits for the caller. Every field that the contract
// does not list is ignored.
export function createChangeBooking({ pool }) {
  return async (req, res) => {
    const {
      body: { date, time, status },
      bookingId,
      user,
    } = req;
    checkChange({ date, time, status });

    const changed = await withTransaction(pool, async (client) => {
      await lockBooking(client, bookingId);
      const booking = await readPlannedBooking(client, bookingId);
      requireChangeable(booking);
      if (!isSent(status)) {
        await moveBooking(client, booking, { date, time });
      } else if (status === CANCELLED) {
        await cancelBooking(client, booking);
      } else {
        throw invalidState(`Không thể chuyển booking ${bookingId} sang ${status}.`);
      }
      return findBooking(client, bookingId, user);
    });
    // The transaction is committed.
    res.json(changed);
  };
}
