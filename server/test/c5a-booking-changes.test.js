import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { FORBIDDEN, invalid, refusedHeaders, setUpC2a, success, UNAUTHORIZED, USERS } from './support/c2a-fixtures.js';
import { AFTERNOON } from './support/c2b-fixtures.js';
import {
  BUSY,
  calendar,
  checked,
  HA,
  makeup,
  observe as observeSettings,
  offers,
  ROOM_A,
  ROOM_B,
  shoot,
  TUAN,
} from './support/c3-fixtures.js';
import {
  ALL_SEEDED,
  asRead,
  bookingNotFound,
  BOOKINGS,
  collectRefusals,
  GS_1024,
  HA_STAFF,
  observe,
  QUYNH,
  SEEDED_OF_KHANH,
} from './support/c4-fixtures.js';
import {
  alreadyCancelled,
  alreadyFinished,
  asChanged,
  cancelled,
  changeAtOnce,
  clash,
  countDoubleOccupancy,
  FIELD_MESSAGES,
  jobsOf,
  jumpRefused,
  movedTo,
  reminderOf,
  storedBooking,
  watchBookings,
  withFreshApp,
  withoutJobStatus,
} from './support/c5a-fixtures.js';
import { countStatuses } from './support/c8a-fixtures.js';

// PATCH /api/bookings/:id (E13), the rule R7, the refused status jumps of R6 and
// the part of the flaw S4 that this endpoint has.
//
// Every scenario starts from its own fresh seed. Every test holds a change of
// the Admin that must succeed, and checks that one before a refusal. A server
// without the endpoint therefore fails there, with its 404.
//
// The seed has no payment without a result, and only the gateway's endpoints can
// make one. What a move does to such a payment is therefore not tested here.

const LIMIT = { timeout: 60_000 };
const { linh, khanh, thao, mai, tuan, superadmin } = USERS;
const { gs1018, gs1019, gs1020, gs1021, gs1022, gs1023 } = BOOKINGS;

const STORY_DAY = '2026-10-24';
const DAY_BEFORE = '2026-10-23';
// A day without any work.
const FREE_DAY = '2026-10-26';
const CANCEL = { status: 'Đã hủy' };
const TO_SIX = { date: STORY_DAY, time: '18:00' };
const BROKEN_JSON = '{"date": "2026-10-24", "time": "18:00"';

// What a change writes to. Only a reminder that was not sent changes too.
const MOVE_OF_PENDING = ['booking_milestones', 'bookings'];
const MOVE_AFTER_SENDING = ['booking_milestones', 'bookings', 'jobs'];
const MOVE_BEFORE_SENDING = ['booking_milestones', 'bookings', 'jobs', 'reminders'];
const CANCEL_OF_PENDING = ['bookings'];
const CANCEL_AFTER_SENDING = ['bookings', 'jobs'];
const CANCEL_BEFORE_SENDING = ['bookings', 'jobs', 'reminders'];

let c5a;

before(
  async () => {
    // The settings, a signing key of this run and a pool.
    c5a = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c5a?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c5a, response);
}

// --- Steps and checks ------------------------------------------------------------

// Sends one change and watches the booking and every table.
async function watchChange(api, caller, id, body, search = '') {
  const { result, changed, bookings } = await watchBookings(c5a, [id], () => api.change(caller, id, body, search));
  return { response: result, changed, ...bookings[id] };
}

// The status comes first, so that a missing endpoint fails with one clear line.
function assertChanged(response, expected, name) {
  assert.equal(response.status, 200, `E13 ${name}: the Admin's valid change must succeed`);
  assert.deepEqual(show(response), success(200, asChanged(expected)), name);
}

// The answer, the tables, the rows of the booking and those of all others.
function assertWatched(watched, expected, { changed, stored }, name) {
  assertChanged(watched.response, expected, name);
  assert.deepEqual(watched.changed, changed, `${name}: the tables that changed`);
  assert.deepEqual(watched.changedOthers, [], `${name}: the rows of other bookings`);
  assert.deepEqual(watched.after.rows, stored, `${name}: the stored rows`);
}

function assertNewVersion(watched, name) {
  const { before: old, after: current } = watched;
  assert.ok(
    current.scheduleVersion > old.scheduleVersion,
    `${name}: the schedule version must go up from ${old.scheduleVersion}, got ${current.scheduleVersion}`,
  );
}

// A run that reserved the reminder before the move finds another version.
function assertNewReminderVersion(watched, name) {
  assert.notEqual(
    watched.after.reminderVersion,
    watched.before.reminderVersion,
    `${name}: the version of the reminder`,
  );
}

function assertRefusals(refusals) {
  for (const { name, expected, actual, changed } of refusals) {
    assert.deepEqual({ ...actual, changed }, { ...expected, changed: [] }, name);
  }
}

function statusesOf(refusals) {
  return countStatuses(refusals.map(({ actual }) => actual));
}

function describe(value) {
  return JSON.stringify(value, (key, item) => (item === undefined ? 'left out' : item)).slice(0, 110);
}

// Each case is [id, body, expected answer].
function refuseChanges(api, cases) {
  return collectRefusals(
    c5a,
    cases.map(([id, body, expected]) => [`${id} ${describe(body)}`, expected, () => api.change(thao, id, body)]),
  );
}

// What a caller may add to pass for somebody else.
function claim(user) {
  return { role: user.role, sub: user.id, id: user.id, userId: user.id, customerId: user.id, customerName: user.name };
}

function searchOf(values) {
  return `?${new URLSearchParams(values)}`;
}

function readCalendar(api, date) {
  return api.resources(QUYNH, date).then(show);
}

// --- GS-1022 -----------------------------------------------------------------------

function portrait(from, to) {
  return [shoot(from, to, TUAN, ROOM_A)];
}

// Asks for the people and the room of GS-1022 for somebody else.
function portraitAt(time, date = STORY_DAY) {
  return { date, time, packageId: 'pk-portrait-cv-basic', photographerId: 'u-tuan', roomId: 'room-a' };
}

// The calendar of 24/10/2026 when GS-1022 has the given time, or none.
function storyDayWith(from, to) {
  const { mai: busyMai, ha } = BUSY[STORY_DAY];
  const work = from ? [{ from, to, label: 'Chân dung/CV · Khánh', bookingId: 'GS-1022' }] : [];
  const roomA = [...ha, ...work].sort((a, b) => (a.from < b.from ? -1 : 1));
  return calendar(STORY_DAY, { mai: busyMai, tuan: work, ha, roomA });
}

const SEEDED_REMINDER = reminderOf(
  gs1022,
  '2026-10-23T16:30:00+07:00',
  'chụp 16:30–17:30 với Tuấn tại Phòng A, ngày 24/10/2026.',
);
const SEEDED_ROWS = storedBooking(gs1022, { jobs: jobsOf(gs1022, 'Chưa bắt đầu'), reminder: SEEDED_REMINDER });

const AT_SIX = movedTo(gs1022, STORY_DAY, portrait('18:00', '19:00'));
const REMINDER_AT_SIX = reminderOf(
  gs1022,
  '2026-10-23T18:00:00+07:00',
  'chụp 18:00–19:00 với Tuấn tại Phòng A, ngày 24/10/2026.',
);
const ROWS_AT_SIX = storedBooking(AT_SIX, { jobs: jobsOf(AT_SIX, 'Chưa bắt đầu'), reminder: REMINDER_AT_SIX });

