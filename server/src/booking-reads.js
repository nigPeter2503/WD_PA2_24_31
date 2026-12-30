import { isAdmin } from './conversations.js';
import { showPayments } from './payment-view.js';

// Reading bookings, and which of them a caller may see. The list, one booking and
// the answer to a new booking all come from the one query below.

// The bookings the caller may see, highest number first: every one for an Admin,
// their own for a customer. With an id, only that one. The caller's id and role
// come from the verified token, and the query holds the ownership check itself.
//
// Extras, milestones and payments are lists of their own inside one statement, so
// they never multiply a booking and all show the same moment. db is the pool or
// the client of a transaction.
async function findBookings(db, user, id = null, paymentId = null) {
  const { rows } = await db.query(
    `SELECT b.id,
            b.status,
            b.payment_status AS "paymentStatus",
            b.customer_id AS "customerId",
            customer.name AS "customerName",
            b.conversation_id AS "conversationId",
            b.package_id AS "packageId",
            package.name AS "packageName",
            package.shoot_type AS "shootType",
            package.duration_minutes AS "durationMinutes",
            package.edited_photos AS "editedPhotos",
            b.group_size AS "groupSize",
            (SELECT coalesce(json_agg(json_build_object(
                      'id', e.id,
                      'name', e.name,
                      'price', chosen.price
                    ) ORDER BY chosen.position), '[]'::json)
               FROM gradstudio.booking_extras chosen
               JOIN gradstudio.extras e ON e.id = chosen.extra_id
              WHERE chosen.booking_id = b.id) AS extras,
            to_char(b.shoot_date, 'YYYY-MM-DD') AS date,
            (SELECT coalesce(json_agg(json_build_object(
                      'kind', step.kind,
                      'from', to_char(step.starts_at, 'HH24:MI'),
                      'to', to_char(step.ends_at, 'HH24:MI'),
                      'staffId', step.staff_id,
                      'staffName', staff.name,
                      'roomId', step.room_id,
                      'place', step.place
                    ) ORDER BY step.starts_at, step.kind), '[]'::json)
               FROM gradstudio.booking_milestones step
               JOIN gradstudio.users staff ON staff.id = step.staff_id
              WHERE step.booking_id = b.id) AS milestones,
            b.price,
            b.deposit,
            b.remainder,
            b.note,
            b.final_link AS "finalLink",
            b.schedule_version AS "scheduleVersion",
            (SELECT coalesce(json_agg(json_build_object(
                      'id', p.id,
                      'bookingId', p.booking_id,
                      'kind', p.kind,
                      'amount', p.amount,
                      'status', p.status,
                      'scheduleVersion', p.schedule_version,
                      'expiresAt', to_char(p.expires_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"'),
                      'isApplied', EXISTS (SELECT 1 FROM gradstudio.payment_applications a WHERE a.payment_id = p.id),
                      'hasWarning', EXISTS (SELECT 1 FROM gradstudio.payment_results r
                                             WHERE r.payment_id = p.id AND r.result = 'warning'
                                               AND r.settlement_id IS NULL),
                      'reviewReasons', ARRAY(SELECT r.review_reason FROM gradstudio.payment_receipts r
                                               JOIN gradstudio.payment_results result ON result.id = r.result_id
                                              WHERE r.payment_id = p.id AND r.review_reason IS NOT NULL
                                                AND result.settlement_id IS NULL
                                              ORDER BY r.result_id)
                    ) ORDER BY p.number), '[]'::json)
               FROM gradstudio.payments p WHERE p.booking_id = b.id) AS payments
       FROM gradstudio.bookings b
       JOIN gradstudio.users customer ON customer.id = b.customer_id
       JOIN gradstudio.packages package ON package.id = b.package_id
      WHERE ($1::boolean OR b.customer_id = $2) AND ($3::text IS NULL OR b.id = $3)
        AND ($4::text IS NULL OR EXISTS (
              SELECT 1 FROM gradstudio.payments requested
               WHERE requested.id = $4 AND requested.booking_id = b.id
                 AND ($1::boolean OR requested.customer_id = $2)
            ))
      ORDER BY b.number DESC`,
    [isAdmin(user), user.id, id, paymentId],
  );
  return rows;
}

// The booking without its payments, as the requests that change one answer it.
function showBooking(stored) {
  const booking = { ...stored };
  delete booking.scheduleVersion;
  delete booking.payments;
  return booking;
}

function showBookingWithPayments(stored) {
  return { ...showBooking(stored), payments: showPayments(stored, stored.payments, Date.now()) };
}

export async function listBookings(db, user) {
  return (await findBookings(db, user)).map(showBookingWithPayments);
}

// Both return undefined when the booking does not exist or belongs to another
// customer. The id must be a text that PostgreSQL can store.
export async function findBookingWithPayments(db, id, user) {
  const [stored] = await findBookings(db, user, id);
  return stored && showBookingWithPayments(stored);
}

export async function findBooking(db, id, user) {
  const [stored] = await findBookings(db, user, id);
  return stored && showBooking(stored);
}

// Read the requested payment and all its booking's attempts in one snapshot,
// because another attempt can affect the requested payment's retry state.
export async function findPaymentBooking(db, paymentId, user) {
  const [stored] = await findBookings(db, user, null, paymentId);
  if (!stored) return undefined;
  const { id, status, paymentStatus } = stored;
  const payment = showPayments(stored, stored.payments, Date.now()).find((item) => item.id === paymentId);
  return { payment, booking: { id, status, paymentStatus } };
}
