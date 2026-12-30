import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  changedTables,
  CONVERSATIONS,
  FORBIDDEN,
  invalid,
  notFound,
  readState,
  refusedHeaders,
  setUpC2a,
  success,
  summaryOf,
  UNAUTHORIZED,
  USERS,
} from './support/c2a-fixtures.js';
import { countStatuses, watchTables } from './support/c8a-fixtures.js';
import {
  afterMessage,
  afterProposal,
  agreeSeededProposal,
  ALREADY_AGREED,
  BUSY,
  calendar,
  CHAT_FINISHED,
  checked,
  collectRefusals,
  FIELD_MESSAGES,
  HA,
  makeup,
  moveEarlyJobsBack,
  observe,
  offers,
  offersWithMai,
  onDate,
  PROPOSAL_WAITING,
  readStoredProposals,
  resetData,
  ROOM_A,
  ROOM_B,
  scheduleClash,
  shoot,
  storedProposal,
  TUAN,
  withFreshApp,
} from './support/c3-fixtures.js';

// GET /api/resources (E08), POST /api/schedule/check (E09), POST
// /api/conversations/:id/proposals (E06), the clash rule R1 and their part of
// the flaw S1.
//
// Every scenario starts from its own fresh seed. Every test holds requests to
// the endpoints it tests that must succeed, and checks those before a refusal.
// A server without the endpoint therefore fails there, with its 404.

const LIMIT = { timeout: 60_000 };
const { linh, khanh, thao, mai, tuan, superadmin } = USERS;
const OTHER_ROLES = [linh, khanh, mai, tuan, superadmin];

const STORY_DAY = '2026-10-24';
// Nobody works on this day.
const FREE_DAY = '2026-10-26';

// Linh's wish at the time the studio offers: make-up 13:00–14:00, shoot 14:00–16:00.
const PREMIUM = {
  date: STORY_DAY,
  time: '14:00',
  packageId: 'pk-graduation-premium',
  makeupArtistId: 'u-mai',
  photographerId: 'u-tuan',
  roomId: 'room-b',
};
const PREMIUM_PLAN = [makeup('13:00', '14:00'), shoot('14:00', '16:00', TUAN, ROOM_B)];
// An hour without make-up on a day without work.
const PORTRAIT = {
  date: FREE_DAY,
  time: '15:00',
  packageId: 'pk-portrait-cv-basic',
  photographerId: 'u-tuan',
  roomId: 'room-b',
};
const PORTRAIT_PLAN = [shoot('15:00', '16:00', TUAN, ROOM_B)];

const MAI_BUSY = 'Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00.';

let c3;

before(
  async () => {
    c3 = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c3?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c3, response);
}

// Sends each check and compares every table before and after all of them. Each
// case is [name, body, milestones, reasons, suggestions]. Without reasons the
// time is free.
async function runChecks(api, cases) {
  const { result: checks, changed } = await watchTables(c3, async () => {
    const answers = [];
    for (const [name, body, ...expected] of cases) {
      answers.push({ name, expected: checked(body, ...expected), actual: show(await api.check(thao, body)) });
    }
    return answers;
  });
  return { checks, changed };
}

// The free times come first: only they show that the check can say yes.
function assertChecks({ checks, changed }) {
  const isFree = ({ expected }) => !expected.body.clash;
  for (const { name, expected, actual } of [...checks.filter(isFree), ...checks.filter((item) => !isFree(item))]) {
    assert.deepEqual(actual, expected, name);
  }
  assert.deepEqual(changed, [], 'a check changes no table');
}

function assertRefusals(refusals) {
  for (const { name, expected, actual, changed } of refusals) {
    assert.deepEqual({ ...actual, changed }, { ...expected, changed: [] }, name);
  }
}

function statusesOf(items) {
  return countStatuses(items.map(({ actual }) => actual));
}

function describeChanges(changes) {
  return JSON.stringify(changes, (key, value) => (value === undefined ? 'left out' : value)).slice(0, 120);
}

// --- E08 GET /api/resources ------------------------------------------------------

test('E08 shows the busy times of each person and each room on the day asked for only', LIMIT, async (t) => {
  await withFreshApp(
    c3,
    async (api) => {
      // GS-1018 and GS-1023 wait for their deposit and c-minh-chau-p1 for its
      // answer, so 30/10 and 31/10 are free.
      const days = [STORY_DAY, '2026-10-23', '2026-10-17', '2026-10-10', '2026-10-30', '2026-10-31', FREE_DAY];
      const { result: answers, changed } = await watchTables(c3, async () => {
        const calendars = [];
        for (const day of days) {
          calendars.push({ day, actual: show(await api.resources(thao, onDate(day))) });
        }
        return calendars;
      });
      t.diagnostic(`E08 calendars ${statusesOf(answers)}`);

      for (const { day, actual } of answers) {
        assert.deepEqual(actual, calendar(day, BUSY[day]), day);
      }
      assert.deepEqual(changed, [], 'reading changes no table');
    },
    moveEarlyJobsBack,
  );
});

test('E08 accepts every real calendar date and refuses a missing, repeated or impossible one', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    // 2000 is a leap year and 2100 is not. The year 96 is not 1996.
    const accepted = [];
    for (const date of [
      STORY_DAY,
      '2028-02-29',
      '2000-02-29',
      '2020-02-29',
      '0096-10-24',
      '0001-01-01',
      '9999-12-31',
    ]) {
      accepted.push({ date, actual: show(await api.resources(thao, onDate(date))) });
    }
    const badDate = invalid({ date: FIELD_MESSAGES.date });
    const refusals = await collectRefusals(
      c3,
      [
        ['no query', ''],
        ['another parameter only', '?day=2026-10-24'],
        ['twice the same date', '?date=2026-10-24&date=2026-10-24'],
        ['two dates', '?date=2026-10-24&date=2026-10-25'],
        ['a valid date and an empty one', '?date=2026-10-24&date='],
        ...[
          '',
          '   ',
          '24-10-2026',
          '24/10/2026',
          '2026/10/24',
          '20261024',
          '2026-10-4',
          '2026-1-24',
          '26-10-24',
          '12026-10-24',
          '2026-10-24T09:00:00+07:00',
          ' 2026-10-24',
          '2026-10-24 ',
          '2026-10-24\n',
          '2026-10-24\u0000',
          'hôm nay',
          '2026-02-29',
          '2100-02-29',
          '2026-04-31',
          '2026-13-01',
          '2026-00-10',
          '2026-10-00',
          '2026-10-32',
          '0000-01-01',
          '-001-01-01',
        ].map((date) => [JSON.stringify(date), onDate(date)]),
      ].map(([name, search]) => [name, badDate, () => api.resources(thao, search)]),
    );
    t.diagnostic(`E08 real dates ${statusesOf(accepted)}, others ${statusesOf(refusals)}`);

    for (const { date, actual } of accepted) {
      assert.deepEqual(actual, calendar(date, BUSY[date]), date);
    }
    assertRefusals(refusals);
  });
});

// --- R1 the clash check ------------------------------------------------------------