// --- R7 move -------------------------------------------------------------------------

test(
  'R7 a move into a busy room is refused with its reason, and a free move releases the old time and holds the new one',
  LIMIT,
  async (t) => {
    await withFreshApp(c5a, async (api) => {
      const free = (time, to) => checked(portraitAt(time), portrait(time, to));
      const busy = (time, to, from, until, ...others) =>
        checked(
          portraitAt(time),
          portrait(time, to),
          [
            `Tuấn bận ${from}–${until}, trùng giờ chụp ${time}–${to}.`,
            `Phòng A bận ${from}–${until}, trùng giờ chụp ${time}–${to}.`,
          ],
          offers(TUAN, ROOM_A, ...others),
        );
      // What another Admin and the customer see.
      const look = async () => ({
        calendar: await readCalendar(api, STORY_DAY),
        halfPastFour: show(await api.check(QUYNH, portraitAt('16:30'))),
        six: show(await api.check(QUYNH, portraitAt('18:00'))),
        detail: show(await api.booking(khanh, 'GS-1022')),
        ownList: show(await api.bookings(khanh)),
        wholeList: show(await api.bookings(thao)),
      });
      const seen = (booking, day, halfPastFour, six) => ({
        calendar: day,
        halfPastFour,
        six,
        detail: success(200, booking),
        ownList: success(
          200,
          SEEDED_OF_KHANH.map((item) => (item.id === booking.id ? booking : item)),
        ),
        wholeList: success(
          200,
          ALL_SEEDED.map((item) => (item.id === booking.id ? booking : item)),
        ),
      });
      const seeded = seen(
        gs1022,
        storyDayWith('16:30', '17:30'),
        busy('16:30', '17:30', '16:30', '17:30', ['08:00', '09:00'], ['13:00', '14:00'], ['18:00', '19:00']),
        free('18:00', '19:00'),
      );

      const atStart = await look();
      const refused = await watchChange(api, thao, 'GS-1022', { date: STORY_DAY, time: '10:00' });
      const afterRefusal = await look();
      const move = await watchChange(api, thao, 'GS-1022', TO_SIX);
      t.diagnostic(`R7 move to 10:00 ${refused.response.status}, move to 18:00 ${move.response.status}`);

      // The answer of docs/api/05-bookings.md, written out.
      assertWatched(
        move,
        {
          id: 'GS-1022',
          status: 'Đã đặt lịch',
          paymentStatus: 'Đã cọc 30%',
          customerId: 'u-khanh',
          customerName: 'Khánh',
          conversationId: null,
          packageId: 'pk-portrait-cv-basic',
          packageName: 'Gói Chân dung/CV Cơ bản',
          shootType: 'Chân dung/CV',
          durationMinutes: 60,
          editedPhotos: 10,
          groupSize: null,
          extras: [],
          date: '2026-10-24',
          milestones: [
            {
              kind: 'shoot',
              from: '18:00',
              to: '19:00',
              staffId: 'u-tuan',
              staffName: 'Tuấn',
              roomId: 'room-a',
              place: 'Phòng A',
            },
          ],
          price: 690_000,
          deposit: 207_000,
          remainder: 483_000,
          note: 'Ảnh CV nền trắng, áo sơ mi.',
          finalLink: null,
        },
        { changed: MOVE_BEFORE_SENDING, stored: ROWS_AT_SIX },
        'GS-1022 moves to 18:00',
      );
      assertNewVersion(move, 'the move to 18:00');
      assertNewReminderVersion(move, 'the move to 18:00');

      assert.deepEqual(atStart, seeded, 'what others see on the fresh seed');
      assert.deepEqual(
        show(refused.response),
        clash('Phòng A bận 09:00–11:30, trùng giờ chụp 10:00–11:00.'),
        'the refused move to 10:00',
      );
      assert.deepEqual(refused.changed, [], 'the refused move changes no table');
      assert.deepEqual(refused.before.rows, SEEDED_ROWS, 'the rows of the seed');
      assert.deepEqual(refused.after, refused.before, 'the refused move keeps the rows and both versions');
      assert.deepEqual(afterRefusal, seeded, 'what others see after the refused move');

      assert.deepEqual(
        await look(),
        seen(
          AT_SIX,
          storyDayWith('18:00', '19:00'),
          free('16:30', '17:30'),
          busy('18:00', '19:00', '18:00', '19:00', ['08:00', '09:00'], ['13:00', '14:00'], ['16:00', '17:00']),
        ),
        'what others see after the move',
      );

      const back = await watchChange(api, QUYNH, 'GS-1022', { date: STORY_DAY, time: '16:30' });
      assertWatched(back, gs1022, { changed: MOVE_BEFORE_SENDING, stored: SEEDED_ROWS }, 'GS-1022 moves back to 16:30');
      // Also a move back gives a number that was never used before.
      assertNewVersion(back, 'the move back');
      assertNewReminderVersion(back, 'the move back');
      assert.deepEqual(await look(), seeded, 'what others see after the move back');
    });
  },
);

