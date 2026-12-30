import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  CONVERSATIONS,
  FORBIDDEN,
  invalid,
  refusedHeaders,
  setUpC2a,
  success,
  summaryOf,
  UNAUTHORIZED,
  USERS,
} from './support/c2a-fixtures.js';
import {
  AFTERNOON,
  AFTERNOON_PLAN,
  afterAnswer,
  afterProposal,
  ALREADY_ANSWERED,
  answerAtOnce,
  collectRefusals,
  EVENING,
  EVENING_PLAN,
  FIELD_MESSAGES,
  observe,
  PORTRAIT,
  PORTRAIT_PLAN,
  proposalNotFound,
  readStoredChat,
  REPLY,
  storedChat,
  tablesOfAnswer,
  WISH,
  WISHED,
  withFreshApp,
} from './support/c2b-fixtures.js';
import { afterMessage, ALREADY_AGREED, BUSY, calendar, checked, STORY_NOW } from './support/c3-fixtures.js';
import { countStatuses, watchTables } from './support/c8a-fixtures.js';

// POST /api/proposals/:id/answer (E07) and its part of the flaw S4.
//
// Every scenario starts from its own fresh seed, and every waiting proposal is
// made by the Admin through the API. Every test holds an answer of the owner
// that must succeed, and checks it before a refusal or a later step. A server
// without the endpoint therefore fails there, with its 404.

const LIMIT = { timeout: 60_000 };
const { linh, khanh, giaHan, giaHuy, thao, mai, tuan, superadmin } = USERS;
const P1 = 'c-khanh-p1';
const BROKEN_JSON = '{"answer": "agree"';

let c2b;

before(
  async () => {
    // The settings, a signing key of this run and a pool.
    c2b = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c2b?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c2b, response);
}

// --- Steps that have to succeed --------------------------------------------------

// Each step returns the expected conversation after it.

async function write(api, sender, chat, body, status, request = null) {
  const expected = afterMessage(chat, status, { kind: body.kind, sender, text: body.text, request });
  const response = await api.write(sender, chat.id, body);
  assert.deepEqual(show(response), success(201, expected), `${sender.id} writes ${expected.messages.at(-1).id}`);
  return expected;
}

async function propose(api, chat, body, milestones) {
  const expected = afterProposal(chat, body, milestones);
  const response = await api.propose(thao, chat.id, body);
  assert.deepEqual(show(response), success(201, expected), `the proposal ${expected.messages.at(-1).proposal.id}`);
  return expected;
}

function proposeToKhanh(api) {
  return propose(api, CONVERSATIONS.khanh, EVENING, EVENING_PLAN);
}

// The status comes first, so that a missing endpoint fails with one clear line.
function assertAnswered(response, expected, name) {
  assert.equal(response.status, 200, `${name}: the owner's answer must succeed`);
  assert.deepEqual(show(response), success(200, expected), name);
}

function assertRefusals(refusals, scenario = '') {
  for (const { name, expected, actual, changed } of refusals) {
    assert.deepEqual({ ...actual, changed }, { ...expected, changed: [] }, `${scenario}${name}`);
  }
}

function statusesOf(refusals) {
  return countStatuses(refusals.map(({ actual }) => actual));
}

function describe(value) {
  return JSON.stringify(value, (key, item) => (item === undefined ? 'left out' : item)).slice(0, 80);
}

// --- E07 the two answers -----------------------------------------------------------

