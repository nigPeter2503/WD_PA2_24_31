// What a change of a booking does to its one reminder (docs/api/09-reminders.md).
//
// Each function is one statement, so a run that sends reminders at the same
// moment comes either before it or after it. A new version tells that run that
// what it reserved is out of date.

const MILESTONE_WORDS = { makeup: 'makeup', shoot: 'chụp' };

// The text of a reminder, also of the e-mail. The milestones come earliest first.
export function writeReminderText({ id, date, milestones }) {
  const steps = milestones.map(
    ({ kind, from, to, staffName, roomId, place }) =>
      `${MILESTONE_WORDS[kind]} ${from}–${to} với ${staffName}${roomId === null ? '' : ` tại ${place}`}`,
  );
  return `Nhắc lịch ${id}: ${steps.join(', ')}, ngày ${date.split('-').reverse().join('/')}.`;
}

// Moves a reminder that was certainly not sent, with the hours it was made with.
// One that was sent, or may have been, stays as the record of what went out.
export async function moveReminder(client, booking) {
  await client.query(
    `UPDATE gradstudio.reminders
        SET send_at = ($2::date + $3::time - make_interval(hours => hours_before)) AT TIME ZONE INTERVAL '7 hours',
            text = $4, state = 'waiting', version = version + 1, claim_token = NULL, claim_expires_at = NULL
      WHERE booking_id = $1 AND state IN ('waiting', 'claimed', 'refused')`,
    [booking.id, booking.date, booking.milestones[0].from, writeReminderText(booking)],
  );
}

// Takes a reminder that is not known to be sent out of the customer's list. The
// row stays. When its e-mail may be on its way, so does everything known about it.
export async function stopReminder(client, bookingId) {
  await client.query(
    `UPDATE gradstudio.reminders
        SET stopped = true, state = 'waiting', version = version + 1, claim_token = NULL, claim_expires_at = NULL
      WHERE booking_id = $1 AND state IN ('waiting', 'claimed', 'refused')`,
    [bookingId],
  );
  await client.query(
    `UPDATE gradstudio.reminders SET stopped = true
      WHERE booking_id = $1 AND state IN ('sending', 'needs_review')`,
    [bookingId],
  );
}
