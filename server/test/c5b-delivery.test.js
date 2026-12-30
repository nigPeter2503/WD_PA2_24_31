import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  CONVERSATIONS,
  FORBIDDEN,
  invalid,
  refusedHeaders,
  setUpC2a,
  success,
  UNAUTHORIZED,
  USERS,
} from './support/c2a-fixtures.js';
import {
  ALL_SEEDED,
  bookingNotFound,
  BOOKINGS,
  collectRefusals,
  HA_STAFF,
  observe,
  QUYNH,
  SEEDED_OF_KHANH,
} from './support/c4-fixtures.js';
import {
  alreadyFinished,
  asRead,
  claim,
  FIELD_MESSAGES,
  LINK_1020,
  LINK_MAX,
  LINK_NEEDS_FULL_PAYMENT,
  LINKED_1020,
  NEW_LINK_1021,
  NOT_READY,
  readStoredBookings,
  received,
  RELINKED_1021,
  replaceIn,
  searchOf,
  sendTogether,
  storedBookings,
  withFreshApp,
} from './support/c5b-fixtures.js';
import { countStatuses, watchTables } from './support/c8a-fixtures.js';

// PUT /api/bookings/:id/final-link (E14) and POST /api/bookings/:id/receive
// (E15), the last steps of R6, and their part of the flaw S4.
//
// Every scenario starts from its own fresh seed. Every test holds a request to
// each endpoint it tests that must succeed, and checks that one before a refusal.
// A server without the endpoint therefore fails there, with its 404. Only GS-1020
// can still be received, and only after its link was added, so a test of E15 first
// needs E14. The refusals of E15 before the link are sent first and judged later.
//
// The seed has no paid booking with an open conversation and no cancelled one, and
// neither can be made here through the API. Those two cases are not tested here.

const LIMIT = { timeout: 60_000 };
const { linh, khanh, giaHan, thao, mai, tuan, superadmin } = USERS;
const STAFF = [mai, tuan, HA_STAFF];
const ADMINS = [thao, QUYNH];

const VALID = { finalLink: LINK_1020 };
const BROKEN_JSON = `{"finalLink": "${LINK_1020}"`;
// Ids that name no booking.
const MISSING = [
  'GS-9999',
  'GS-1024',
  '1020',
  'GS-01020',
  'pay-1020-1',
  'c-gia-han',
  'GS-1020\u0000',
  '\u0000',
  "' OR '1'='1",
  'x'.repeat(200),
];

let c5b;

before(
  async () => {
    // The settings, a signing key of this run and a pool.
    c5b = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c5b?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c5b, response);
}

// Sends a request that may change data, and looks at every table around it.
async function run(sendRequest) {
  const { result: response, changed } = await watchTables(c5b, sendRequest);
  return { response, changed, rows: await readStoredBookings(c5b) };
}

// Only the table of the bookings may change, and in it only the given booking. So
// no job, reminder, payment, photo, conversation or other booking did.
function assertOnlyChange({ changed, rows }, expected, name) {
  assert.deepEqual(changed, ['bookings'], `${name}: the tables that changed`);
  assert.deepEqual(rows, storedBookings(expected), `${name}: the stored bookings`);
}

// The status comes first, so that a missing endpoint fails with one clear line.
function assertLinked(step, expected, name) {
  const { status } = step.response;
  assert.equal(status, 200, `E14 ${name}: the valid link of an Admin must be stored, got ${status}`);
  assert.deepEqual(show(step.response), success(200, expected), name);
  assertOnlyChange(step, expected, name);
}

function assertReceived(step, expected, name) {
  const { status } = step.response;
  assert.equal(status, 200, `E15 ${name}: the customer must receive the paid booking with its link, got ${status}`);
  assert.deepEqual(show(step.response), success(200, expected), name);
  assertOnlyChange(step, expected, name);
}

