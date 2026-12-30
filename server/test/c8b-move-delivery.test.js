import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { runReminders } from '../src/reminders.js';
import { setUpC2a, USERS } from './support/c2a-fixtures.js';
import { withFreshApp } from './support/c5a-fixtures.js';

let context;

before(async () => {
  context = await setUpC2a();
});

after(async () => {
  await context?.tearDown();
});

test('R9 a definite SMTP refusal after a move keeps the new reminder time', { timeout: 30_000 }, async () => {
  await withFreshApp(context, async (api) => {
    const booking = await api.booking(USERS.thao, 'GS-1022');
    assert.equal(booking.status, 200);

    let beginDelivery;
    let refuseDelivery;
    const started = new Promise((resolve) => {
      beginDelivery = resolve;
    });
    const reply = new Promise((resolve) => {
      refuseDelivery = resolve;
    });
    const transport = {
      async sendMail() {
        beginDelivery();
        await reply;
        const error = new Error('SMTP refused');
        error.responseCode = 550;
        throw error;
      },
    };
    const delivery = runReminders({
      pool: context.pool,
      transport,
      mailFrom: 'reminder@gradstudio.test',
      appNow: '2026-10-23T17:00:00+07:00',
    });
    try {
      await started;
      const response = await api.change(USERS.thao, 'GS-1022', { date: '2026-10-24', time: '18:00' });
      assert.equal(response.status, 200);
    } finally {
      refuseDelivery();
      await delivery;
    }

    const {
      rows: [reminder],
    } = await context.pool.query(
      `SELECT state, stopped, hours_before, text,
              to_char(send_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS') AS send_at
         FROM gradstudio.reminders WHERE booking_id = $1`,
      ['GS-1022'],
    );
    assert.equal(reminder.state, 'waiting');
    assert.equal(reminder.stopped, false);
    assert.equal(reminder.hours_before, 24);
    assert.equal(reminder.send_at, '2026-10-23T18:00:00');
    assert.match(reminder.text, /18:00–19:00/);
  });
});
