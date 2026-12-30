import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { setUpC2a, USERS } from './support/c2a-fixtures.js';
import { changeAtOnce, countDoubleOccupancy, watchBookings, withFreshApp } from './support/c5a-fixtures.js';
import { withTransaction } from '../src/db.js';
import { setTimeout as delay } from 'node:timers/promises';

let context;

before(
  async () => {
    context = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await context?.tearDown();
  },
  { timeout: 30_000 },
);

const moves = {
  'GS-1019': { date: '2026-10-26', time: '14:00' },
  'GS-1022': { date: '2026-10-26', time: '15:00' },
};

async function waitForBlockedRequests(count) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const {
      rows: [row],
    } = await context.pool.query(
      'SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0',
    );
    if (row.count >= count) return;
    await delay(50);
  }
  assert.fail(`Expected ${count} blocked requests`);
}

for (const winner of Object.keys(moves)) {
  test(
    `R7 ${winner} takes the slot and the competing move leaves its booking unchanged`,
    { timeout: 60_000 },
    async () => {
      const loser = winner === 'GS-1019' ? 'GS-1022' : 'GS-1019';
      await withFreshApp(context, async (api) => {
        const control = await api.change(USERS.thao, winner, moves[winner]);
        assert.equal(control.status, 200);
      });
      await withFreshApp(context, async (api) => {
        const paymentBefore = await api.booking(USERS.thao, winner);
        assert.equal(paymentBefore.status, 200);
        const watched = await watchBookings(context, [winner, loser], async () => {
          let requests;
          await withTransaction(context.pool, async (client) => {
            await client.query('SELECT id FROM gradstudio.settings WHERE id = 1 FOR UPDATE');
            const first = api.change(USERS.thao, winner, moves[winner]);
            requests = [first];
            await waitForBlockedRequests(1);
            requests.push(api.change(USERS.thao, loser, moves[loser]));
            await waitForBlockedRequests(2);
          });
          const [accepted, refused] = await Promise.all(requests);
          return { accepted, refused };
        });
        assert.equal(watched.result.accepted.status, 200);
        assert.equal(watched.result.refused.status, 409);
        assert.equal(watched.result.refused.body.error.code, 'SCHEDULE_CLASH');
        assert.match(watched.result.refused.body.error.message, /Tuấn/);
        assert.equal(watched.bookings[winner].after.rows.date, '2026-10-26');
        assert.ok(watched.bookings[winner].after.scheduleVersion > watched.bookings[winner].before.scheduleVersion);
        assert.deepEqual(watched.bookings[loser].after, watched.bookings[loser].before);
        assert.equal(
          watched.bookings[winner].after.rows.paymentStatus,
          watched.bookings[winner].before.rows.paymentStatus,
        );
        const paymentAfter = await api.booking(USERS.thao, winner);
        assert.equal(paymentAfter.status, 200);
        assert.deepEqual(paymentAfter.body.payments, paymentBefore.body.payments);
        const reminderBefore = watched.bookings[winner].before.rows.reminder;
        const reminderAfter = watched.bookings[winner].after.rows.reminder;
        if (reminderBefore.state === 'sent') {
          assert.deepEqual(reminderAfter, reminderBefore);
        } else {
          assert.equal(reminderAfter.id, reminderBefore.id);
          assert.equal(reminderAfter.hoursBefore, reminderBefore.hoursBefore);
          assert.notEqual(reminderAfter.sendAt, reminderBefore.sendAt);
          assert.match(reminderAfter.text, /26\/10\/2026/);
        }
        assert.equal(await countDoubleOccupancy(context), 0);
        const oldCalendar = await api.resources(USERS.thao, watched.bookings[winner].before.rows.date);
        const newCalendar = await api.resources(USERS.thao, '2026-10-26');
        assert.equal(oldCalendar.status, 200);
        assert.equal(newCalendar.status, 200);
        assert.ok(JSON.stringify(newCalendar.body).includes(winner));
        assert.ok(!JSON.stringify(oldCalendar.body).includes(winner));
      });
    },
  );
}

test('R7 concurrent moves for the same photographer allow exactly one booking', { timeout: 60_000 }, async () => {
  await withFreshApp(context, async (api) => {
    const ids = Object.keys(moves);
    const watched = await watchBookings(context, ids, () =>
      changeAtOnce(context, ids, () => ids.map((id) => api.change(USERS.thao, id, moves[id]))),
    );
    assert.deepEqual(watched.result.responses.map((response) => response.status).sort(), [200, 409]);
    const winner = ids[watched.result.responses.findIndex((response) => response.status === 200)];
    const loser = ids.find((id) => id !== winner);
    assert.equal(watched.bookings[winner].after.rows.date, '2026-10-26');
    assert.ok(watched.bookings[winner].after.scheduleVersion > watched.bookings[winner].before.scheduleVersion);
    assert.deepEqual(watched.bookings[loser].after, watched.bookings[loser].before);
    assert.equal(await countDoubleOccupancy(context), 0);
  });
});

test('R7 changing the shoot time updates the saved milestones', { timeout: 60_000 }, async () => {
  await withFreshApp(context, async (api) => {
    const watched = await watchBookings(context, ['GS-1019'], () =>
      api.change(USERS.thao, 'GS-1019', { date: '2026-10-26', time: '15:00' }),
    );
    assert.equal(watched.result.status, 200);
    assert.notDeepEqual(
      watched.bookings['GS-1019'].after.rows.milestones,
      watched.bookings['GS-1019'].before.rows.milestones,
    );
  });
});
