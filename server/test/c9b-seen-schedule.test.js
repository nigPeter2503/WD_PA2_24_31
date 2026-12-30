import assert from 'node:assert/strict';
import test from 'node:test';
import { actors, assertError, assertStart, changedTables, readState, scenario } from './support/c6a-fixtures.js';
import {
  assertStart as assertRemainderStart,
  booking,
  setShoot,
  start as startRemainder,
  withRemainder,
} from './support/c6c-fixtures.js';

// docs/api/06-payments.md, POST /api/bookings/:id/payments: date and time say which
// schedule the customer has seen.

const SEEN = { date: '2026-10-30', time: '10:00' };
const MOVED = { date: '2026-11-02', time: '14:00' };
const BAD_DATE = 'Ngày không hợp lệ (dạng YYYY-MM-DD).';
const BAD_TIME = 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).';
const BAD_KIND = 'Vui lòng chọn loại thanh toán: deposit hoặc remainder.';

function changedTo(text) {
  return {
    code: 'INVALID_STATE',
    message: 'Lịch chụp đã đổi sang ' + text + '. Vui lòng xem lại lịch mới trước khi thanh toán.',
  };
}

function invalid(fields) {
  return {
    code: 'VALIDATION_ERROR',
    message: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
    fields,
  };
}

function pay(api, seen) {
  return api.start('GS-1018', actors.linh, { kind: 'deposit', ...seen });
}

async function move(api, id, body) {
  const response = await api.request('patch', '/api/bookings/' + id, actors.admin).send(body);
  assert.equal(response.status, 200, 'The Admin moves the booking');
}

test('R8 a deposit started for a time that has changed is refused and creates no attempt', () =>
  scenario(async (studio) => {
    const { api } = studio;
    await move(api, 'GS-1018', MOVED);
    const before = await readState(studio);
    assertError(await pay(api, SEEN), 409, changedTo('14:00 ngày 02/11/2026'));
    assertError(await pay(api, { ...MOVED, time: '10:00' }), 409, changedTo('14:00 ngày 02/11/2026'));
    assert.deepEqual(changedTables(before, await readState(studio)), [], 'A refused start makes no attempt');

    const first = assertStart(await pay(api, MOVED));
    const started = await readState(studio);
    assertError(await pay(api, SEEN), 409, changedTo('14:00 ngày 02/11/2026'));
    const again = assertStart(await pay(api, MOVED), 'GS-1018', 207000, 200);
    assert.ok(again.redirectUrl === first.redirectUrl, 'The open attempt comes back for the schedule it belongs to');
    assert.deepEqual(changedTables(started, await readState(studio)), []);
  }));

test('R8 the schedule a customer saw is checked with the kind and stays optional', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const before = await readState(studio);
    const cases = [
      [
        { kind: 'full', date: '2026-02-30', time: '10:15' },
        { kind: BAD_KIND, date: BAD_DATE, time: BAD_TIME },
      ],
      [{ date: SEEN.date }, { time: BAD_TIME }],
      [{ time: SEEN.time }, { date: BAD_DATE }],
      [
        { date: 20261030, time: 600 },
        { date: BAD_DATE, time: BAD_TIME },
      ],
      [
        { date: '', time: '' },
        { date: BAD_DATE, time: BAD_TIME },
      ],
    ];
    for (const [seen, fields] of cases) {
      assertError(await pay(api, seen), 400, invalid(fields));
    }
    assertError(await api.start('GS-1018', actors.khanh, { kind: 'full', date: 'x' }), 404, {
      code: 'NOT_FOUND',
      message: 'Không tìm thấy booking GS-1018.',
    });
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    assertStart(await pay(api, { date: null, time: null }));
    assertStart(await pay(api, SEEN), 'GS-1018', 207000, 200);
  }));

test('R6 the remainder is refused for a schedule that has changed before its other conditions', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const seen = { date: '2026-10-23', time: '14:00' };
    const moved = { date: '2026-11-05', time: '15:00' };
    await move(api, booking.id, moved);
    const before = await readState(studio);
    assertError(await startRemainder(api, booking.id, actors.linh, seen), 409, changedTo('15:00 ngày 05/11/2026'));
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    await setShoot(api, 'Đã xong');
    assertRemainderStart(await startRemainder(api, booking.id, actors.linh, moved));
  }));
