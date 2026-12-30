import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { FORBIDDEN, invalid, refusedHeaders, setUpC2a, success, UNAUTHORIZED, USERS } from './support/c2a-fixtures.js';
import { BUSY, calendar, checked, HA, moveEarlyJobsBack, offers, ROOM_A, shoot, TUAN } from './support/c3-fixtures.js';
import { BOOKINGS, HA_STAFF, observe as observeStudio, QUYNH } from './support/c4-fixtures.js';
import {
  claim,
  collectRefusals,
  DONE,
  FIELD_MESSAGES,
  IN_PROGRESS,
  jobNotFound,
  jobsOf,
  jobWith,
  NOT_STARTED,
  observe,
  OTHER_ROLES,
  readStoredJobs,
  searchOf,
  storedJobs,
  withFreshApp,
} from './support/c7a-fixtures.js';
import { countStatuses, watchTables } from './support/c8a-fixtures.js';

// GET /api/jobs (E19), PATCH /api/jobs/:id (E20) and their part of the flaw S4.
//
// Every scenario starts from its own fresh seed. Every test holds a request to
// the endpoint it tests that must succeed, and checks that one before a refusal.
// A server without the endpoint therefore fails there, with its 404. The tests
// of E20 start from an id of the seed and never need E19 to find it.

const LIMIT = { timeout: 60_000 };
const { khanh, thao, mai, tuan } = USERS;
const ha = HA_STAFF;
const STAFF = [mai, tuan, ha];
const REFUSED_ROLES = [...OTHER_ROLES, QUYNH];

const KHANH_SHOOT = 'GS-1022-shoot';
const CLASS_MAKEUP = 'j-12a3-makeup';
const BROKEN_JSON = '{"status": "Đã xong"';

let c7a;

before(
  async () => {
    // The settings, a signing key of this run and a pool.
    c7a = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c7a?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c7a, response);
}

// The status comes first, so that a missing endpoint fails with one clear line.
function assertList(response, expected, name) {
  assert.equal(response.status, 200, `E19 ${name}: a staff member must get the list`);
  assert.deepEqual(show(response), success(200, expected), name);
}

function assertUpdated(response, id, status, name) {
  assert.equal(response.status, 200, `E20 ${name}: the assigned staff member's valid request must succeed`);
  assert.deepEqual(show(response), success(200, jobWith(id, status)), name);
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

// --- E19 GET /api/jobs -----------------------------------------------------------------

test(
  'E19 lists exactly the seeded jobs of the caller, past dates included, by date and start time',
  LIMIT,
  async (t) => {
    await withFreshApp(c7a, async (api) => {
      const { result: lists, changed } = await watchTables(c7a, async () => ({
        mai: await api.jobs(mai),
        tuan: await api.jobs(tuan),
        ha: await api.jobs(ha),
      }));
      t.diagnostic(`E19 lists ${countStatuses(Object.values(lists))}`);

      assertList(lists.mai, jobsOf(mai), 'Mai');
      assertList(lists.tuan, jobsOf(tuan), 'Tuấn');
      assertList(lists.ha, jobsOf(ha), 'Hà');
      // Linked and stand-alone jobs in plain words, apart from the helper.
      assert.deepEqual(
        Object.values(lists).map(({ body }) => body.map(({ id, bookingId }) => [id, bookingId])),
        [
          [
            ['GS-1019-makeup', 'GS-1019'],
            ['j-12a3-makeup', null],
            ['j-bao-makeup', null],
            ['j-totnghiep-makeup', null],
          ],
          [
            ['GS-1021-shoot', 'GS-1021'],
            ['GS-1019-shoot', 'GS-1019'],
            ['GS-1022-shoot', 'GS-1022'],
          ],
          [
            ['GS-1020-shoot', 'GS-1020'],
            ['j-ngoc-shoot', null],
            ['j-minh-an-shoot', null],
          ],
        ],
      );
      assert.deepEqual(changed, [], 'reading changes no table');
    });
  },
);

test('E19 sorts the jobs and does not rely on the order of the stored rows', LIMIT, async (t) => {
  // The jobs of the early morning now lie behind the later ones in the table.
  await withFreshApp(
    c7a,
    async (api) => {
      const lists = [];
      for (const person of STAFF) {
        lists.push(await api.jobs(person));
      }
      t.diagnostic(`E19 lists after the rows moved ${countStatuses(lists)}`);

      for (const [index, person] of STAFF.entries()) {
        assertList(lists[index], jobsOf(person), person.name);
      }
      assert.deepEqual(await readStoredJobs(c7a), storedJobs(), 'the rows have the values of the seed');
    },
    moveEarlyJobsBack,
  );
});

test('E19 answers 401 to every refused token and 403 to customers, Admins and the Superadmin', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const callers = [
      ...Object.entries(refusedHeaders(c7a, tuan)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      ...REFUSED_ROLES.map((user) => [user.id, FORBIDDEN, user]),
    ];
    const refusals = await collectRefusals(
      c7a,
      callers.flatMap(([name, expected, caller]) => [
        [name, expected, () => api.jobs(caller)],
        [`${name}, claiming to be Tuấn`, expected, () => api.jobs(caller, searchOf(claim(tuan)), claim(tuan))],
        [`${name}, broken JSON`, expected, () => api.jobs(caller, '', BROKEN_JSON)],
      ]),
    );
    const control = await api.jobs(tuan);
    t.diagnostic(`E19 Tuấn ${control.status}, refused callers ${statusesOf(refusals)}`);

    assertList(control, jobsOf(tuan), 'the valid token of Tuấn');
    assertRefusals(refusals);
  });
});