test(
  'R1 a clash at 09:00 names Mai and her hours, and both offered times are free and can be proposed',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const atNine = { ...PREMIUM, time: '09:00' };
      const atSix = { ...PREMIUM, time: '18:00' };
      const eveningPlan = [makeup('17:00', '18:00'), shoot('18:00', '20:00', TUAN, ROOM_B)];
      const checks = await runChecks(api, [
        ['the first offer, 14:00', PREMIUM, PREMIUM_PLAN],
        ['the second offer, 18:00', atSix, eveningPlan],
        [
          '09:00',
          atNine,
          [makeup('08:00', '09:00'), shoot('09:00', '11:00', TUAN, ROOM_B)],
          [MAI_BUSY],
          [
            { time: '14:00', text: 'Makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B.' },
            { time: '18:00', text: 'Makeup 17:00–18:00 với Mai, chụp 18:00–20:00 với Tuấn tại Phòng B.' },
          ],
        ],
      ]);
      const refusals = await collectRefusals(
        c3,
        ['c-khanh', 'c-linh'].map((id) => [
          `09:00 in ${id}`,
          success(409, {
            error: {
              code: 'SCHEDULE_CLASH',
              message: 'Không thể đề xuất 09:00 ngày 24/10/2026: Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00.',
            },
          }),
          () => api.propose(thao, id, { ...atNine, text: 'Studio đề xuất 09:00 như bạn hỏi.' }),
        ]),
      );
      const first = await api.propose(thao, 'c-khanh', PREMIUM);
      const second = await api.propose(thao, 'c-linh', atSix);
      t.diagnostic(
        `R1 checks ${statusesOf(checks.checks)}, proposals: 09:00 ${statusesOf(refusals)}, offers ${countStatuses([
          first,
          second,
        ])}`,
      );

      assertChecks(checks);
      // The numbers m2 and p1 show that the refusals used up neither.
      assert.deepEqual(
        show(first),
        success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN)),
        'the proposal of 14:00',
      );
      assert.deepEqual(
        show(second),
        success(201, afterProposal(CONVERSATIONS.linh, thao, atSix, eveningPlan)),
        'the proposal of 18:00',
      );
      assertRefusals(refusals);
    });
  },
);

test('R1 a busy photographer and a busy room are two separate reasons', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    // GS-1022 holds Tuấn and Phòng A 16:30–17:30. Hà and Phòng B are free then.
    const at = (time, photographer, room) => ({
      ...PORTRAIT,
      date: STORY_DAY,
      time,
      photographerId: photographer.id,
      roomId: room.id,
    });
    const five = (photographer, room) => [shoot('17:00', '18:00', photographer, room)];
    const tuanBusy = 'Tuấn bận 16:30–17:30, trùng giờ chụp 17:00–18:00.';
    const roomBusy = 'Phòng A bận 16:30–17:30, trùng giờ chụp 17:00–18:00.';
    const aroundRoomA = [
      ['08:00', '09:00'],
      ['13:00', '14:00'],
      ['18:00', '19:00'],
    ];
    const checks = await runChecks(api, [
      ['17:00, neither', at('17:00', HA, ROOM_B), five(HA, ROOM_B)],
      [
        '17:00, only the photographer',
        at('17:00', TUAN, ROOM_B),
        five(TUAN, ROOM_B),
        [tuanBusy],
        offers(TUAN, ROOM_B, ['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00']),
      ],
      [
        '17:00, only the room',
        at('17:00', HA, ROOM_A),
        five(HA, ROOM_A),
        [roomBusy],
        offers(HA, ROOM_A, ...aroundRoomA),
      ],
      [
        '17:00, both',
        at('17:00', TUAN, ROOM_A),
        five(TUAN, ROOM_A),
        [tuanBusy, roomBusy],
        offers(TUAN, ROOM_A, ...aroundRoomA),
      ],
      // Each of these only touches a busy time.
      ['Tuấn until 16:30', at('15:30', TUAN, ROOM_B), [shoot('15:30', '16:30', TUAN, ROOM_B)]],
      ['Tuấn and Phòng A from 17:30', at('17:30', TUAN, ROOM_A), [shoot('17:30', '18:30', TUAN, ROOM_A)]],
      ['Hà and Phòng A until 09:00', at('08:00', HA, ROOM_A), [shoot('08:00', '09:00', HA, ROOM_A)]],
      ['Hà and Phòng A until 14:00', at('13:00', HA, ROOM_A), [shoot('13:00', '14:00', HA, ROOM_A)]],
      // Half an hour later than the first of them.
      [
        'Tuấn until 17:00',
        at('16:00', TUAN, ROOM_B),
        [shoot('16:00', '17:00', TUAN, ROOM_B)],
        ['Tuấn bận 16:30–17:30, trùng giờ chụp 16:00–17:00.'],
        offers(TUAN, ROOM_B, ['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00']),
      ],
    ]);
    t.diagnostic(`R1 checks ${statusesOf(checks.checks)}`);

    assertChecks(checks);
  });
});

test(
  'R1 every job holds its people and room, and a booking that waits for its deposit holds nothing',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const group = {
        date: '2026-10-31',
        time: '08:00',
        packageId: 'pk-graduation-group',
        photographerId: 'u-ha',
        roomId: 'room-a',
      };
      const checks = await runChecks(api, [
        ['the time of GS-1023, Chờ cọc 30%', group, [shoot('08:00', '11:00', HA, ROOM_A)]],
        [
          'the time of GS-1018, Chờ cọc 30%',
          { ...PORTRAIT, date: '2026-10-30', time: '10:00' },
          [shoot('10:00', '11:00', TUAN, ROOM_B)],
        ],
        ['the time of c-minh-chau-p1, Chờ trả lời', { ...PORTRAIT, date: '2026-10-31' }, PORTRAIT_PLAN],
        [
          'a job of GS-1021, Hoàn thành',
          { ...PORTRAIT, date: '2026-10-10', time: '09:30', packageId: 'pk-portrait-couple' },
          [shoot('09:30', '11:00', TUAN, ROOM_B)],
          ['Tuấn bận 09:00–10:30, trùng giờ chụp 09:30–11:00.', 'Phòng B bận 09:00–10:30, trùng giờ chụp 09:30–11:00.'],
          offers(TUAN, ROOM_B, ['13:00', '14:30'], ['14:00', '15:30'], ['15:00', '16:30']),
        ],
        [
          'a finished job of GS-1020, Đã đặt lịch',
          { ...PORTRAIT, date: '2026-10-17', time: '10:00', photographerId: 'u-ha', roomId: 'room-a' },
          [shoot('10:00', '11:00', HA, ROOM_A)],
          ['Hà bận 10:00–11:00, trùng giờ chụp 10:00–11:00.', 'Phòng A bận 10:00–11:00, trùng giờ chụp 10:00–11:00.'],
          offers(HA, ROOM_A, ['08:00', '09:00'], ['09:00', '10:00'], ['11:00', '12:00']),
        ],
        [
          'both jobs of GS-1019, Đã đặt lịch',
          { ...PREMIUM, date: '2026-10-23' },
          PREMIUM_PLAN,
          [
            'Mai bận 13:00–14:00, trùng giờ makeup 13:00–14:00.',
            'Tuấn bận 14:00–16:00, trùng giờ chụp 14:00–16:00.',
            'Phòng B bận 14:00–16:00, trùng giờ chụp 14:00–16:00.',
          ],
          offersWithMai(
            TUAN,
            ROOM_B,
            ['08:00', '09:00', '11:00'],
            ['09:00', '10:00', '12:00'],
            ['15:00', '16:00', '18:00'],
          ),
        ],
        [
          'a job without a booking',
          { ...PORTRAIT, date: STORY_DAY, time: '10:00', photographerId: 'u-ha', roomId: 'room-a' },
          [shoot('10:00', '11:00', HA, ROOM_A)],
          ['Hà bận 09:00–11:30, trùng giờ chụp 10:00–11:00.', 'Phòng A bận 09:00–11:30, trùng giờ chụp 10:00–11:00.'],
          offers(HA, ROOM_A, ['08:00', '09:00'], ['13:00', '14:00'], ['18:00', '19:00']),
        ],
      ]);
      t.diagnostic(`R1 checks ${statusesOf(checks.checks)}`);

      assertChecks(checks);
    });
  },
);

