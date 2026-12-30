import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actors,
  ageAttempt,
  assertBody,
  assertError,
  assertReviewHold,
  assertSettlement,
  assertStart,
  changedTables,
  confirm,
  effects,
  errors,
  expectedSettlement,
  occupySeededStaff,
  readState,
  result,
  reviewMessage,
  scenario,
  settleSeeded,
  slotTakenMessage,
} from './support/c6b-fixtures.js';
import {
  applied as appliedRemainder,
  assertStart as assertRemainderStart,
  booking as remainderBooking,
  choose,
  needChoice,
  needShoot,
  reviewed as reviewedRemainder,
  setShoot,
  start as startRemainder,
  withRemainder,
} from './support/c6c-fixtures.js';

// docs/api/06-payments.md, POST /api/payments/:id/settle: what an Admin records about
// a payment that needs review. Gateway results are signed with the scenario's own key.

const FREE_TIME = { date: '2026-11-02', time: '14:00' };
const RETRY = 'Thanh toán chưa thành công, bạn có thể thử lại.';
const REFUNDED = 'Studio đã hoàn lại khoản tiền này.';
const CANCELLED_MONEY = 'Đã nhận tiền nhưng booking đã hủy. Studio sẽ đối soát và liên hệ với bạn.';

function settle(api, id, action, actor = actors.admin) {
  return api.request('post', '/api/payments/' + id + '/settle', actor).send({ action });
}

function invalidState(message) {
  return { code: 'INVALID_STATE', message };
}

function stillPayable(id) {
  return invalidState('Giao dịch ' + id + ' còn hạn thanh toán, chưa thể đối soát.');
}

function nothingToSettle(id) {
  return invalidState('Giao dịch ' + id + ' không cần đối soát.');
}

function hasMoney(id) {
  return invalidState('Giao dịch ' + id + ' đã nhận tiền. Hãy áp dụng hoặc ghi nhận đã hoàn tiền.');
}

function hasNoMoney(id) {
  return invalidState('Giao dịch ' + id + ' chưa có khoản tiền nào cần xử lý.');
}

async function change(api, id, body) {
  const response = await api.request('patch', '/api/bookings/' + id, actors.admin).send(body);
  assert.equal(response.status, 200, 'The Admin changes the booking');
}

// Ageing an attempt also changes the expiry that its answers show.
async function expire(studio, started) {
  await ageAttempt(studio, started.payment.id);
  const read = await studio.api.read(started.payment.id);
  assert.equal(read.body.payment.outcome, 'unknown', 'The attempt has expired without a result');
  return { ...started, payment: { ...started.payment, expiresAt: read.body.payment.expiresAt } };
}

async function assertOnlyPaymentsChanged(studio, before) {
  const changed = changedTables(before, await readState(studio));
  assert.ok(
    changed.length > 0 && changed.every((name) => name.startsWith('payment')),
    'Only payment records change: ' + changed,
  );
}

async function assertUnchanged(studio, before) {
  assert.deepEqual(changedTables(before, await readState(studio)), [], 'A refused settlement changes nothing');
}

const failure = { vnp_ResponseCode: '24', vnp_TransactionStatus: '02', vnp_TransactionNo: '0' };

test('R8 an Admin closes an expired attempt as not received, then the customer starts a new deposit', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const open = assertStart(await api.start());
    const early = await readState(studio);
    assertError(await settle(api, open.payment.id, 'not_received'), 409, stillPayable(open.payment.id));
    await assertUnchanged(studio, early);

    const started = await expire(studio, open);
    assertError(await api.start(), 409, errors.pending);
    const before = await readState(studio);
    for (const action of ['apply', 'refunded']) {
      assertError(await settle(api, started.payment.id, action), 409, hasNoMoney(started.payment.id));
    }
    await assertUnchanged(studio, before);

    assertSettlement(await settle(api, started.payment.id, 'not_received'), started, 'failed', { message: RETRY });
    await assertOnlyPaymentsChanged(studio, before);
    assertError(await settle(api, started.payment.id, 'not_received'), 409, nothingToSettle(started.payment.id));

    const next = await api.start();
    assert.equal(next.status, 201, 'The customer can start a new attempt');
    assert.equal(next.body.payment.id, 'pay-1018-2');
    const reference = new URL(next.body.redirectUrl).searchParams.get('vnp_TxnRef');
    assertSettlement(await confirm(api, result(studio, { ...next.body, reference })), next.body, 'applied');
  }));