test('E07 agreeing settles the chat for both sides, and no new proposal can follow', LIMIT, async (t) => {
  await withFreshApp(c2b, async (api) => {
    const requested = await write(api, khanh, CONVERSATIONS.khanh, WISH, 'Chưa trả lời', WISHED);
    const replied = await write(api, thao, requested, REPLY, 'Đang tư vấn');
    const waiting = await propose(api, replied, EVENING, EVENING_PLAN);
    assert.deepEqual(
      [waiting.messages.at(-1).id, waiting.messages.at(-1).proposal.id],
      ['c-khanh-m4', P1],
      'the proposal of the contract',
    );
    const text = 'Mình chốt lịch 18:00 nhé.';
    const { result: response, changed } = await watchTables(c2b, () =>
      api.answer(khanh, P1, { answer: 'agree', text }),
    );
    t.diagnostic(`E07 request, reply and proposal 201 x3, owner agrees ${response.status}`);

    const agreed = afterAnswer(waiting, khanh, P1, 'agree', text);
    assertAnswered(response, agreed, 'Khánh agrees');
    // The same in plain words, apart from the helper that builds the expected chat.
    const { status, bookingId, agreedProposalId, lastMessage, lastMessageAt, messages } = response.body;
    assert.deepEqual(
      { status, bookingId, agreedProposalId, lastMessage, lastMessageAt },
      {
        status: 'Đã chốt lịch',
        bookingId: null,
        agreedProposalId: P1,
        lastMessage: text,
        lastMessageAt: STORY_NOW,
      },
    );
    assert.deepEqual(
      messages.map(({ id, kind, senderId, proposal }) => [id, kind, senderId, proposal?.status ?? null]),
      [
        ['c-khanh-m1', 'text', 'u-khanh', null],
        ['c-khanh-m2', 'request', 'u-khanh', null],
        ['c-khanh-m3', 'text', 'u-thao', null],
        ['c-khanh-m4', 'proposal', 'u-thao', 'Đã đồng ý'],
        ['c-khanh-m5', 'answer', 'u-khanh', 'Đã đồng ý'],
      ],
    );
    // So no booking, job, payment or reminder was written.
    assert.deepEqual(changed, ['conversations', 'messages', 'proposals'], 'the tables that changed');
    assert.deepEqual(await readStoredChat(c2b, 'c-khanh'), storedChat(agreed), 'the stored rows');

    const later = await collectRefusals(c2b, [
      ['a proposal of another free time', ALREADY_AGREED, () => api.propose(thao, 'c-khanh', AFTERNOON)],
      ['a proposal of the agreed time', ALREADY_AGREED, () => api.propose(thao, 'c-khanh', EVENING)],
    ]);
    assertRefusals(later);
    assert.deepEqual(show(await api.read(khanh, 'c-khanh')), success(200, agreed), 'Khánh reads it back');
    assert.deepEqual(show(await api.read(thao, 'c-khanh')), success(200, agreed), 'Thảo reads the same');
    const others = ['linh', 'minhChau', 'quocBao', 'giaHan', 'ducAnh'].map((name) => summaryOf(CONVERSATIONS[name]));
    assert.deepEqual(show(await api.list(thao)), success(200, [summaryOf(agreed), ...others]), 'the list of the Admin');
    assert.deepEqual(show(await api.list(khanh)), success(200, [summaryOf(agreed)]), 'the list of Khánh');
  });
});