test(
  'R1 make-up and shoot must both miss the break and fit the opening hours, and may touch them',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const portrait = (from, to) => [{ ...PORTRAIT, time: from }, [shoot(from, to, TUAN, ROOM_B)]];
      const premium = (makeupFrom, from, to) => [
        { ...PREMIUM, date: FREE_DAY, time: from },
        [makeup(makeupFrom, from), shoot(from, to, TUAN, ROOM_B)],
      ];
      // The day has more free hours than these: no answer offers a fourth one.
      const portraitOffers = offers(TUAN, ROOM_B, ['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00']);
      const premiumOffers = offersWithMai(
        TUAN,
        ROOM_B,
        ['08:00', '09:00', '11:00'],
        ['09:00', '10:00', '12:00'],
        ['13:00', '14:00', '16:00'],
      );
      const checks = await runChecks(api, [
        ['shoot from the opening time', ...portrait('08:00', '09:00')],
        ['shoot until the break', ...portrait('11:00', '12:00')],
        ['shoot from the end of the break', ...portrait('13:00', '14:00')],
        ['shoot until the closing time', ...portrait('19:00', '20:00')],
        ['make-up from the opening time', ...premium('08:00', '09:00', '11:00')],
        ['make-up and shoot until the break', ...premium('09:00', '10:00', '12:00')],
        ['make-up from the end of the break', ...premium('13:00', '14:00', '16:00')],
        ['make-up and shoot until the closing time', ...premium('17:00', '18:00', '20:00')],
        [
          'shoot from before the opening time',
          ...portrait('07:30', '08:30'),
          ['Chụp 07:30–08:30 nằm ngoài giờ mở cửa 08:00–20:00.'],
          portraitOffers,
        ],
        [
          'shoot until after the closing time',
          ...portrait('19:30', '20:30'),
          ['Chụp 19:30–20:30 nằm ngoài giờ mở cửa 08:00–20:00.'],
          portraitOffers,
        ],
        [
          'shoot into the break',
          ...portrait('11:30', '12:30'),
          ['Chụp 11:30–12:30 trùng giờ nghỉ trưa 12:00–13:00.'],
          portraitOffers,
        ],
        [
          'shoot in the break',
          ...portrait('12:00', '13:00'),
          ['Chụp 12:00–13:00 trùng giờ nghỉ trưa 12:00–13:00.'],
          portraitOffers,
        ],
        [
          'shoot out of the break',
          ...portrait('12:30', '13:30'),
          ['Chụp 12:30–13:30 trùng giờ nghỉ trưa 12:00–13:00.'],
          portraitOffers,
        ],
        [
          'shoot around the break',
          { ...PORTRAIT, time: '10:30', packageId: 'pk-graduation-group' },
          [shoot('10:30', '13:30', TUAN, ROOM_B)],
          ['Chụp 10:30–13:30 trùng giờ nghỉ trưa 12:00–13:00.'],
          offers(TUAN, ROOM_B, ['08:00', '11:00'], ['09:00', '12:00'], ['13:00', '16:00']),
        ],
        [
          'only the make-up before the opening time',
          ...premium('07:00', '08:00', '10:00'),
          ['Makeup 07:00–08:00 nằm ngoài giờ mở cửa 08:00–20:00.'],
          premiumOffers,
        ],
        [
          'only the make-up in part before the opening time',
          ...premium('07:30', '08:30', '10:30'),
          ['Makeup 07:30–08:30 nằm ngoài giờ mở cửa 08:00–20:00.'],
          premiumOffers,
        ],
        [
          'only the make-up in the break',
          ...premium('12:00', '13:00', '15:00'),
          ['Makeup 12:00–13:00 trùng giờ nghỉ trưa 12:00–13:00.'],
          premiumOffers,
        ],
        [
          'only the shoot in the break',
          ...premium('10:00', '11:00', '13:00'),
          ['Chụp 11:00–13:00 trùng giờ nghỉ trưa 12:00–13:00.'],
          premiumOffers,
        ],
        [
          'only the shoot after the closing time',
          ...premium('17:30', '18:30', '20:30'),
          ['Chụp 18:30–20:30 nằm ngoài giờ mở cửa 08:00–20:00.'],
          premiumOffers,
        ],
      ]);
      t.diagnostic(`R1 checks ${statusesOf(checks.checks)}`);

      assertChecks(checks);
    });
  },
);

test('R1 a plan that crosses midnight shows clock times and always clashes', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const night = (makeupFrom, from, to) => [
      { ...PREMIUM, date: FREE_DAY, time: from },
      [makeup(makeupFrom, from), shoot(from, to, TUAN, ROOM_B)],
    ];
    const outside = (makeupFrom, from, to) => [
      `Makeup ${makeupFrom}–${from} nằm ngoài giờ mở cửa 08:00–20:00.`,
      `Chụp ${from}–${to} nằm ngoài giờ mở cửa 08:00–20:00.`,
    ];
    const premiumOffers = offersWithMai(
      TUAN,
      ROOM_B,
      ['08:00', '09:00', '11:00'],
      ['09:00', '10:00', '12:00'],
      ['13:00', '14:00', '16:00'],
    );
    const seedHours = await runChecks(api, [
      ['a free time of the day', PREMIUM, PREMIUM_PLAN],
      [
        'the example of the contract, 00:00 on 24/10',
        { ...PREMIUM, time: '00:00' },
        [makeup('23:00', '00:00'), shoot('00:00', '02:00', TUAN, ROOM_B)],
        outside('23:00', '00:00', '02:00'),
        offersWithMai(TUAN, ROOM_B, ['13:00', '14:00', '16:00'], ['17:00', '18:00', '20:00']),
      ],
      ['00:30', ...night('23:30', '00:30', '02:30'), outside('23:30', '00:30', '02:30'), premiumOffers],
      ['23:00', ...night('22:00', '23:00', '01:00'), outside('22:00', '23:00', '01:00'), premiumOffers],
      [
        '23:30 with four hours',
        { ...PREMIUM, date: FREE_DAY, time: '23:30', packageId: 'pk-yearbook-full' },
        [makeup('22:30', '23:30'), shoot('23:30', '03:30', TUAN, ROOM_B)],
        outside('22:30', '23:30', '03:30'),
        offersWithMai(
          TUAN,
          ROOM_B,
          ['13:00', '14:00', '18:00'],
          ['14:00', '15:00', '19:00'],
          ['15:00', '16:00', '20:00'],
        ),
      ],
      [
        'a shoot that ends at midnight',
        { ...PORTRAIT, time: '23:00' },
        [shoot('23:00', '00:00', TUAN, ROOM_B)],
        ['Chụp 23:00–00:00 nằm ngoài giờ mở cửa 08:00–20:00.'],
        offers(TUAN, ROOM_B, ['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00']),
      ],
    ]);
    // With the longest day only the crossing itself is left as a reason.
    const longDay = { openTime: '00:00', closeTime: '23:30', reminderHoursBefore: 24 };
    const change = await api.writeSettings(superadmin, longDay);
    const longHours = await runChecks(api, [
      ['a shoot from midnight', { ...PORTRAIT, time: '00:00' }, [shoot('00:00', '01:00', TUAN, ROOM_B)]],
      ['a shoot until 23:30', { ...PORTRAIT, time: '22:30' }, [shoot('22:30', '23:30', TUAN, ROOM_B)]],
      [
        'make-up on the day before',
        ...night('23:00', '00:00', '02:00'),
        ['Makeup 23:00–00:00 nằm ngoài giờ mở cửa 00:00–23:30.'],
        offersWithMai(
          TUAN,
          ROOM_B,
          ['00:00', '01:00', '03:00'],
          ['01:00', '02:00', '04:00'],
          ['02:00', '03:00', '05:00'],
        ),
      ],
      [
        'a shoot into the day after',
        ...night('22:00', '23:00', '01:00'),
        ['Chụp 23:00–01:00 nằm ngoài giờ mở cửa 00:00–23:30.'],
        offersWithMai(
          TUAN,
          ROOM_B,
          ['00:00', '01:00', '03:00'],
          ['01:00', '02:00', '04:00'],
          ['02:00', '03:00', '05:00'],
        ),
      ],
    ]);
    const refusals = await collectRefusals(c3, [
      [
        'a proposal with make-up on the day before',
        scheduleClash('00:00', '26/10/2026', ['Makeup 23:00–00:00 nằm ngoài giờ mở cửa 00:00–23:30.']),
        () => api.propose(thao, 'c-khanh', { ...PREMIUM, date: FREE_DAY, time: '00:00' }),
      ],
    ]);
    const control = await api.propose(thao, 'c-khanh', PREMIUM);
    t.diagnostic(
      `R1 checks ${statusesOf(seedHours.checks)}, settings ${change.status}, checks ${statusesOf(
        longHours.checks,
      )}, proposals ${statusesOf(refusals)} and ${control.status}`,
    );

    assertChecks(seedHours);
    assert.deepEqual(show(change), success(200, longDay), 'the longest opening hours');
    assertChecks(longHours);
    assert.deepEqual(
      show(control),
      success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN)),
      'a proposal by day',
    );
    assertRefusals(refusals);
  });
});