test('R8 a move or a cancellation does not let an Admin close an attempt that can still be paid', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const open = assertStart(await api.start());
    await change(api, 'GS-1018', FREE_TIME);
    assertError(await settle(api, open.payment.id, 'not_received'), 409, stillPayable(open.payment.id));
    const started = await expire(studio, open);
    assertSettlement(await settle(api, started.payment.id, 'not_received'), started, 'failed', { message: RETRY });
    const next = await api.start('GS-1018', actors.linh, { kind: 'deposit', ...FREE_TIME });
    assert.equal(next.status, 201, 'The new schedule gets its own attempt');
  }));

test('R8 money that arrives after an attempt was closed waits for review and is applied once', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const started = await expire(studio, assertStart(await api.start()));
    assertSettlement(await settle(api, started.payment.id, 'not_received'), started, 'failed', { message: RETRY });
    const signed = result(studio, started);
    const reviewed = assertSettlement(await confirm(api, signed), started, 'review', { message: reviewMessage });
    await assertReviewHold(studio, started, reviewed);
    const before = await readState(studio);
    assertError(await settle(api, started.payment.id, 'not_received'), 409, hasMoney(started.payment.id));
    await assertUnchanged(studio, before);

    assertSettlement(await settle(api, started.payment.id, 'apply'), started, 'applied');
    const settled = await readState(studio);
    assertSettlement(await confirm(api, signed), started, 'applied');
    assertError(await settle(api, started.payment.id, 'apply'), 409, nothingToSettle(started.payment.id));
    await assertUnchanged(studio, settled);
  }));

test('R4 an Admin applies a reviewed deposit after moving the booking to a free time', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const started = assertStart(await api.start());
    await occupySeededStaff(studio);
    assertSettlement(await confirm(api, result(studio, started)), started, 'review', { message: slotTakenMessage });
    const waiting = await effects(studio, 'GS-1018');
    const before = await readState(studio);
    assertError(await settle(api, started.payment.id, 'apply'), 409, {
      code: 'SCHEDULE_CLASH',
      message: 'Giờ đã chốt không còn trống, hãy đổi giờ booking trước khi áp dụng khoản tiền.',
    });
    await assertUnchanged(studio, before);

    await change(api, 'GS-1018', FREE_TIME);
    const expected = assertSettlement(await settle(api, started.payment.id, 'apply'), started, 'applied');
    assertBody(await api.read(started.payment.id), 200, expected, 'The customer reads the applied deposit');
    const held = await effects(studio, 'GS-1018');
    assert.deepEqual({ ...held, jobs: [], reminders: [] }, { ...waiting, applications: 1 });
    assert.deepEqual(
      held.jobs.map(({ id, date, from, to, staffId, status }) => ({ id, date, from, to, staffId, status })),
      [
        {
          id: 'GS-1018-shoot',
          date: FREE_TIME.date,
          from: '14:00',
          to: '15:00',
          staffId: 'u-tuan',
          status: 'Chưa bắt đầu',
        },
      ],
    );
    assert.deepEqual(
      held.reminders.map(({ id, state, sendAt }) => ({ id, state, sendAt })),
      [{ id: 'GS-1018-R1', state: 'waiting', sendAt: '2026-11-01T14:00:00+07:00' }],
    );
  }));

