import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createApp } from '../src/app.js';
import { assertDelivery, command, history, scenario, sent, waiting, withSmtp } from './support/c8b-fixtures.js';
import { withHttpServer } from './support/http.js';

// docs/api/09-reminders.md, "When the booking changes": a finished booking gets no
// reminder. GS-1020 is paid in the seed, so its link and Nhận ảnh finish it over HTTP.

const unsent = { ...history, emailStatus: 'Chờ gửi' };

// The seed has sent the reminder of GS-1020. Here no run has taken it yet.
async function leaveUnsent(studio, sendAt = history.sendAt) {
  const { rowCount } = await studio.pool.query(
    "UPDATE gradstudio.reminders SET state = 'waiting', send_at = $2 WHERE id = $1",
    [history.id, sendAt],
  );
  assert.equal(rowCount, 1);
}

async function finish(studio) {
  const app = createApp({ config: studio.config, pool: studio.pool });
  await withHttpServer(app, async (client) => {
    const link = await client
      .put('/api/bookings/GS-1020/final-link')
      .set('Authorization', 'Bearer ' + studio.token('u-thao', 'admin'))
      .send({ finalLink: 'https://files.example.test/GS-1020' });
    assert.equal(link.status, 200, 'The Admin adds the link of GS-1020');
    const received = await client.post('/api/bookings/GS-1020/receive').set('Authorization', 'Bearer ' + studio.khanh);
    assert.equal(received.status, 200, 'Khánh receives the photos');
    assert.equal(received.body.status, 'Hoàn thành');
  });
}

test('R9 a finished booking gets no reminder and the due one of another booking still goes out', () =>
  scenario(async (studio) => {
    await leaveUnsent(studio);
    await studio.positive([unsent, waiting]);
    await finish(studio);
    await studio.positive([waiting]);
    await withSmtp(async (smtp) => {
      await command(studio, smtp);
      assert.equal(smtp.deliveries.length, 1, 'Only GS-1022 is reminded');
      await assertDelivery(studio, smtp.deliveries[0]);
      await studio.positive([sent]);
      await command(studio, smtp);
      assert.equal(smtp.attempts.length, 1, 'A second run sends nothing');
    });
  }));

test('R9 a booking that finishes during a run gets no reminder from that run', () =>
  scenario(async (studio) => {
    // Due after GS-1022, so the run has found it before it waits for the mail server.
    const later = { ...unsent, sendAt: '2026-10-23T16:45:00+07:00' };
    await leaveUnsent(studio, later.sendAt);
    await studio.positive([waiting, later]);
    await withSmtp(async (smtp) => {
      smtp.setMode('hold');
      const settled = command(studio, smtp).then(
        () => null,
        (error) => error,
      );
      let failure;
      try {
        const deadline = Date.now() + 5000;
        while (smtp.attempts.length === 0 && Date.now() < deadline) await delay(20);
        assert.equal(smtp.attempts.length, 1, 'The run waits for the answer about GS-1022');
        await finish(studio);
      } finally {
        smtp.setMode('accept');
        smtp.release();
        failure = await settled;
      }

      if (failure) {
        throw failure;
      }
      assert.equal(smtp.deliveries.length, 1, 'Only GS-1022 is reminded');
      await assertDelivery(studio, smtp.deliveries[0]);
      await studio.positive([sent]);
    });
  }));