test(
  'R1 lists the reasons by milestone, then person, room, break and hours, and a proposal joins them',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const shortDay = { openTime: '08:00', closeTime: '12:00', reminderHoursBefore: 24 };
      const change = await api.writeSettings(superadmin, shortDay);
      const free = { ...PREMIUM, date: FREE_DAY, time: '09:00', photographerId: 'u-ha', roomId: 'room-a' };
      const freePlan = [makeup('08:00', '09:00'), shoot('09:00', '11:00', HA, ROOM_A)];
      const worst = { ...free, date: STORY_DAY, time: '12:30' };
      const reasons = [
        'Mai bận 08:00–12:00, trùng giờ makeup 11:30–12:30.',
        'Makeup 11:30–12:30 trùng giờ nghỉ trưa 12:00–13:00.',
        'Makeup 11:30–12:30 nằm ngoài giờ mở cửa 08:00–12:00.',
        'Hà bận 14:00–16:00, trùng giờ chụp 12:30–14:30.',
        'Phòng A bận 14:00–16:00, trùng giờ chụp 12:30–14:30.',
        'Chụp 12:30–14:30 trùng giờ nghỉ trưa 12:00–13:00.',
        'Chụp 12:30–14:30 nằm ngoài giờ mở cửa 08:00–12:00.',
      ];
      const checks = await runChecks(api, [
        ['the same people and room on a free day', free, freePlan],
        // Mai works until the studio closes, so the day has no time left.
        [
          'every reason and no other time',
          worst,
          [makeup('11:30', '12:30'), shoot('12:30', '14:30', HA, ROOM_A)],
          reasons,
          [],
        ],
      ]);
      const refusals = await collectRefusals(c3, [
        ['seven reasons', scheduleClash('12:30', '24/10/2026', reasons), () => api.propose(thao, 'c-khanh', worst)],
        [
          'a day and a month of one digit',
          scheduleClash('07:30', '09/02/2028', ['Chụp 07:30–08:30 nằm ngoài giờ mở cửa 08:00–12:00.']),
          () => api.propose(thao, 'c-khanh', { ...PORTRAIT, date: '2028-02-09', time: '07:30' }),
        ],
      ]);
      const control = await api.propose(thao, 'c-khanh', free);
      t.diagnostic(
        `R1 settings ${change.status}, checks ${statusesOf(checks.checks)}, proposals ${statusesOf(
          refusals,
        )} and ${control.status}`,
      );

      assert.deepEqual(show(change), success(200, shortDay), 'the shorter day');
      assertChecks(checks);
      assert.deepEqual(
        show(control),
        success(201, afterProposal(CONVERSATIONS.khanh, thao, free, freePlan)),
        'the free time is proposed',
      );
      assertRefusals(refusals);
    });
  },
);

test('R1 calendar, check and proposal follow the current opening hours, and booked times stay', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const evening = { ...PORTRAIT, time: '19:00' };
    const eveningPlan = [shoot('19:00', '20:00', TUAN, ROOM_B)];
    const late = { ...PORTRAIT, time: '20:00' };
    const latePlan = [shoot('20:00', '21:00', TUAN, ROOM_B)];
    // GS-1022 is booked 16:30–17:30, after the earlier closing time.
    const shorter = { openTime: '10:00', closeTime: '16:00', reminderHoursBefore: 24 };
    const longer = { openTime: '08:00', closeTime: '21:00', reminderHoursBefore: 24 };
    const tooLate = 'Chụp 19:00–20:00 nằm ngoài giờ mở cửa 10:00–16:00.';

    const seedHours = await runChecks(api, [['19:00 with the hours of the seed', evening, eveningPlan]]);
    const { result: shorten, changed } = await watchTables(c3, () => api.writeSettings(superadmin, shorter));
    const shortCalendar = await api.resources(thao, onDate(STORY_DAY));
    const shortHours = await runChecks(api, [
      ['until the earlier closing time', PORTRAIT, PORTRAIT_PLAN],
      [
        '19:00 with the shorter day',
        evening,
        eveningPlan,
        [tooLate],
        offers(TUAN, ROOM_B, ['10:00', '11:00'], ['11:00', '12:00'], ['13:00', '14:00']),
      ],
    ]);
    const refusals = await collectRefusals(c3, [
      [
        '19:00 with the shorter day',
        scheduleClash('19:00', '26/10/2026', [tooLate]),
        () => api.propose(thao, 'c-khanh', evening),
      ],
    ]);
    const lengthen = await api.writeSettings(superadmin, longer);
    const longCalendar = await api.resources(thao, onDate(STORY_DAY));
    const longHours = await runChecks(api, [['20:00 with the longer day', late, latePlan]]);
    const accepted = await api.propose(thao, 'c-khanh', late);
    t.diagnostic(
      `R1 calendars ${countStatuses([shortCalendar, longCalendar])}, checks ${statusesOf(
        [seedHours, shortHours, longHours].flatMap(({ checks }) => checks),
      )}, proposals ${statusesOf(refusals)} and ${accepted.status}`,
    );

    assertChecks(seedHours);
    assert.deepEqual(
      [show(shorten), show(lengthen)],
      [success(200, shorter), success(200, longer)],
      'both changes of the settings',
    );
    assert.deepEqual(
      show(shortCalendar),
      calendar(STORY_DAY, BUSY[STORY_DAY], shorter),
      'the calendar of the shorter day',
    );
    assert.deepEqual(
      show(longCalendar),
      calendar(STORY_DAY, BUSY[STORY_DAY], longer),
      'the calendar of the longer day',
    );
    assert.deepEqual(changed, ['settings'], 'the change of the hours moves no booked time');
    assertChecks(shortHours);
    assertChecks(longHours);
    assert.deepEqual(
      show(accepted),
      success(201, afterProposal(CONVERSATIONS.khanh, thao, late, latePlan)),
      'a proposal of the longer day',
    );
    assertRefusals(refusals);
  });
});