test(
  "R7 a move does not count the booking's own job, may touch other work, and misses the break and the closed hours",
  LIMIT,
  async (t) => {
    await withFreshApp(c5a, async (api) => {
      const outside = (from, to) => `Chụp ${from}–${to} nằm ngoài giờ mở cửa 08:00–20:00.`;
      const inBreak = (from, to) => `Chụp ${from}–${to} trùng giờ nghỉ trưa 12:00–13:00.`;
      const roomBusy = (busyFrom, busyTo, from, to) =>
        `Phòng A bận ${busyFrom}–${busyTo}, trùng giờ chụp ${from}–${to}.`;
      const refusals = await refuseChanges(
        api,
        [
          // It overlaps its own job too, which is no reason.
          [STORY_DAY, '15:30', roomBusy('14:00', '16:00', '15:30', '16:30')],
          [STORY_DAY, '13:30', roomBusy('14:00', '16:00', '13:30', '14:30')],
          [STORY_DAY, '08:30', roomBusy('09:00', '11:30', '08:30', '09:30')],
          [STORY_DAY, '11:00', roomBusy('09:00', '11:30', '11:00', '12:00')],
          [DAY_BEFORE, '14:00', 'Tuấn bận 14:00–16:00, trùng giờ chụp 14:00–15:00.'],
          [STORY_DAY, '11:30', inBreak('11:30', '12:30')],
          [STORY_DAY, '12:00', inBreak('12:00', '13:00')],
          [STORY_DAY, '12:30', inBreak('12:30', '13:30')],
          [STORY_DAY, '07:30', outside('07:30', '08:30')],
          [STORY_DAY, '19:30', outside('19:30', '20:30')],
          [STORY_DAY, '00:00', outside('00:00', '01:00')],
          [STORY_DAY, '23:00', outside('23:00', '00:00')],
          [STORY_DAY, '23:30', outside('23:30', '00:30')],
        ].map(([date, time, reason]) => ['GS-1022', { date, time }, clash(reason)]),
      );
      // Each time overlaps or touches what the comment names.
      const accepted = [
        ['17:00', '18:00'], // its own job of 16:30
        ['16:00', '17:00'], // touches Phòng A until 16:00 and its own job of 17:00
        ['08:00', '09:00'], // the opening time and Phòng A from 09:00
        ['13:00', '14:00'], // the end of the break and Phòng A from 14:00
        ['19:00', '20:00'], // the closing time
      ];
      const moves = [];
      for (const [from, to] of accepted) {
        moves.push({ from, to, watched: await watchChange(api, thao, 'GS-1022', { date: STORY_DAY, time: from }) });
      }
      t.diagnostic(
        `R7 free moves ${countStatuses(moves.map(({ watched }) => watched.response))}, clashing moves ${statusesOf(
          refusals,
        )}`,
      );

      for (const { from, to, watched } of moves) {
        const booking = movedTo(gs1022, STORY_DAY, portrait(from, to));
        const reminder = reminderOf(
          gs1022,
          `2026-10-23T${from}:00+07:00`,
          `chụp ${from}–${to} với Tuấn tại Phòng A, ngày 24/10/2026.`,
        );
        const stored = storedBooking(booking, { jobs: jobsOf(booking, 'Chưa bắt đầu'), reminder });
        assertWatched(watched, booking, { changed: MOVE_BEFORE_SENDING, stored }, `GS-1022 moves to ${from}`);
        assertNewVersion(watched, `the move to ${from}`);
      }
      assertRefusals(refusals);

      // A move follows the opening hours as they are now.
      const shorter = { openTime: '10:00', closeTime: '16:00', reminderHoursBefore: 24 };
      assert.deepEqual(
        observeSettings(c5a, await api.writeSettings(superadmin, shorter)),
        success(200, shorter),
        'setup: a shorter day',
      );
      assertRefusals(
        await refuseChanges(api, [
          ['GS-1022', { date: FREE_DAY, time: '15:30' }, clash('Chụp 15:30–16:30 nằm ngoài giờ mở cửa 10:00–16:00.')],
        ]),
      );
      const lastHour = await api.change(thao, 'GS-1022', { date: FREE_DAY, time: '15:00' });
      assertChanged(
        lastHour,
        movedTo(gs1022, FREE_DAY, portrait('15:00', '16:00')),
        'the last hour of the shorter day',
      );
    });
  },
);

// --- R7 cancel -------------------------------------------------------------------------

test(
  'R7 cancelling a moved booking frees its people and room, stops the unsent reminder and keeps its payments',
  LIMIT,
  async (t) => {
    await withFreshApp(c5a, async (api) => {
      const move = await watchChange(api, thao, 'GS-1022', TO_SIX);
      const cancel = await watchChange(api, thao, 'GS-1022', CANCEL);
      t.diagnostic(`R7 move ${move.response.status}, cancellation ${cancel.response.status}`);

      assertWatched(move, AT_SIX, { changed: MOVE_BEFORE_SENDING, stored: ROWS_AT_SIX }, 'GS-1022 moves to 18:00');
      const expected = cancelled(AT_SIX);
      // The tables show that no payment, application, receipt or result changed.
      // The reminder is still stored, but it is stopped.
      assertWatched(
        cancel,
        expected,
        {
          changed: CANCEL_BEFORE_SENDING,
          stored: storedBooking(expected, { reminder: { ...REMINDER_AT_SIX, stopped: true } }),
        },
        'GS-1022 is cancelled',
      );
      assert.equal(cancel.response.body.paymentStatus, 'Đã cọc 30%');

      assert.deepEqual(await readCalendar(api, STORY_DAY), storyDayWith(), 'nobody is busy with GS-1022 any more');
      for (const [from, to] of [
        ['16:30', '17:30'],
        ['18:00', '19:00'],
      ]) {
        assert.deepEqual(
          show(await api.check(QUYNH, portraitAt(from))),
          checked(portraitAt(from), portrait(from, to)),
          `${from} is free`,
        );
      }
      for (const reader of [khanh, thao]) {
        assert.deepEqual(
          show(await api.booking(reader, 'GS-1022')),
          success(200, expected),
          `${reader.id} reads it with its deposit`,
        );
      }

      const gone = alreadyCancelled('GS-1022');
      assertRefusals(
        await refuseChanges(api, [
          ['GS-1022', CANCEL, gone],
          ['GS-1022', CANCEL, gone],
          ['GS-1022', { date: STORY_DAY, time: '16:30' }, gone],
          ['GS-1022', { date: FREE_DAY, time: '09:00' }, gone],
          ['GS-1022', { date: STORY_DAY, time: '10:00' }, gone],
        ]),
      );
    });
  },
);

