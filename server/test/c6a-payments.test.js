import assert from 'node:assert/strict';
import test from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import {
  actors,
  ageAttempt,
  assertBody,
  assertError,
  assertStart,
  assertStoredStart,
  changedTables,
  createStoryBooking,
  depositBooking,
  errors,
  paid,
  readState,
  scenario,
  storedAttempt,
} from './support/c6a-fixtures.js';

test('R3 E16 starts the seeded deposit at the server amount and only saves the attempt', () =>
  scenario(async (studio) => {
    const before = await readState(studio);
    const earliest = Date.now();
    const started = assertStart(
      await studio.api
        .start('GS-1018', actors.linh, {
          kind: 'deposit',
          amount: 1,
          price: 2,
          currency: 'USD',
          role: 'admin',
        })
        .set('X-Forwarded-For', '192.0.2.42'),
    );
    await assertStoredStart(studio, started, earliest);
    assert.deepEqual(changedTables(before, await readState(studio)), ['payments']);
  }));

test('R3 E16 starts the 540000 đồng deposit after the GS-1024 agreement sequence', () =>
  scenario(async (studio) => {
    await createStoryBooking(studio.api);
    const before = await readState(studio);
    const earliest = Date.now();
    const started = assertStart(await studio.api.start('GS-1024'), 'GS-1024', 540000);
    await assertStoredStart(studio, started, earliest);
    assert.deepEqual(changedTables(before, await readState(studio)), ['payments']);
  }));

