import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  CONVERSATIONS,
  FORBIDDEN,
  invalid,
  notFound,
  refusedHeaders,
  setUpC2a,
  success,
  summaryOf,
  UNAUTHORIZED,
  USERS,
} from './support/c2a-fixtures.js';
import { AFTERNOON, AFTERNOON_PLAN, afterAnswer, answerAtOnce as sendAtOnce } from './support/c2b-fixtures.js';
import { BUSY, calendar, checked } from './support/c3-fixtures.js';
import {
  afterProposal,
  ALL_SEEDED,
  alreadyBooked,
  asRead,
  bookingNotFound,
  BOOKINGS,
  collectRefusals,
  FIELD_MESSAGES,
  GS_1024,
  HA_STAFF,
  newBooking,
  NOT_AGREED,
  observe,
  PLANS,
  QUYNH,
  readStoredBookings,
  SEEDED_OF_KHANH,
  SEEDED_OF_LINH,
  storedBooking,
  tablesOfBooking,
  withFreshApp,
} from './support/c4-fixtures.js';
import { countStatuses, watchTables } from './support/c8a-fixtures.js';

// POST /api/bookings (E10), GET /api/bookings (E11) and GET /api/bookings/:id
// (E12), the rules R2 and R3, and their part of the flaw S4.
//
// Every scenario starts from its own fresh seed, and every agreement is made
// through the API by the Admin and the customer. Every test holds a request to
// the endpoint it tests that must succeed, and checks that one before a refusal.
// A server without the endpoint therefore fails there, with its 404.

const LIMIT = { timeout: 60_000 };
const { linh, khanh, minhChau, quocBao, ducAnh, giaHan, thao, mai, tuan, superadmin } = USERS;
const STAFF = [mai, tuan, HA_STAFF];

// The request of the contract that creates GS-1024.
const REQUEST = { conversationId: 'c-linh', extraIds: [], note: GS_1024.note };
const BROKEN_JSON = '{"conversationId": "c-linh"';

let c4;

before(
  async () => {
    // The settings, a signing key of this run and a pool.
    c4 = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c4?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c4, response);
}

// --- Steps that have to succeed --------------------------------------------------

// Each step returns the expected conversation after it.

async function propose(api, chat, plan) {
  const expected = afterProposal(chat, plan);
  const response = await api.propose(thao, chat.id, plan.body);
  assert.deepEqual(show(response), success(201, expected), `setup: the proposal in ${chat.id}`);
  return expected;
}

// The customer answers the newest proposal of the chat.
async function answer(api, chat, customer, decision, text = null) {
  const { id } = chat.messages.findLast(({ kind }) => kind === 'proposal').proposal;
  const expected = afterAnswer(chat, customer, id, decision, text);
  const response = await api.answer(customer, id, { answer: decision, text });
  assert.deepEqual(show(response), success(200, expected), `setup: ${customer.id} answers ${id}`);
  return expected;
}

async function agree(api, chat, customer, plan, text = null) {
  return answer(api, await propose(api, chat, plan), customer, 'agree', text);
}

// The agreement of docs/api/05-bookings.md.
function agreeWithLinh(api) {
  return agree(api, CONVERSATIONS.linh, linh, PLANS.premium, 'Dạ em chốt lịch 14:00 ạ.');
}

// The status comes first, so that a missing endpoint fails with one clear line.
function assertCreated(response, expected, name) {
  assert.equal(response.status, 201, `E10 ${name}: the Admin's valid request must succeed`);
  assert.deepEqual(show(response), success(201, expected), name);
}

function assertList(response, expected, name) {
  assert.equal(response.status, 200, `E11 ${name}: an allowed caller must get the list`);
  assert.deepEqual(show(response), success(200, expected), name);
}