test(
  'R7 a booking whose shoot is finished still moves and is cancelled, and its sent reminder stays as it was sent',
  LIMIT,
  async (t) => {
    // GS-1019 with make-up, and GS-1020, which is fully paid.
    const premium = (makeupFrom, from, to) => [makeup(makeupFrom, from), shoot(from, to, TUAN, ROOM_B)];
    const sent = reminderOf(
      gs1019,
      '2026-10-22T13:00:00+07:00',
      'makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 23/10/2026.',
      { state: 'sent' },
    );
    const work = (from, to) => ({ from, to, label: 'Tốt nghiệp cá nhân · Linh', bookingId: 'GS-1019' });
    const rowsOf = (booking) => withoutJobStatus(storedBooking(booking, { jobs: jobsOf(booking), reminder: sent }));

    await withFreshApp(c5a, async (api) => {
      const refusals = await refuseChanges(
        api,
        [
          [
            STORY_DAY,
            '12:00',
            'Mai bận 08:00–12:00, trùng giờ makeup 11:00–12:00.',
            'Chụp 12:00–14:00 trùng giờ nghỉ trưa 12:00–13:00.',
          ],
          [
            STORY_DAY,
            '12:30',
            'Mai bận 08:00–12:00, trùng giờ makeup 11:30–12:30.',
            'Makeup 11:30–12:30 trùng giờ nghỉ trưa 12:00–13:00.',
            'Chụp 12:30–14:30 trùng giờ nghỉ trưa 12:00–13:00.',
          ],
          [STORY_DAY, '16:00', 'Tuấn bận 16:30–17:30, trùng giờ chụp 16:00–18:00.'],
          // Only the break counts here, not its own two jobs.
          [DAY_BEFORE, '13:00', 'Makeup 12:00–13:00 trùng giờ nghỉ trưa 12:00–13:00.'],
          [FREE_DAY, '18:30', 'Chụp 18:30–20:30 nằm ngoài giờ mở cửa 08:00–20:00.'],
          [
            FREE_DAY,
            '00:00',
            'Makeup 23:00–00:00 nằm ngoài giờ mở cửa 08:00–20:00.',
            'Chụp 00:00–02:00 nằm ngoài giờ mở cửa 08:00–20:00.',
          ],
        ].map(([date, time, ...reasons]) => ['GS-1019', { date, time }, clash(...reasons)]),
      );
      // Both new milestones overlap or touch the two old ones.
      const later = await watchChange(api, thao, 'GS-1019', { date: DAY_BEFORE, time: '15:00' });
      t.diagnostic(`R7 GS-1019 one hour later ${later.response.status}, clashing moves ${statusesOf(refusals)}`);

      const atThree = movedTo(gs1019, DAY_BEFORE, premium('14:00', '15:00', '17:00'));
      const assertMoved = (watched, booking, name) => {
        assertWatched(
          { ...watched, after: { rows: withoutJobStatus(watched.after.rows) } },
          booking,
          { changed: MOVE_AFTER_SENDING, stored: rowsOf(booking) },
          name,
        );
        assertNewVersion(watched, name);
      };
      assertMoved(later, atThree, 'GS-1019 moves one hour later');
      assertRefusals(refusals);
      assert.deepEqual(
        later.before.rows,
        storedBooking(gs1019, { jobs: jobsOf(gs1019, 'Đã xong'), reminder: sent }),
        'the seed',
      );
      assert.deepEqual(
        await readCalendar(api, DAY_BEFORE),
        calendar(DAY_BEFORE, {
          mai: [work('14:00', '15:00')],
          tuan: [work('15:00', '17:00')],
          roomB: [work('15:00', '17:00')],
        }),
        'Mai, Tuấn and Phòng B at the new time',
      );

      const nextDay = await watchChange(api, QUYNH, 'GS-1019', { date: STORY_DAY, time: '14:00' });
      const onStoryDay = movedTo(gs1019, STORY_DAY, premium('13:00', '14:00', '16:00'));
      assertMoved(nextDay, onStoryDay, 'GS-1019 moves to the next day');
      t.diagnostic(
        `R7 the finished jobs of GS-1019 after two moves: ${nextDay.after.rows.jobs
          .map(({ status }) => status)
          .join(', ')}`,
      );
      assert.deepEqual(show(await api.booking(linh, 'GS-1019')), success(200, onStoryDay), 'Linh sees the new time');
      const { mai: busyMai, tuan: busyTuan, ha, roomA } = BUSY[STORY_DAY];
      assert.deepEqual(await readCalendar(api, DAY_BEFORE), calendar(DAY_BEFORE), 'the old day is free');
      assert.deepEqual(
        await readCalendar(api, STORY_DAY),
        calendar(STORY_DAY, {
          mai: [...busyMai, work('13:00', '14:00')],
          tuan: [work('14:00', '16:00'), ...busyTuan],
          ha,
          roomA,
          roomB: [work('14:00', '16:00')],
        }),
        'the new day',
      );

      const cancel = await watchChange(api, thao, 'GS-1019', CANCEL);
      assertWatched(
        cancel,
        cancelled(onStoryDay),
        {
          changed: CANCEL_AFTER_SENDING,
          stored: storedBooking(cancelled(onStoryDay), { reminder: sent }),
        },
        'GS-1019 is cancelled',
      );
      assert.equal(cancel.after.reminderVersion, later.before.reminderVersion, 'nothing of the sent reminder changes');
      assert.deepEqual(
        await readCalendar(api, STORY_DAY),
        calendar(STORY_DAY, BUSY[STORY_DAY]),
        'the new day is free again',
      );
      assert.deepEqual(
        show(await api.booking(linh, 'GS-1019')),
        success(200, cancelled(onStoryDay)),
        'Linh sees the end',
      );
    });

    await withFreshApp(c5a, async (api) => {
      const reminder = reminderOf(
        gs1020,
        '2026-10-16T10:00:00+07:00',
        'chụp 10:00–11:00 với Hà tại Phòng A, ngày 17/10/2026.',
        { state: 'sent' },
      );
      const cancel = await watchChange(api, thao, 'GS-1020', CANCEL);
      assertWatched(
        cancel,
        cancelled(gs1020),
        {
          changed: CANCEL_AFTER_SENDING,
          stored: storedBooking(cancelled(gs1020), { reminder }),
        },
        'GS-1020 is cancelled',
      );
      assert.equal(cancel.response.body.paymentStatus, 'Đã thanh toán đủ');
      assert.deepEqual(
        show(await api.booking(khanh, 'GS-1020')),
        success(200, cancelled(gs1020)),
        'both payments stay',
      );
      assert.deepEqual(await readCalendar(api, '2026-10-17'), calendar('2026-10-17'), 'Hà and Phòng A are free');
    });
  },
);

// --- R7 before the deposit ---------------------------------------------------------------

test('R7 a booking that waits for its deposit moves with the clash check and still holds nothing', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    const group = (from, to) => [shoot(from, to, HA, ROOM_A)];
    const refusals = await refuseChanges(
      api,
      [
        [
          { date: STORY_DAY, time: '09:00' },
          'Hà bận 09:00–11:30, trùng giờ chụp 09:00–12:00.',
          'Phòng A bận 09:00–11:30, trùng giờ chụp 09:00–12:00.',
        ],
        // Phòng A is free between its two busy times, so each is a reason (DEC-28).
        [
          { date: STORY_DAY, time: '14:00' },
          'Hà bận 14:00–16:00, trùng giờ chụp 14:00–17:00.',
          'Phòng A bận 14:00–16:00, trùng giờ chụp 14:00–17:00.',
          'Phòng A bận 16:30–17:30, trùng giờ chụp 14:00–17:00.',
        ],
        // The finished job of GS-1020.
        [
          { date: '2026-10-17', time: '08:00' },
          'Hà bận 10:00–11:00, trùng giờ chụp 08:00–11:00.',
          'Phòng A bận 10:00–11:00, trùng giờ chụp 08:00–11:00.',
        ],
        [{ date: '2026-10-31', time: '10:00' }, 'Chụp 10:00–13:00 trùng giờ nghỉ trưa 12:00–13:00.'],
      ].map(([body, ...reasons]) => ['GS-1023', body, clash(...reasons)]),
    );
    const move = await watchChange(api, thao, 'GS-1023', { date: FREE_DAY, time: '13:00' });
    t.diagnostic(`R7 GS-1023 free move ${move.response.status}, clashing moves ${statusesOf(refusals)}`);

    const moved = movedTo(gs1023, FREE_DAY, group('13:00', '16:00'));
    assertWatched(
      move,
      moved,
      { changed: MOVE_OF_PENDING, stored: storedBooking(moved) },
      'GS-1023 moves to a free day',
    );
    assertNewVersion(move, 'the move of GS-1023');
    assertRefusals(refusals);
    assert.deepEqual(move.before.rows, storedBooking(gs1023), 'GS-1023 in the seed');

    // Nobody is busy, so somebody else can still have the same time.
    const sameTime = {
      date: FREE_DAY,
      time: '13:00',
      packageId: 'pk-graduation-group',
      photographerId: 'u-ha',
      roomId: 'room-a',
    };
    assert.deepEqual(await readCalendar(api, FREE_DAY), calendar(FREE_DAY), 'the calendar of the new day');
    assert.deepEqual(
      show(await api.check(QUYNH, sameTime)),
      checked(sameTime, group('13:00', '16:00')),
      'the time stays free',
    );
    assertChanged(
      await api.change(thao, 'GS-1020', { date: FREE_DAY, time: '14:00' }),
      movedTo(gs1020, FREE_DAY, group('14:00', '15:00')),
      'GS-1020 takes a part of that time',
    );
    assertRefusals(
      await refuseChanges(api, [
        [
          'GS-1023',
          { date: FREE_DAY, time: '13:30' },
          clash(
            'Hà bận 14:00–15:00, trùng giờ chụp 13:30–16:30.',
            'Phòng A bận 14:00–15:00, trùng giờ chụp 13:30–16:30.',
          ),
        ],
      ]),
    );

    // The time of a proposal that nobody has answered is free as well.
    const other = await watchChange(api, thao, 'GS-1018', { date: '2026-10-31', time: '15:00' });
    const otherMoved = movedTo(gs1018, '2026-10-31', [shoot('15:00', '16:00', TUAN, ROOM_B)]);
    assertWatched(other, otherMoved, { changed: MOVE_OF_PENDING, stored: storedBooking(otherMoved) }, 'GS-1018 moves');
    assert.deepEqual(show(await api.booking(linh, 'GS-1018')), success(200, otherMoved), 'Linh sees the new time');
  });
});

