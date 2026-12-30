import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import {
  assertDelivery,
  assertPrivateOutput,
  command,
  forbidden,
  history,
  linh,
  moved,
  scenario,
  sent,
  snapshot,
  state,
  unauthorized,
  waiting,
  withSmtp,
} from './support/c8b-fixtures.js';

test('R9 reminder reads preserve the exact seeded order, status and data', () =>
  scenario(async (studio) => {
    await studio.positive();
    const before = await snapshot(studio);
    const response = await studio.list(studio.token('u-linh'));
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, [linh]);
    await studio.positive();
    assert.equal(await snapshot(studio), before);
  }));

test('S4 a customer with no reminders sees an empty list', () =>
  scenario(async (studio) => {
    await studio.positive();
    await studio.pool.query('UPDATE gradstudio.reminders SET stopped = true, state = $1 WHERE id = $2', [
      'needs_review',
      linh.id,
    ]);
    const response = await studio.list(studio.token('u-linh'));
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, []);
    await studio.positive();
  }));

test('S4 reminders reject missing, invalid and expired JWTs and other roles', () =>
  scenario(async (studio) => {
    await studio.positive();
    for (const bearer of [undefined, 'invalid-test-token', studio.token('u-khanh', 'customer', -1)]) {
      const response = await studio.list(bearer);
      assert.equal(response.status, 401);
      assert.deepEqual(response.body, unauthorized);
    }
    for (const [id, role] of [
      ['u-thao', 'admin'],
      ['u-tuan', 'staff'],
      ['u-superadmin', 'superadmin'],
    ]) {
      const response = await studio.list(studio.token(id, role));
      assert.equal(response.status, 403);
      assert.deepEqual(response.body, forbidden);
    }
  }));

for (const [label, clock, count] of [
  ['just before due', '2026-10-23T16:29:59+07:00', 0],
  ['exactly due', waiting.sendAt, 1],
  ['overdue', '2026-10-23T17:00:00+07:00', 1],
]) {
  test('R9 reminder worker honors the clock ' + label, () =>
    scenario(async (studio) => {
      await studio.positive();
      const unrelated = await snapshot(studio, [waiting.id]);
      await withSmtp(async (smtp) => {
        await assertPrivateOutput(studio, await command(studio, smtp));
        assert.equal(smtp.deliveries.length, count);
        if (count) await assertDelivery(studio, smtp.deliveries[0]);
        await studio.positive([history, count ? sent : waiting]);
        assert.equal((await state(studio)).state, count ? 'sent' : 'waiting');
        await command(studio, smtp);
        assert.equal(smtp.deliveries.length, count);
      });
      assert.equal(await snapshot(studio, [waiting.id]), unrelated);
    }, clock),
  );
}

test('R9 one invocation delivers multiple due reminders', () =>
  scenario(async (studio) => {
    await studio.positive();
    await studio.pool.query('UPDATE gradstudio.reminders SET state = $1 WHERE id = $2', ['waiting', history.id]);
    await withSmtp(async (smtp) => {
      await command(studio, smtp);
      assert.equal(smtp.deliveries.length, 2);
      assert.equal(smtp.deliveries.filter((message) => message.wire.includes(history.bookingId)).length, 1);
      assert.equal(smtp.deliveries.filter((message) => message.wire.includes(waiting.bookingId)).length, 1);
      await studio.positive([history, sent]);
    });
  }));

test('R9 stopped reminders stay hidden and sent history survives cancellation', () =>
  scenario(async (studio) => {
    await studio.positive();
    await studio.pool.query('UPDATE gradstudio.bookings SET status = $1 WHERE id = ANY($2::text[])', [
      'Đã hủy',
      [history.bookingId, waiting.bookingId],
    ]);
    await studio.pool.query('UPDATE gradstudio.reminders SET stopped = true WHERE id = $1', [waiting.id]);
    await studio.positive([history]);
    const before = await snapshot(studio);
    await withSmtp(async (smtp) => {
      await command(studio, smtp);
      assert.equal(smtp.attempts.length, 0);
    });
    assert.equal(await snapshot(studio), before);
  }));

test('R9 moved reminder uses its new due time and retains its original hours', () =>
  scenario(async (studio) => {
    await studio.positive();
    await studio.pool.query(
      'UPDATE gradstudio.reminders SET send_at = $1, text = $2, version = version + 1 WHERE id = $3',
      [moved.sendAt, moved.text, moved.id],
    );
    await studio.positive([history, moved]);
    await withSmtp(async (smtp) => {
      await command(studio, smtp);
      assert.equal(smtp.attempts.length, 0);
      await command(studio, smtp, moved.sendAt);
      assert.equal(smtp.deliveries.length, 1);
      await assertDelivery(studio, smtp.deliveries[0], moved);
    });
    assert.equal((await state(studio)).hours_before, 24);
  }));