function assertDetail(response, expected, name) {
  assert.equal(response.status, 200, `E12 ${name}: an allowed caller must get the booking`);
  assert.deepEqual(show(response), success(200, expected), name);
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

function bookedChat(chat, bookingId) {
  return { ...chat, bookingId };
}

// What a caller may add to pass for somebody else.
function claim(user) {
  return { role: user.role, sub: user.id, id: user.id, userId: user.id, customerId: user.id, customerName: user.name };
}

function searchOf(values) {
  return `?${new URLSearchParams(values)}`;
}

// --- R2 agreement first ------------------------------------------------------------

test('R2 a booking is refused until the customer agrees, and is then created exactly once', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const send = (conversationId) => () => api.book(thao, { ...REQUEST, conversationId });
    const early = await collectRefusals(c4, [
      ['c-linh without a proposal', NOT_AGREED, send('c-linh')],
      ['the request of the contract', NOT_AGREED, () => api.book(thao, { conversationId: 'c-linh', extraIds: [] })],
      [
        'a claimed agreement',
        NOT_AGREED,
        () =>
          api.book(thao, {
            ...REQUEST,
            agreedProposalId: 'c-linh-p1',
            status: 'Đã chốt lịch',
            packageId: 'pk-graduation-premium',
            date: '2026-10-24',
          }),
      ],
      ['c-minh-chau with a waiting proposal of the seed', NOT_AGREED, send('c-minh-chau')],
      ['c-gia-han, which the seed links to GS-1021', alreadyBooked('GS-1021'), send('c-gia-han')],
    ]);
    const declined = await answer(api, await propose(api, CONVERSATIONS.khanh, PLANS.portrait), khanh, 'decline');
    const waiting = await propose(api, CONVERSATIONS.linh, PLANS.premium);
    const beforeAgreement = await collectRefusals(c4, [
      ['c-khanh with a declined proposal', NOT_AGREED, send('c-khanh')],
      ['c-linh with a waiting proposal', NOT_AGREED, send('c-linh')],
    ]);
    const agreed = await answer(api, waiting, linh, 'agree', 'Dạ em chốt lịch 14:00 ạ.');
    const { result: response, changed } = await watchTables(c4, () => api.book(thao, REQUEST));
    t.diagnostic(
      `R2 E06 and E07 passed, before the agreement ${statusesOf([...early, ...beforeAgreement])}, after it ${
        response.status
      }`,
    );

    // GS-1024 also shows that no refusal used up a number.
    assertCreated(response, GS_1024, 'Thảo creates GS-1024 after Linh agreed');
    assertRefusals([...early, ...beforeAgreement]);
    assert.deepEqual(changed, tablesOfBooking(GS_1024), 'the tables that changed');
    assert.deepEqual(await readStoredBookings(c4, 'c-linh'), [storedBooking(GS_1024)], 'the stored rows');

    const booked = bookedChat(agreed, 'GS-1024');
    assert.equal(booked.agreedProposalId, 'c-linh-p1');
    assert.deepEqual(show(await api.chat(linh, 'c-linh')), success(200, booked), 'Linh reads the linked chat');
    assert.deepEqual(show(await api.chat(thao, 'c-linh')), success(200, booked), 'Thảo reads the same');
    assert.deepEqual(show(await api.chats(linh)), success(200, [summaryOf(booked)]), 'the chat list of Linh');
    assert.deepEqual(
      show(await api.chat(giaHan, 'c-gia-han')),
      success(200, CONVERSATIONS.giaHan),
      'the seeded link to GS-1021 stays',
    );

    const repeated = await collectRefusals(c4, [
      ['the same request again', alreadyBooked('GS-1024'), () => api.book(thao, REQUEST)],
      ['only the conversation', alreadyBooked('GS-1024'), () => api.book(thao, { conversationId: 'c-linh' })],
      [
        'another Admin with an extra',
        alreadyBooked('GS-1024'),
        () => api.book(QUYNH, { conversationId: 'c-linh', extraIds: ['ex-gown'] }),
      ],
      ['c-gia-han again', alreadyBooked('GS-1021'), send('c-gia-han')],
    ]);
    assertRefusals(repeated);

    // Khánh agrees to a second proposal. The repeats used up no number either.
    const agreedKhanh = await agree(api, declined, khanh, PLANS.portrait);
    const next = await api.book(thao, { conversationId: 'c-khanh' });
    assertCreated(
      next,
      newBooking('GS-1025', agreedKhanh, PLANS.portrait, [690_000, 207_000, 483_000]),
      'the next booking is GS-1025',
    );
  });
});

test(
  'R2 of two valid requests sent at once for one agreement, one creates the booking and the other gets 409',
  LIMIT,
  async (t) => {
    const plain = { extras: [], money: [1_800_000, 540_000, 1_260_000] };
    const withGown = { extras: ['ex-gown'], money: [1_950_000, 585_000, 1_365_000] };
    // [name, the two senders]. Which one wins is open.
    const pairs = [
      [
        'the same request twice',
        [
          { admin: thao, note: GS_1024.note, ...plain },
          { admin: thao, note: GS_1024.note, ...plain },
        ],
      ],
      [
        'two different Admins',
        [
          { admin: thao, note: 'Thảo tạo booking.', ...plain },
          { admin: QUYNH, note: 'Quỳnh tạo booking.', ...withGown },
        ],
      ],
    ];
    for (const [scenario, senders] of pairs) {
      await withFreshApp(c4, async (api) => {
        const agreed = await agreeWithLinh(api);
        const {
          result: { responses, waiting },
          changed,
        } = await watchTables(c4, () =>
          sendAtOnce(c4, 'c-linh', 'c-linh-p1', () =>
            senders.map(({ admin, note, extras }) =>
              api.book(admin, { conversationId: 'c-linh', extraIds: extras, note }),
            ),
          ),
        );
        t.diagnostic(
          `R2 ${scenario}: launched together 2, answers ${countStatuses(responses)}, seen waiting for a lock ${
            waiting
          } of 2`,
        );

        const winners = senders.filter((sender, index) => responses[index].status === 201);
        assert.equal(
          winners.length,
          1,
          `E10 ${scenario}: exactly one request must create the booking, got ${countStatuses(responses)}`,
        );
        const [{ note, extras, money }] = winners;
        const booking = newBooking('GS-1024', agreed, PLANS.premium, money, { extraIds: extras, note });
        const isFirst = responses[0].status === 201;
        assertCreated(responses[isFirst ? 0 : 1], booking, `${scenario}: the winner`);
        assert.deepEqual(
          show(responses[isFirst ? 1 : 0]),
          alreadyBooked('GS-1024'),
          `${scenario}: the other names the winner`,
        );

        assert.deepEqual(changed, tablesOfBooking(booking), `${scenario}: the tables that changed`);
        assert.deepEqual(
          await readStoredBookings(c4, 'c-linh'),
          [storedBooking(booking)],
          `${scenario}: one stored booking`,
        );
        assert.deepEqual(
          show(await api.chat(linh, 'c-linh')),
          success(200, bookedChat(agreed, 'GS-1024')),
          `${scenario}: one linked chat`,
        );
        assertList(await api.bookings(thao), [asRead(booking), ...ALL_SEEDED], `${scenario}: every booking`);
      });
    }
  },
);

// --- R3 server pricing ---------------------------------------------------------------