// The agreement and the booking of docs/api/05-bookings.md, through the API.
async function createGs1024(api) {
  const proposed = await api.propose(thao, 'c-linh', AFTERNOON);
  assert.equal(proposed.status, 201, 'setup: E06 the proposal to Linh');
  const agreed = await api.answer(linh, 'c-linh-p1', { answer: 'agree', text: 'Dạ em chốt lịch 14:00 ạ.' });
  assert.equal(agreed.status, 200, 'setup: E07 Linh agrees');
  const booked = await api.book(thao, { conversationId: 'c-linh', extraIds: [], note: GS_1024.note });
  assert.deepEqual(show(booked), success(201, GS_1024), 'setup: E10 GS-1024');
}

test(
  'R7 a move plans the make-up and the shoot of GS-1024 again, and a cancellation leaves its conversation alone',
  LIMIT,
  async (t) => {
    await withFreshApp(c5a, async (api) => {
      await createGs1024(api);
      const refusals = await refuseChanges(api, [
        ['GS-1024', { date: STORY_DAY, time: '09:00' }, clash('Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00.')],
        ['GS-1024', { date: STORY_DAY, time: '16:00' }, clash('Tuấn bận 16:30–17:30, trùng giờ chụp 16:00–18:00.')],
      ]);
      const move = await watchChange(api, thao, 'GS-1024', TO_SIX);
      t.diagnostic(
        `R7 setup 201, 200, 201, GS-1024 free move ${move.response.status}, clashing moves ${statusesOf(refusals)}`,
      );

      const moved = movedTo(GS_1024, STORY_DAY, [makeup('17:00', '18:00'), shoot('18:00', '20:00', TUAN, ROOM_B)]);
      assertWatched(move, moved, { changed: MOVE_OF_PENDING, stored: storedBooking(moved) }, 'GS-1024 moves to 18:00');
      assertNewVersion(move, 'the move of GS-1024');
      assertRefusals(refusals);
      assert.deepEqual(
        show(await api.booking(linh, 'GS-1024')),
        success(200, asRead(moved)),
        'Linh reads both milestones',
      );
      assert.deepEqual(
        await readCalendar(api, STORY_DAY),
        calendar(STORY_DAY, BUSY[STORY_DAY]),
        'the day holds nothing new',
      );

      const cancel = await watchChange(api, thao, 'GS-1024', CANCEL);
      assertWatched(
        cancel,
        cancelled(moved),
        { changed: CANCEL_OF_PENDING, stored: storedBooking(cancelled(moved)) },
        'GS-1024 is cancelled',
      );
    });
  },
);

// --- R7 reminder ---------------------------------------------------------------------------

test('R7 an unsent reminder moves with its booking and keeps the 24 hours it was made with', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    const settings = { openTime: '08:00', closeTime: '20:00', reminderHoursBefore: 48 };
    const setting = observeSettings(c5a, await api.writeSettings(superadmin, settings));
    const move = await watchChange(api, thao, 'GS-1022', TO_SIX);
    t.diagnostic(`R7 setting of 48 hours ${setting.status}, move ${move.response.status}`);

    assertWatched(move, AT_SIX, { changed: MOVE_BEFORE_SENDING, stored: ROWS_AT_SIX }, 'GS-1022 moves to 18:00');
    assert.deepEqual(setting, success(200, settings), 'setup: the setting is 48 hours');
    assert.deepEqual(move.before.rows, SEEDED_ROWS, 'the new setting changed no reminder');
    // The same in plain words, apart from the helpers above.
    const { reminder } = move.after.rows;
    assert.deepEqual(
      [reminder.id, reminder.hoursBefore, reminder.sendAt, reminder.state, reminder.stopped],
      ['GS-1022-R1', 24, '2026-10-23T18:00:00+07:00', 'waiting', false],
    );
    assert.equal(reminder.text, 'Nhắc lịch GS-1022: chụp 18:00–19:00 với Tuấn tại Phòng A, ngày 24/10/2026.');

    // [name, date, start, end, moment, day in the text]. The second is due at once.
    let previous = move;
    for (const [name, date, from, to, sendAt, day] of [
      ['a later day', FREE_DAY, '09:00', '10:00', '2026-10-25T09:00:00+07:00', '26/10/2026'],
      ['an earlier day', DAY_BEFORE, '08:00', '09:00', '2026-10-22T08:00:00+07:00', '23/10/2026'],
      ['the first day of a month', '2026-11-01', '13:00', '14:00', '2026-10-31T13:00:00+07:00', '01/11/2026'],
    ]) {
      const next = await watchChange(api, thao, 'GS-1022', { date, time: from });
      const booking = movedTo(gs1022, date, portrait(from, to));
      const moved = reminderOf(gs1022, sendAt, `chụp ${from}–${to} với Tuấn tại Phòng A, ngày ${day}.`);
      assertWatched(
        next,
        booking,
        {
          changed: MOVE_BEFORE_SENDING,
          stored: storedBooking(booking, { jobs: jobsOf(booking, 'Chưa bắt đầu'), reminder: moved }),
        },
        `GS-1022 moves to ${name}`,
      );
      assertNewReminderVersion(next, name);
      assert.ok(
        next.after.scheduleVersion > previous.after.scheduleVersion,
        `${name}: the schedule version goes up again`,
      );
      previous = next;
    }
  });
});

// --- R7 two moves at once --------------------------------------------------------------------