test('R1 a proposal holds nothing: its time stays free for the next check and the next customer', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const { result: proposed, changed } = await watchTables(c3, () => api.propose(thao, 'c-khanh', PREMIUM));
    const dayAfterwards = await api.resources(thao, onDate(STORY_DAY));
    const checks = await runChecks(api, [['the proposed time', PREMIUM, PREMIUM_PLAN]]);
    const proposedAgain = await api.propose(thao, 'c-linh', PREMIUM);
    t.diagnostic(
      `R1 proposals ${countStatuses([proposed, proposedAgain])}, calendar ${dayAfterwards.status}, check ${statusesOf(
        checks.checks,
      )}`,
    );

    assert.deepEqual(
      show(proposed),
      success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN)),
      'the proposal to Khánh',
    );
    assert.deepEqual(show(dayAfterwards), calendar(STORY_DAY, BUSY[STORY_DAY]), 'the calendar after the proposal');
    assertChecks(checks);
    assert.deepEqual(
      show(proposedAgain),
      success(201, afterProposal(CONVERSATIONS.linh, thao, PREMIUM, PREMIUM_PLAN)),
      'the same time for Linh',
    );
    assert.deepEqual(
      changed,
      ['conversations', 'messages', 'proposal_milestones', 'proposals'],
      'no booking, job, payment or reminder is written',
    );
  });
});

// --- E09 POST /api/schedule/check ----------------------------------------------------

test('E09 the package gives the length of the shoot, and make-up is planned only with an artist', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const at = (packageId, makeupArtistId) => ({ ...PORTRAIT, time: '14:00', packageId, makeupArtistId });
    const until = (to) => shoot('14:00', to, TUAN, ROOM_B);
    const withMai = makeup('13:00', '14:00');
    const checks = await runChecks(api, [
      ['60 minutes, artist left out', at('pk-portrait-cv-basic'), [until('15:00')]],
      ['60 minutes, artist null', at('pk-portrait-cv-basic', null), [until('15:00')]],
      ['60 minutes, optional artist', at('pk-portrait-cv-basic', 'u-mai'), [withMai, until('15:00')]],
      ['90 minutes', at('pk-portrait-couple'), [until('15:30')]],
      ['120 minutes, make-up included', at('pk-graduation-premium', 'u-mai'), [withMai, until('16:00')]],
      ['180 minutes', at('pk-graduation-group'), [until('17:00')]],
      ['180 minutes, per person', at('pk-yearbook-basic', null), [until('17:00')]],
      ['240 minutes, make-up included', at('pk-yearbook-full', 'u-mai'), [withMai, until('18:00')]],
      ['a past leap day', { ...PORTRAIT, date: '2020-02-29' }, PORTRAIT_PLAN],
      ['the year 96', { ...PORTRAIT, date: '0096-10-24' }, PORTRAIT_PLAN],
      // The optional artist is busy, although the package has no make-up.
      [
        'a busy optional artist',
        { ...PORTRAIT, date: STORY_DAY, time: '09:00', makeupArtistId: 'u-mai' },
        [makeup('08:00', '09:00'), shoot('09:00', '10:00', TUAN, ROOM_B)],
        [MAI_BUSY],
        offersWithMai(
          TUAN,
          ROOM_B,
          ['13:00', '14:00', '15:00'],
          ['14:00', '15:00', '16:00'],
          ['17:00', '18:00', '19:00'],
        ),
      ],
    ]);
    const unlisted = await api.check(
      thao,
      {
        ...PORTRAIT,
        text: 42,
        role: 'customer',
        durationMinutes: 600,
        clash: true,
        milestones: [],
        id: 'c-linh',
      },
      '?date=2026-10-10&time=09:00',
    );
    t.diagnostic(`E09 checks ${statusesOf(checks.checks)}, with other fields ${unlisted.status}`);

    assertChecks(checks);
    assert.deepEqual(show(unlisted), checked(PORTRAIT, PORTRAIT_PLAN), 'fields the contract does not list are ignored');
  });
});

// [changed fields of a valid body, messages by field] for both endpoints that
// plan a time. `one` tries several values of one field.
function invalidPlans() {
  const {
    date,
    time,
    packageMissing,
    packageUnknown,
    artistMissing,
    artistWrong,
    photographerMissing,
    photographerWrong,
    roomMissing,
    roomUnknown,
  } = FIELD_MESSAGES;
  const one = (field, message, values) => values.map((value) => [{ [field]: value }, { [field]: message }]);
  const missing = [undefined, null, '', '   '];
  const withoutArtist = { makeupArtistId: undefined };
  return [
    ...one('date', date, [
      ...missing,
      20261024,
      true,
      ['2026-10-24'],
      { on: '2026-10-24' },
      '24/10/2026',
      '2026-10-4',
      '2026-02-29',
      '2026-04-31',
      '2026-13-01',
      '0000-01-01',
      '2026-10-24T09:00:00+07:00',
      '2026-10-24\u0000',
    ]),
    ...one('time', time, [
      ...missing,
      14,
      1400,
      true,
      ['14:00'],
      { at: '14:00' },
      '9h',
      '9:00',
      '14:15',
      '14:60',
      '24:00',
      '25:00',
      '14:00:00',
      ' 14:00',
      '14:00\u0000',
    ]),
    ...one('packageId', packageMissing, missing),
    ...one('packageId', packageUnknown, [
      42,
      true,
      ['pk-graduation-premium'],
      { id: 'pk-graduation-premium' },
      'pk-khong-co',
      'graduation',
      'Gói Tốt nghiệp Premium',
      'constructor',
      'pk-graduation-premium\u0000',
    ]),
    ...one('makeupArtistId', artistMissing, missing),
    ...one('makeupArtistId', artistWrong, [
      42,
      true,
      ['u-mai'],
      { id: 'u-mai' },
      'u-tuan',
      'u-thao',
      'u-linh',
      'u-khong-co',
      'Mai',
      'u-mai\u0000',
    ]),
    ...one('photographerId', photographerMissing, missing),
    ...one('photographerId', photographerWrong, [
      42,
      false,
      ['u-tuan'],
      { id: 'u-tuan' },
      'u-mai',
      'u-thao',
      'u-linh',
      'u-khong-co',
      'Tuấn',
      'u-tuan\u0000',
    ]),
    ...one('roomId', roomMissing, missing),
    ...one('roomId', roomUnknown, [
      42,
      true,
      ['room-b'],
      { id: 'room-b' },
      'room-c',
      'Phòng B',
      'Khu makeup',
      'constructor',
      'room-b\u0000',
    ]),
    // Also for a package without make-up the artist has to be one.
    [{ packageId: 'pk-portrait-cv-basic', makeupArtistId: 'u-ha' }, { makeupArtistId: artistWrong }],
    // The two half-filled forms of the contract.
    [
      { time: '9h', ...withoutArtist },
      { time, makeupArtistId: artistMissing },
    ],
    [
      { time: '14:15', ...withoutArtist, photographerId: 'u-mai', roomId: 'room-c' },
      { time, makeupArtistId: artistMissing, photographerId: photographerWrong, roomId: roomUnknown },
    ],
    // Without a valid package nobody knows whether an artist is needed. One that
    // is given can still be judged.
    [{ packageId: 'pk-khong-co', ...withoutArtist }, { packageId: packageUnknown }],
    [{ packageId: null, makeupArtistId: null }, { packageId: packageMissing }],
    [
      { packageId: 'pk-khong-co', makeupArtistId: 'u-tuan' },
      { packageId: packageUnknown, makeupArtistId: artistWrong },
    ],
    [
      {
        date: undefined,
        time: undefined,
        packageId: undefined,
        ...withoutArtist,
        photographerId: undefined,
        roomId: undefined,
      },
      { date, time, packageId: packageMissing, photographerId: photographerMissing, roomId: roomMissing },
    ],
    [
      { date: 20261024, time: 14, packageId: 42, makeupArtistId: 42, photographerId: 42, roomId: 42 },
      {
        date,
        time,
        packageId: packageUnknown,
        makeupArtistId: artistWrong,
        photographerId: photographerWrong,
        roomId: roomUnknown,
      },
    ],
  ];
}

