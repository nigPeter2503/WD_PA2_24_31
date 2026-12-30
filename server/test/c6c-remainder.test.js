import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actors,
  ageAttempt,
  applied,
  assertBody,
  assertError,
  assertStart,
  booking,
  changedTables,
  choose,
  confirm,
  effects,
  errors,
  hiddenPayment,
  needChoice,
  needDelivery,
  needDeposit,
  needShoot,
  notVerified,
  photo,
  readState,
  receive,
  result,
  reviewRecheck,
  secondPhoto,
  setShoot,
  start,
  warningMessage,
  withRemainder,
} from './support/c6c-fixtures.js';

test('R3 E16 starts the first remainder at the server price after the deposit is already paid', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const before = await readState(studio);
    const first = assertStart(await start(api, booking.id, actors.linh, { amount: 1000, price: 1, currency: 'USD' }));
    assert.deepEqual(changedTables(before, await readState(studio)), ['payments']);
    assertBody(await api.read(first.payment.id), 200, { payment: first.payment, booking }, 'E17 reads the remainder');
  }));

test('R6 E16 checks deposit, completed shoot and a nonempty choice', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    assertStart(await start(api));
    await choose(api, []);
    const before = await readState(studio);
    assertError(await start(api, 'GS-1018'), 409, needDeposit);
    assertError(await start(api, 'GS-1022', actors.khanh), 409, needShoot);
    assertError(await start(api), 409, needChoice);
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R8 E16 competing remainder starts reuse one attempt and an identical redirect', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const before = await effects(studio, booking.id);
    const responses = await Promise.all([start(api), start(api)]);
    const [continuation, creation] = responses.sort((a, b) => a.status - b.status);
    const first = assertStart(creation);
    const second = assertStart(continuation, 200);
    assert.ok(first.redirectUrl === second.redirectUrl, 'Concurrent starts return one original address');
    assert.deepEqual(await effects(studio, booking.id), { ...before, attempts: before.attempts + 1 });
    await choose(api, [secondPhoto]);
    const continued = assertStart(await start(api), 200);
    assert.ok(continued.redirectUrl === first.redirectUrl, 'Replacing a nonempty choice preserves the open attempt');
  }));

test('R6 E16 rechecks shoot completion before continuing the same attempt', () =>
  withRemainder(async ({ api }) => {
    const first = assertStart(await start(api));
    await setShoot(api, 'Đang thực hiện');
    assertError(await start(api), 409, needShoot);
    await setShoot(api, 'Đã xong');
    const continued = assertStart(await start(api), 200);
    assert.ok(first.redirectUrl === continued.redirectUrl, 'A restored prerequisite does not create another charge');
  }));

test('R6 E18 rechecks an emptied choice and never applies its reviewed receipt later', () =>
  withRemainder(async (studio) => {
    const first = assertStart(await start(studio.api));
    await choose(studio.api, []);
    await reviewRecheck(studio, first);
    await choose(studio.api, [photo]);
    await reviewRecheckAfterRestore(studio, first);
  }));

test('R6 E18 rechecks a reopened shoot and never applies its reviewed receipt later', () =>
  withRemainder(async (studio) => {
    const first = assertStart(await start(studio.api));
    await setShoot(studio.api, 'Đang thực hiện');
    await reviewRecheck(studio, first);
    await setShoot(studio.api, 'Đã xong');
    await reviewRecheckAfterRestore(studio, first);
  }));

async function reviewRecheckAfterRestore(studio, first) {
  const before = await readState(studio);
  const reply = await confirm(studio.api, result(studio, first));
  assert.equal(reply.status, 200, 'E18 repeats the recorded receipt');
  assert.equal(reply.body.payment.outcome, 'review');
  assert.equal(reply.body.booking.paymentStatus, booking.paymentStatus);
  assert.deepEqual(changedTables(before, await readState(studio)), []);
}