test(
  'R7 of two moves sent at once for one photographer, one succeeds and the other gets the clash',
  LIMIT,
  async (t) => {
    // On the free day only Tuấn is wanted twice: the rooms differ. The refused move
    // names the time of the one that won.
    const moves = {
      'GS-1019': {
        body: { date: FREE_DAY, time: '14:00' },
        booking: movedTo(gs1019, FREE_DAY, [makeup('13:00', '14:00'), shoot('14:00', '16:00', TUAN, ROOM_B)]),
        // Only the date changes. The milestone rows keep the same time and resources.
        changed: ['bookings', 'jobs'],
        refused: clash('Tuấn bận 15:00–16:00, trùng giờ chụp 14:00–16:00.'),
        reminder: reminderOf(
          gs1019,
          '2026-10-22T13:00:00+07:00',
          'makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 23/10/2026.',
          { state: 'sent' },
        ),
      },
      'GS-1022': {
        body: { date: FREE_DAY, time: '15:00' },
        booking: movedTo(gs1022, FREE_DAY, portrait('15:00', '16:00')),
        changed: MOVE_BEFORE_SENDING,
        refused: clash('Tuấn bận 14:00–16:00, trùng giờ chụp 15:00–16:00.'),
        reminder: reminderOf(
          gs1022,
          '2026-10-25T15:00:00+07:00',
          'chụp 15:00–16:00 với Tuấn tại Phòng A, ngày 26/10/2026.',
        ),
      },
    };
    const calendars = {
      'GS-1019': () => {
        const linhs = (from, to) => ({ from, to, label: 'Tốt nghiệp cá nhân · Linh', bookingId: 'GS-1019' });
        return [
          calendar(DAY_BEFORE),
          storyDayWith('16:30', '17:30'),
          calendar(FREE_DAY, {
            mai: [linhs('13:00', '14:00')],
            tuan: [linhs('14:00', '16:00')],
            roomB: [linhs('14:00', '16:00')],
          }),
        ];
      },
      'GS-1022': () => {
        const khanhs = { from: '15:00', to: '16:00', label: 'Chân dung/CV · Khánh', bookingId: 'GS-1022' };
        return [
          calendar(DAY_BEFORE, BUSY[DAY_BEFORE]),
          storyDayWith(),
          calendar(FREE_DAY, { tuan: [khanhs], roomA: [khanhs] }),
        ];
      },
    };

    // Which one wins is open, so both orders are sent.
    for (const ids of [
      ['GS-1019', 'GS-1022'],
      ['GS-1022', 'GS-1019'],
    ]) {
      const scenario = ids.join(' and ');
      await withFreshApp(c5a, async (api) => {
        const {
          result: { responses, waiting },
          changed,
          bookings,
        } = await watchBookings(c5a, ids, () =>
          changeAtOnce(c5a, ids, () => ids.map((id) => api.change(thao, id, moves[id].body))),
        );
        t.diagnostic(
          `R7 ${scenario}: launched together 2, answers ${countStatuses(responses)}, seen waiting for a lock ${
            waiting
          } of 2`,
        );

        const winners = ids.filter((id, index) => responses[index].status === 200);
        assert.equal(
          winners.length,
          1,
          `E13 ${scenario}: exactly one move must succeed, got ${countStatuses(responses)}`,
        );
        const [winner] = winners;
        const loser = ids.find((id) => id !== winner);
        const { booking, reminder } = moves[winner];
        const name = `${scenario}: ${winner} wins`;
        assertChanged(responses[ids.indexOf(winner)], booking, name);
        assert.deepEqual(show(responses[ids.indexOf(loser)]), moves[loser].refused, `${name}, the answer to ${loser}`);

        assert.deepEqual(changed, moves[winner].changed, `${name}: the tables that changed`);
        assert.deepEqual(bookings[winner].changedOthers, [], `${name}: the rows of every other booking`);
        assert.deepEqual(
          bookings[loser].after,
          bookings[loser].before,
          `${name}: ${loser} keeps its rows and versions`,
        );
        assert.deepEqual(
          withoutJobStatus(bookings[winner].after.rows),
          withoutJobStatus(storedBooking(booking, { jobs: jobsOf(booking), reminder })),
          `${name}: the stored rows`,
        );
        assertNewVersion(bookings[winner], name);
        assert.equal(await countDoubleOccupancy(c5a), 0, `${name}: nobody and no room is busy twice`);
        const days = [];
        for (const date of [DAY_BEFORE, STORY_DAY, FREE_DAY]) {
          days.push(await readCalendar(api, date));
        }
        assert.deepEqual(days, calendars[winner](), `${name}: the three calendars`);
        // The one that lost can still have a time that is free.
        const free = await api.change(thao, loser, { date: '2026-10-27', time: '09:00' });
        const plan =
          loser === 'GS-1022'
            ? portrait('09:00', '10:00')
            : [makeup('08:00', '09:00'), shoot('09:00', '11:00', TUAN, ROOM_B)];
        assertChanged(
          free,
          movedTo(loser === 'GS-1022' ? gs1022 : gs1019, '2026-10-27', plan),
          `${loser} moves elsewhere`,
        );
      });
    }
  },
);

// --- R6 status jumps ---------------------------------------------------------------------------

const NOT_SETTABLE = ['Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành'];

test('R6 no request sets a booking to Chờ cọc 30%, Đã đặt lịch or Hoàn thành', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    // Waiting for the deposit, deposit paid, and fully paid with a finished shoot.
    const refusals = await refuseChanges(
      api,
      ['GS-1023', 'GS-1022', 'GS-1020'].flatMap((id) => [
        ...NOT_SETTABLE.map((status) => [id, { status }, jumpRefused(id, status)]),
        // What would make the jump look right is ignored.
        [
          id,
          { status: 'Hoàn thành', paymentStatus: 'Đã thanh toán đủ', finalLink: 'https://files.gradstudio.test/x' },
          jumpRefused(id, 'Hoàn thành'),
        ],
      ]),
    );
    const move = await watchChange(api, thao, 'GS-1022', TO_SIX);
    const cancel = await watchChange(api, thao, 'GS-1023', CANCEL);
    t.diagnostic(
      `R6 move ${move.response.status}, cancellation ${cancel.response.status}, status jumps ${statusesOf(refusals)}`,
    );

    assertWatched(move, AT_SIX, { changed: MOVE_BEFORE_SENDING, stored: ROWS_AT_SIX }, 'GS-1022 can still move');
    assertWatched(
      cancel,
      cancelled(gs1023),
      {
        changed: CANCEL_OF_PENDING,
        stored: storedBooking(cancelled(gs1023)),
      },
      'GS-1023 can still be cancelled',
    );
    assertRefusals(refusals);
  });
});