test(
  'R3 the server prices the booking from the agreed package, whatever amounts and fields the request holds',
  LIMIT,
  async (t) => {
    await withFreshApp(c4, async (api) => {
      const agreed = await agreeWithLinh(api);
      const spoofed = {
        price: 1,
        amount: 1,
        total: 1,
        deposit: 1,
        remainder: 0,
        currency: 'USD',
        id: 'GS-9999',
        number: 9999,
        status: 'Đã đặt lịch',
        paymentStatus: 'Đã thanh toán đủ',
        customerId: 'u-khanh',
        customerName: 'Khánh',
        role: 'superadmin',
        proposalId: 'c-gia-han-p1',
        agreedProposalId: 'c-gia-han-p1',
        packageId: 'pk-portrait-cv-basic',
        packageName: 'Gói Chân dung/CV Cơ bản',
        shootType: 'Chân dung/CV',
        durationMinutes: 60,
        editedPhotos: 500,
        includesMakeup: false,
        // For a package with one price even a value of another type is ignored.
        groupSize: 'mười',
        extras: [{ id: 'ex-gown', name: 'Thuê áo cử nhân', price: 0 }],
        date: '2026-10-30',
        time: '09:00',
        milestones: [],
        finalLink: 'https://files.gradstudio.test/GS-9999',
        payments: [{ id: 'pay-1024-1', kind: 'deposit', amount: 1, status: 'Thành công' }],
        scheduleVersion: 9,
      };
      const { result: response, changed } = await watchTables(c4, () =>
        api.book(
          thao,
          { ...REQUEST, ...spoofed },
          searchOf({ conversationId: 'c-khanh', price: 1, deposit: 1, customerId: 'u-khanh' }),
        ),
      );
      t.diagnostic(`R3 E06 and E07 passed, request with other amounts ${response.status}`);

      assertCreated(response, GS_1024, 'the price of Gói Tốt nghiệp Premium');
      const { price, deposit, remainder } = response.body;
      assert.deepEqual({ price, deposit, remainder }, { price: 1_800_000, deposit: 540_000, remainder: 1_260_000 });
      assert.deepEqual(changed, tablesOfBooking(GS_1024), 'the tables that changed');
      assert.deepEqual(await readStoredBookings(c4, 'c-linh'), [storedBooking(GS_1024)], 'the stored amounts');
      assert.deepEqual(
        show(await api.chat(linh, 'c-linh')),
        success(200, bookedChat(agreed, 'GS-1024')),
        'the chat of Linh',
      );
      assert.deepEqual(
        show(await api.chat(khanh, 'c-khanh')),
        success(200, CONVERSATIONS.khanh),
        'the chat of Khánh stays',
      );
      assertDetail(await api.booking(linh, 'GS-1024'), asRead(GS_1024), 'Linh reads the same amounts');
    });
  },
);

// Agrees on every plan in a chat of its own, creates the bookings and checks
// their amounts. Each case is [name, chat, customer, plan, fields of the request
// besides the conversation, expected group size, price, deposit, remainder].
async function runPrices(t, cases) {
  await withFreshApp(c4, async (api) => {
    const agreements = [];
    for (const [, chat, customer, plan] of cases) {
      agreements.push(await agree(api, chat, customer, plan));
    }
    const created = [];
    for (const [index, [name, chat, , plan, body, groupSize, ...money]] of cases.entries()) {
      const { result: response, changed } = await watchTables(c4, () =>
        api.book(thao, { conversationId: chat.id, ...body }),
      );
      const expected = newBooking(`GS-${1024 + index}`, agreements[index], plan, money, {
        extraIds: body.extraIds,
        groupSize,
      });
      created.push({ name, response, changed, expected });
    }
    t.diagnostic(
      `R3 E06 and E07 passed, ${cases.length} bookings ${countStatuses(created.map(({ response }) => response))}`,
    );

    for (const { name, response, changed, expected } of created) {
      assertCreated(response, expected, name);
      assert.deepEqual(changed, tablesOfBooking(expected), `${name}: the tables that changed`);
      assert.deepEqual(
        await readStoredBookings(c4, expected.conversationId),
        [storedBooking(expected)],
        `${name}: the stored rows`,
      );
      assertDetail(await api.booking(thao, expected.id), asRead(expected), `${name}: read back`);
    }
  });
}

test(
  'R3 each allowed extra is added at its catalogue price, and a group size does not change a price per package',
  LIMIT,
  async (t) => {
    const all = ['ex-makeup', 'ex-gown', 'ex-ao-dai'];
    await runPrices(t, [
      [
        'Premium with two extras',
        CONVERSATIONS.linh,
        linh,
        PLANS.premium,
        { extraIds: ['ex-gown', 'ex-ao-dai'], groupSize: 5 },
        null,
        2_150_000,
        645_000,
        1_505_000,
      ],
      [
        'a portrait with all three extras',
        CONVERSATIONS.khanh,
        khanh,
        PLANS.portrait,
        { extraIds: all, groupSize: 25 },
        null,
        1_340_000,
        402_000,
        938_000,
      ],
      [
        'a couple with the make-up extra',
        CONVERSATIONS.quocBao,
        quocBao,
        PLANS.couple,
        { extraIds: ['ex-makeup'], groupSize: 61, extras: [{ id: 'ex-makeup', price: 1 }] },
        null,
        1_590_000,
        477_000,
        1_113_000,
      ],
      [
        'a graduation group',
        CONVERSATIONS.ducAnh,
        ducAnh,
        PLANS.group,
        { extraIds: ['ex-gown'], groupSize: 10.5 },
        null,
        3_350_000,
        1_005_000,
        2_345_000,
      ],
    ]);
  },
);

test('R3 a price per person is multiplied by the group size, and the extras are added once', LIMIT, async (t) => {
  await runPrices(t, [
    // 10 × 350000 + 150000.
    [
      '10 people and a gown',
      CONVERSATIONS.linh,
      linh,
      PLANS.yearbook,
      { extraIds: ['ex-gown'], groupSize: 10, price: 1 },
      10,
      3_650_000,
      1_095_000,
      2_555_000,
    ],
    // 60 × 350000.
    [
      '60 people',
      CONVERSATIONS.khanh,
      khanh,
      PLANS.yearbook,
      { extraIds: [], groupSize: 60 },
      60,
      21_000_000,
      6_300_000,
      14_700_000,
    ],
    // 60 × 350000 + 300000 + 150000 + 200000.
    [
      '60 people and all three extras',
      CONVERSATIONS.quocBao,
      quocBao,
      PLANS.yearbook,
      { extraIds: ['ex-ao-dai', 'ex-makeup', 'ex-gown'], groupSize: 60 },
      60,
      21_650_000,
      6_495_000,
      15_155_000,
    ],
    // 11 × 450000 + 150000 + 200000. This package includes make-up.
    [
      '11 people with make-up included',
      CONVERSATIONS.ducAnh,
      ducAnh,
      PLANS.yearbookFull,
      { extraIds: ['ex-gown', 'ex-ao-dai'], groupSize: 11 },
      11,
      5_300_000,
      1_590_000,
      3_710_000,
    ],
  ]);
});