test('R6 E18 pays the remainder once after a nonempty choice is replaced and unlocks receipt of photos', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const first = assertStart(await start(api));
    assertError(await receive(api), 409, needDelivery);
    await choose(api, [secondPhoto]);
    const before = await effects(studio, booking.id);
    const snapshot = await readState(studio);
    const signed = result(studio, first);
    const expected = applied(first);
    for (const response of await Promise.all([confirm(api, signed), confirm(api, signed)])) {
      assertBody(response, 200, expected, 'E18 paid remainder');
    }
    assert.deepEqual(await effects(studio, booking.id), {
      ...before,
      receipts: before.receipts + 1,
      applications: before.applications + 1,
    });
    assert.deepEqual(changedTables(snapshot, await readState(studio)), [
      'bookings',
      'payment_applications',
      'payment_receipts',
      'payment_results',
      'payments',
    ]);
    assertError(await receive(api), 409, needDelivery);
    const link = await api
      .request('put', '/api/bookings/' + booking.id + '/final-link', actors.admin)
      .send({ finalLink: 'https://files.example.test/GS-1019' });
    assert.equal(link.status, 200);
    const delivery = await receive(api);
    assert.equal(delivery.status, 200);
    assert.equal(delivery.body.status, 'Hoàn thành');
    assertBody(await confirm(api, signed), 200, applied(first, 'Hoàn thành'), 'E18 replay after photo receipt');
  }));

test('R8 E18 a verified remainder failure changes no booking state and permits a new attempt', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const first = assertStart(await start(api));
    const before = await effects(studio, booking.id);
    const failed = {
      payment: {
        ...first.payment,
        status: 'Thất bại',
        outcome: 'failed',
        canRetry: true,
        message: 'Thanh toán chưa thành công, bạn có thể thử lại.',
      },
      booking,
    };
    const signed = result(studio, first, {
      vnp_ResponseCode: '24',
      vnp_TransactionStatus: '02',
      vnp_TransactionNo: '0',
    });
    assertBody(await confirm(api, signed), 200, failed, 'E18 verified remainder failure');
    assert.deepEqual(await effects(studio, booking.id), { ...before, failures: before.failures + 1 });
    const next = assertStart(await start(api), 201, 'pay-1019-3');
    assert.ok(next.reference !== first.reference, 'Retry uses a distinct gateway reference');
  }));

test('S4 E16 and E18 enforce remainder ownership before disclosing payment state', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const first = assertStart(await start(api));
    const before = await readState(studio);
    assertError(await start(api, booking.id, actors.khanh), 404, {
      code: 'NOT_FOUND',
      message: 'Không tìm thấy booking GS-1019.',
    });
    assertError(await start(api, booking.id, actors.admin), 403, errors.forbidden);
    const signed = result(studio, first);
    assertError(await confirm(api, signed, null), 401, errors.unauthorized);
    assertError(await confirm(api, signed, actors.admin), 403, errors.forbidden);
    assertError(await confirm(api, signed, actors.khanh), 404, hiddenPayment);
    assertError(await confirm(api, result(studio, first, { vnp_Amount: '54000000' })), 400, notVerified);
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    assertBody(await confirm(api, signed), 200, applied(first), 'E18 owner applies the unchanged result');
  }));

test('R8 E18 an expired remainder stays unknown and still accepts its verified success', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const first = assertStart(await start(api));
    await ageAttempt(studio, first.payment.id);
    const aged = await api.read(first.payment.id);
    assert.equal(aged.status, 200);
    assert.equal(aged.body.payment.outcome, 'unknown');
    assert.equal(aged.body.payment.canRetry, false);
    assertError(await start(api), 409, {
      code: 'PAYMENT_PENDING',
      message:
        'Giao dịch pay-1019-2 chưa có kết quả từ cổng thanh toán. Vui lòng không thanh toán lại, studio sẽ đối soát.',
    });
    const late = { ...first, payment: { ...first.payment, expiresAt: aged.body.payment.expiresAt } };
    assertBody(await confirm(api, result(studio, late)), 200, applied(late), 'E18 applies the valid late result');
  }));

test('R8 E18 a possible debit blocks remainder retries without recording a receipt', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const first = assertStart(await start(api));
    const before = await effects(studio, booking.id);
    const warning = {
      payment: { ...first.payment, needsReview: true, canRetry: false, message: warningMessage },
      booking,
    };
    const signed = result(studio, first, { vnp_ResponseCode: '07', vnp_TransactionStatus: undefined });
    assertBody(await confirm(api, signed), 200, warning, 'E18 stores the possible debit');
    assert.deepEqual(await effects(studio, booking.id), before);
    assertBody(await api.read(first.payment.id), 200, warning, 'E17 returns the durable warning');
    assertError(await start(api), 409, {
      code: 'PAYMENT_IN_REVIEW',
      message: 'Booking GS-1019 có khoản thanh toán đang chờ studio đối soát.',
    });
  }));