test(
  'R6 a finished or a cancelled booking refuses every change, and wrong input is still reported first',
  LIMIT,
  async (t) => {
    await withFreshApp(c5a, async (api) => {
      const { date, time, status } = FIELD_MESSAGES;
      const changes = [
        ...NOT_SETTABLE.map((word) => ({ status: word })),
        CANCEL,
        { date: FREE_DAY, time: '09:00' },
        { date: '2026-10-31', time: '08:00' },
        // A time that clashes with the break as well.
        { date: FREE_DAY, time: '12:00' },
      ];
      const casesOf = (id, terminal) => [
        ...changes.map((body) => [id, body, terminal]),
        [id, { status: 'Đã xác nhận' }, invalid({ status })],
        [id, { date: '2026-02-30', time: '25:00' }, invalid({ date, time })],
        [id, BROKEN_JSON, invalid({ body: FIELD_MESSAGES.body })],
      ];
      const finished = await refuseChanges(api, casesOf('GS-1021', alreadyFinished('GS-1021')));
      const cancel = await watchChange(api, thao, 'GS-1023', CANCEL);
      t.diagnostic(`R6 cancellation of GS-1023 ${cancel.response.status}, changes of GS-1021 ${statusesOf(finished)}`);

      // The answer of docs/api/05-bookings.md, written out.
      assertWatched(
        cancel,
        {
          id: 'GS-1023',
          status: 'Đã hủy',
          paymentStatus: 'Chưa thanh toán',
          customerId: 'u-gia-huy',
          customerName: 'Hoàng Gia Huy',
          conversationId: null,
          packageId: 'pk-graduation-group',
          packageName: 'Gói Tốt nghiệp Nhóm',
          shootType: 'Tốt nghiệp nhóm',
          durationMinutes: 180,
          editedPhotos: 50,
          groupSize: null,
          extras: [{ id: 'ex-gown', name: 'Thuê áo cử nhân', price: 150_000 }],
          date: '2026-10-31',
          milestones: [
            {
              kind: 'shoot',
              from: '08:00',
              to: '11:00',
              staffId: 'u-ha',
              staffName: 'Hà',
              roomId: 'room-a',
              place: 'Phòng A',
            },
          ],
          price: 3_350_000,
          deposit: 1_005_000,
          remainder: 2_345_000,
          note: 'Nhóm 5 bạn, cần thêm 1 áo cử nhân.',
          finalLink: null,
        },
        { changed: CANCEL_OF_PENDING, stored: storedBooking(cancelled(gs1023)) },
        'GS-1023 is cancelled',
      );
      assertRefusals(finished);
      assertRefusals(await refuseChanges(api, casesOf('GS-1023', alreadyCancelled('GS-1023'))));
      assert.deepEqual(show(await api.booking(thao, 'GS-1021')), success(200, gs1021), 'GS-1021 stays as it is');
      assert.deepEqual(
        show(await api.booking(thao, 'GS-1023')),
        success(200, cancelled(gs1023)),
        'GS-1023 stays cancelled',
      );
    });
  },
);

// --- E13 input -----------------------------------------------------------------------------------

test('E13 refuses a body that is not a JSON object, and an empty body asks for no change', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    const valid = JSON.stringify(TO_SIX);
    const { body, nothingAsked } = FIELD_MESSAGES;
    const refusals = await refuseChanges(
      api,
      [
        ...[BROKEN_JSON, `[${valid}]`, 'Đã hủy', '[]', '"Đã hủy"', '42', 'true', 'null'].map((sent) => [
          sent,
          invalid({ body }),
        ]),
        ...['', '{}', '{"note": "Đổi giờ giúp khách."}'].map((sent) => [sent, invalid({ date: nothingAsked })]),
      ].map(([sent, expected]) => ['GS-1022', sent, expected]),
    );
    const response = await api.change(thao, 'GS-1022', valid);
    t.diagnostic(`E13 valid body ${response.status}, other bodies ${statusesOf(refusals)}`);

    assertChanged(response, AT_SIX, 'the valid body after the refusals');
    assertRefusals(refusals);
  });
});

test('E13 names every invalid field at once and converts nothing', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    const { date, time, status, bothAsked, nothingAsked } = FIELD_MESSAGES;
    const wrongDates = [
      '2026-02-30',
      '2026-02-29',
      '2026-13-01',
      '2026-00-10',
      '2026-10-00',
      '2026-10-32',
      '0000-10-24',
      '26-10-24',
      '2026-1-5',
      '24/10/2026',
      '24-10-2026',
      '2026-10-24T18:00',
      ' 2026-10-24',
      '2026-10-24 ',
      '2026-10-24\u0000',
      'ngày mai',
      20261024,
      true,
      ['2026-10-24'],
      { date: '2026-10-24' },
    ];
    const wrongTimes = [
      undefined,
      null,
      '',
      '18:15',
      '18:01',
      '18:29',
      '18:31',
      '18:59',
      '18:60',
      '24:00',
      '25:00',
      '8:00',
      '18:0',
      '18',
      '18h',
      '18:00:00',
      ' 18:00',
      '18:00 ',
      '18:00\u0000',
      '6:00 PM',
      18,
      1800,
      true,
      ['18:00'],
      { time: '18:00' },
    ];
    // None of these is a booking status.
    const wrongStatuses = [
      'Đã xác nhận',
      'Đã thanh toán đủ',
      'đã hủy',
      'Đã huỷ',
      'Đã hủy ',
      'cancelled',
      42,
      0,
      true,
      false,
      ['Đã hủy'],
      { status: 'Đã hủy' },
    ];
    const refusals = await refuseChanges(
      api,
      [
        ...wrongDates.map((value) => [{ date: value, time: '18:00' }, { date }]),
        ...wrongTimes.map((value) => [{ date: STORY_DAY, time: value }, { time }]),
        ...wrongStatuses.map((value) => [{ status: value }, { status }]),
        [
          { date: '2026-02-30', time: '25:00' },
          { date, time },
        ],
        [
          { date: 42, time: 42 },
          { date, time },
        ],
        // A cancellation or another status together with a new time.
        [
          { ...CANCEL, date: '2026-02-30', time: '25:00' },
          { status: bothAsked, date, time },
        ],
        [{ ...CANCEL, ...TO_SIX }, { status: bothAsked }],
        [{ ...CANCEL, date: STORY_DAY }, { status: bothAsked }],
        [{ ...CANCEL, time: '18:00' }, { status: bothAsked }],
        [
          { ...CANCEL, date: '2026-02-30' },
          { status: bothAsked, date },
        ],
        [
          { ...CANCEL, time: '18:15' },
          { status: bothAsked, time },
        ],
        [{ status: 'Hoàn thành', ...TO_SIX }, { status: bothAsked }],
        [{ status: 'Đã xác nhận', ...TO_SIX }, { status }],
        [
          { status: 'Đã xác nhận', date: '2026-02-30', time: '25:00' },
          { status, date, time },
        ],
        [
          { status: 42, date: 42, time: 42 },
          { status, date, time },
        ],
        // Wrong input comes before a clash.
        [{ date: STORY_DAY, time: '10:15' }, { time }],
      ].map(([body, fields]) => ['GS-1022', body, invalid(fields)]),
    );
    // The contract has two messages for the date and does not say which of them a
    // missing one gets, so either is right.
    const withoutDate = await refuseChanges(
      api,
      [undefined, null, ''].map((value) => ['GS-1022', { date: value, time: '18:00' }, 'either message of the date']),
    );
    const accepted = [
      [TO_SIX, AT_SIX],
      [{ date: '2028-02-29', time: '09:30' }, movedTo(gs1022, '2028-02-29', portrait('09:30', '10:30'))],
      // A day is never refused because it is past.
      [{ date: '2025-12-31', time: '13:00' }, movedTo(gs1022, '2025-12-31', portrait('13:00', '14:00'))],
    ];
    const controls = [];
    for (const [body] of accepted) {
      controls.push(await api.change(thao, 'GS-1022', body));
    }
    t.diagnostic(
      `E13 valid times ${countStatuses(controls)}, invalid fields ${statusesOf([...refusals, ...withoutDate])}`,
    );

    for (const [index, [body, expected]] of accepted.entries()) {
      assertChanged(controls[index], expected, `the valid time ${describe(body)}`);
    }
    assertRefusals(refusals);
    for (const { name, actual, changed } of withoutDate) {
      const message = actual.body?.error?.fields?.date;
      assert.ok([date, nothingAsked].includes(message), `${name}: the date has no message of the contract`);
      assert.deepEqual({ ...actual, changed }, { ...invalid({ date: message }), changed: [] }, name);
    }
  });
});

