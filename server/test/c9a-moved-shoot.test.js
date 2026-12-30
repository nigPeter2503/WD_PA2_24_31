import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actors,
  assertError,
  assertStart,
  booking,
  changedTables,
  needShoot,
  readState,
  setShoot,
  start,
  withRemainder,
} from './support/c6c-fixtures.js';

// docs/api/05-bookings.md, PATCH /api/bookings/:id: a moved job goes back to
// Chưa bắt đầu. GS-1019 is the seed's booking with a finished shoot.

const SEEDED_TIME = { date: '2026-10-23', time: '14:00' };
const NEW_TIME = { date: '2026-11-05', time: '14:00' };

async function move(api, body) {
  const response = await api.request('patch', '/api/bookings/' + booking.id, actors.admin).send(body);
  assert.equal(response.status, 200, 'The Admin moves the booking');
  assert.equal(response.body.date, body.date);
}

async function jobs(api) {
  const lists = await Promise.all(
    [['u-mai', 'staff'], actors.staff].map((actor) => api.request('get', '/api/jobs', actor)),
  );
  return lists
    .flatMap((response) => {
      assert.equal(response.status, 200, 'Assigned staff read their jobs');
      return response.body.filter(({ bookingId }) => bookingId === booking.id);
    })
    .map(({ id, date, status }) => [id, date, status]);
}

function jobsAt(date, status) {
  return [
    [booking.id + '-makeup', date, status],
    [booking.id + '-shoot', date, status],
  ];
}

test('R6 a moved booking needs its new shoot done before the remainder', () =>
  withRemainder(async (studio) => {
    const { api } = studio;
    const seeded = await readState(studio);
    await move(api, SEEDED_TIME);
    assert.deepEqual(changedTables(seeded, await readState(studio)), [], 'The same time is not a move');
    assert.deepEqual(await jobs(api), jobsAt(SEEDED_TIME.date, 'Đã xong'));

    await move(api, NEW_TIME);
    assert.deepEqual(await jobs(api), jobsAt(NEW_TIME.date, 'Chưa bắt đầu'));
    const moved = await readState(studio);
    assertError(await start(api), 409, needShoot);
    assert.deepEqual(changedTables(moved, await readState(studio)), [], 'A refused start makes no attempt');

    await setShoot(api, 'Đã xong');
    assertStart(await start(api));
  }));

test('R7 moving a finished shoot away and back leaves its work to be done again', () =>
  withRemainder(async ({ api }) => {
    await move(api, NEW_TIME);
    await move(api, SEEDED_TIME);
    assert.deepEqual(await jobs(api), jobsAt(SEEDED_TIME.date, 'Chưa bắt đầu'));
    assertError(await start(api), 409, needShoot);
    await setShoot(api, 'Đã xong');
    assertStart(await start(api));
  }));