function invalidCases(cases, send) {
  return cases.map(([changes, fields]) => [
    describeChanges(changes),
    invalid(fields),
    () => send({ ...PREMIUM, ...changes }),
  ]);
}

// Bodies that are not a JSON object. The first one breaks off, and the second
// wraps a valid object in a list. An empty body counts as {}.
function brokenBodyCases(send) {
  const text = JSON.stringify(PREMIUM);
  const { body, date, time, packageMissing, photographerMissing, roomMissing } = FIELD_MESSAGES;
  const nothing = invalid({
    date,
    time,
    packageId: packageMissing,
    photographerId: photographerMissing,
    roomId: roomMissing,
  });
  return [
    ...[text.slice(0, -1), `[${text}]`, 'GradStudio', '[]', '"GradStudio"', '42', 'true', 'null'].map((sent) => [
      `body ${sent.slice(0, 20)}`,
      invalid({ body }),
      () => send(sent),
    ]),
    ['an empty body', nothing, () => send('')],
    ['an empty object', nothing, () => send('{}')],
  ];
}

test(
  'E09 names every missing or invalid field at once and refuses a body that is not a JSON object',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const send = (body) => api.check(thao, body);
      const control = show(await send(JSON.stringify(PREMIUM)));
      const refusals = await collectRefusals(c3, [...brokenBodyCases(send), ...invalidCases(invalidPlans(), send)]);
      t.diagnostic(`E09 control ${control.status}, invalid bodies ${statusesOf(refusals)}`);

      assert.deepEqual(control, checked(PREMIUM, PREMIUM_PLAN), 'the valid body');
      assertRefusals(refusals);
    });
  },
);

// Every refused token and every other role, each with valid input, with broken
// input, and with values that claim to be the Admin. The three functions take
// the caller.
function accessCases({ valid, broken, claiming }) {
  return [
    ...Object.entries(refusedHeaders(c3, thao)).flatMap(([name, header]) => [
      [`${name}, valid input`, UNAUTHORIZED, () => valid(header)],
      [`${name}, broken input`, UNAUTHORIZED, () => broken(header)],
    ]),
    ...OTHER_ROLES.flatMap((user) => [
      [`${user.id}, valid input`, FORBIDDEN, () => valid(user)],
      [`${user.id}, broken input`, FORBIDDEN, () => broken(user)],
      [`${user.id}, claiming to be the Admin`, FORBIDDEN, () => claiming(user)],
    ]),
  ];
}

const CLAIM = { role: 'admin', userId: 'u-thao', senderId: 'u-thao', senderRole: 'admin' };

test('E08 checks the token and the role before the date', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const refusals = await collectRefusals(
      c3,
      accessCases({
        valid: (caller) => api.resources(caller, onDate(STORY_DAY)),
        broken: (caller) => api.resources(caller, '?date=24-10-2026&date='),
        claiming: (caller) => api.resources(caller, `${onDate(STORY_DAY)}&${new URLSearchParams(CLAIM)}`),
      }),
    );
    const control = await api.resources(thao, onDate(STORY_DAY));
    t.diagnostic(`E08 control ${control.status}, refused callers ${statusesOf(refusals)}`);

    assert.deepEqual(show(control), calendar(STORY_DAY, BUSY[STORY_DAY]), 'the Admin sends the same request');
    assertRefusals(refusals);
  });
});

test('E09 checks the token and the role before the body', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const refusals = await collectRefusals(
      c3,
      accessCases({
        valid: (caller) => api.check(caller, PREMIUM),
        broken: (caller) => api.check(caller, '{"role": "admin"'),
        claiming: (caller) => api.check(caller, { ...PREMIUM, ...CLAIM }, `?${new URLSearchParams(CLAIM)}`),
      }),
    );
    const control = await api.check(thao, PREMIUM);
    t.diagnostic(`E09 control ${control.status}, refused callers ${statusesOf(refusals)}`);

    assert.deepEqual(show(control), checked(PREMIUM, PREMIUM_PLAN), 'the Admin sends the same body');
    assertRefusals(refusals);
  });
});

// --- E06 POST /api/conversations/:id/proposals -----------------------------------------

test('E06 a proposal follows the request and the reply, and both sides read the same chat', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const wish = {
      kind: 'request',
      text: 'Mình muốn chụp tốt nghiệp cá nhân, có makeup ạ.',
      shootType: 'Tốt nghiệp cá nhân',
      date: '2026-10-24',
      time: '09:00',
      extraIds: ['ex-makeup'],
    };
    const reply = 'Để mình kiểm tra lịch cho bạn nhé';
    const evening = { ...PREMIUM, time: '18:00' };
    const plan = [makeup('17:00', '18:00'), shoot('18:00', '20:00', TUAN, ROOM_B)];
    const text =
      'Chào Khánh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup ' +
      '17:00–18:00 với Mai, sau đó chụp 18:00–20:00 với Tuấn tại Phòng B.';

    const requested = await api.write(khanh, 'c-khanh', wish);
    const replied = await api.write(thao, 'c-khanh', { kind: 'text', text: reply });
    const refusals = await collectRefusals(c3, [
      [
        'the 09:00 Khánh asked for',
        scheduleClash('09:00', '24/10/2026', [MAI_BUSY]),
        () => api.propose(thao, 'c-khanh', { ...PREMIUM, time: '09:00', text: 'Studio đề xuất 09:00 như bạn hỏi.' }),
      ],
    ]);
    const { result: proposed, changed } = await watchTables(c3, () =>
      api.propose(thao, 'c-khanh', { ...evening, text }),
    );
    const readByThao = await api.read(thao, 'c-khanh');
    const readByKhanh = await api.read(khanh, 'c-khanh');
    const listOfThao = await api.list(thao);
    const listOfKhanh = await api.list(khanh);
    const stored = await readStoredProposals(c3, 'c-khanh');
    t.diagnostic(
      `E06 request ${requested.status}, reply ${replied.status}, 09:00 ${statusesOf(refusals)}, 18:00 ${
        proposed.status
      }, reads ${countStatuses([readByThao, readByKhanh, listOfThao, listOfKhanh])}`,
    );

    const afterRequest = afterMessage(CONVERSATIONS.khanh, 'Chưa trả lời', {
      kind: 'request',
      sender: khanh,
      text: wish.text,
      request: {
        shootType: 'Tốt nghiệp cá nhân',
        date: '2026-10-24',
        time: '09:00',
        extras: [{ id: 'ex-makeup', name: 'Trang điểm (makeup)' }],
      },
    });
    const afterReply = afterMessage(afterRequest, 'Đang tư vấn', { kind: 'text', sender: thao, text: reply });
    const expected = afterProposal(afterReply, thao, evening, plan, text);
    assert.deepEqual(show(replied), success(201, afterReply), 'the chat before the proposal, with E05');
    assert.deepEqual(show(proposed), success(201, expected), 'the proposal is c-khanh-m4 with c-khanh-p1');
    assertRefusals(refusals);
    assert.deepEqual(show(readByThao), success(200, expected), 'Thảo reads it back');
    assert.deepEqual(show(readByKhanh), success(200, expected), 'Khánh reads the same');
    const others = ['linh', 'minhChau', 'quocBao', 'giaHan', 'ducAnh'].map((name) => summaryOf(CONVERSATIONS[name]));
    assert.deepEqual(show(listOfThao), success(200, [summaryOf(expected), ...others]), 'the list of the Admin');
    assert.deepEqual(show(listOfKhanh), success(200, [summaryOf(expected)]), 'the list of Khánh');
    assert.deepEqual(stored, [storedProposal('c-khanh', 4, evening, plan, text)], 'the stored proposal');
    // The reply had already made the status Đang tư vấn.
    assert.deepEqual(changed, ['messages', 'proposal_milestones', 'proposals'], 'the tables the proposal writes to');
  });
});