test('E07 declining keeps the chat open, and only the next proposal can still be answered', LIMIT, async (t) => {
  await withFreshApp(c2b, async (api) => {
    let chat = await proposeToKhanh(api);
    // All messages have the same moment, and by its text m10 comes before m2.
    // They also put the chat back to Chưa trả lời, which declining has to end.
    for (let number = 3; number <= 10; number += 1) {
      chat = await write(api, khanh, chat, { kind: 'text', text: `Câu hỏi ${number} của Khánh.` }, 'Chưa trả lời');
    }
    const text = 'Giờ này mình bận, studio xem giúp mình giờ khác nhé.';
    const { result: response, changed } = await watchTables(c2b, () =>
      api.answer(khanh, P1, { answer: 'decline', text }),
    );
    t.diagnostic(`E07 proposal and 8 texts 201 x9, owner declines ${response.status}`);

    const declined = afterAnswer(chat, khanh, P1, 'decline', text);
    assertAnswered(response, declined, 'Khánh declines');
    const { status, bookingId, agreedProposalId, messages } = response.body;
    assert.deepEqual(
      { status, bookingId, agreedProposalId },
      { status: 'Đang tư vấn', bookingId: null, agreedProposalId: null },
    );
    assert.deepEqual(
      [messages[1], messages.at(-1)].map(({ id, kind, proposal }) => [id, kind, proposal.id, proposal.status]),
      [
        ['c-khanh-m2', 'proposal', P1, 'Đã từ chối'],
        ['c-khanh-m11', 'answer', P1, 'Đã từ chối'],
      ],
    );
    assert.deepEqual(changed, ['conversations', 'messages', 'proposals'], 'the tables that changed');
    assert.deepEqual(await readStoredChat(c2b, 'c-khanh'), storedChat(declined), 'the stored rows');
    assert.deepEqual(show(await api.read(khanh, 'c-khanh')), success(200, declined), 'Khánh reads it back');
    assert.deepEqual(show(await api.read(thao, 'c-khanh')), success(200, declined), 'Thảo reads the same');

    const again = await propose(api, declined, PORTRAIT, PORTRAIT_PLAN);
    const { id, proposal } = again.messages.at(-1);
    assert.deepEqual(
      [id, proposal.id, proposal.status],
      ['c-khanh-m12', 'c-khanh-p2', 'Chờ trả lời'],
      'the second proposal',
    );
    const stale = await collectRefusals(
      c2b,
      ['agree', 'decline'].map((answer) => [
        `${answer} to p1 while p2 waits`,
        ALREADY_ANSWERED,
        () => api.answer(khanh, P1, { answer }),
      ]),
    );
    const second = await api.answer(khanh, 'c-khanh-p2', { answer: 'agree' });
    t.diagnostic(`E07 p1 again ${statusesOf(stale)}, p2 ${second.status}`);

    const agreed = afterAnswer(again, khanh, 'c-khanh-p2', 'agree');
    assertAnswered(second, agreed, 'Khánh agrees to p2');
    assertRefusals(stale);
    assert.equal(second.body.agreedProposalId, 'c-khanh-p2');
    assert.deepEqual(
      second.body.messages
        .filter((message) => message.proposal)
        .map((message) => [message.id, message.proposal.id, message.proposal.status]),
      [
        ['c-khanh-m2', P1, 'Đã từ chối'],
        ['c-khanh-m11', P1, 'Đã từ chối'],
        ['c-khanh-m12', 'c-khanh-p2', 'Đã đồng ý'],
        ['c-khanh-m13', 'c-khanh-p2', 'Đã đồng ý'],
      ],
    );
    assert.deepEqual(await readStoredChat(c2b, 'c-khanh'), storedChat(agreed), 'the stored rows at the end');
    assert.deepEqual(show(await api.read(khanh, 'c-khanh')), success(200, agreed), 'the chat at the end');
  });
});