// E11 and E12 for Khánh and for an Admin.
async function assertReadBack(api, expected, name) {
  const detail = success(200, asRead(expected));
  assert.deepEqual(show(await api.booking(khanh, expected.id)), detail, `${name}: Khánh opens the booking`);
  assert.deepEqual(show(await api.booking(thao, expected.id)), detail, `${name}: Thảo opens the booking`);
  assert.deepEqual(
    show(await api.bookings(khanh)),
    success(200, replaceIn(SEEDED_OF_KHANH, expected)),
    `${name}: the list of Khánh`,
  );
  assert.deepEqual(
    show(await api.bookings(thao)),
    success(200, replaceIn(ALL_SEEDED, expected)),
    `${name}: the list of Thảo`,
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

function addLink(api) {
  return run(() => api.setLink(thao, 'GS-1020', VALID));
}

// A link of exactly this many characters.
function linkOfLength(length, filler = 'a') {
  const start = 'https://files.gradstudio.test/';
  return `${start}${filler.repeat(length - start.length)}`;
}

// --- R6 the last steps in order ---------------------------------------------------

test('R6 Khánh receives GS-1020 exactly once, and only after Thảo added its final link', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    await assertReadBack(api, { ...LINKED_1020, finalLink: null }, 'setup: paid and without a link');
    const early = await collectRefusals(c5b, [
      ['Khánh presses Nhận ảnh before the link', NOT_READY, () => api.receive(khanh, 'GS-1020')],
    ]);
    const linking = await addLink(api);
    t.diagnostic(`R6 E15 before the link ${statusesOf(early)}, E14 ${linking.response.status}`);

    assertLinked(linking, LINKED_1020, 'Thảo adds the link of GS-1020');
    await assertReadBack(api, LINKED_1020, 'after the link');

    const receiving = await run(() => api.receive(khanh, 'GS-1020'));
    const repeated = await collectRefusals(c5b, [
      ['Khánh presses Nhận ảnh again', alreadyFinished('GS-1020'), () => api.receive(khanh, 'GS-1020')],
      ['and once more', alreadyFinished('GS-1020'), () => api.receive(khanh, 'GS-1020')],
    ]);
    t.diagnostic(`R6 E15 after the link ${receiving.response.status}, repeated ${statusesOf(repeated)}`);

    assertReceived(receiving, received(LINKED_1020), 'Khánh receives GS-1020');
    assertRefusals([...early, ...repeated]);
    await assertReadBack(api, received(LINKED_1020), 'after Nhận ảnh');
    // Khánh's open chat has nothing to do with this booking.
    assert.deepEqual(
      show(await api.chat(khanh, 'c-khanh')),
      success(200, CONVERSATIONS.khanh),
      'the chat of Khánh stays',
    );
  });
});

test('R6 of two Nhận ảnh sent at once, one finishes GS-1020 and the other gets 409', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const early = await collectRefusals(c5b, [
      ['Khánh presses Nhận ảnh before the link', NOT_READY, () => api.receive(khanh, 'GS-1020')],
    ]);
    const linking = await addLink(api);
    t.diagnostic(`R6 E15 before the link ${statusesOf(early)}, E14 ${linking.response.status}`);
    assertLinked(linking, LINKED_1020, 'Thảo adds the link of GS-1020');

    const {
      result: { responses, waiting },
      changed,
    } = await watchTables(c5b, () =>
      sendTogether(c5b, 'GS-1020', () => [api.receive(khanh, 'GS-1020'), api.receive(khanh, 'GS-1020')]),
    );
    const rows = await readStoredBookings(c5b);
    t.diagnostic(
      `R6 launched together 2, answers ${countStatuses(responses)}, seen waiting for a lock ${waiting} of 2`,
    );

    // Which one wins is open.
    const winners = responses.filter(({ status }) => status === 200);
    assert.equal(winners.length, 1, `E15 exactly one request must finish the booking, got ${countStatuses(responses)}`);
    const [winner] = winners;
    assertReceived({ response: winner, changed, rows }, received(LINKED_1020), 'the winner');
    const loser = responses.find((response) => response !== winner);
    assert.deepEqual(show(loser), alreadyFinished('GS-1020'), 'the other request finds a finished booking');

    assertRefusals(early);
    await assertReadBack(api, received(LINKED_1020), 'after both requests');
    assertRefusals(
      await collectRefusals(c5b, [
        ['a third request', alreadyFinished('GS-1020'), () => api.receive(khanh, 'GS-1020')],
      ]),
    );
  });
});