// --- E20 PATCH /api/jobs/:id --------------------------------------------------------------

// From Chưa bắt đầu, every status follows every other one and itself once. The
// first two steps are the example of the contract: done, then corrected.
const EVERY_CHANGE = [DONE, NOT_STARTED, NOT_STARTED, IN_PROGRESS, IN_PROGRESS, DONE, DONE, IN_PROGRESS, NOT_STARTED];

// Sends the statuses one after the other. After each one it compares the answer,
// the tables, every stored job and the list of the staff member.
async function walkStatuses(t, api, person, id, statuses) {
  let current = jobsOf(person).find((job) => job.id === id).status;
  for (const [index, status] of statuses.entries()) {
    const name = `${id}, step ${index + 1}, from ${current} to ${status}`;
    const { result: response, changed } = await watchTables(c7a, () => api.update(person, id, { status }));
    if (index === 0) {
      t.diagnostic(`E20 ${name}: ${response.status}`);
    }
    assertUpdated(response, id, status, name);
    assert.deepEqual(changed, status === current ? [] : ['jobs'], `${name}: the tables that changed`);
    assert.deepEqual(await readStoredJobs(c7a), storedJobs({ [id]: status }), `${name}: the stored jobs`);
    assertList(await api.jobs(person), jobsOf(person, { [id]: status }), `${name}: the list afterwards`);
    current = status;
  }
  for (const other of STAFF.filter((item) => item !== person)) {
    assertList(await api.jobs(other), jobsOf(other), `the list of ${other.name} afterwards`);
  }
}

test(
  'E20 Tuấn marks GS-1022-shoot done, corrects the mistake and sets the three statuses in any order',
  LIMIT,
  async (t) => {
    await withFreshApp(c7a, (api) => walkStatuses(t, api, tuan, KHANH_SHOOT, EVERY_CHANGE));
  },
);

test('E20 Mai sets the three statuses of the stand-alone job j-12a3-makeup in any order', LIMIT, async (t) => {
  await withFreshApp(c7a, (api) => walkStatuses(t, api, mai, CLASS_MAKEUP, EVERY_CHANGE));
});

test('E20 changes only the status, whatever other fields the request holds', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const spoofed = {
      ...claim(ha),
      id: 'j-ngoc-shoot',
      bookingId: 'GS-1018',
      booking: { id: 'GS-1022', status: 'Hoàn thành', paymentStatus: 'Đã thanh toán đủ' },
      paymentStatus: 'Đã thanh toán đủ',
      kind: 'portrait',
      title: 'Việc khác',
      date: '2026-10-30',
      from: '08:00',
      to: '08:30',
      place: 'Phòng B',
      roomId: 'room-b',
      staff_id: 'u-ha',
      booking_id: 'GS-1018',
      work_date: '2026-10-30',
    };
    const search = searchOf({ ...claim(ha), bookingId: 'GS-1018', status: NOT_STARTED });
    const { result: responses, changed } = await watchTables(c7a, async () => [
      await api.update(tuan, KHANH_SHOOT, { ...spoofed, status: DONE }, search),
      await api.update(mai, CLASS_MAKEUP, { ...spoofed, status: IN_PROGRESS }, search),
    ]);
    t.diagnostic(`E20 requests with other fields ${countStatuses(responses)}`);

    assertUpdated(responses[0], KHANH_SHOOT, DONE, 'a job of a booking');
    assertUpdated(responses[1], CLASS_MAKEUP, IN_PROGRESS, 'a job without a booking');
    assert.deepEqual(changed, ['jobs'], 'the tables that changed');
    const statuses = { [KHANH_SHOOT]: DONE, [CLASS_MAKEUP]: IN_PROGRESS };
    assert.deepEqual(await readStoredJobs(c7a), storedJobs(statuses), 'the stored jobs');
    for (const person of STAFF) {
      assertList(await api.jobs(person), jobsOf(person, statuses), `${person.name} afterwards`);
    }
  });
});