// --- E10 input -------------------------------------------------------------------------

test('E10 refuses a body that is not a JSON object, and an empty body has no conversation', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    await agreeWithLinh(api);
    const valid = JSON.stringify(REQUEST);
    const { body, chatMissing } = FIELD_MESSAGES;
    const refusals = await collectRefusals(c4, [
      ...[BROKEN_JSON, `[${valid}]`, 'c-linh', '[]', '"c-linh"', '42', 'true', 'null'].map((sent) => [
        `body ${sent.slice(0, 30)}`,
        invalid({ body }),
        () => api.book(thao, sent),
      ]),
      ['an empty body counts as {}', invalid({ conversationId: chatMissing }), () => api.book(thao, '')],
      ['an empty object', invalid({ conversationId: chatMissing }), () => api.book(thao, '{}')],
    ]);
    const response = await api.book(thao, valid);
    t.diagnostic(`E10 valid body ${response.status}, other bodies ${statusesOf(refusals)}`);

    assertCreated(response, GS_1024, 'the valid body after the refusals');
    assertRefusals(refusals);
  });
});

test('E10 names every missing or invalid field at once', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const agreedLinh = await agreeWithLinh(api);
    const agreedKhanh = await agree(api, CONVERSATIONS.khanh, khanh, PLANS.yearbook);
    const agreedBao = await agree(api, CONVERSATIONS.quocBao, quocBao, PLANS.yearbookFull);
    const {
      chatMissing,
      chatUnknown,
      extraUnknown,
      extraTooMany,
      extraTwice,
      makeupIncluded,
      groupSize,
      noteTooLong,
      wrongType,
    } = FIELD_MESSAGES;
    const premium = { conversationId: 'c-linh', extraIds: ['ex-gown'], note: 'Mang áo cử nhân.' };
    const yearbook = { conversationId: 'c-khanh', extraIds: ['ex-gown'], groupSize: 10 };
    const yearbookFull = { conversationId: 'c-quoc-bao', extraIds: ['ex-gown'], groupSize: 60 };
    const one = (base, field, message, values) =>
      values.map((value) => [{ ...base, [field]: value }, { [field]: message }]);
    const tooLong = 'x'.repeat(1001);
    const cases = [
      ...one(premium, 'conversationId', chatMissing, [undefined, null, '', '   ']),
      // An id in the body that names nothing is a wrong field and never a 404.
      ...one(premium, 'conversationId', chatUnknown, [
        42,
        true,
        ['c-linh'],
        { id: 'c-linh' },
        'c-khong-co',
        'C-LINH',
        'GS-1021',
        'c-linh-p1',
        'c-linh\u0000',
        "' OR '1'='1",
      ]),
      ...one(premium, 'extraIds', extraUnknown, [
        ['ex-khong-co'],
        ['ex-gown', 'ex-khong-co'],
        [''],
        ['EX-GOWN'],
        ['ex-gown\u0000'],
        [42],
        [null],
        [['ex-gown']],
        'ex-gown',
        '',
        42,
        true,
        { 0: 'ex-gown' },
      ]),
      ...one(premium, 'extraIds', extraTwice, [
        ['ex-gown', 'ex-gown'],
        ['ex-gown', 'ex-ao-dai', 'ex-gown'],
      ]),
      // The catalogue has three extras, so a fourth id breaks another limit too.
      // The number of ids is the first limit the endpoint lists.
      ...one(yearbook, 'extraIds', extraTooMany, [
        ['ex-makeup', 'ex-gown', 'ex-ao-dai', 'ex-gown'],
        ['ex-makeup', 'ex-gown', 'ex-ao-dai', 'ex-khong-co'],
      ]),
      ...one(premium, 'extraIds', makeupIncluded, [['ex-makeup'], ['ex-gown', 'ex-makeup']]),
      ...one(yearbookFull, 'extraIds', makeupIncluded, [['ex-makeup']]),
      ...one(yearbook, 'groupSize', groupSize, [
        undefined,
        null,
        '',
        9,
        61,
        0,
        -10,
        10.5,
        1e9,
        '10',
        'mười',
        true,
        [10],
        { size: 10 },
      ]),
      ...one(premium, 'note', wrongType, [42, 0, false, true, ['Ghi chú'], { text: 'Ghi chú' }, 'Ghi\u0000chú']),
      ...one(premium, 'note', noteTooLong, [
        tooLong,
        `${'📷'.repeat(1000)}!`,
        `${'📷'.repeat(1000)} `,
        ' '.repeat(1001),
      ]),
      // The example of the contract.
      [
        { conversationId: '', extraIds: ['ex-khong-co'] },
        { conversationId: chatMissing, extraIds: extraUnknown },
      ],
      [
        { conversationId: 42, extraIds: 42, note: 42 },
        { conversationId: chatUnknown, extraIds: extraUnknown, note: wrongType },
      ],
      [
        { conversationId: 'c-khong-co', extraIds: ['ex-gown', 'ex-gown'], note: tooLong },
        { conversationId: chatUnknown, extraIds: extraTwice, note: noteTooLong },
      ],
      // Without a conversation the package is not known, so neither of these is judged.
      [{ conversationId: 'c-khong-co', extraIds: ['ex-makeup'], groupSize: 9 }, { conversationId: chatUnknown }],
      [
        { ...yearbook, extraIds: ['ex-khong-co'], groupSize: 9, note: 42 },
        { extraIds: extraUnknown, groupSize, note: wrongType },
      ],
      [
        { ...yearbookFull, extraIds: ['ex-makeup'], groupSize: 61, note: tooLong },
        { extraIds: makeupIncluded, groupSize, note: noteTooLong },
      ],
    ];
    const refusals = await collectRefusals(
      c4,
      cases.map(([body, fields]) => [describe(body), invalid(fields), () => api.book(thao, body)]),
    );
    const controls = [];
    for (const body of [premium, yearbook, yearbookFull]) {
      controls.push(await api.book(thao, body));
    }
    t.diagnostic(`E10 valid requests ${countStatuses(controls)}, invalid fields ${statusesOf(refusals)}`);

    // The numbers show that no refusal used one up.
    assertCreated(
      controls[0],
      newBooking('GS-1024', agreedLinh, PLANS.premium, [1_950_000, 585_000, 1_365_000], {
        extraIds: ['ex-gown'],
        note: premium.note,
      }),
      'the valid request for Premium',
    );
    assertCreated(
      controls[1],
      newBooking('GS-1025', agreedKhanh, PLANS.yearbook, [3_650_000, 1_095_000, 2_555_000], {
        extraIds: ['ex-gown'],
        groupSize: 10,
      }),
      'the valid request for 10 people',
    );
    assertCreated(
      controls[2],
      newBooking('GS-1026', agreedBao, PLANS.yearbookFull, [27_150_000, 8_145_000, 19_005_000], {
        extraIds: ['ex-gown'],
        groupSize: 60,
      }),
      'the valid request for 60 people',
    );
    assertRefusals(refusals);
  });
});