test('E07 a proposal takes one answer, whether the second one repeats or contradicts it', LIMIT, async (t) => {
  const pairs = [
    ['agree', 'agree'],
    ['agree', 'decline'],
    ['decline', 'decline'],
    ['decline', 'agree'],
  ];
  for (const [first, second] of pairs) {
    const scenario = `${first}, then ${second}: `;
    await withFreshApp(c2b, async (api) => {
      const waiting = await proposeToKhanh(api);
      const text = 'Mình trả lời studio nhé.';
      const response = await api.answer(khanh, P1, { answer: first, text });
      t.diagnostic(`E07 ${scenario}first answer ${response.status}`);
      const answered = afterAnswer(waiting, khanh, P1, first, text);
      assertAnswered(response, answered, `${scenario}the first answer`);

      const { body, answer: answerMessage, textTooLong } = FIELD_MESSAGES;
      const refusals = await collectRefusals(c2b, [
        // For the same decision this is an exact repetition.
        [
          'the second answer with the first text',
          ALREADY_ANSWERED,
          () => api.answer(khanh, P1, { answer: second, text }),
        ],
        ['the second answer without a text', ALREADY_ANSWERED, () => api.answer(khanh, P1, { answer: second })],
        [
          'the agreed proposal of a finished chat',
          ALREADY_ANSWERED,
          () => api.answer(giaHan, 'c-gia-han-p1', { answer: second }),
        ],
        // 400 comes before 409, and 404 before both.
        ['an unknown answer', invalid({ answer: answerMessage }), () => api.answer(khanh, P1, { answer: 'maybe' })],
        [
          'a text that is too long',
          invalid({ text: textTooLong }),
          () => api.answer(khanh, P1, { answer: second, text: 'x'.repeat(1001) }),
        ],
        ['broken JSON', invalid({ body }), () => api.answer(khanh, P1, BROKEN_JSON)],
        ['another customer', proposalNotFound(P1), () => api.answer(linh, P1, { answer: second })],
        ['another customer with broken JSON', proposalNotFound(P1), () => api.answer(linh, P1, BROKEN_JSON)],
      ]);
      t.diagnostic(`E07 ${scenario}later answers ${statusesOf(refusals)}`);
      assertRefusals(refusals, scenario);
      assert.deepEqual(show(await api.read(khanh, 'c-khanh')), success(200, answered), `${scenario}the chat stays`);
      // It is m4: no refusal used up a number.
      const next = await write(
        api,
        khanh,
        answered,
        { kind: 'text', text: 'Cảm ơn studio.' },
        first === 'agree' ? 'Đã chốt lịch' : 'Chưa trả lời',
      );
      assert.equal(next.messages.at(-1).id, 'c-khanh-m4');
    });
  }
});

// --- S4 ownership ------------------------------------------------------------------

// What a caller may add to pass for somebody else, or to reach other records.
function claim(user, chatId) {
  return {
    userId: user.id,
    customerId: user.id,
    customerName: user.name,
    senderId: user.id,
    senderName: user.name,
    senderRole: user.role,
    role: user.role,
    sub: user.id,
    id: `${chatId}-p1`,
    proposalId: `${chatId}-p1`,
    conversationId: chatId,
  };
}

test(
  'S4 a customer answers only the proposals of their own chat, and a foreign one looks like a missing one',
  LIMIT,
  async (t) => {
    await withFreshApp(c2b, async (api) => {
      const waitingKhanh = await proposeToKhanh(api);
      const waitingLinh = await propose(api, CONVERSATIONS.linh, AFTERNOON, AFTERNOON_PLAN);
      const foreign = [
        [linh, khanh, P1],
        [khanh, linh, 'c-linh-p1'],
        // This one is in the seed.
        [linh, USERS.minhChau, 'c-minh-chau-p1'],
        // A customer without any chat.
        [giaHuy, khanh, P1],
      ].flatMap(([caller, owner, id]) => {
        const claims = claim(owner, id.slice(0, -'-p1'.length));
        return [
          ['agrees', { answer: 'agree' }],
          ['declines with a text', { answer: 'decline', text: 'Mình không đi được.' }],
          ['claims to be the owner', { answer: 'agree', ...claims }, `?${new URLSearchParams(claims)}`],
          ['claims to be the Admin', { answer: 'agree', ...claims, role: 'admin', senderRole: 'admin' }, '?role=admin'],
          ['sends an unknown answer', { answer: 'maybe', text: 42 }],
          ['sends broken JSON', BROKEN_JSON],
        ].map(([name, body, search]) => [
          `${caller.id} ${name} on ${id}`,
          proposalNotFound(id),
          () => api.answer(caller, id, body, search),
        ]);
      });
      const missing = [
        'c-khanh-p9',
        'c-khong-co-p1',
        'C-KHANH-P1',
        'c-khanh',
        'c-linh',
        'c-khanh-m2',
        'GS-1022',
        `${P1}\u0000`,
        'x'.repeat(200),
      ].flatMap((id) =>
        [khanh, linh].map((caller) => [
          `${caller.id} on ${describe(id)}`,
          proposalNotFound(id),
          () => api.answer(caller, encodeURIComponent(id), { answer: 'agree' }),
        ]),
      );
      const refusals = await collectRefusals(c2b, [...foreign, ...missing]);
      // The owners send what the others were refused.
      const byKhanh = await api.answer(khanh, P1, { answer: 'agree' });
      const byLinh = await api.answer(linh, 'c-linh-p1', { answer: 'agree' });
      t.diagnostic(`S4 owners ${countStatuses([byKhanh, byLinh])}, foreign and missing ids ${statusesOf(refusals)}`);

      const agreedKhanh = afterAnswer(waitingKhanh, khanh, P1, 'agree');
      const agreedLinh = afterAnswer(waitingLinh, linh, 'c-linh-p1', 'agree');
      // Still m3 in both chats: no refusal used up a number.
      assertAnswered(byKhanh, agreedKhanh, 'Khánh answers c-khanh-p1');
      assertAnswered(byLinh, agreedLinh, 'Linh answers c-linh-p1');
      assertRefusals(refusals);
      assert.deepEqual(show(await api.list(khanh)), success(200, [summaryOf(agreedKhanh)]), 'the list of Khánh');
      assert.deepEqual(show(await api.list(linh)), success(200, [summaryOf(agreedLinh)]), 'the list of Linh');
      assert.deepEqual(
        show(await api.read(thao, 'c-minh-chau')),
        success(200, CONVERSATIONS.minhChau),
        'the proposal nobody answered still waits',
      );
    });
  },
);