test(
  'E20 refuses a body that is not a JSON object and every value that is not one of the three statuses',
  LIMIT,
  async (t) => {
    await withFreshApp(c7a, async (api) => {
      const valid = JSON.stringify({ status: DONE });
      const wrongBodies = [BROKEN_JSON, `[${valid}]`, '[]', 'Đã xong', '"Đã xong"', '42', 'true', 'null'];
      const wrongStatuses = [
        undefined,
        null,
        '',
        '   ',
        'Xong rồi',
        'done',
        'đã xong',
        'ĐÃ XONG',
        'Da xong',
        ' Đã xong',
        'Đã xong\u0000',
        'Hoàn thành',
        'Đã đặt lịch',
        0,
        1,
        true,
        false,
        [],
        [DONE],
        {},
        { status: DONE },
      ];
      const refusals = await collectRefusals(c7a, [
        ...wrongBodies.map((sent) => [
          `body ${sent}`,
          invalid({ body: FIELD_MESSAGES.body }),
          () => api.update(tuan, KHANH_SHOOT, sent),
        ]),
        [
          'an empty body counts as {}',
          invalid({ status: FIELD_MESSAGES.status }),
          () => api.update(tuan, KHANH_SHOOT, ''),
        ],
        ...wrongStatuses.map((status) => [
          `status ${describe(status)}`,
          invalid({ status: FIELD_MESSAGES.status }),
          () => api.update(tuan, KHANH_SHOOT, { status }),
        ]),
        // Only the field of the contract is judged, and the query does not fill it.
        [
          'no status, but other wrong fields',
          invalid({ status: FIELD_MESSAGES.status }),
          () => api.update(tuan, KHANH_SHOOT, { title: 42, date: 'mai' }, searchOf({ status: DONE })),
        ],
      ]);
      const controls = [];
      for (const status of [IN_PROGRESS, DONE, NOT_STARTED]) {
        controls.push(await api.update(tuan, KHANH_SHOOT, { status }));
      }
      t.diagnostic(`E20 valid statuses ${countStatuses(controls)}, refused bodies ${statusesOf(refusals)}`);

      assertUpdated(controls[0], KHANH_SHOOT, IN_PROGRESS, 'the first valid status');
      assertUpdated(controls[1], KHANH_SHOOT, DONE, 'the second valid status');
      assertUpdated(controls[2], KHANH_SHOOT, NOT_STARTED, 'the third valid status');
      assertRefusals(refusals);
    });
  },
);

test('E20 answers the same 404 to every id that names no job, before it reads the body', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const missing = [
      'GS-9999-shoot',
      'GS-1024-shoot',
      'j-khong-co',
      'GS-1022',
      'GS-1022-makeup',
      'gs-1022-shoot',
      'GS-1022-shoot ',
      // These two bookings wait for their deposit, so they have no job.
      'GS-1018-shoot',
      'GS-1023-shoot',
      'u-tuan',
      'GS-1022-shoot\u0000',
      '\u0000',
      "' OR '1'='1",
      '%',
      'x'.repeat(200),
    ];
    const refusals = await collectRefusals(
      c7a,
      missing.flatMap((id) => {
        const path = encodeURIComponent(id);
        return [
          [`${describe(id)}, valid body`, jobNotFound(id), () => api.update(tuan, path, { status: DONE })],
          [`${describe(id)}, wrong status`, jobNotFound(id), () => api.update(tuan, path, { status: 'Xong rồi' })],
          [`${describe(id)}, broken JSON`, jobNotFound(id), () => api.update(tuan, path, BROKEN_JSON)],
        ];
      }),
    );
    const control = await api.update(tuan, KHANH_SHOOT, { status: DONE });
    t.diagnostic(`E20 GS-1022-shoot ${control.status}, missing ids ${statusesOf(refusals)}`);

    assertUpdated(control, KHANH_SHOOT, DONE, 'the same body with the id of the job');
    assertRefusals(refusals);
  });
});

