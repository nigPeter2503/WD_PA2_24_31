import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actors,
  ageAttempt,
  alignSecondPendingBooking,
  assertBody,
  assertError,
  assertReviewHold,
  assertSettlement,
  assertStart,
  changedTables,
  confirm,
  contradiction,
  createStoryBooking,
  effects,
  errors,
  extraReceiptMessage,
  hiddenPayment,
  notVerified,
  occupySeededStaff,
  otherKey,
  pending,
  readState,
  releaseSeededStaff,
  result,
  resultField,
  reviewMessage,
  scenario,
  sendBody,
  settleSeeded,
  slotTakenMessage,
  validation,
  withoutSignature,
} from './support/c6b-fixtures.js';

const huy = ['u-gia-huy', 'customer'];

function checkEffects(state, counts) {
  for (const [key, expected] of Object.entries(counts)) {
    assert.equal(Array.isArray(state[key]) ? state[key].length : state[key], expected, key);
  }
}

function finalFailure(studio, started, responseCode = '24') {
  return result(studio, started, {
    vnp_ResponseCode: responseCode,
    vnp_TransactionStatus: '02',
    vnp_TransactionNo: '0',
  });
}

test('R4 E18 confirmed GS-1024 deposit records one receipt, holds the slot and creates both jobs and one reminder', () =>
  scenario(async (studio) => {
    await createStoryBooking(studio.api);
    const start = assertStart(await studio.api.start('GS-1024'), 'GS-1024', 540000);
    const before = await readState(studio);
    const applied = assertSettlement(await confirm(studio.api, result(studio, start)), start, 'applied');

    const state = await effects(studio, 'GS-1024');
    checkEffects(state, { attempts: 1, failures: 0, receipts: 1, applications: 1, jobs: 2, reminders: 1 });
    assert.deepEqual(state.jobs, [
      {
        id: 'GS-1024-makeup',
        kind: 'makeup',
        date: '2026-10-24',
        staffId: 'u-mai',
        roomId: null,
        place: 'Khu makeup',
        status: 'Chưa bắt đầu',
        from: '13:00',
        to: '14:00',
      },
      {
        id: 'GS-1024-shoot',
        kind: 'shoot',
        date: '2026-10-24',
        staffId: 'u-tuan',
        roomId: 'room-b',
        place: 'Phòng B',
        status: 'Chưa bắt đầu',
        from: '14:00',
        to: '16:00',
      },
    ]);
    assert.deepEqual(state.reminders, [
      {
        id: 'GS-1024-R1',
        state: 'waiting',
        stopped: false,
        hours: 24,
        sendAt: '2026-10-23T13:00:00+07:00',
        channels: ['Email', 'Trong tài khoản'],
        text: 'Nhắc lịch GS-1024: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 24/10/2026.',
      },
    ]);
    const {
      rows: [receipt],
    } = await studio.pool.query(
      `SELECT r.amount, r.currency, r.review_reason AS "reviewReason"
       FROM gradstudio.payment_receipts r JOIN gradstudio.payment_applications a ON a.receipt_id = r.result_id
      WHERE a.payment_id = $1`,
      [start.payment.id],
    );
    assert.deepEqual(receipt, { amount: 540000, currency: 'VND', reviewReason: null });
    assertBody(await studio.api.read(start.payment.id), 200, applied, 'E17 committed deposit');
    const calendar = await studio.api.request('get', '/api/resources?date=2026-10-24', actors.admin);
    assert.equal(calendar.status, 200);
    for (const [list, id, from, to] of [
      ['staff', 'u-mai', '13:00', '14:00'],
      ['staff', 'u-tuan', '14:00', '16:00'],
      ['rooms', 'room-b', '14:00', '16:00'],
    ]) {
      const busy = calendar.body[list].find((resource) => resource.id === id)?.busy;
      assert.ok(
        busy?.some((slot) => slot.bookingId === 'GS-1024' && slot.from === from && slot.to === to),
        id + ' holds the paid slot',
      );
    }
    assert.deepEqual(changedTables(before, await readState(studio)), [
      'bookings',
      'jobs',
      'payment_applications',
      'payment_receipts',
      'payment_results',
      'payments',
      'reminders',
    ]);
  }));