test('R8 E16 repeats an eligible attempt without changing its address or state', () =>
  scenario(async (studio) => {
    const first = assertStart(await studio.api.start());
    const before = await readState(studio);
    const second = assertStart(await studio.api.start().set('X-Forwarded-For', '192.0.2.43'), 'GS-1018', 207000, 200);
    assert.ok(second.redirectUrl === first.redirectUrl, 'Repeated start returns the identical redirect URL');
    assert.ok(second.payment.expiresAt === first.payment.expiresAt, 'Repeated start retains the original expiry');
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R8 E16 concurrent valid starts return one new attempt and one continuation', () =>
  scenario(async (studio) => {
    const before = await readState(studio);
    const responses = await Promise.all([studio.api.start(), studio.api.start()]);
    const [continuation, creation] = responses.sort((left, right) => left.status - right.status);
    const first = assertStart(creation);
    const second = assertStart(continuation, 'GS-1018', 207000, 200);
    assert.ok(second.redirectUrl === first.redirectUrl, 'Concurrent replies describe the same attempt');
    await storedAttempt(studio);
    assert.deepEqual(changedTables(before, await readState(studio)), ['payments']);
  }));

test('R8 E16 a reseed may reuse public IDs but does not reuse gateway references', () =>
  scenario(async (studio) => {
    const first = assertStart(await studio.api.start());
    await studio.reseed();
    const next = assertStart(await studio.api.start());
    assert.equal(first.payment.id, next.payment.id);
    assert.ok(first.reference !== next.reference, 'Gateway references survive ID reuse without collision');
  }));

test('S4 E16 refusal order hides bookings before reporting invalid kind', () =>
  scenario(async (studio) => {
    assertStart(await studio.api.start());
    const before = await readState(studio);
    assertError(await studio.api.start('GS-1018', null, {}), 401, errors.unauthorized);
    for (const role of [actors.admin, actors.staff, actors.superadmin]) {
      assertError(await studio.api.start('GS-1018', role, {}), 403, errors.forbidden);
    }
    for (const [id, actor] of [
      ['GS-1018', actors.khanh],
      ['GS-9999', actors.linh],
    ]) {
      assertError(await studio.api.start(id, actor, {}), 404, {
        code: 'NOT_FOUND',
        message: 'Không tìm thấy booking ' + id + '.',
      });
    }
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R8 E16 rejects invalid kinds and already paid deposits before gateway configuration', () =>
  scenario(async (studio) => {
    assertStart(await studio.api.start());
    const before = await readState(studio);
    await studio.withApp(async (api) => {
      for (const body of [{ amount: 1000 }, { kind: null }, { kind: 2 }, { kind: 'full' }]) {
        assertError(await api.start('GS-1019', actors.linh, body), 400, errors.invalidKind);
      }
      assertError(await api.start('GS-1019'), 409, errors.paid);
    }, {});
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R8 E16 missing gateway settings cannot create an otherwise eligible attempt', () =>
  scenario(async (studio) => {
    assertStart(await studio.api.start());
    await studio.reseed();
    const before = await readState(studio);
    await studio.withApp(async (api) => {
      assertError(await api.start(), 500, errors.server);
    }, {});
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('S4 E17 reads seeded payment history only for its customer and an Admin', () =>
  scenario(async (studio) => {
    const before = await readState(studio);
    assertBody(await studio.api.read(), 200, paid, 'Authorized E17 owner read');
    assertBody(await studio.api.read('pay-1019-1', actors.admin), 200, paid, 'Authorized E17 Admin read');
    assertError(await studio.api.read('pay-1019-1', null), 401, errors.unauthorized);
    for (const actor of [actors.staff, actors.superadmin]) {
      assertError(await studio.api.read('pay-1019-1', actor), 403, errors.forbidden);
    }
    for (const [id, actor] of [
      ['pay-1019-1', actors.khanh],
      ['pay-9999-1', actors.linh],
    ]) {
      assertError(await studio.api.read(id, actor), 404, {
        code: 'NOT_FOUND',
        message: 'Không tìm thấy giao dịch ' + id + '.',
      });
    }
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('R8 E17 expiry projects an unknown result and E16 cannot offer another attempt', () =>
  scenario(async (studio) => {
    assertBody(await studio.api.read(), 200, paid, 'Authorized E17 owner read');
    const started = assertStart(await studio.api.start());
    const id = started.payment.id;
    assertBody(
      await studio.api.read(id),
      200,
      {
        payment: started.payment,
        booking: depositBooking,
      },
      'Unexpired E17 read',
    );
    await ageAttempt(studio, id);
    const aged = await storedAttempt(studio);
    const before = await readState(studio);
    const response = await studio.api.read(id);
    assert.equal(response.status, 200, 'Expired E17 read');
    const expiresAt = response.body?.payment?.expiresAt;
    assert.ok(
      Math.abs(Date.parse(expiresAt) - aged.expires_at.getTime()) < 1000,
      'Expired attempt keeps its stored expiry',
    );
    assertBody(
      response,
      200,
      {
        payment: {
          ...started.payment,
          expiresAt,
          outcome: 'unknown',
          needsReview: true,
          canRetry: false,
          message: 'Chưa có kết quả từ cổng thanh toán. Vui lòng không thanh toán lại, studio sẽ đối soát.',
        },
        booking: depositBooking,
      },
      'Expired E17 view',
    );
    assertError(await studio.api.start(), 409, errors.pending);
    assert.equal((await storedAttempt(studio)).status, 'Chờ thanh toán');
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));

test('S2 E17 and booking reads show payment state without gateway fields or a redirect', () =>
  scenario(async (studio) => {
    assertBody(await studio.api.read(), 200, paid, 'Authorized E17 owner read');
    const started = assertStart(await studio.api.start());
    const id = started.payment.id;
    const before = await readState(studio);
    const expected = { payment: started.payment, booking: depositBooking };
    assertBody(await studio.api.read(id), 200, expected, 'E17 payment view after start');
    assertBody(await studio.api.read(id, actors.admin), 200, expected, 'E17 Admin view after start');
    assertBody(
      await studio.api.request('get', '/api/payments/' + id + '?result=success', actors.linh),
      200,
      expected,
      'E17 ignores an invented query result',
    );
    const booking = await studio.api.request('get', '/api/bookings/GS-1018', actors.linh);
    assert.equal(booking.status, 200);
    assert.ok(
      isDeepStrictEqual(booking.body.payments, [started.payment]),
      'Booking exposes the same public payment without private gateway fields',
    );
    assert.deepEqual(changedTables(before, await readState(studio)), []);
  }));