test('E20 checks the token and the role before the job and the body', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const callers = [
      ...Object.entries(refusedHeaders(c7a, tuan)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      ...REFUSED_ROLES.map((user) => [user.id, FORBIDDEN, user]),
    ];
    const refusals = await collectRefusals(
      c7a,
      callers.flatMap(([name, expected, caller]) => [
        [`${name}, valid request`, expected, () => api.update(caller, KHANH_SHOOT, { status: DONE })],
        [
          `${name}, claiming to be Tuấn`,
          expected,
          () => api.update(caller, KHANH_SHOOT, { ...claim(tuan), status: DONE }, searchOf(claim(tuan))),
        ],
        [`${name}, wrong status`, expected, () => api.update(caller, KHANH_SHOOT, { status: 'Xong rồi' })],
        [`${name}, broken JSON`, expected, () => api.update(caller, KHANH_SHOOT, BROKEN_JSON)],
        [`${name}, unknown job`, expected, () => api.update(caller, 'GS-9999-shoot', { status: DONE })],
        [`${name}, unknown job and broken JSON`, expected, () => api.update(caller, 'GS-9999-shoot', BROKEN_JSON)],
        [
          `${name}, id with U+0000`,
          expected,
          () => api.update(caller, encodeURIComponent(`${KHANH_SHOOT}\u0000`), { status: DONE }),
        ],
      ]),
    );
    const control = await api.update(tuan, KHANH_SHOOT, { status: DONE });
    t.diagnostic(`E20 Tuấn ${control.status}, refused callers ${statusesOf(refusals)}`);

    assertUpdated(control, KHANH_SHOOT, DONE, 'the valid token of Tuấn');
    assertRefusals(refusals);
  });
});

// --- E20 what a status does not change ---------------------------------------------------------

// Reads the calendar, the clash check and the booking (E08, E09, E12) before the
// first status and after each one. None of the three may ever change.
async function keepEverythingElse(t, { person, id, statuses, plan, clash, booking }) {
  await withFreshApp(c7a, async (api) => {
    const readStudio = async (moment) => {
      const {
        result: [day, check, asAdmin, asCustomer],
        changed,
      } = await watchTables(c7a, async () => [
        await api.resources(thao, plan.date),
        await api.check(thao, plan),
        await api.booking(thao, booking.id),
        await api.booking(khanh, booking.id),
      ]);
      assert.deepEqual(observeStudio(c7a, day), calendar(plan.date, BUSY[plan.date]), `${moment}: the calendar`);
      assert.deepEqual(observeStudio(c7a, check), clash, `${moment}: the clash check`);
      assert.deepEqual(observeStudio(c7a, asAdmin), success(200, booking), `${moment}: the booking for the Admin`);
      assert.deepEqual(observeStudio(c7a, asCustomer), success(200, booking), `${moment}: the booking for Khánh`);
      assert.deepEqual(changed, [], `${moment}: reading changes no table`);
    };

    await readStudio('before');
    for (const status of statuses) {
      const { result: response, changed } = await watchTables(c7a, () => api.update(person, id, { status }));
      t.diagnostic(`E08, E09 and E12 read, ${id} to ${status}: ${response.status}`);
      assertUpdated(response, id, status, `${id} to ${status}`);
      // So no booking, payment, application, receipt, reminder or photo changed.
      assert.deepEqual(changed, ['jobs'], `${id} to ${status}: the tables that changed`);
      assert.deepEqual(await readStoredJobs(c7a), storedJobs({ [id]: status }), `${id} to ${status}: the stored jobs`);
      await readStudio(`after ${status}`);
    }
    // The changed row may now lie last in the table. The list is still in order.
    assertList(await api.jobs(person), jobsOf(person, { [id]: statuses.at(-1) }), `the list of ${person.name}`);
  });
}