test('S4 E18 authenticates before parsing and hides another customer payment', () =>
  scenario(async (studio) => {
    const { text } = await settleSeeded(studio);
    const before = await readState(studio);
    assertError(await sendBody(studio.api, {}, null), 401, errors.unauthorized);
    for (const actor of [actors.admin, actors.staff, actors.superadmin]) {
      assertError(await sendBody(studio.api, {}, actor), 403, errors.forbidden);
      assertError(await confirm(studio.api, text, actor), 403, errors.forbidden);
    }
    assertError(await confirm(studio.api, text, actors.khanh), 404, hiddenPayment);
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R8 E18 rejects invalid return text and ignores the browser own success fields', () =>
  scenario(async (studio) => {
    await settleSeeded(studio);
    await studio.reseed();
    const start = assertStart(await studio.api.start());
    const before = await readState(studio);
    for (const [body, message] of [
      [{ status: 'success', result: 'success', amount: 207000 }, resultField.missing],
      [{ gatewayResult: {} }, resultField.type],
      [{ gatewayResult: 'a'.repeat(4097) }, resultField.long],
      [{ gatewayResult: 'a=%ZZ' }, resultField.format],
      [{ gatewayResult: 'a=one&%61=two' }, resultField.format],
      [{ gatewayResult: 'a=with space' }, resultField.format],
      [{ gatewayResult: '?vnp_Amount=20700000' }, resultField.format],
    ]) {
      assertError(await sendBody(studio.api, body), 400, validation(message));
    }
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    assertSettlement(
      await sendBody(studio.api, { gatewayResult: result(studio, start), amount: 1, status: 'failed' }),
      start,
      'applied',
    );
  }));

test('R8 E18 verifies the signature before looking up the reference or replaying an applied result', () =>
  scenario(async (studio) => {
    const { started, text, expected } = await settleSeeded(studio);
    const before = await readState(studio);
    const unknown = { vnp_TxnRef: 'SYNTHETICUNKNOWNREF' };
    for (const gatewayResult of [
      withoutSignature(text),
      text.replace(/([a-f\d])$/, (digit) => (digit === 'a' ? 'b' : 'a')),
      text.replace('vnp_Amount=20700000', 'vnp_Amount=1'),
      result(studio, started, {}, otherKey()),
      result(studio, started, unknown, otherKey()),
    ]) {
      assertError(await confirm(studio.api, gatewayResult), 400, notVerified);
    }
    assertError(await confirm(studio.api, result(studio, started, unknown)), 404, hiddenPayment);
    assertBody(await confirm(studio.api, text), 200, expected, 'E18 verified replay after refusals');
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R3 E18 binds the signed amount, currency and merchant to the attempt', () =>
  scenario(async (studio) => {
    await settleSeeded(studio);
    await studio.reseed();
    const start = assertStart(await studio.api.start());
    const before = await readState(studio);
    for (const override of [
      { vnp_Amount: '1' },
      { vnp_Amount: '020700000' },
      { vnp_CurrCode: 'USD' },
      { vnp_TmnCode: 'OTHERPAY' },
    ]) {
      assertError(await confirm(studio.api, result(studio, start, override)), 400, notVerified);
    }
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    assertSettlement(await confirm(studio.api, result(studio, start, { vnp_CurrCode: 'VND' })), start, 'applied');
  }));

test('R8 E18 verified cancellation and declined card change only the attempt and allow a new start', () =>
  scenario(async (studio) => {
    for (const code of ['24', '51']) {
      await studio.reseed();
      const start = assertStart(await studio.api.start());
      const before = await readState(studio);
      const text = finalFailure(studio, start, code);
      const failed = assertSettlement(await confirm(studio.api, text), start, 'failed');
      assert.deepEqual(changedTables(before, await readState(studio)), ['payment_results', 'payments']);
      checkEffects(await effects(studio, 'GS-1018'), {
        attempts: 1,
        failures: 1,
        receipts: 0,
        applications: 0,
        jobs: 0,
        reminders: 0,
      });
      const settled = await readState(studio);
      assertBody(await confirm(studio.api, text), 200, failed, 'Failure replay is idempotent');
      assertBody(
        await confirm(studio.api, finalFailure(studio, start, '65')),
        200,
        failed,
        'Different final failure is unchanged',
      );
      assert.deepEqual(changedTables(settled, await readState(studio)), []);
      const next = await studio.api.start();
      assert.equal(next.status, 201, 'A verified final failure permits a fresh attempt');
      assert.equal(next.body.payment?.id, 'pay-1018-2');
      checkEffects(await effects(studio, 'GS-1018'), { attempts: 2, failures: 1, receipts: 0, jobs: 0, reminders: 0 });
    }
  }));

test('R8 E18 leaves ordinary inconclusive results unchanged and refuses missing or invalid required codes', () =>
  scenario(async (studio) => {
    await settleSeeded(studio);
    await studio.reseed();
    const start = assertStart(await studio.api.start());
    const before = await readState(studio);
    for (const [fields, status, error] of [
      [{ vnp_ResponseCode: '24', vnp_TransactionStatus: '01' }, 409, pending],
      [{ vnp_ResponseCode: '99', vnp_TransactionStatus: '02' }, 409, pending],
      [{ vnp_ResponseCode: '24', vnp_TransactionStatus: undefined }, 400, notVerified],
      [{ vnp_ResponseCode: 'abc', vnp_TransactionStatus: '02' }, 400, notVerified],
    ]) {
      assertError(await confirm(studio.api, result(studio, start, fields)), status, error);
    }
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    assertSettlement(await confirm(studio.api, result(studio, start)), start, 'applied');
  }));

test('R8 E18 exact replay across app recreation and numeric transaction aliases do not write twice', () =>
  scenario(async (studio) => {
    const { started, text, expected } = await settleSeeded(studio);
    const before = await readState(studio);
    await studio.withApp(async (api) => {
      assertBody(await confirm(api, text), 200, expected, 'E18 exact replay after app recreation');
      assertBody(
        await confirm(api, result(studio, started, { vnp_TransactionNo: '000410001' })),
        200,
        expected,
        'E18 replay of the same numeric transaction',
      );
    });
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    checkEffects(await effects(studio, 'GS-1018'), { receipts: 1, applications: 1, jobs: 1, reminders: 1 });
  }));

test('R8 E18 concurrent copies of a signed result apply the deposit once', () =>
  scenario(async (studio) => {
    const start = assertStart(await studio.api.start());
    const text = result(studio, start);
    const responses = await Promise.all([1, 2, 3].map(() => confirm(studio.api, text)));
    for (const response of responses) assertSettlement(response, start, 'applied');
    checkEffects(await effects(studio, 'GS-1018'), {
      attempts: 1,
      failures: 0,
      receipts: 1,
      applications: 1,
      jobs: 1,
      reminders: 1,
    });
  }));

test('R8 E18 a second receipt preserves the applied message and a new failure cannot reverse it', () =>
  scenario(async (studio) => {
    const { started } = await settleSeeded(studio);
    const before = await effects(studio, 'GS-1018');
    const second = result(studio, started, { vnp_TransactionNo: '410002' });
    const expected = assertSettlement(await confirm(studio.api, second), started, 'applied', { needsReview: true });
    assert.deepEqual(await effects(studio, 'GS-1018'), { ...before, receipts: 2 });
    const after = await readState(studio);
    assertError(await confirm(studio.api, finalFailure(studio, started)), 409, contradiction);
    assertBody(await confirm(studio.api, second), 200, expected, 'Second receipt replay');
    assertBody(await studio.api.read(started.payment.id), 200, expected, 'Second receipt retains the applied view');
    assert.deepEqual(changedTables(after, await readState(studio)), []);
  }));

test('R8 E18 late success after a recorded failure is kept for review and old failure replay cannot reverse it', () =>
  scenario(async (studio) => {
    const start = assertStart(await studio.api.start());
    const first = finalFailure(studio, start);
    assertSettlement(await confirm(studio.api, first), start, 'failed');
    const expected = assertSettlement(await confirm(studio.api, result(studio, start)), start, 'review');
    checkEffects(await effects(studio, 'GS-1018'), {
      attempts: 1,
      failures: 1,
      receipts: 1,
      applications: 0,
      jobs: 0,
      reminders: 0,
    });
    const before = await readState(studio);
    assertBody(await confirm(studio.api, first), 200, expected, 'Recorded failure replay after review');
    await assertReviewHold(studio, start, expected);
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R8 E18 expiry alone does not prevent a verified late result from settling the attempt', () =>
  scenario(async (studio) => {
    for (const outcome of ['applied', 'failed']) {
      await studio.reseed();
      const start = assertStart(await studio.api.start());
      await ageAttempt(studio, start.payment.id);
      const expired = await studio.api.read(start.payment.id);
      assert.equal(expired.status, 200);
      assert.equal(expired.body.payment?.outcome, 'unknown');
      const expiresAt = expired.body.payment.expiresAt;
      const text = outcome === 'applied' ? result(studio, start) : finalFailure(studio, start);
      assertSettlement(await confirm(studio.api, text), start, outcome, { expiresAt });
      if (outcome === 'applied') {
        checkEffects(await effects(studio, 'GS-1018'), { receipts: 1, applications: 1, jobs: 1, reminders: 1 });
      } else {
        const retry = await studio.api.start();
        assert.equal(retry.status, 201, 'Verified final failure after expiry opens a fresh attempt');
        assert.equal(retry.body.payment?.id, 'pay-1018-2');
        checkEffects(await effects(studio, 'GS-1018'), {
          attempts: 2,
          failures: 1,
          receipts: 0,
          applications: 0,
          jobs: 0,
          reminders: 0,
        });
      }
    }
  }));

test('R8 E18 a possible debit persists a review hold without a receipt or payment success', () =>
  scenario(async (studio) => {
    for (const fields of [
      { vnp_ResponseCode: '07', vnp_TransactionStatus: undefined },
      { vnp_TransactionStatus: '02' },
      { vnp_TransactionNo: undefined },
      { vnp_TransactionNo: '0000' },
    ]) {
      await studio.reseed();
      const start = assertStart(await studio.api.start());
      const text = result(studio, start, fields);
      const expected = assertSettlement(await confirm(studio.api, text), start, 'warning');
      checkEffects(await effects(studio, 'GS-1018'), {
        attempts: 1,
        failures: 0,
        receipts: 0,
        applications: 0,
        jobs: 0,
        reminders: 0,
      });
      const before = await readState(studio);
      await assertReviewHold(studio, start, expected);
      assertBody(await confirm(studio.api, text), 200, expected, 'Stored review warning replays without another write');
      assert.deepEqual(changedTables(before, await readState(studio)), []);
    }
  }));

test('R8 E18 a warning after a previous failure blocks both fresh starts and the existing replacement', () =>
  scenario(async (studio) => {
    const initial = assertStart(await studio.api.start());
    assertSettlement(await confirm(studio.api, finalFailure(studio, initial)), initial, 'failed');
    const replacement = await studio.api.start();
    assert.equal(replacement.status, 201);
    assert.equal(replacement.body.payment?.id, 'pay-1018-2');
    const suspected = result(studio, initial, { vnp_ResponseCode: '07', vnp_TransactionStatus: '04' });
    const expected = assertSettlement(await confirm(studio.api, suspected), initial, 'warning', {
      previousOutcome: 'failed',
    });
    await assertReviewHold(studio, initial, expected);
    const eventual = assertSettlement(await confirm(studio.api, result(studio, initial)), initial, 'review', {
      message: reviewMessage,
    });
    await assertReviewHold(studio, initial, eventual);
    checkEffects(await effects(studio, 'GS-1018'), {
      attempts: 2,
      failures: 1,
      receipts: 1,
      applications: 0,
      jobs: 0,
      reminders: 0,
    });
  }));

test('R8 E18 a transaction number bound to another attempt cannot close this one as failed', () =>
  scenario(async (studio) => {
    await settleSeeded(studio);
    const other = assertStart(await studio.api.start('GS-1023', huy), 'GS-1023', 1005000);
    const conflicting = result(studio, other, {
      vnp_ResponseCode: '24',
      vnp_TransactionStatus: '02',
      vnp_TransactionNo: '000410001',
    });
    const expected = assertSettlement(await confirm(studio.api, conflicting, huy), other, 'warning');
    await assertReviewHold(studio, other, expected, huy);
    checkEffects(await effects(studio, 'GS-1018'), { receipts: 1, applications: 1 });
    checkEffects(await effects(studio, 'GS-1023'), {
      attempts: 1,
      failures: 0,
      receipts: 0,
      applications: 0,
      jobs: 0,
      reminders: 0,
    });
  }));

test('R4 E18 rechecks both staff and room and never silently applies a reviewed deposit later', () =>
  scenario(async (studio) => {
    for (const roomOnly of [false, true]) {
      await studio.reseed();
      const start = assertStart(await studio.api.start());
      const text = result(studio, start);
      await occupySeededStaff(studio, { roomOnly });
      const expected = assertSettlement(await confirm(studio.api, text), start, 'review', {
        message: slotTakenMessage,
      });
      checkEffects(await effects(studio, 'GS-1018'), { receipts: 1, applications: 0, jobs: 0, reminders: 0 });
      await releaseSeededStaff(studio);
      const before = await readState(studio);
      assertBody(
        await confirm(studio.api, text),
        200,
        expected,
        'Original receipt stays in review after the slot is free',
      );
      assert.deepEqual(changedTables(before, await readState(studio)), []);
      const latest = assertSettlement(
        await confirm(studio.api, result(studio, start, { vnp_TransactionNo: '410002' })),
        start,
        'review',
        { message: reviewMessage },
      );
      await assertReviewHold(studio, start, latest);
      checkEffects(await effects(studio, 'GS-1018'), { receipts: 2, applications: 0, jobs: 0, reminders: 0 });
    }
  }));

test('R4 E18 two paid deposits for one slot yield one allocation and one preserved review receipt', () =>
  scenario(async (studio) => {
    await alignSecondPendingBooking(studio);
    const first = assertStart(await studio.api.start());
    const second = assertStart(await studio.api.start('GS-1023', huy), 'GS-1023', 1005000);
    const attempts = [first, second];
    const responses = await Promise.all([
      confirm(studio.api, result(studio, first)),
      confirm(studio.api, result(studio, second, { vnp_TransactionNo: '410002' }), huy),
    ]);
    for (const response of responses) assert.equal(response.status, 200, 'Authorized E18 competing deposit status');
    const winner = responses.findIndex((response) => response.body.payment?.outcome === 'applied');
    assert.ok(winner >= 0, 'One deposit is applied');
    assertSettlement(responses[winner], attempts[winner], 'applied');
    assertSettlement(responses[1 - winner], attempts[1 - winner], 'review', { message: slotTakenMessage });
    checkEffects(await effects(studio, attempts[winner].payment.bookingId), {
      receipts: 1,
      applications: 1,
      jobs: 1,
      reminders: 1,
    });
    checkEffects(await effects(studio, attempts[1 - winner].payment.bookingId), {
      receipts: 1,
      applications: 0,
      jobs: 0,
      reminders: 0,
    });
  }));

test('R8 E18 a late payment for an already paid installment remains a second receipt only', () =>
  scenario(async (studio) => {
    const original = assertStart(await studio.api.start());
    assertSettlement(await confirm(studio.api, finalFailure(studio, original)), original, 'failed');
    const retry = await studio.api.start();
    assert.equal(retry.status, 201);
    assert.equal(retry.body.payment?.id, 'pay-1018-2');
    const replacement = {
      payment: retry.body.payment,
      reference: new URL(retry.body.redirectUrl).searchParams.get('vnp_TxnRef'),
    };
    assertSettlement(await confirm(studio.api, result(studio, replacement)), replacement, 'applied');
    assertSettlement(
      await confirm(studio.api, result(studio, original, { vnp_TransactionNo: '410002' })),
      original,
      'review',
      { isAlreadyPaid: true, message: extraReceiptMessage },
    );
    checkEffects(await effects(studio, 'GS-1018'), {
      attempts: 2,
      receipts: 2,
      applications: 1,
      jobs: 1,
      reminders: 1,
    });
  }));