test('E10 reports invalid fields before a missing agreement or an existing booking', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const { extraUnknown, extraTwice, wrongType, noteTooLong } = FIELD_MESSAGES;
    const invalidFields = [
      [{ extraIds: ['ex-khong-co'] }, { extraIds: extraUnknown }],
      [{ note: 42 }, { note: wrongType }],
      [
        { extraIds: ['ex-gown', 'ex-gown'], note: 'x'.repeat(1001) },
        { extraIds: extraTwice, note: noteTooLong },
      ],
      // The group size cannot be judged without an agreed package.
      [{ extraIds: ['ex-khong-co'], groupSize: 9 }, { extraIds: extraUnknown }],
    ];
    // Without an agreement neither the group size nor the make-up extra is checked.
    const notChecked = [
      { groupSize: 9 },
      { groupSize: 'mười' },
      { extraIds: ['ex-makeup'] },
      { extraIds: ['ex-makeup'], groupSize: 61 },
      { extraIds: null, groupSize: null, note: null },
    ];
    // No proposal, a waiting one, and a booking that exists already.
    const early = await collectRefusals(c4, [
      ...['c-linh', 'c-minh-chau', 'c-gia-han'].flatMap((conversationId) =>
        invalidFields.map(([changes, fields]) => [
          `${conversationId} ${describe(changes)}`,
          invalid(fields),
          () => api.book(thao, { conversationId, ...changes }),
        ]),
      ),
      ...['c-linh', 'c-minh-chau'].flatMap((conversationId) =>
        notChecked.map((changes) => [
          `${conversationId} ${describe(changes)}`,
          NOT_AGREED,
          () => api.book(thao, { conversationId, ...changes }),
        ]),
      ),
      [
        'c-gia-han with valid fields',
        alreadyBooked('GS-1021'),
        () => api.book(thao, { conversationId: 'c-gia-han', extraIds: ['ex-gown'], note: 'Thêm áo.' }),
      ],
    ]);
    await agreeWithLinh(api);
    const response = await api.book(thao, REQUEST);
    const late = await collectRefusals(c4, [
      [
        'c-linh with a booking and a wrong note',
        invalid({ note: wrongType }),
        () => api.book(thao, { ...REQUEST, note: 42 }),
      ],
      ['c-linh with a booking and valid fields', alreadyBooked('GS-1024'), () => api.book(thao, REQUEST)],
    ]);
    t.diagnostic(
      `E10 before the agreement ${statusesOf(early)}, valid request ${response.status}, afterwards ${statusesOf(late)}`,
    );

    assertCreated(response, GS_1024, 'the valid request after the agreement');
    assertRefusals([...early, ...late]);
  });
});

test('E10 optional fields may be left out or null, and the note is stored trimmed', LIMIT, async (t) => {
  // One character each, but two UTF-16 units.
  const longest = '📷'.repeat(1000);
  // [name, optional fields, stored note]
  const accepted = [
    ['everything left out', {}, null],
    ['everything null', { extraIds: null, groupSize: null, note: null }, null],
    ['an empty note', { extraIds: [], note: '' }, null],
    ['a note of 1000 spaces', { note: ' '.repeat(1000) }, null],
    ['a note between spaces', { note: '  Chuẩn bị áo cử nhân.   ' }, 'Chuẩn bị áo cử nhân.'],
    ['a note of 1000 characters', { note: longest }, longest],
    ['1000 characters with the outer spaces', { note: ` ${'📷'.repeat(998)} ` }, '📷'.repeat(998)],
  ];
  for (const [name, fields, note] of accepted) {
    await withFreshApp(c4, async (api) => {
      const agreed = await agree(api, CONVERSATIONS.khanh, khanh, PLANS.portrait);
      const { result: response, changed } = await watchTables(c4, () =>
        api.book(thao, { conversationId: 'c-khanh', ...fields }),
      );
      t.diagnostic(`E10 ${name}: ${response.status}`);
      const booking = newBooking('GS-1024', agreed, PLANS.portrait, [690_000, 207_000, 483_000], { note });
      assertCreated(response, booking, name);
      assert.deepEqual(await readStoredBookings(c4, 'c-khanh'), [storedBooking(booking)], `${name}: the stored rows`);
      assert.deepEqual(changed, tablesOfBooking(booking), `${name}: the tables that changed`);
    });
  }
});