test('S4 an answer is recorded for the signed-in customer and the proposal in the path only', LIMIT, async (t) => {
  await withFreshApp(c2b, async (api) => {
    const waitingKhanh = await proposeToKhanh(api);
    const waitingLinh = await propose(api, CONVERSATIONS.linh, AFTERNOON, AFTERNOON_PLAN);
    const claims = claim(linh, 'c-linh');
    const unlisted = {
      kind: 'text',
      status: 'Đã từ chối',
      agreedProposalId: 'c-linh-p1',
      bookingId: 'GS-1018',
      sentAt: '2020-01-01T00:00:00+07:00',
      number: 99,
      date: '2026-10-30',
      milestones: [],
      price: 1,
    };
    const text = 'Mình đồng ý ạ.';
    const refusals = await collectRefusals(c2b, [
      [
        'Linh signs as Khánh',
        proposalNotFound(P1),
        () => api.answer(linh, P1, { answer: 'agree', text, ...claim(khanh, 'c-khanh') }),
      ],
    ]);
    const { result: response, changed } = await watchTables(c2b, () =>
      api.answer(
        khanh,
        P1,
        { answer: 'agree', text, ...claims, ...unlisted, senderRole: 'admin', role: 'admin' },
        `?${new URLSearchParams({ ...claims, answer: 'decline' })}`,
      ),
    );
    t.diagnostic(`S4 owner with other fields ${response.status}, another customer ${statusesOf(refusals)}`);

    const agreed = afterAnswer(waitingKhanh, khanh, P1, 'agree', text);
    assertAnswered(response, agreed, 'Khánh agrees and claims to be Linh');
    const { id, senderId, senderName, senderRole, sentAt, proposal } = response.body.messages.at(-1);
    assert.deepEqual(
      [id, senderId, senderName, senderRole, sentAt, proposal.id],
      ['c-khanh-m3', 'u-khanh', 'Khánh', 'customer', STORY_NOW, P1],
    );
    assertRefusals(refusals);
    assert.deepEqual(changed, ['conversations', 'messages', 'proposals'], 'the tables that changed');
    assert.deepEqual(await readStoredChat(c2b, 'c-khanh'), storedChat(agreed), 'the stored rows of Khánh');
    assert.deepEqual(await readStoredChat(c2b, 'c-linh'), storedChat(waitingLinh), 'the proposal to Linh still waits');
    const own = await api.answer(linh, 'c-linh-p1', { answer: 'decline', ...claim(khanh, 'c-khanh') });
    assertAnswered(own, afterAnswer(waitingLinh, linh, 'c-linh-p1', 'decline'), 'Linh declines her own proposal');
    assert.deepEqual(show(await api.read(khanh, 'c-khanh')), success(200, agreed), 'the chat of Khánh stays');
  });
});