// --- E14 PUT /api/bookings/:id/final-link --------------------------------------------

test(
  'E14 an Admin adds the link of GS-1020 and replaces it before the receipt, and the status stays',
  LIMIT,
  async (t) => {
    await withFreshApp(c5b, async (api) => {
      const adding = await addLink(api);
      t.diagnostic(`E14 first link ${adding.response.status}`);
      assertLinked(adding, LINKED_1020, 'Thảo adds the link');

      const replaced = { ...LINKED_1020, finalLink: 'https://files.gradstudio.test/GS-1020-ban-moi' };
      const replacing = await run(() => api.setLink(QUYNH, 'GS-1020', { finalLink: replaced.finalLink }));
      t.diagnostic(`E14 replaced link ${replacing.response.status}`);
      assertLinked(replacing, replaced, 'another Admin replaces it');
      await assertReadBack(api, replaced, 'after the new link');
    });
  },
);

test(
  'E14 the link of the finished GS-1021 can be replaced, and the booking and its chat stay Hoàn thành',
  LIMIT,
  async (t) => {
    await withFreshApp(c5b, async (api) => {
      const step = await run(() => api.setLink(thao, 'GS-1021', { finalLink: NEW_LINK_1021 }));
      t.diagnostic(`E14 finished booking ${step.response.status}`);

      assertLinked(step, RELINKED_1021, 'Thảo replaces the link of GS-1021');
      for (const reader of [giaHan, thao]) {
        assert.deepEqual(
          show(await api.booking(reader, 'GS-1021')),
          success(200, asRead(RELINKED_1021)),
          `${reader.id} opens GS-1021`,
        );
        assert.deepEqual(
          show(await api.chat(reader, 'c-gia-han')),
          success(200, CONVERSATIONS.giaHan),
          `${reader.id} opens c-gia-han`,
        );
      }
      assert.equal(CONVERSATIONS.giaHan.status, 'Hoàn thành');
    });
  },
);

test('E14 stores a link of up to 500 characters without the spaces at its ends', LIMIT, async (t) => {
  const longest = linkOfLength(LINK_MAX);
  // One character each, but two UTF-16 units.
  const longestPictures = linkOfLength(LINK_MAX, '📷');
  assert.deepEqual(
    [longest, longestPictures].map((link) => [...link].length),
    [500, 500],
  );
  // [name, what is sent, what is stored]
  const accepted = [
    ['http://', 'http://files.gradstudio.test/GS-1021', 'http://files.gradstudio.test/GS-1021'],
    [
      'https:// with a query and a fragment',
      'https://files.gradstudio.test/a?ma=GS-1021&ban=2#anh',
      'https://files.gradstudio.test/a?ma=GS-1021&ban=2#anh',
    ],
    ['spaces at both ends', '   https://files.gradstudio.test/GS-1021-b  ', 'https://files.gradstudio.test/GS-1021-b'],
    ['a quote is only text', "https://files.gradstudio.test/GS-1021';--", "https://files.gradstudio.test/GS-1021';--"],
    ['500 characters', longest, longest],
    ['500 characters that are 970 UTF-16 units', longestPictures, longestPictures],
    [
      '500 characters after the outer spaces are removed',
      `  ${linkOfLength(LINK_MAX, 'b')} `,
      linkOfLength(LINK_MAX, 'b'),
    ],
  ];
  await withFreshApp(c5b, async (api) => {
    for (const [name, sent, stored] of accepted) {
      const step = await run(() => api.setLink(thao, 'GS-1021', { finalLink: sent }));
      t.diagnostic(`E14 ${name}: ${step.response.status}`);
      assertLinked(step, { ...RELINKED_1021, finalLink: stored }, name);
    }
  });
});