test('E10 checks the token and the role before the body', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    await agreeWithLinh(api);
    const asAdmin = { ...REQUEST, ...claim(thao) };
    const callers = [
      ...Object.entries(refusedHeaders(c4, thao)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      ...[linh, khanh, ...STAFF, superadmin].map((user) => [user.id, FORBIDDEN, user]),
    ];
    const refusals = await collectRefusals(
      c4,
      callers.flatMap(([name, expected, caller]) => [
        [`${name}, valid request`, expected, () => api.book(caller, REQUEST)],
        [`${name}, claiming to be the Admin`, expected, () => api.book(caller, asAdmin, searchOf(claim(thao)))],
        [`${name}, broken JSON`, expected, () => api.book(caller, BROKEN_JSON)],
        [`${name}, no conversation`, expected, () => api.book(caller, {})],
        [`${name}, unknown conversation`, expected, () => api.book(caller, { conversationId: 'c-khong-co', note: 42 })],
      ]),
    );
    const response = await api.book(thao, REQUEST);
    t.diagnostic(`E10 Admin ${response.status}, refused callers ${statusesOf(refusals)}`);

    assertCreated(response, GS_1024, 'the valid token of the Admin');
    assertRefusals(refusals);
  });
});

// --- E10 what a new booking does not do ----------------------------------------------------

test(
  'E10 a new booking holds nothing: its people, room and time stay free, without a job, payment or reminder',
  LIMIT,
  async (t) => {
    await withFreshApp(c4, async (api) => {
      await agreeWithLinh(api);
      const day = calendar(AFTERNOON.date, BUSY[AFTERNOON.date]);
      const free = checked(AFTERNOON, AFTERNOON_PLAN);
      assert.deepEqual(show(await api.resources(thao, AFTERNOON.date)), day, 'setup: the calendar before the booking');
      assert.deepEqual(show(await api.check(thao, AFTERNOON)), free, 'setup: the time is free before the booking');
      const { result: response, changed } = await watchTables(c4, () => api.book(thao, REQUEST));
      t.diagnostic(`E10 calendar and check before 200 x2, booking ${response.status}`);

      assertCreated(response, GS_1024, 'the booking of the free time');
      // So no job, payment or reminder was written, for this booking or another.
      assert.deepEqual(changed, tablesOfBooking(GS_1024), 'the tables that changed');
      assert.deepEqual(await readStoredBookings(c4, 'c-linh'), [storedBooking(GS_1024)], 'the stored rows');
      assert.deepEqual(show(await api.resources(thao, AFTERNOON.date)), day, 'the calendar after the booking');
      assert.deepEqual(show(await api.check(thao, AFTERNOON)), free, 'the time is still free after the booking');
      // Another customer can still be offered the same people, room and time.
      await propose(api, CONVERSATIONS.khanh, PLANS.premium);
    });
  },
);

// --- E11 GET /api/bookings -------------------------------------------------------------------

test('E11 lists the seeded bookings of the caller, highest number first, each with its payments', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const { result: lists, changed } = await watchTables(c4, async () => ({
      admin: await api.bookings(thao),
      otherAdmin: await api.bookings(QUYNH),
      linh: await api.bookings(linh),
      khanh: await api.bookings(khanh),
      giaHan: await api.bookings(giaHan),
      nobody: await api.bookings(minhChau),
    }));
    t.diagnostic(`E11 lists ${countStatuses(Object.values(lists))}`);

    assertList(lists.admin, ALL_SEEDED, 'Thảo');
    assertList(lists.otherAdmin, ALL_SEEDED, 'Quỳnh');
    assertList(lists.linh, SEEDED_OF_LINH, 'Linh');
    assertList(lists.khanh, SEEDED_OF_KHANH, 'Khánh');
    assertList(lists.giaHan, [BOOKINGS.gs1021], 'Trần Gia Hân');
    assertList(lists.nobody, [], 'a customer without a booking');
    // The same in plain words, apart from the helper that builds the bookings.
    assert.deepEqual(
      lists.admin.body.map(({ id, paymentStatus, payments }) => [
        id,
        paymentStatus,
        payments.map((payment) => payment.id),
      ]),
      [
        ['GS-1023', 'Chưa thanh toán', []],
        ['GS-1022', 'Đã cọc 30%', ['pay-1022-1']],
        ['GS-1021', 'Đã thanh toán đủ', ['pay-1021-1', 'pay-1021-2']],
        ['GS-1020', 'Đã thanh toán đủ', ['pay-1020-1', 'pay-1020-2']],
        ['GS-1019', 'Đã cọc 30%', ['pay-1019-1']],
        ['GS-1018', 'Chưa thanh toán', []],
      ],
    );
    assert.deepEqual(changed, [], 'reading changes no table');
  });
});

test('E11 shows a new booking first to its customer and the Admin, and to nobody else', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const seededLists = [await api.bookings(thao), await api.bookings(linh)];
    t.diagnostic(`E11 lists before the booking ${countStatuses(seededLists)}`);
    assertList(seededLists[0], ALL_SEEDED, 'Thảo before the booking');
    assertList(seededLists[1], SEEDED_OF_LINH, 'Linh before the booking');

    await agreeWithLinh(api);
    assertList(await api.bookings(linh), SEEDED_OF_LINH, 'Linh after she agreed');
    assertCreated(await api.book(thao, REQUEST), GS_1024, 'GS-1024');
    const { result: lists, changed } = await watchTables(c4, async () => ({
      linh: await api.bookings(linh),
      khanh: await api.bookings(khanh),
      admin: await api.bookings(thao),
    }));
    assertList(lists.linh, [asRead(GS_1024), ...SEEDED_OF_LINH], 'Linh opens Lịch chụp của tôi');
    assertList(lists.khanh, SEEDED_OF_KHANH, 'Khánh sees only their own bookings');
    assertList(lists.admin, [asRead(GS_1024), ...ALL_SEEDED], 'Thảo sees every booking');
    assert.deepEqual(changed, [], 'reading changes no table');
  });
});