// --- E07 access and input ------------------------------------------------------------

test('E07 checks the token, the role and the proposal, in this order, before the body', LIMIT, async (t) => {
  await withFreshApp(c2b, async (api) => {
    const waiting = await proposeToKhanh(api);
    const agree = { answer: 'agree' };
    const asOwner = { ...agree, ...claim(khanh, 'c-khanh') };
    const callers = [
      ...Object.entries(refusedHeaders(c2b, khanh)).map(([name, header]) => [name, UNAUTHORIZED, header]),
      ...[thao, mai, tuan, superadmin].map((user) => [user.id, FORBIDDEN, user]),
    ];
    const refusals = await collectRefusals(c2b, [
      ...callers.flatMap(([name, expected, caller]) => [
        [`${name}, valid request`, expected, () => api.answer(caller, P1, agree)],
        [`${name}, claiming to be the owner`, expected, () => api.answer(caller, P1, asOwner, '?role=customer')],
        [`${name}, unknown answer`, expected, () => api.answer(caller, P1, { answer: 'maybe' })],
        [`${name}, broken JSON`, expected, () => api.answer(caller, P1, BROKEN_JSON)],
        [`${name}, missing id`, expected, () => api.answer(caller, 'c-khong-co-p1', agree)],
        [`${name}, missing id, broken JSON`, expected, () => api.answer(caller, 'c-khong-co-p1', BROKEN_JSON)],
      ]),
      ...[
        [linh, P1],
        [khanh, 'c-minh-chau-p1'],
        [khanh, 'c-khong-co-p1'],
      ].flatMap(([caller, id]) => [
        [`${caller.id} on ${id}, broken JSON`, proposalNotFound(id), () => api.answer(caller, id, BROKEN_JSON)],
        [`${caller.id} on ${id}, empty object`, proposalNotFound(id), () => api.answer(caller, id, {})],
      ]),
      ['the owner, broken JSON', invalid({ body: FIELD_MESSAGES.body }), () => api.answer(khanh, P1, BROKEN_JSON)],
    ]);
    const response = await api.answer(khanh, P1, agree);
    t.diagnostic(`E07 owner ${response.status}, refused callers, ids and bodies ${statusesOf(refusals)}`);

    assertAnswered(response, afterAnswer(waiting, khanh, P1, 'agree'), 'the valid token of the owner');
    assertRefusals(refusals);
  });
});