test('E14 names a missing or invalid link, and refuses a body that is not a JSON object', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const { body, link, linkTooLong } = FIELD_MESSAGES;
    const refuse = (sent, fields) => [
      `body ${typeof sent === 'string' ? sent.slice(0, 40) : describe(sent)}`,
      invalid(fields),
      () => api.setLink(thao, 'GS-1021', sent),
    ];
    const tooLong = linkOfLength(LINK_MAX + 1);
    const refusals = await collectRefusals(c5b, [
      ...[BROKEN_JSON, `[${JSON.stringify(VALID)}]`, LINK_1020, '[]', `"${LINK_1020}"`, '42', 'true', 'null'].map(
        (sent) => refuse(sent, { body }),
      ),
      // An empty body counts as {}.
      ...['', '{}'].map((sent) => refuse(sent, { finalLink: link })),
      ...[
        undefined,
        null,
        '',
        '   ',
        ' '.repeat(LINK_MAX + 1),
        42,
        0,
        true,
        false,
        [LINK_1020],
        { url: LINK_1020 },
        'files.gradstudio.test/GS-1021',
        '//files.gradstudio.test/GS-1021',
        '/GS-1021',
        'GS-1021',
        'ftp://files.gradstudio.test/GS-1021',
        'javascript:alert(1)',
        'link https://files.gradstudio.test/GS-1021',
        'https://files.gradstudio.test/GS 1021',
        'https://files.gradstudio.test /GS-1021',
        ' http://files.gradstudio.test/a b ',
        'https://files.gradstudio.test/GS-1021\u0000',
        'https://files.gradstudio.test/\u0000GS-1021',
        // Not a link at all, which comes before its length.
        `ftp://${'a'.repeat(LINK_MAX)}`,
      ].map((finalLink) => refuse({ finalLink }, { finalLink: link })),
      ...[tooLong, `  ${tooLong} `, linkOfLength(LINK_MAX + 1, '📷')].map((finalLink) =>
        refuse({ finalLink }, { finalLink: linkTooLong }),
      ),
      // A field with another name is ignored and does not stand in for the link.
      refuse({ link: LINK_1020, final_link: LINK_1020 }, { finalLink: link }),
    ]);
    const step = await run(() => api.setLink(thao, 'GS-1021', { finalLink: NEW_LINK_1021 }));
    t.diagnostic(`E14 valid link ${step.response.status}, invalid bodies ${statusesOf(refusals)}`);

    assertLinked(step, RELINKED_1021, 'the valid link after the refusals');
    assertRefusals(refusals);
  });
});

test('E14 changes nothing but the link, whatever other fields the request holds', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const spoofed = {
      ...claim(linh),
      id: 'GS-1018',
      number: 9999,
      status: 'Hoàn thành',
      paymentStatus: 'Chưa thanh toán',
      conversationId: 'c-khanh',
      packageId: 'pk-graduation-premium',
      packageName: 'Gói Tốt nghiệp Premium',
      extras: [{ id: 'ex-gown', name: 'Thuê áo cử nhân', price: 0 }],
      groupSize: 10,
      date: '2026-10-30',
      milestones: [],
      price: 1,
      deposit: 1,
      remainder: 0,
      note: 'Ghi chú khác.',
      payments: [],
      scheduleVersion: 9,
    };
    const step = await run(() =>
      api.setLink(
        thao,
        'GS-1020',
        { ...spoofed, ...VALID },
        searchOf({ id: 'GS-1018', status: 'Đã hủy', finalLink: NEW_LINK_1021 }),
      ),
    );
    t.diagnostic(`E14 request with other fields ${step.response.status}`);

    assertLinked(step, LINKED_1020, 'only the link of GS-1020 changes');
    await assertReadBack(api, LINKED_1020, 'after the request with other fields');
  });
});