test('E06 works out everything but the listed fields itself, with and without make-up', LIMIT, async (t) => {
  const unlisted = {
    ...CLAIM,
    id: 'c-khanh-p9',
    number: 9,
    conversationId: 'c-linh',
    customerId: 'u-linh',
    status: 'Đã đồng ý',
    agreedProposalId: 'c-khanh-p9',
    bookingId: 'GS-1018',
    senderId: 'u-quynh',
    senderRole: 'customer',
    sentAt: '2020-01-01T00:00:00+07:00',
    packageName: 'Gói miễn phí',
    durationMinutes: 30,
    price: 1,
    clash: false,
    milestones: [],
  };
  const leapDay = { ...PORTRAIT, date: '2028-02-29' };
  // [name, listed fields, milestones]
  const cases = [
    ['without make-up', leapDay, PORTRAIT_PLAN],
    ['make-up null', { ...leapDay, makeupArtistId: null }, PORTRAIT_PLAN],
    ['an optional artist', { ...leapDay, makeupArtistId: 'u-mai' }, [makeup('14:00', '15:00'), ...PORTRAIT_PLAN]],
  ];
  const answers = [];
  for (const [name, plan, milestones] of cases) {
    await withFreshApp(c3, async (api) => {
      const { result: response, changed } = await watchTables(c3, () =>
        api.propose(thao, 'c-khanh', { ...unlisted, ...plan }, '?id=c-linh&role=customer'),
      );
      answers.push({
        name,
        plan,
        milestones,
        actual: show(response),
        changed,
        stored: await readStoredProposals(c3, 'c-khanh'),
      });
    });
  }
  t.diagnostic(`E06 proposals with other fields ${statusesOf(answers)}`);

  for (const { name, plan, milestones, actual, changed, stored } of answers) {
    assert.deepEqual(actual, success(201, afterProposal(CONVERSATIONS.khanh, thao, plan, milestones)), name);
    assert.deepEqual(stored, [storedProposal('c-khanh', 2, plan, milestones)], `stored: ${name}`);
    assert.deepEqual(changed, ['conversations', 'messages', 'proposal_milestones', 'proposals'], `tables: ${name}`);
  }
});

test('E06 counts the optional text as sent, in Unicode characters, and stores it trimmed', LIMIT, async (t) => {
  // One character each, but two UTF-16 units.
  const longest = '📷'.repeat(1000);
  const { textTooLong, wrongType } = FIELD_MESSAGES;
  // [name, what is sent, what is stored]
  const cases = [
    ['left out', undefined, null],
    ['null', null, null],
    ['empty', '', null],
    ['1000 spaces', ' '.repeat(1000), null],
    ['between spaces', '  Studio đề xuất 15:00 ạ.   ', 'Studio đề xuất 15:00 ạ.'],
    ['1000 characters', longest, longest],
    ['1000 characters with the outer spaces', ` ${'📷'.repeat(998)} `, '📷'.repeat(998)],
  ];
  const accepted = [];
  for (const [name, sent, text] of cases) {
    await withFreshApp(c3, async (api) => {
      const response = await api.propose(thao, 'c-khanh', { ...PORTRAIT, text: sent });
      accepted.push({ name, text, actual: show(response), stored: await readStoredProposals(c3, 'c-khanh') });
    });
  }
  const refusals = await withFreshApp(c3, (api) =>
    collectRefusals(
      c3,
      [
        ['1001 characters', `${longest}!`, textTooLong],
        ['1000 characters and a space', `${longest} `, textTooLong],
        ['1001 spaces', ' '.repeat(1001), textTooLong],
        ['a number', 42, wrongType],
        ['false', false, wrongType],
        ['a list', ['Chào Khánh.'], wrongType],
        ['an object', { text: 'Chào Khánh.' }, wrongType],
        ['U+0000', 'Chào\u0000Khánh.', wrongType],
      ].map(([name, text, message]) => [
        name,
        invalid({ text: message }),
        () => api.propose(thao, 'c-khanh', { ...PORTRAIT, text }),
      ]),
    ),
  );
  t.diagnostic(`E06 texts within the limits ${statusesOf(accepted)}, others ${statusesOf(refusals)}`);

  for (const { name, text, actual, stored } of accepted) {
    assert.deepEqual(
      actual,
      success(201, afterProposal(CONVERSATIONS.khanh, thao, PORTRAIT, PORTRAIT_PLAN, text)),
      name,
    );
    assert.deepEqual(stored, [storedProposal('c-khanh', 2, PORTRAIT, PORTRAIT_PLAN, text)], `stored: ${name}`);
  }
  assertRefusals(refusals);
});

test(
  'E06 names every missing or invalid field at once and refuses a body that is not a JSON object',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const send = (body) => api.propose(thao, 'c-khanh', body);
      const { textTooLong, date, time, roomUnknown } = FIELD_MESSAGES;
      const refusals = await collectRefusals(c3, [
        ...brokenBodyCases(send),
        ...invalidCases(
          [
            ...invalidPlans(),
            [
              { date: '2026-02-30', roomId: 'room-c', text: 'x'.repeat(1001) },
              { date, roomId: roomUnknown, text: textTooLong },
            ],
            // 09:15 would clash too, but 400 comes before 409.
            [{ time: '09:15' }, { time }],
            [{ time: '09:00', roomId: 'room-c' }, { roomId: roomUnknown }],
          ],
          send,
        ),
      ]);
      const control = await send(JSON.stringify(PREMIUM));
      t.diagnostic(`E06 control ${control.status}, invalid bodies ${statusesOf(refusals)}`);

      // Still m2 and p1: no refusal used up a number.
      assert.deepEqual(
        show(control),
        success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN)),
        'the valid body',
      );
      assertRefusals(refusals);
    });
  },
);

// A chat that takes no proposal refuses a free time and a clash alike, but
// invalid input still gets its 400 first.
function stateCases(api, id, expected) {
  const { body, time } = FIELD_MESSAGES;
  const atNine = { ...PREMIUM, time: '09:00' };
  return [
    [`${id}, free time`, expected, () => api.propose(thao, id, PREMIUM)],
    [`${id}, clash`, expected, () => api.propose(thao, id, atNine)],
    [`${id}, invalid time`, invalid({ time }), () => api.propose(thao, id, { ...PREMIUM, time: '09:15' })],
    [`${id}, broken JSON`, invalid({ body }), () => api.propose(thao, id, '{"date": "2026-10-24"')],
  ];
}