test('E07 refuses a body that is not a JSON object and names every invalid field at once', LIMIT, async (t) => {
  await withFreshApp(c2b, async (api) => {
    const waiting = await proposeToKhanh(api);
    const { body, answer, textTooLong, wrongType } = FIELD_MESSAGES;
    const valid = JSON.stringify({ answer: 'agree' });
    const tooLong = 'x'.repeat(1001);
    const refusals = await collectRefusals(c2b, [
      ...[BROKEN_JSON, `[${valid}]`, 'agree', '[]', '"agree"', '42', 'true', 'null'].map((sent) => [
        `body ${sent}`,
        invalid({ body }),
        () => api.answer(khanh, P1, sent),
      ]),
      ['an empty body counts as {}', invalid({ answer }), () => api.answer(khanh, P1, '')],
      ...[
        undefined,
        null,
        '',
        '   ',
        0,
        1,
        true,
        false,
        ['agree'],
        { answer: 'agree' },
        'maybe',
        'AGREE',
        'Decline',
        ' agree',
        'decline ',
        'agreed',
        'Đã đồng ý',
        'đồng ý',
        'constructor',
        'agree\u0000',
      ].map((value) => [
        `answer ${describe({ answer: value })}`,
        invalid({ answer }),
        () => api.answer(khanh, P1, { answer: value }),
      ]),
      ...[
        [{ text: 'Mình đồng ý ạ.' }, { answer }],
        [
          { answer: 'maybe', text: tooLong },
          { answer, text: textTooLong },
        ],
        [
          { answer: null, text: 42 },
          { answer, text: wrongType },
        ],
        [
          { answer: 42, text: 'Mình\u0000đồng ý.' },
          { answer, text: wrongType },
        ],
        [{ text: tooLong }, { answer, text: textTooLong }],
      ].map(([sent, fields]) => [`fields ${describe(sent)}`, invalid(fields), () => api.answer(khanh, P1, sent)]),
    ]);
    const response = await api.answer(khanh, P1, valid);
    t.diagnostic(`E07 owner ${response.status}, invalid bodies ${statusesOf(refusals)}`);

    // Still m3: no refusal used up a number or answered the proposal.
    assertAnswered(response, afterAnswer(waiting, khanh, P1, 'agree'), 'the valid body after the refusals');
    assertRefusals(refusals);
  });
});

test('E07 counts the optional text as sent, in Unicode characters, and stores it trimmed', LIMIT, async (t) => {
  // One character each, but two UTF-16 units.
  const longest = '📷'.repeat(1000);
  // [name, answer, what is sent, what is stored]
  const accepted = [
    ['left out', 'agree', undefined, null],
    ['null', 'decline', null, null],
    ['empty', 'agree', '', null],
    ['1000 spaces', 'decline', ' '.repeat(1000), null],
    ['between spaces', 'agree', '  Mình đồng ý ạ.   ', 'Mình đồng ý ạ.'],
    ['1000 characters', 'decline', longest, longest],
    ['1000 characters with the outer spaces', 'agree', ` ${'📷'.repeat(998)} `, '📷'.repeat(998)],
  ];
  for (const [name, answer, sent, stored] of accepted) {
    await withFreshApp(c2b, async (api) => {
      const waiting = await proposeToKhanh(api);
      const { result: response, changed } = await watchTables(c2b, () => api.answer(khanh, P1, { answer, text: sent }));
      t.diagnostic(`E07 text ${name}: ${response.status}`);
      const answered = afterAnswer(waiting, khanh, P1, answer, stored);
      assertAnswered(response, answered, `text ${name}`);
      assert.deepEqual(await readStoredChat(c2b, 'c-khanh'), storedChat(answered), `stored: ${name}`);
      assert.deepEqual(changed, tablesOfAnswer(answer), `tables: ${name}`);
    });
  }

  await withFreshApp(c2b, async (api) => {
    const waiting = await proposeToKhanh(api);
    const { textTooLong, wrongType } = FIELD_MESSAGES;
    const refusals = await collectRefusals(
      c2b,
      [
        ['1001 characters', `${longest}!`, textTooLong],
        ['1000 characters and a space', `${longest} `, textTooLong],
        ['1001 spaces', ' '.repeat(1001), textTooLong],
        ['a number', 42, wrongType],
        ['false', false, wrongType],
        ['a list', ['Mình đồng ý ạ.'], wrongType],
        ['an object', { text: 'Mình đồng ý ạ.' }, wrongType],
        ['U+0000', 'Mình\u0000đồng ý.', wrongType],
      ].flatMap(([name, text, message]) =>
        ['agree', 'decline'].map((answer) => [
          `${answer} with ${name}`,
          invalid({ text: message }),
          () => api.answer(khanh, P1, { answer, text }),
        ]),
      ),
    );
    const response = await api.answer(khanh, P1, { answer: 'decline', text: 'Mình bận ạ.' });
    t.diagnostic(`E07 other texts ${statusesOf(refusals)}, then a valid one ${response.status}`);

    assertAnswered(
      response,
      afterAnswer(waiting, khanh, P1, 'decline', 'Mình bận ạ.'),
      'a valid text after the refusals',
    );
    assertRefusals(refusals);
  });
});