test('R6 an Admin applies a reviewed remainder only when the shoot is done and a photo is chosen', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const started = assertRemainderStart(await startRemainder(api));
    await setShoot(api, 'Đang thực hiện');
    assertBody(
      await confirm(api, result(studio, started)),
      200,
      reviewedRemainder(started),
      'The remainder waits for review',
    );
    const before = await readState(studio);
    assertError(await settle(api, started.payment.id, 'apply'), 409, needShoot);
    await assertUnchanged(studio, before);
    await setShoot(api, 'Đã xong');
    await choose(api, []);
    assertError(await settle(api, started.payment.id, 'apply'), 409, needChoice);
    await choose(api, ['GS-1019-P02']);
    assertBody(
      await settle(api, started.payment.id, 'apply'),
      200,
      appliedRemainder(started),
      'The remainder is applied',
    );
    assertError(await startRemainder(api), 409, invalidState('Booking ' + remainderBooking.id + ' đã thanh toán đủ.'));
  }));

test('R8 money that was given back lets the customer pay again and is never applied', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const started = assertStart(await api.start());
    assertSettlement(await confirm(api, result(studio, started, failure)), started, 'failed');
    const signed = result(studio, started);
    assertSettlement(await confirm(api, signed), started, 'review', { message: reviewMessage });
    const before = await readState(studio);
    const refunded = {
      payment: {
        ...started.payment,
        status: 'Thành công',
        outcome: 'refunded',
        needsReview: false,
        canRetry: true,
        message: REFUNDED + ' Bạn có thể thanh toán lại.',
      },
      booking: { id: 'GS-1018', status: 'Chờ cọc 30%', paymentStatus: 'Chưa thanh toán' },
    };
    assertBody(await settle(api, started.payment.id, 'refunded'), 200, refunded, 'The refund is recorded');
    await assertOnlyPaymentsChanged(studio, before);
    const settled = await readState(studio);
    assertBody(await confirm(api, signed), 200, refunded, 'The settled result is a repetition');
    assertError(await settle(api, started.payment.id, 'apply'), 409, nothingToSettle(started.payment.id));
    await assertUnchanged(studio, settled);

    const next = await api.start();
    assert.equal(next.status, 201, 'The customer pays again');
    const reference = new URL(next.body.redirectUrl).searchParams.get('vnp_TxnRef');
    const second = { ...next.body, reference };
    assertSettlement(await confirm(api, result(studio, second, { vnp_TransactionNo: '410002' })), second, 'applied');
    const read = await api.read(started.payment.id);
    assertBody(
      read,
      200,
      {
        payment: { ...refunded.payment, canRetry: false, message: REFUNDED },
        booking: { id: 'GS-1018', status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%' },
      },
      'The refunded payment follows its booking',
    );
  }));

test('R7 late money of a cancelled booking can be given back but not applied', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const started = assertStart(await api.start());
    await change(api, 'GS-1018', { status: 'Đã hủy' });
    const cancelled = { id: 'GS-1018', status: 'Đã hủy', paymentStatus: 'Chưa thanh toán' };
    const review = expectedSettlement(started, 'review', { message: CANCELLED_MONEY });
    assertBody(
      await confirm(api, result(studio, started)),
      200,
      { ...review, booking: cancelled },
      'The late money waits',
    );
    const before = await readState(studio);
    assertError(await settle(api, started.payment.id, 'apply'), 409, invalidState('Booking GS-1018 đã hủy.'));
    await assertUnchanged(studio, before);
    assertBody(
      await settle(api, started.payment.id, 'refunded'),
      200,
      {
        payment: { ...review.payment, outcome: 'refunded', needsReview: false, message: REFUNDED },
        booking: cancelled,
      },
      'The refund is recorded',
    );
    assertError(await api.start(), 409, invalidState('Booking GS-1018 đã hủy.'));
  }));