test('R9 two overlapping workers send once without blocking booking reads', () =>
  scenario(async (studio) => {
    await studio.positive();
    await withSmtp(async (smtp) => {
      smtp.setMode('hold');
      const first = command(studio, smtp);
      // Attach the handler immediately and settle the process even if an assertion fails.
      const settled = first.then(
        () => null,
        (error) => error,
      );
      let failure;
      try {
        const deadline = Date.now() + 5000;
        while (smtp.attempts.length === 0 && Date.now() < deadline) await delay(20);
        assert.equal(smtp.attempts.length, 1, 'First worker reached DATA before acknowledgement');
        assert.equal((await state(studio)).state, 'sending');
        await command(studio, smtp);
        const booking = await studio.request('/api/bookings/GS-1022', studio.khanh);
        assert.equal(booking.status, 200);
        assert.equal(smtp.attempts.length, 1, 'Second worker ended during the first worker SMTP session');
        assert.equal(smtp.deliveries.length, 0);
      } finally {
        smtp.release();
        failure = await settled;
      }
      if (failure) {
        throw failure;
      }
      assert.equal(smtp.deliveries.length, 1);
      await studio.positive([history, sent]);
    });
  }));

test('R9 claim expiry uses database real time with a frozen story clock', () =>
  scenario(async (studio) => {
    await studio.positive();
    await studio.pool.query(
      'UPDATE gradstudio.reminders SET state = $1, claim_token = gen_random_uuid(), claim_expires_at = clock_timestamp() + $2::interval WHERE id = $3',
      ['claimed', '5 minutes', waiting.id],
    );
    await withSmtp(async (smtp) => {
      await command(studio, smtp);
      assert.equal(smtp.attempts.length, 0);
      assert.equal((await state(studio)).state, 'claimed');
      await studio.pool.query(
        'UPDATE gradstudio.reminders SET claim_expires_at = clock_timestamp() - $1::interval WHERE id = $2',
        ['1 second', waiting.id],
      );
      await command(studio, smtp);
      assert.equal(smtp.deliveries.length, 1);
      await studio.positive([history, sent]);
    });
  }));

test('R9 abandoned sending state needs review and is never reclaimed', () =>
  scenario(async (studio) => {
    await studio.positive();
    await studio.pool.query(
      'UPDATE gradstudio.reminders SET state = $1, claim_token = gen_random_uuid(), claim_expires_at = clock_timestamp() - $2::interval WHERE id = $3',
      ['sending', '1 hour', waiting.id],
    );
    await withSmtp(async (smtp) => {
      for (let run = 0; run < 2; run += 1) {
        const output = await command(studio, smtp);
        assert.ok(output.includes(waiting.bookingId), 'Review summary includes the booking ID');
        await assertPrivateOutput(studio, output);
        await studio.positive();
      }
      assert.equal(smtp.attempts.length, 0);
      assert.equal((await state(studio)).state, 'needs_review');
    });
  }));

test('R9 definite SMTP refusal is retried only on the next invocation', () =>
  scenario(async (studio) => {
    await studio.positive();
    await withSmtp(async (smtp) => {
      smtp.setMode('refuse');
      await assertPrivateOutput(studio, await command(studio, smtp));
      assert.equal(smtp.attempts.length, 1);
      assert.equal(smtp.deliveries.length, 0);
      assert.equal((await state(studio)).state, 'refused');
      await studio.positive();
      smtp.setMode('accept');
      await command(studio, smtp);
      assert.equal(smtp.deliveries.length, 1);
      await assertDelivery(studio, smtp.deliveries[0]);
      await studio.positive([history, sent]);
    });
  }));

test('R9 disconnect after DATA stays pending and is never automatically resent', () =>
  scenario(async (studio) => {
    await studio.positive();
    await withSmtp(async (smtp) => {
      smtp.setMode('disconnect');
      const first = await command(studio, smtp);
      assert.ok(first.includes(waiting.bookingId), 'First summary flags the uncertain booking');
      await assertPrivateOutput(studio, first);
      assert.equal((await state(studio)).state, 'needs_review');
      await studio.positive();
      smtp.setMode('accept');
      const second = await command(studio, smtp);
      assert.ok(second.includes(waiting.bookingId), 'Another process still flags the booking');
      await assertPrivateOutput(studio, second);
      assert.equal(smtp.attempts.length, 1);
      assert.equal(smtp.deliveries.length, 0);
      await studio.pool.query('UPDATE gradstudio.reminders SET stopped = true WHERE id = $1', [waiting.id]);
      await studio.positive([history]);
      await command(studio, smtp);
      assert.equal(smtp.attempts.length, 1);
    });
  }));