test(
  'E06 refuses a proposal while one waits and after the chat is finished, before it looks for a clash',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const refusals = await collectRefusals(c3, [
        ...stateCases(api, 'c-minh-chau', PROPOSAL_WAITING),
        ...stateCases(api, 'c-gia-han', CHAT_FINISHED),
      ]);
      const control = await api.propose(thao, 'c-khanh', PREMIUM);
      const second = await collectRefusals(c3, stateCases(api, 'c-khanh', PROPOSAL_WAITING));
      const readBack = await api.read(thao, 'c-khanh');
      t.diagnostic(
        `E06 open chat ${control.status}, waiting and finished ${statusesOf(refusals)}, again ${statusesOf(second)}`,
      );

      const expected = afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN);
      assert.deepEqual(show(control), success(201, expected), 'an open chat takes the same proposal');
      assertRefusals([...refusals, ...second]);
      assert.deepEqual(show(readBack), success(200, expected), 'the first proposal still waits');
    });
  },
);

test('E06 refuses a new proposal after the customer agreed, before it looks for a clash', LIMIT, async (t) => {
  try {
    await withFreshApp(
      c3,
      async (api) => {
        const agreed = await api.read(thao, 'c-minh-chau');
        const refusals = await collectRefusals(c3, stateCases(api, 'c-minh-chau', ALREADY_AGREED));
        const control = await api.propose(thao, 'c-khanh', PREMIUM);
        t.diagnostic(`E06 open chat ${control.status}, agreed ${statusesOf(refusals)}`);

        const { status, agreedProposalId, bookingId } = agreed.body;
        assert.deepEqual(
          { status, agreedProposalId, bookingId },
          { status: 'Đã chốt lịch', agreedProposalId: 'c-minh-chau-p1', bookingId: null },
          'the prepared chat is agreed and has no booking',
        );
        assert.deepEqual(
          show(control),
          success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN)),
          'an open chat takes the same proposal',
        );
        assertRefusals(refusals);
      },
      agreeSeededProposal,
    );
  } finally {
    // The prepared state is not one the API made, so it does not stay.
    await resetData(c3);
  }
});

test(
  'E06 answers 404 with the asked id to any id that names no conversation, before it reads the body',
  LIMIT,
  async (t) => {
    await withFreshApp(c3, async (api) => {
      const ids = [
        'c-khong-co',
        'C-KHANH',
        'c-khanh-m1',
        'c-minh-chau-p1',
        'GS-1021',
        'c-khanh\u0000',
        'x'.repeat(200),
      ];
      const refusals = await collectRefusals(
        c3,
        ids.flatMap((id) => {
          const path = encodeURIComponent(id);
          const name = JSON.stringify(id.slice(0, 20));
          return [
            [`${name}, valid body`, notFound(id), () => api.propose(thao, path, PREMIUM)],
            [`${name}, broken body`, notFound(id), () => api.propose(thao, path, '{"date": "2026-10-24"')],
            [`${name}, empty object`, notFound(id), () => api.propose(thao, path, {})],
          ];
        }),
      );
      const control = await api.propose(thao, 'c-khanh', PREMIUM);
      t.diagnostic(`E06 control ${control.status}, missing ids ${statusesOf(refusals)}`);

      assert.deepEqual(
        show(control),
        success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN)),
        'an id that exists',
      );
      assertRefusals(refusals);
    });
  },
);

test('E06 checks the token and the role before the conversation and the body', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const refusals = await collectRefusals(
      c3,
      accessCases({
        valid: (caller) => api.propose(caller, 'c-khanh', PREMIUM),
        broken: (caller) => api.propose(caller, 'c-khong-co', '{"role": "admin"'),
        claiming: (caller) =>
          api.propose(caller, 'c-khanh', { ...PREMIUM, ...CLAIM }, `?${new URLSearchParams(CLAIM)}`),
      }),
    );
    const control = await api.propose(thao, 'c-khanh', PREMIUM);
    t.diagnostic(`E06 control ${control.status}, refused callers ${statusesOf(refusals)}`);

    assert.deepEqual(
      show(control),
      success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN)),
      'the Admin sends the same body',
    );
    assertRefusals(refusals);
  });
});

// --- S1 --------------------------------------------------------------------------

test('S1 quotes and wildcards in the date, the ids and the text are only data', LIMIT, async (t) => {
  await withFreshApp(c3, async (api) => {
    const { date, packageUnknown, artistWrong, photographerWrong, roomUnknown } = FIELD_MESSAGES;
    const always = "' OR '1'='1";
    const fields = [
      ...[always, `pk-graduation-premium${always}`, "pk-graduation-premium'--", 'pk-%'].map((id) => [
        'packageId',
        id,
        packageUnknown,
      ]),
      ...[always, `u-mai${always}`, 'u-ma_'].map((id) => ['makeupArtistId', id, artistWrong]),
      ...[always, `u-tuan${always}`, "u-tuan'--", 'u-%'].map((id) => ['photographerId', id, photographerWrong]),
      ...[always, `room-b${always}`, 'room-_'].map((id) => ['roomId', id, roomUnknown]),
      ...[always, `2026-10-24${always}`].map((value) => ['date', value, date]),
    ].map(([field, value, message]) => [{ [field]: value }, { [field]: message }]);
    const text = 'Studio\'s "đề xuất" 100%_; -- $1 \\ {"a": 1}';

    const refusals = await collectRefusals(c3, [
      ...[always, `2026-10-24${always}`, "2026-10-24'--", '2026-10-2_', '%'].map((value) => [
        `E08 ${value}`,
        invalid({ date }),
        () => api.resources(thao, onDate(value)),
      ]),
      ...invalidCases(fields, (body) => api.check(thao, body)),
      ...invalidCases(fields, (body) => api.propose(thao, 'c-khanh', body)),
      ...[always, `c-khanh${always}`, "c-khanh'--", 'c-khan_', 'c-%'].map((id) => [
        `E06 ${id}`,
        notFound(id),
        () => api.propose(thao, encodeURIComponent(id), PREMIUM),
      ]),
    ]);
    const day = await api.resources(thao, onDate(STORY_DAY));
    const check = await api.check(thao, PREMIUM);
    const stateBefore = await readState(c3);
    const proposed = await api.propose(thao, 'c-khanh', { ...PREMIUM, text });
    const changed = changedTables(stateBefore, await readState(c3));
    const stored = await readStoredProposals(c3, 'c-khanh');
    t.diagnostic(`S1 controls ${countStatuses([day, check, proposed])}, punctuation ${statusesOf(refusals)}`);

    assert.deepEqual(show(day), calendar(STORY_DAY, BUSY[STORY_DAY]), 'E08 with a real date');
    assert.deepEqual(show(check), checked(PREMIUM, PREMIUM_PLAN), 'E09 with real ids');
    assert.deepEqual(
      show(proposed),
      success(201, afterProposal(CONVERSATIONS.khanh, thao, PREMIUM, PREMIUM_PLAN, text)),
      'E06 with the text',
    );
    assert.deepEqual(
      stored,
      [storedProposal('c-khanh', 2, PREMIUM, PREMIUM_PLAN, text)],
      'the text is stored as it was sent',
    );
    assert.deepEqual(
      changed,
      ['conversations', 'messages', 'proposal_milestones', 'proposals'],
      'the tables that changed',
    );
    assertRefusals(refusals);
  });
});