test('R8 giving back a second receipt keeps the applied deposit', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const { started } = await settleSeeded(studio);
    const second = result(studio, started, { vnp_TransactionNo: '410009' });
    assertSettlement(await confirm(api, second), started, 'applied', { needsReview: true });
    const before = await effects(studio, 'GS-1018');
    assertError(
      await settle(api, started.payment.id, 'apply'),
      409,
      invalidState('Booking GS-1018 đã thanh toán cọc.'),
    );
    assertSettlement(await settle(api, started.payment.id, 'refunded'), started, 'applied');
    assert.deepEqual(await effects(studio, 'GS-1018'), before, 'The held slot, the receipts and the reminder stay');
  }));

test('R8 an Admin closes a possible debit without money and a new warning holds the booking again', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const open = assertStart(await api.start());
    const warning = result(studio, open, {
      vnp_ResponseCode: '07',
      vnp_TransactionStatus: '02',
      vnp_TransactionNo: '0',
    });
    assertSettlement(await confirm(api, warning), open, 'warning');
    assertError(await settle(api, open.payment.id, 'not_received'), 409, stillPayable(open.payment.id));
    const started = await expire(studio, open);
    assertSettlement(await settle(api, started.payment.id, 'not_received'), started, 'failed', { message: RETRY });
    assertSettlement(await confirm(api, warning), started, 'failed', { message: RETRY });
    const another = result(studio, started, {
      vnp_ResponseCode: '07',
      vnp_TransactionStatus: '02',
      vnp_TransactionNo: '000',
    });
    const held = assertSettlement(await confirm(api, another), started, 'warning', { previousOutcome: 'failed' });
    await assertReviewHold(studio, started, held);
    assertSettlement(await settle(api, started.payment.id, 'not_received'), started, 'failed', { message: RETRY });
    assert.equal((await api.start()).status, 201, 'The customer can start again');
  }));

test('S4 only an Admin settles a payment and a refusal changes nothing', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const started = await expire(studio, assertStart(await api.start()));
    const id = started.payment.id;
    const before = await readState(studio);
    assertError(await settle(api, id, 'not_received', null), 401, errors.unauthorized);
    for (const actor of [actors.linh, actors.khanh, actors.staff, actors.superadmin]) {
      assertError(await settle(api, id, 'not_received', actor), 403, errors.forbidden);
    }
    assertError(await settle(api, 'pay-9999-1', 'full'), 404, {
      code: 'NOT_FOUND',
      message: 'Không tìm thấy giao dịch pay-9999-1.',
    });
    for (const action of [undefined, null, 1, 'Thành công', 'applied']) {
      assertError(await settle(api, id, action), 400, {
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
        fields: { action: 'Vui lòng chọn cách xử lý: not_received, apply hoặc refunded.' },
      });
    }
    assertError(await settle(api, 'pay-1019-1', 'refunded'), 409, nothingToSettle('pay-1019-1'));
    await assertUnchanged(studio, before);
    assertSettlement(await settle(api, id, 'not_received'), started, 'failed', { message: RETRY });
  }));

test('R8 two settlements at once count once, also against the gateway result', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const started = await expire(studio, assertStart(await api.start()));
    const id = started.payment.id;
    const closings = await Promise.all([settle(api, id, 'not_received'), settle(api, id, 'not_received')]);
    assert.deepEqual(closings.map(({ status }) => status).sort(), [200, 409]);

    const next = await api.start();
    assert.equal(next.status, 201);
    const reference = new URL(next.body.redirectUrl).searchParams.get('vnp_TxnRef');
    const second = await expire(studio, { ...next.body, reference });
    const [paid, closed] = await Promise.all([
      confirm(api, result(studio, second)),
      settle(api, second.payment.id, 'not_received'),
    ]);
    assert.equal(paid.status, 200, 'A verified success is always recorded');
    // Whoever comes first decides, and the money is either applied or under review.
    assert.equal(paid.body.payment.outcome, closed.status === 200 ? 'review' : 'applied');
    const state = await effects(studio, 'GS-1018');
    assert.equal(state.receipts, 1);
    assert.equal(state.applications, closed.status === 200 ? 0 : 1);
  }));