test(
  'E20 the time of GS-1022 stays busy and its booking stays the same, whatever the status of the shoot',
  LIMIT,
  async (t) => {
    const plan = {
      date: '2026-10-24',
      time: '16:30',
      packageId: 'pk-portrait-cv-basic',
      photographerId: 'u-tuan',
      roomId: 'room-a',
    };
    await keepEverythingElse(t, {
      person: tuan,
      id: KHANH_SHOOT,
      statuses: [DONE, IN_PROGRESS, NOT_STARTED],
      plan,
      clash: checked(
        plan,
        [shoot('16:30', '17:30', TUAN, ROOM_A)],
        ['Tuấn bận 16:30–17:30, trùng giờ chụp 16:30–17:30.', 'Phòng A bận 16:30–17:30, trùng giờ chụp 16:30–17:30.'],
        offers(TUAN, ROOM_A, ['08:00', '09:00'], ['13:00', '14:00'], ['18:00', '19:00']),
      ),
      booking: BOOKINGS.gs1022,
    });
  },
);

test('E20 Hà may correct the shoot of GS-1020 after the full payment, which takes nothing back', LIMIT, async (t) => {
  const plan = {
    date: '2026-10-17',
    time: '10:00',
    packageId: 'pk-portrait-cv-basic',
    photographerId: 'u-ha',
    roomId: 'room-a',
  };
  assert.equal(BOOKINGS.gs1020.paymentStatus, 'Đã thanh toán đủ');
  await keepEverythingElse(t, {
    person: ha,
    id: 'GS-1020-shoot',
    statuses: [NOT_STARTED, IN_PROGRESS, DONE, IN_PROGRESS],
    plan,
    clash: checked(
      plan,
      [shoot('10:00', '11:00', HA, ROOM_A)],
      ['Hà bận 10:00–11:00, trùng giờ chụp 10:00–11:00.', 'Phòng A bận 10:00–11:00, trùng giờ chụp 10:00–11:00.'],
      offers(HA, ROOM_A, ['08:00', '09:00'], ['09:00', '10:00'], ['11:00', '12:00']),
    ),
    booking: BOOKINGS.gs1020,
  });
});

test('E20 two valid corrections sent at once both succeed, and one of them is stored', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const sent = [IN_PROGRESS, DONE];
    // Launched together. Whether they overlap in the server is not observed, and
    // which one is stored last is open.
    const { result: outcomes, changed } = await watchTables(c7a, () =>
      Promise.allSettled(sent.map((status) => api.update(tuan, KHANH_SHOOT, { status }))),
    );
    const failed = outcomes.find(({ reason }) => reason);
    if (failed) {
      throw failed.reason;
    }
    const responses = outcomes.map(({ value }) => value);
    t.diagnostic(`E20 launched together 2, answers ${countStatuses(responses)}`);

    // Each answer shows the job as its own request left it.
    assertUpdated(responses[0], KHANH_SHOOT, sent[0], 'the first request of the pair');
    assertUpdated(responses[1], KHANH_SHOOT, sent[1], 'the second request of the pair');
    const stored = await readStoredJobs(c7a);
    const last = stored.find(({ id }) => id === KHANH_SHOOT).status;
    t.diagnostic(`E20 stored last: ${sent.includes(last) ? last : 'neither of the two'}`);
    assert.ok(sent.includes(last), 'the stored status is one of the two');
    assert.deepEqual(stored, storedJobs({ [KHANH_SHOOT]: last }), 'the stored jobs');
    assert.deepEqual(changed, ['jobs'], 'the tables that changed');
    assertList(await api.jobs(tuan), jobsOf(tuan, { [KHANH_SHOOT]: last }), 'the list of Tuấn afterwards');
  });
});

// --- S4 ownership --------------------------------------------------------------------------------

// [owner, job, the staff members who must not reach it]. Tuấn works on GS-1019
// too, but its make-up belongs to Mai.
const FOREIGN_JOBS = [
  [tuan, KHANH_SHOOT, [ha, mai]],
  [ha, 'j-ngoc-shoot', [tuan, mai]],
  [ha, 'GS-1020-shoot', [tuan]],
  [mai, 'GS-1019-makeup', [tuan, ha]],
  [mai, CLASS_MAKEUP, [ha]],
];