test('E13 ignores every field that the contract does not list, in a move and in a cancellation', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    const spoofed = {
      id: 'GS-1019',
      bookingId: 'GS-1019',
      number: 9999,
      paymentStatus: 'Đã thanh toán đủ',
      customerId: 'u-linh',
      customerName: 'Linh',
      conversationId: 'c-linh',
      role: 'customer',
      packageId: 'pk-graduation-premium',
      durationMinutes: 600,
      editedPhotos: 500,
      groupSize: 60,
      extraIds: ['ex-gown'],
      extras: [{ id: 'ex-gown', name: 'Thuê áo cử nhân', price: 0 }],
      makeupArtistId: 'u-mai',
      photographerId: 'u-ha',
      staffId: 'u-ha',
      roomId: 'room-b',
      milestones: [shoot('08:00', '09:00', HA, ROOM_B)],
      price: 1,
      amount: 1,
      deposit: 1,
      remainder: 0,
      note: 'Ghi chú khác.',
      finalLink: 'https://files.gradstudio.test/GS-1022',
      payments: [],
      jobs: [],
      scheduleVersion: 99,
      schedule_version: 99,
      force: true,
    };
    // The query names another change, which is ignored too.
    const move = await watchChange(
      api,
      thao,
      'GS-1022',
      { ...spoofed, ...TO_SIX },
      searchOf({ ...CANCEL, date: FREE_DAY, time: '09:00', id: 'GS-1019' }),
    );
    const cancel = await watchChange(
      api,
      thao,
      'GS-1022',
      { ...spoofed, ...CANCEL },
      searchOf({ date: FREE_DAY, time: '09:00', id: 'GS-1019' }),
    );
    t.diagnostic(
      `E13 move with other fields ${move.response.status}, cancellation with other fields ${cancel.response.status}`,
    );

    assertWatched(move, AT_SIX, { changed: MOVE_BEFORE_SENDING, stored: ROWS_AT_SIX }, 'only the time changes');
    assertNewVersion(move, 'the move');
    assert.notEqual(move.after.scheduleVersion, 99, 'the version does not come from the request');
    assertWatched(
      cancel,
      cancelled(AT_SIX),
      {
        changed: CANCEL_BEFORE_SENDING,
        stored: storedBooking(cancelled(AT_SIX), { reminder: { ...REMINDER_AT_SIX, stopped: true } }),
      },
      'only the status changes',
    );
    assert.deepEqual(
      show(await api.booking(khanh, 'GS-1022')),
      success(200, cancelled(AT_SIX)),
      'Khánh reads the same',
    );
  });
});

// --- E13 access ------------------------------------------------------------------------------------

test('E13 answers 404 to an id that names no booking, before it reads the body', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    const missing = [
      'GS-9999',
      'GS-1024',
      'gs-1022',
      '1022',
      'GS-01022',
      'pay-1022-1',
      'GS-1022-shoot',
      'GS-1022\u0000',
      '\u0000',
      "' OR '1'='1",
      'x'.repeat(200),
    ];
    const bodies = [TO_SIX, CANCEL, { status: 'Hoàn thành' }, { date: 42, time: '25:00' }, {}, BROKEN_JSON];
    const refusals = await collectRefusals(
      c5a,
      missing.flatMap((id) =>
        bodies.map((body) => [
          `${describe(id)} ${describe(body)}`,
          bookingNotFound(id),
          () => api.change(thao, encodeURIComponent(id), body),
        ]),
      ),
    );
    const response = await api.change(thao, 'GS-1022', TO_SIX);
    t.diagnostic(`E13 GS-1022 ${response.status}, missing ids ${statusesOf(refusals)}`);

    assertChanged(response, AT_SIX, 'the same request for GS-1022');
    assertRefusals(refusals);
  });
});

test('E13 checks the token and the role before the booking and the body', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    const callers = [
      ...Object.entries(refusedHeaders(c5a, thao)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      // The owner, another customer, the photographer of GS-1022 and two others.
      ...[khanh, linh, tuan, mai, HA_STAFF, superadmin].map((user) => [user.id, FORBIDDEN, user]),
    ];
    const refusals = await collectRefusals(
      c5a,
      callers.flatMap(([name, expected, caller]) => [
        [`${name} moves GS-1022`, expected, () => api.change(caller, 'GS-1022', TO_SIX)],
        [`${name} cancels GS-1022`, expected, () => api.change(caller, 'GS-1022', CANCEL)],
        [
          `${name} claims to be the Admin`,
          expected,
          () => api.change(caller, 'GS-1022', { ...claim(thao), ...CANCEL }, searchOf(claim(thao))),
        ],
        [`${name} sends broken JSON`, expected, () => api.change(caller, 'GS-1022', BROKEN_JSON)],
        [`${name} asks for an unknown id`, expected, () => api.change(caller, 'GS-9999', { date: 42 })],
        [
          `${name} asks for an id with NUL`,
          expected,
          () => api.change(caller, encodeURIComponent('GS-1022\u0000'), CANCEL),
        ],
      ]),
    );
    const move = await watchChange(api, thao, 'GS-1022', TO_SIX);
    const other = await api.change(QUYNH, 'GS-1022', CANCEL);
    t.diagnostic(`E13 Admins ${countStatuses([move.response, other])}, refused callers ${statusesOf(refusals)}`);

    assertWatched(move, AT_SIX, { changed: MOVE_BEFORE_SENDING, stored: ROWS_AT_SIX }, 'the valid token of the Admin');
    assertChanged(other, cancelled(AT_SIX), 'the other Admin');
    assertRefusals(refusals);
  });
});

test('E13 S4 neither Linh nor Khánh nor the staff can move or cancel GS-1024, and the Admin can', LIMIT, async (t) => {
  await withFreshApp(c5a, async (api) => {
    await createGs1024(api);
    // Nobody but the Admin, whoever the booking belongs to.
    const refusals = await collectRefusals(
      c5a,
      [
        ['a visitor', UNAUTHORIZED, undefined],
        ...[linh, khanh, tuan, mai, HA_STAFF, superadmin].map((user) => [user.id, FORBIDDEN, user]),
      ].flatMap(([name, expected, caller]) => [
        [`${name} cancels GS-1024`, expected, () => api.change(caller, 'GS-1024', CANCEL)],
        [`${name} moves GS-1024`, expected, () => api.change(caller, 'GS-1024', TO_SIX)],
        [
          `${name} claims to be Linh`,
          expected,
          () => api.change(caller, 'GS-1024', { ...claim(linh), ...CANCEL }, searchOf(claim(linh))),
        ],
      ]),
    );
    const untouched = show(await api.booking(linh, 'GS-1024'));
    const cancel = await watchChange(api, thao, 'GS-1024', CANCEL);
    t.diagnostic(`E13 S4 Admin ${cancel.response.status}, others ${statusesOf(refusals)}`);

    assertWatched(
      cancel,
      cancelled(GS_1024),
      {
        changed: CANCEL_OF_PENDING,
        stored: storedBooking(cancelled(GS_1024)),
      },
      'the Admin sends what the others were refused',
    );
    assertRefusals(refusals);
    assert.deepEqual(untouched, success(200, asRead(GS_1024)), 'GS-1024 after the refusals');
  });
});
