import { invalidFields } from './errors.js';
import { isCalendarDate } from './messages.js';

// The people and rooms that can be booked, and what occupies them on one day.
//
// Jobs are the only source of busy times. A proposal or a booking that waits for
// its deposit has no job, so it occupies nothing.

export const INVALID_DATE = 'Ngày không hợp lệ (dạng YYYY-MM-DD).';

// The opening hours, the daily break, and each person and room with their jobs
// of the day. One statement, so that the hours and the jobs are of one moment.
// db is the pool or the client of a transaction.
export async function readDay(db, date, { exceptBookingId = null } = {}) {
  const {
    rows: [day],
  } = await db.query(
    `WITH work AS (
       SELECT staff_id, room_id, starts_at, ends_at, id,
              json_build_object(
                'from', to_char(starts_at, 'HH24:MI'),
                'to', to_char(ends_at, 'HH24:MI'),
                'label', title,
                'bookingId', booking_id
              ) AS entry
         FROM gradstudio.jobs
        WHERE work_date = $1::date AND ($2::text IS NULL OR booking_id IS DISTINCT FROM $2)
     )
     SELECT to_char(s.open_time, 'HH24:MI') AS "openTime",
            to_char(s.close_time, 'HH24:MI') AS "closeTime",
            (SELECT coalesce(json_agg(json_build_object(
                      'from', to_char(b.starts_at, 'HH24:MI'),
                      'to', to_char(b.ends_at, 'HH24:MI'),
                      'label', b.label
                    ) ORDER BY b.starts_at, b.id COLLATE "C"), '[]'::json)
               FROM gradstudio.daily_breaks b) AS breaks,
            (SELECT coalesce(json_agg(json_build_object(
                      'id', u.id,
                      'name', u.name,
                      'skill', u.skill,
                      'busy', (SELECT coalesce(json_agg(w.entry ORDER BY w.starts_at, w.ends_at, w.id COLLATE "C"), '[]'::json)
                                 FROM work w WHERE w.staff_id = u.id)
                    ) ORDER BY u.created_order), '[]'::json)
               FROM gradstudio.users u WHERE u.role = 'staff') AS staff,
            (SELECT coalesce(json_agg(json_build_object(
                      'id', r.id,
                      'name', r.name,
                      'busy', (SELECT coalesce(json_agg(w.entry ORDER BY w.starts_at, w.ends_at, w.id COLLATE "C"), '[]'::json)
                                 FROM work w WHERE w.room_id = r.id)
                    ) ORDER BY r.position), '[]'::json)
               FROM gradstudio.rooms r) AS rooms
       FROM gradstudio.settings s WHERE s.id = 1`,
    [date, exceptBookingId],
  );
  // The seed makes the row and nothing removes it.
  if (!day) {
    throw new Error('The settings row is missing.');
  }
  return day;
}

// GET /api/resources?date=YYYY-MM-DD
export function createReadResources({ pool }) {
  return async (req, res) => {
    // A parameter that appears twice is a list, which is not a date.
    const { date } = req.query;
    if (!isCalendarDate(date)) {
      throw invalidFields({ date: INVALID_DATE });
    }
    const { openTime, closeTime, breaks, staff, rooms } = await readDay(pool, date);
    res.json({ date, openTime, closeTime, breaks, staff, rooms });
  };
}
