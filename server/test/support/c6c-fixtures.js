import assert from 'node:assert/strict';
import { actors, assertBody, assertError, payment, scenario } from './c6a-fixtures.js';
import { confirm, effects, result } from './c6b-fixtures.js';

export { actors, ageAttempt, assertBody, assertError, changedTables, errors, readState } from './c6a-fixtures.js';
export { confirm, effects, hiddenPayment, notVerified, result, warningMessage } from './c6b-fixtures.js';

export const booking = { id: 'GS-1019', status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%' };
export const remainderId = 'pay-1019-2';
export const remainderAmount = 1260000;
export const photo = 'GS-1019-P01';
export const secondPhoto = 'GS-1019-P02';
const depositId = 'pay-1019-1';

export const needDeposit = invalidState('Cần thanh toán cọc 30% trước khi thanh toán phần còn lại.');
export const needShoot = invalidState('Cần hoàn thành buổi chụp trước khi thanh toán phần còn lại.');
export const needChoice = invalidState('Cần chọn ảnh trước khi thanh toán phần còn lại.');
export const needDelivery = invalidState('Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh.');
export const notReady =
  'Đã nhận tiền nhưng buổi chụp chưa hoàn thành hoặc chưa có ảnh được chọn. Studio sẽ đối soát và liên hệ với bạn.';
export const successMessage = 'Thanh toán phần còn lại thành công.';

function invalidState(message) {
  return { code: 'INVALID_STATE', message };
}

export function start(api, bookingId = booking.id, actor = actors.linh, input = {}) {
  return api.start(bookingId, actor, { kind: 'remainder', ...input });
}

export async function choose(api, photoIds) {
  const response = await api
    .request('put', '/api/bookings/' + booking.id + '/selection', actors.linh)
    .send({ photoIds });
  assert.equal(response.status, 200, 'E23 owner saves the choice');
  assert.equal(response.body.selectedCount, photoIds.length);
  const selected = response.body.photos
    .filter((item) => item.selected)
    .map(({ id }) => id)
    .sort();
  assert.deepEqual(selected, [...photoIds].sort());
}

export async function setShoot(api, status) {
  const response = await api.request('patch', '/api/jobs/' + booking.id + '-shoot', actors.staff).send({ status });
  assert.equal(response.status, 200, 'E20 assigned photographer updates the shoot');
  assert.equal(response.body.status, status);
}

export function receive(api) {
  return api.request('post', '/api/bookings/' + booking.id + '/receive', actors.linh);
}

export function assertStart(response, status = 201, id = remainderId) {
  assert.equal(response.status, status, 'Authorized E16 remainder status');
  const { payment: saved, redirectUrl } = response.body ?? {};
  assert.ok(
    Number.isFinite(Date.parse(saved?.expiresAt)) && Date.parse(saved.expiresAt) > Date.now(),
    'Remainder expires on the real clock',
  );
  assertBody(
    response,
    status,
    {
      payment: payment(booking.id, remainderAmount, { id, kind: 'remainder', expiresAt: saved.expiresAt }),
      redirectUrl,
    },
    'E16 remainder',
  );
  assert.ok(typeof redirectUrl === 'string' && URL.canParse(redirectUrl), 'Absolute sandbox URL');
  const url = new URL(redirectUrl);
  assert.ok(
    url.origin + url.pathname === 'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html',
    'Remainder uses the configured sandbox',
  );
  assert.deepEqual(url.searchParams.getAll('vnp_Amount'), ['126000000']);
  const reference = url.searchParams.get('vnp_TxnRef');
  assert.ok(/^[a-z0-9]{1,100}$/i.test(reference ?? '') && reference !== id, 'Distinct gateway reference');
  return { payment: saved, redirectUrl, reference };
}

export function applied(started, status = booking.status) {
  return {
    payment: {
      ...started.payment,
      status: 'Thành công',
      outcome: 'applied',
      canRetry: false,
      message: successMessage,
    },
    booking: { ...booking, status, paymentStatus: 'Đã thanh toán đủ' },
  };
}

export function reviewed(started) {
  return {
    payment: {
      ...started.payment,
      status: 'Thành công',
      outcome: 'review',
      needsReview: true,
      canRetry: false,
      message: notReady,
    },
    booking,
  };
}

export function withRemainder(work) {
  return scenario(async (studio) => {
    const { api } = studio;
    const seeded = await api.read(depositId);
    assert.equal(seeded.status, 200, 'E17 seeded deposit preflight');
    assert.equal(seeded.body.payment.outcome, 'applied');
    assert.equal(seeded.body.payment.canRetry, false, 'A paid deposit is already closed');
    await choose(api, [photo]);
    await work(studio);
  });
}

export async function reviewRecheck(studio, started) {
  const { api } = studio;
  const signed = result(studio, started);
  const before = await effects(studio, booking.id);
  const expected = reviewed(started);
  assertBody(await confirm(api, signed), 200, expected, 'E18 retains the receipt for review');
  assert.deepEqual(await effects(studio, booking.id), { ...before, receipts: before.receipts + 1 });
  await studio.withApp(async (freshApi) => {
    assertBody(await freshApi.read(started.payment.id), 200, expected, 'E17 review after server recreation');
    assertBody(await confirm(freshApi, signed), 200, expected, 'E18 reviewed receipt replay');
  });
  assertError(await start(api), 409, {
    code: 'PAYMENT_IN_REVIEW',
    message: 'Booking GS-1019 có khoản thanh toán đang chờ studio đối soát.',
  });
}