test('E11 answers 401 to every refused token and 403 to staff and the Superadmin', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const refusals = await collectRefusals(c4, [
      ...Object.entries(refusedHeaders(c4, thao)).flatMap(([name, header]) => [
        [name, UNAUTHORIZED, () => api.bookings(header)],
        [`${name}, claiming to be the Admin`, UNAUTHORIZED, () => api.bookings(header, searchOf(claim(thao)))],
        [`${name}, broken JSON`, UNAUTHORIZED, () => api.bookings(header, '', BROKEN_JSON)],
      ]),
      ...[...STAFF, superadmin].flatMap((user) => [
        [user.id, FORBIDDEN, () => api.bookings(user)],
        [
          `${user.id}, claiming to be the Admin`,
          FORBIDDEN,
          () => api.bookings(user, searchOf(claim(thao)), claim(thao)),
        ],
        [`${user.id}, broken JSON`, FORBIDDEN, () => api.bookings(user, '', BROKEN_JSON)],
      ]),
    ]);
    const control = await api.bookings(thao);
    t.diagnostic(`E11 Admin ${control.status}, refused callers ${statusesOf(refusals)}`);

    assertList(control, ALL_SEEDED, 'the valid token of the Admin');
    assertRefusals(refusals);
  });
});

// --- E12 GET /api/bookings/:id -----------------------------------------------------------------

test('E12 the customer and an Admin read a booking with its payments and explicit nulls', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const { gs1018, gs1019, gs1020, gs1021, gs1022 } = BOOKINGS;
    const {
      result: { details, list },
      changed,
    } = await watchTables(c4, async () => {
      const answers = [];
      for (const [caller, booking] of [
        [khanh, gs1022],
        [thao, gs1022],
        [khanh, gs1020],
        [linh, gs1019],
        [linh, gs1018],
        [giaHan, gs1021],
        ...ALL_SEEDED.map((item) => [thao, item]),
      ]) {
        answers.push({
          name: `${caller.id} opens ${booking.id}`,
          booking,
          response: await api.booking(caller, booking.id),
        });
      }
      return { details: answers, list: await api.bookings(khanh) };
    });
    t.diagnostic(`E12 details ${countStatuses(details.map(({ response }) => response))}, E11 list ${list.status}`);

    for (const { name, booking, response } of details) {
      assertDetail(response, booking, name);
    }
    // GS-1022 in plain words, apart from the helper that builds the bookings.
    assert.deepEqual(details[0].response.body, {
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
          from: '16:30',
          to: '17:30',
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
      payments: [
        {
          id: 'pay-1022-1',
          bookingId: 'GS-1022',
          kind: 'deposit',
          amount: 207_000,
          status: 'Thành công',
          outcome: 'applied',
          needsReview: false,
          canRetry: false,
          expiresAt: null,
          message: 'Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.',
        },
      ],
    });
    // The entry of the list is the same booking.
    assertList(list, [gs1022, gs1020], 'the list of Khánh');
    assert.deepEqual(changed, [], 'reading changes no table');
  });
});

test('E12 answers the same 404 to an unknown id and to a booking of another customer', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const foreign = ['GS-1018', 'GS-1019', 'GS-1021', 'GS-1023'];
    const missing = [
      'GS-9999',
      'GS-1024',
      'gs-1022',
      '1022',
      'GS-01022',
      'pay-1022-1',
      'c-khanh',
      'GS-1022\u0000',
      '\u0000',
      "' OR '1'='1",
      'x'.repeat(200),
    ];
    const refusals = await collectRefusals(
      c4,
      [...[...foreign, ...missing].map((id) => [khanh, id]), ...missing.map((id) => [thao, id])].map(([caller, id]) => [
        `${caller.id} opens ${describe(id)}`,
        bookingNotFound(id),
        () => api.booking(caller, encodeURIComponent(id)),
      ]),
    );
    const controls = [await api.booking(khanh, 'GS-1022'), await api.booking(thao, 'GS-1022')];
    t.diagnostic(`E12 GS-1022 ${countStatuses(controls)}, foreign and missing ids ${statusesOf(refusals)}`);

    assertDetail(controls[0], BOOKINGS.gs1022, 'Khánh opens GS-1022');
    assertDetail(controls[1], BOOKINGS.gs1022, 'Thảo opens GS-1022');
    assertRefusals(refusals);
  });
});

test('E12 checks the token and the role before it looks for the booking', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const ids = ['GS-1022', 'GS-9999', encodeURIComponent('GS-1022\u0000')];
    const callers = [
      ...Object.entries(refusedHeaders(c4, khanh)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      // Tuấn works on GS-1022 and still reads only his jobs.
      ...[...STAFF, superadmin].map((user) => [user.id, FORBIDDEN, user]),
    ];
    const refusals = await collectRefusals(
      c4,
      callers.flatMap(([name, expected, caller]) => [
        ...ids.map((id) => [`${name} opens ${id}`, expected, () => api.booking(caller, id)]),
        [
          `${name}, claiming to be the owner`,
          expected,
          () => api.booking(caller, 'GS-1022', searchOf(claim(khanh)), claim(khanh)),
        ],
      ]),
    );
    const control = await api.booking(khanh, 'GS-1022');
    t.diagnostic(`E12 owner ${control.status}, refused callers ${statusesOf(refusals)}`);

    assertDetail(control, BOOKINGS.gs1022, 'the valid token of the owner');
    assertRefusals(refusals);
  });
});

// --- S4 ownership --------------------------------------------------------------------------------