test('E14 refuses a booking that is not fully paid, after it has checked the link', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const { body, link, linkTooLong } = FIELD_MESSAGES;
    const claimsPaid = { ...VALID, status: 'Đã đặt lịch', paymentStatus: 'Đã thanh toán đủ' };
    // Two unpaid bookings, then two with only the deposit.
    const refusals = await collectRefusals(
      c5b,
      ['GS-1018', 'GS-1023', 'GS-1019', 'GS-1022'].flatMap((id) => [
        [`${id} with a valid link`, LINK_NEEDS_FULL_PAYMENT, () => api.setLink(thao, id, VALID)],
        [`${id} said to be paid`, LINK_NEEDS_FULL_PAYMENT, () => api.setLink(thao, id, claimsPaid)],
        [`${id} without a link`, invalid({ finalLink: link }), () => api.setLink(thao, id, {})],
        [
          `${id} with a long link`,
          invalid({ finalLink: linkTooLong }),
          () => api.setLink(thao, id, { finalLink: linkOfLength(LINK_MAX + 1) }),
        ],
        [`${id} with broken JSON`, invalid({ body }), () => api.setLink(thao, id, BROKEN_JSON)],
      ]),
    );
    const step = await addLink(api);
    t.diagnostic(`E14 paid booking ${step.response.status}, bookings not fully paid ${statusesOf(refusals)}`);

    assertLinked(step, LINKED_1020, 'the fully paid GS-1020 takes the same link');
    assertRefusals(refusals);
  });
});

test('E14 checks the token, the role and the booking, in this order, before the body', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const callers = [
      ...Object.entries(refusedHeaders(c5b, thao)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      ...[linh, khanh, ...STAFF, superadmin].map((user) => [user.id, FORBIDDEN, user]),
    ];
    const refusals = await collectRefusals(c5b, [
      ...callers.flatMap(([name, expected, caller]) => [
        [`${name}, valid request`, expected, () => api.setLink(caller, 'GS-1020', VALID)],
        [`${name}, broken JSON`, expected, () => api.setLink(caller, 'GS-1020', BROKEN_JSON)],
        [`${name}, unknown booking and no link`, expected, () => api.setLink(caller, 'GS-9999', {})],
        [`${name}, unpaid booking`, expected, () => api.setLink(caller, 'GS-1018', VALID)],
      ]),
      ...MISSING.map((id) => [
        `the Admin and ${describe(id)}`,
        bookingNotFound(id),
        () => api.setLink(thao, encodeURIComponent(id), VALID),
      ]),
      ...[
        ['broken JSON', BROKEN_JSON],
        ['a list', '[]'],
        ['no link', {}],
        ['a wrong type', { finalLink: 42 }],
      ].map(([name, sent]) => [
        `the Admin, GS-9999 and ${name}`,
        bookingNotFound('GS-9999'),
        () => api.setLink(thao, 'GS-9999', sent),
      ]),
    ]);
    const step = await addLink(api);
    t.diagnostic(`E14 Admin ${step.response.status}, refused requests ${statusesOf(refusals)}`);

    assertLinked(step, LINKED_1020, 'the valid token of the Admin');
    assertRefusals(refusals);
  });
});

// --- E15 POST /api/bookings/:id/receive ------------------------------------------------

test('E15 only a fully paid booking with its link can be received, each by its own customer', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const neverReady = [
      ['GS-1018, unpaid', NOT_READY, () => api.receive(linh, 'GS-1018')],
      ['GS-1019, only the deposit paid', NOT_READY, () => api.receive(linh, 'GS-1019')],
      ['GS-1022, only the deposit paid', NOT_READY, () => api.receive(khanh, 'GS-1022')],
      ['GS-1021, already finished', alreadyFinished('GS-1021'), () => api.receive(giaHan, 'GS-1021')],
    ];
    const early = await collectRefusals(c5b, [
      ...neverReady,
      ['GS-1020, paid but without a link', NOT_READY, () => api.receive(khanh, 'GS-1020')],
      // Nothing the address says stands in for the stored state.
      [
        'GS-1020, said to be ready',
        NOT_READY,
        () => api.receive(khanh, 'GS-1020', searchOf({ ...VALID, paymentStatus: 'Đã thanh toán đủ' })),
      ],
    ]);
    const linking = await addLink(api);
    t.diagnostic(`E15 before the link ${statusesOf(early)}, E14 ${linking.response.status}`);
    assertLinked(linking, LINKED_1020, 'setup: the link of GS-1020');

    const step = await run(() => api.receive(khanh, 'GS-1020'));
    // One finished booking opens no other one.
    const late = await collectRefusals(c5b, [
      ...neverReady,
      ['GS-1020, finished now', alreadyFinished('GS-1020'), () => api.receive(khanh, 'GS-1020')],
    ]);
    t.diagnostic(`E15 after the link ${step.response.status}, others ${statusesOf(late)}`);

    assertReceived(step, received(LINKED_1020), 'Khánh receives GS-1020');
    assertRefusals([...early, ...late]);
  });
});