test('S4 a job is updated only by its own staff member, and looks missing to every colleague', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const body = { status: IN_PROGRESS };
    const absent = 'GS-9999-shoot';
    const refusals = await collectRefusals(c7a, [
      ...FOREIGN_JOBS.flatMap(([, id, others]) =>
        others.map((other) => [`${other.name} updates ${id}`, jobNotFound(id), () => api.update(other, id, body)]),
      ),
      ...STAFF.map((person) => [
        `${person.name} updates ${absent}`,
        jobNotFound(absent),
        () => api.update(person, absent, body),
      ]),
    ]);
    const { result: allowed, changed } = await watchTables(c7a, async () => {
      const answers = [];
      for (const [owner, id] of FOREIGN_JOBS) {
        answers.push({ name: `${owner.name} updates ${id}`, id, response: await api.update(owner, id, body) });
      }
      return answers;
    });
    t.diagnostic(
      `S4 E20: owners ${countStatuses(allowed.map(({ response }) => response))}, colleagues and absent ids ${statusesOf(
        refusals,
      )}`,
    );

    // The same request that the colleagues were refused.
    for (const { name, id, response } of allowed) {
      assertUpdated(response, id, IN_PROGRESS, name);
    }
    assertRefusals(refusals);
    // Hà gets one answer for the job of Tuấn and for no job, but for the id.
    const answerOf = (name) => refusals.find((refusal) => refusal.name === name).actual;
    const foreign = JSON.stringify(answerOf(`Hà updates ${KHANH_SHOOT}`));
    assert.equal(foreign.replace(KHANH_SHOOT, absent), JSON.stringify(answerOf(`Hà updates ${absent}`)));
    assert.deepEqual(changed, ['jobs'], 'the tables that changed');
    const statuses = Object.fromEntries(FOREIGN_JOBS.map(([, id]) => [id, IN_PROGRESS]));
    assert.deepEqual(await readStoredJobs(c7a), storedJobs(statuses), 'the stored jobs');
  });
});

test('S4 a claimed identity or a wrong body does not open the job of a colleague', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const refusals = await collectRefusals(
      c7a,
      FOREIGN_JOBS.flatMap(([owner, id, others]) =>
        others.flatMap((other) => {
          const refused = (name, body, search) => [
            `${other.name} on ${id}, ${name}`,
            jobNotFound(id),
            () => api.update(other, id, body, search),
          ];
          const ownId = jobsOf(other)[0].id;
          return [
            refused('claiming to be the owner', { ...claim(owner), status: DONE }, searchOf(claim(owner))),
            refused('claiming to be the Admin', { ...claim(thao), status: DONE }, searchOf(claim(thao))),
            refused('with the id of an own job', { id: ownId, status: DONE }, searchOf({ id: ownId })),
            refused('assigning it to themselves', { ...claim(other), status: DONE }, searchOf(claim(other))),
            refused('with a wrong status', { status: 'Xong rồi' }),
            refused('without a status', {}),
            refused('with a list', '[]'),
            refused('with broken JSON', BROKEN_JSON),
          ];
        }),
      ),
    );
    // The owner's own token is enough, also next to the claims of somebody else.
    const control = await api.update(tuan, KHANH_SHOOT, { ...claim(ha), status: DONE }, searchOf(claim(ha)));
    t.diagnostic(`S4 E20: Tuấn ${control.status}, colleagues ${statusesOf(refusals)}`);

    assertUpdated(control, KHANH_SHOOT, DONE, 'Tuấn updates the job that the claims did not open');
    assertRefusals(refusals);
    assert.deepEqual(await readStoredJobs(c7a), storedJobs({ [KHANH_SHOOT]: DONE }), 'the stored jobs');
  });
});

test('S4 the list holds only the jobs of the caller, whatever identity the request claims', LIMIT, async (t) => {
  await withFreshApp(c7a, async (api) => {
    const { result: lists, changed } = await watchTables(c7a, async () => {
      const answers = [];
      for (const person of STAFF) {
        for (const other of [...STAFF.filter((item) => item !== person), thao]) {
          answers.push({
            name: `${person.name} claims to be ${other.name}`,
            person,
            response: await api.jobs(person, searchOf(claim(other)), claim(other)),
          });
        }
      }
      return answers;
    });
    const update = await api.update(ha, 'j-ngoc-shoot', { status: DONE });
    t.diagnostic(`S4 E19: lists ${countStatuses(lists.map(({ response }) => response))}; E20: Hà ${update.status}`);

    for (const { name, person, response } of lists) {
      assertList(response, jobsOf(person), name);
    }
    assert.deepEqual(changed, [], 'reading changes no table');
    // A new status reaches the list of its owner and no other list.
    assertUpdated(update, 'j-ngoc-shoot', DONE, 'Hà updates a job of their own');
    for (const person of STAFF) {
      assertList(await api.jobs(person), jobsOf(person, { 'j-ngoc-shoot': DONE }), `${person.name} after the update`);
    }
  });
});