// --- E07 what an agreement does not do --------------------------------------------------

test('E07 an agreement holds nothing: its people, room and time stay free and no job is made', LIMIT, async (t) => {
  await withFreshApp(c2b, async (api) => {
    const waiting = await proposeToKhanh(api);
    const day = calendar(EVENING.date, BUSY[EVENING.date]);
    const free = checked(EVENING, EVENING_PLAN);
    assert.deepEqual(show(await api.resources(thao, EVENING.date)), day, 'the calendar before the answer');
    assert.deepEqual(show(await api.check(thao, EVENING)), free, 'the time is free before the answer');
    const { result: response, changed } = await watchTables(c2b, () => api.answer(khanh, P1, { answer: 'agree' }));
    t.diagnostic(`E07 calendar and check before 200 x2, owner agrees ${response.status}`);

    assertAnswered(response, afterAnswer(waiting, khanh, P1, 'agree'), 'Khánh agrees to 18:00');
    assert.deepEqual(changed, ['conversations', 'messages', 'proposals'], 'the tables that changed');
    assert.deepEqual(show(await api.resources(thao, EVENING.date)), day, 'the calendar after the agreement');
    assert.deepEqual(show(await api.check(thao, EVENING)), free, 'the time is still free after the agreement');
  });
});

// --- E07 two answers at once --------------------------------------------------------------

test('E07 of two different answers sent at once, one is stored and the other gets 409', LIMIT, async (t) => {
  const texts = { agree: 'Mình chốt lịch này nhé.', decline: 'Mình bận giờ này rồi ạ.' };
  // Which one wins is open, so both orders are sent.
  for (const decisions of [
    ['agree', 'decline'],
    ['decline', 'agree'],
  ]) {
    const scenario = `${decisions.join(' and ')}: `;
    await withFreshApp(c2b, async (api) => {
      const waiting = await proposeToKhanh(api);
      const {
        result: { responses, waiting: seen },
        changed,
      } = await watchTables(c2b, () =>
        answerAtOnce(c2b, 'c-khanh', P1, () =>
          decisions.map((answer) => api.answer(khanh, P1, { answer, text: texts[answer] })),
        ),
      );
      t.diagnostic(`E07 ${scenario}${countStatuses(responses)}, seen waiting for a lock: ${seen} of 2`);

      const winners = decisions.filter((answer, index) => responses[index].status === 200);
      assert.equal(winners.length, 1, `${scenario}exactly one answer must succeed, got ${countStatuses(responses)}`);
      const [winner] = winners;
      const isFirst = winner === decisions[0];
      const answered = afterAnswer(waiting, khanh, P1, winner, texts[winner]);
      assertAnswered(responses[isFirst ? 0 : 1], answered, `${scenario}${winner} wins`);
      assert.deepEqual(show(responses[isFirst ? 1 : 0]), ALREADY_ANSWERED, `${scenario}the other answer`);

      assert.deepEqual(changed, tablesOfAnswer(winner), `${scenario}the tables that changed`);
      assert.deepEqual(await readStoredChat(c2b, 'c-khanh'), storedChat(answered), `${scenario}the stored rows`);
      assert.deepEqual(
        show(await api.read(khanh, 'c-khanh')),
        success(200, answered),
        `${scenario}Khánh reads it back`,
      );
      assert.deepEqual(show(await api.list(khanh)), success(200, [summaryOf(answered)]), `${scenario}the list`);
      // It is m4: the refused answer used up no number.
      const next = await write(
        api,
        khanh,
        answered,
        { kind: 'text', text: 'Cảm ơn studio.' },
        winner === 'agree' ? 'Đã chốt lịch' : 'Chưa trả lời',
      );
      assert.equal(next.messages.at(-1).id, 'c-khanh-m4');
    });
  }
});