test('E15 the finished booking keeps its newest link, and only an Admin can still replace it', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const early = await collectRefusals(c5b, [['before the link', NOT_READY, () => api.receive(khanh, 'GS-1020')]]);
    const first = await addLink(api);
    t.diagnostic(`E15 before the link ${statusesOf(early)}, E14 ${first.response.status}`);
    assertLinked(first, LINKED_1020, 'the first link');
    const second = { ...LINKED_1020, finalLink: 'http://files.gradstudio.test/GS-1020-lan-2' };
    assertLinked(
      await run(() => api.setLink(thao, 'GS-1020', { finalLink: second.finalLink })),
      second,
      'the second link',
    );

    const step = await run(() => api.receive(khanh, 'GS-1020'));
    t.diagnostic(`E15 after two links ${step.response.status}`);
    assertReceived(step, received(second), 'Khánh receives the second link');

    const third = received({ ...LINKED_1020, finalLink: 'https://files.gradstudio.test/GS-1020-lan-3' });
    assertLinked(
      await run(() => api.setLink(thao, 'GS-1020', { finalLink: third.finalLink })),
      third,
      'a link after the receipt',
    );
    await assertReadBack(api, third, 'after the third link');
    assertRefusals([
      ...early,
      ...(await collectRefusals(c5b, [
        // A new link does not open the booking for a second receipt.
        ['after the third link', alreadyFinished('GS-1020'), () => api.receive(khanh, 'GS-1020')],
        ['Khánh replaces the link', FORBIDDEN, () => api.setLink(khanh, 'GS-1020', VALID)],
      ])),
    ]);
  });
});

test('E15 checks the token, the role and the booking, in this order, before its state', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const callers = [
      ...Object.entries(refusedHeaders(c5b, khanh)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      ...[...ADMINS, ...STAFF, superadmin].map((user) => [user.id, FORBIDDEN, user]),
    ];
    // Paid without a link, unpaid, finished and unknown.
    const requests = [
      ...callers.flatMap(([name, expected, caller]) =>
        ['GS-1020', 'GS-1018', 'GS-1021', 'GS-9999'].map((id) => [
          `${name} and ${id}`,
          expected,
          () => api.receive(caller, id),
        ]),
      ),
      ...[...MISSING, 'GS-1018', 'GS-1019', 'GS-1021', 'GS-1023'].map((id) => [
        `Khánh and ${describe(id)}`,
        bookingNotFound(id),
        () => api.receive(khanh, encodeURIComponent(id)),
      ]),
    ];
    const early = await collectRefusals(c5b, requests);
    const linking = await addLink(api);
    t.diagnostic(`E15 before the link ${statusesOf(early)}, E14 ${linking.response.status}`);
    assertLinked(linking, LINKED_1020, 'setup: the link of GS-1020');

    // Now GS-1020 could be received, so only the caller stands in the way.
    const ready = await collectRefusals(
      c5b,
      callers.map(([name, expected, caller]) => [
        `${name} and GS-1020 with its link`,
        expected,
        () => api.receive(caller, 'GS-1020'),
      ]),
    );
    const step = await run(() => api.receive(khanh, 'GS-1020'));
    t.diagnostic(`E15 owner ${step.response.status}, refused callers ${statusesOf(ready)}`);

    assertReceived(step, received(LINKED_1020), 'the valid token of the owner');
    assertRefusals([...early, ...ready]);
  });
});