test('S4 only the Admin creates GS-1024, and only Linh and the Admin can read it', LIMIT, async (t) => {
  await withFreshApp(c4, async (api) => {
    const agreed = await agreeWithLinh(api);
    const asAdmin = { ...REQUEST, ...claim(thao) };
    const creates = await collectRefusals(c4, [
      ['Linh creates her own booking', FORBIDDEN, () => api.book(linh, REQUEST)],
      ['Linh claims to be the Admin', FORBIDDEN, () => api.book(linh, asAdmin, searchOf(claim(thao)))],
      ['Khánh creates it for Linh', FORBIDDEN, () => api.book(khanh, { ...REQUEST, ...claim(linh) })],
    ]);
    const response = await api.book(thao, REQUEST);
    const { result: allowed, changed } = await watchTables(c4, async () => ({
      linh: await api.booking(linh, 'GS-1024'),
      admin: await api.booking(thao, 'GS-1024'),
      khanh: await api.booking(khanh, 'GS-1022'),
      listLinh: await api.bookings(linh),
      listKhanh: await api.bookings(khanh),
      listClaimed: await api.bookings(khanh, searchOf(claim(linh)), claim(thao)),
      chatLinh: await api.chat(linh, 'c-linh'),
      chatKhanh: await api.chat(khanh, 'c-khanh'),
    }));
    const reads = await collectRefusals(c4, [
      ['Khánh opens GS-1024', bookingNotFound('GS-1024'), () => api.booking(khanh, 'GS-1024')],
      [
        'Khánh claims to be Linh',
        bookingNotFound('GS-1024'),
        () => api.booking(khanh, 'GS-1024', searchOf(claim(linh)), claim(linh)),
      ],
      [
        'Khánh claims to be the Admin',
        bookingNotFound('GS-1024'),
        () => api.booking(khanh, 'GS-1024', '?role=admin', claim(thao)),
      ],
      ['Khánh opens c-linh', notFound('c-linh'), () => api.chat(khanh, 'c-linh')],
      ['Linh opens GS-1022', bookingNotFound('GS-1022'), () => api.booking(linh, 'GS-1022')],
      [
        'Linh claims to be Khánh',
        bookingNotFound('GS-1022'),
        () => api.booking(linh, 'GS-1022', searchOf(claim(khanh)), claim(khanh)),
      ],
    ]);
    t.diagnostic(
      `S4 E10: Admin ${response.status}, customers ${statusesOf(creates)}; E11 and E12: allowed ${countStatuses(
        Object.values(allowed),
      )}, others ${statusesOf(reads)}`,
    );

    assertCreated(response, GS_1024, 'the Admin sends what the customers were refused');
    assertDetail(allowed.linh, asRead(GS_1024), 'Linh opens GS-1024');
    assertDetail(allowed.admin, asRead(GS_1024), 'Thảo opens GS-1024');
    assertDetail(allowed.khanh, BOOKINGS.gs1022, 'Khánh opens GS-1022');
    assertList(allowed.listLinh, [asRead(GS_1024), ...SEEDED_OF_LINH], 'the list of Linh');
    assertList(allowed.listKhanh, SEEDED_OF_KHANH, 'the list of Khánh');
    assertList(allowed.listClaimed, SEEDED_OF_KHANH, 'the list of Khánh with the claims of others');
    assert.deepEqual(show(allowed.chatLinh), success(200, bookedChat(agreed, 'GS-1024')), 'Linh opens c-linh');
    assert.deepEqual(show(allowed.chatKhanh), success(200, CONVERSATIONS.khanh), 'Khánh opens c-khanh');
    assert.deepEqual(changed, [], 'reading changes no table');
    assertRefusals([...creates, ...reads]);
  });
});

test(
  'S4 the seeded bookings reach only their customer and the Admin, whatever identity the request claims',
  LIMIT,
  async (t) => {
    await withFreshApp(c4, async (api) => {
      const owners = [
        [linh, SEEDED_OF_LINH, khanh],
        [khanh, SEEDED_OF_KHANH, linh],
      ];
      const { result: allowed, changed } = await watchTables(c4, async () => {
        const answers = [];
        for (const [owner, own, other] of owners) {
          answers.push(
            { name: `${owner.id} lists`, own, list: await api.bookings(owner) },
            {
              name: `${owner.id} claims to be ${other.id}`,
              own,
              list: await api.bookings(owner, searchOf(claim(other)), claim(other)),
            },
            {
              name: `${owner.id} claims to be the Admin`,
              own,
              list: await api.bookings(owner, searchOf(claim(thao)), claim(thao)),
            },
          );
          for (const booking of own) {
            answers.push({
              name: `${owner.id} opens ${booking.id}`,
              booking,
              detail: await api.booking(owner, booking.id),
            });
          }
        }
        return answers;
      });
      const refusals = await collectRefusals(
        c4,
        owners.flatMap(([owner, own, other]) =>
          own.flatMap(({ id }) => [
            [`${other.id} opens ${id}`, bookingNotFound(id), () => api.booking(other, id)],
            [
              `${other.id} opens ${id} as ${owner.id}`,
              bookingNotFound(id),
              () => api.booking(other, id, searchOf(claim(owner)), claim(owner)),
            ],
            [
              `${other.id} opens ${id} as the Admin`,
              bookingNotFound(id),
              () => api.booking(other, id, searchOf(claim(thao)), claim(thao)),
            ],
          ]),
        ),
      );
      t.diagnostic(
        `S4 E11 owners ${countStatuses(allowed.flatMap(({ list }) => list ?? []))}, E12 owners ${countStatuses(
          allowed.flatMap(({ detail }) => detail ?? []),
        )}, others ${statusesOf(refusals)}`,
      );

      // One positive control of each endpoint comes before the claims.
      for (const { name, booking, detail } of allowed.filter((item) => item.detail)) {
        assertDetail(detail, booking, name);
      }
      for (const { name, own, list } of allowed.filter((item) => item.list)) {
        assertList(list, own, name);
      }
      assert.deepEqual(changed, [], 'reading changes no table');
      assertRefusals(refusals);
    });
  },
);