// --- S4 ownership ----------------------------------------------------------------------

test(
  'S4 no customer, staff member or Superadmin sets the final link, whatever identity the request claims',
  LIMIT,
  async (t) => {
    await withFreshApp(c5b, async (api) => {
      const others = [khanh, linh, giaHan, ...STAFF, superadmin];
      // The first link of GS-1020 and a new one for the finished GS-1021.
      const attempts = [
        ['GS-1020', VALID],
        ['GS-1021', { finalLink: NEW_LINK_1021 }],
      ];
      const refusals = await collectRefusals(
        c5b,
        others.flatMap((user) =>
          attempts.flatMap(([id, body]) => [
            [`${user.id} and ${id}`, FORBIDDEN, () => api.setLink(user, id, body)],
            [
              `${user.id} and ${id}, claiming to be Thảo`,
              FORBIDDEN,
              () => api.setLink(user, id, { ...claim(thao), ...body }, searchOf(claim(thao))),
            ],
          ]),
        ),
      );
      // An Admin stays one, also with the claims of a customer.
      const step = await run(() => api.setLink(thao, 'GS-1020', { ...claim(khanh), ...VALID }, searchOf(claim(khanh))));
      t.diagnostic(`S4 E14 Admin ${step.response.status}, others ${statusesOf(refusals)}`);

      assertLinked(step, LINKED_1020, 'Thảo sends what the others were refused');
      assertRefusals(refusals);
    });
  },
);

test('S4 only Khánh receives GS-1020, and for Linh it looks like a missing booking', LIMIT, async (t) => {
  await withFreshApp(c5b, async (api) => {
    const hidden = bookingNotFound('GS-1020');
    const strangers = [linh, giaHan].flatMap((user) => [
      [`${user.id}`, hidden, () => api.receive(user, 'GS-1020')],
      [`${user.id} claims to be Khánh`, hidden, () => api.receive(user, 'GS-1020', searchOf(claim(khanh)))],
      [`${user.id} claims to be Thảo`, hidden, () => api.receive(user, 'GS-1020', searchOf(claim(thao)))],
    ]);
    const roles = [...ADMINS, ...STAFF, superadmin].flatMap((user) => [
      [`${user.id}`, FORBIDDEN, () => api.receive(user, 'GS-1020')],
      [`${user.id} claims to be Khánh`, FORBIDDEN, () => api.receive(user, 'GS-1020', searchOf(claim(khanh)))],
    ]);
    const early = await collectRefusals(c5b, [
      ...strangers,
      ...roles,
      ['Linh and an unknown booking', bookingNotFound('GS-9999'), () => api.receive(linh, 'GS-9999')],
      [
        'Khánh and the finished booking of Trần Gia Hân',
        bookingNotFound('GS-1021'),
        () => api.receive(khanh, 'GS-1021'),
      ],
      ['Khánh before the link', NOT_READY, () => api.receive(khanh, 'GS-1020')],
    ]);
    const linking = await addLink(api);
    t.diagnostic(`S4 E15 before the link ${statusesOf(early)}, E14 ${linking.response.status}`);
    assertLinked(linking, LINKED_1020, 'setup: Thảo adds the link');

    const ready = await collectRefusals(c5b, [...strangers, ...roles]);
    // The owner stays the owner, also with the claims of somebody else.
    const step = await run(() => api.receive(khanh, 'GS-1020', searchOf(claim(linh))));
    // A stranger does not learn that the booking is finished.
    const late = await collectRefusals(c5b, [...strangers, ...roles]);
    t.diagnostic(`S4 E15 owner ${step.response.status}, others ${statusesOf([...ready, ...late])}`);

    assertReceived(step, received(LINKED_1020), 'Khánh receives what the others were refused');
    assertRefusals([...early, ...ready, ...late]);
    assert.deepEqual(
      show(await api.booking(giaHan, 'GS-1021')),
      success(200, BOOKINGS.gs1021),
      'GS-1021 stays as it was',
    );
  });
});
