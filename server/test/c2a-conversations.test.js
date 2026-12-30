import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  afterMessage,
  CATALOG,
  changedTables,
  CONVERSATIONS,
  expectedNewest,
  FIELD_MESSAGES,
  FORBIDDEN,
  invalid,
  notFound,
  observe,
  observeConversation,
  observeList,
  observeNewest,
  readState,
  readStoredMessages,
  refusedHeaders,
  setStatus,
  setUpC2a,
  success,
  summaryOf,
  UNAUTHORIZED,
  USERS,
  withFreshApp,
} from './support/c2a-fixtures.js';

// GET /api/catalog (E02), GET /api/conversations (E03) and /:id (E04),
// POST /api/conversations/:id/messages (E05) and their part of the flaw S4.
//
// Every test starts from its own fresh seed. Every test of a refusal also holds
// a request to the same endpoint that must succeed, and checks that one first.

const LIMIT = { timeout: 60_000 };
const { linh, khanh, giaHan, giaHuy, thao, mai, tuan, superadmin } = USERS;
const NEWEST_FIRST = [
  CONVERSATIONS.linh,
  CONVERSATIONS.minhChau,
  CONVERSATIONS.khanh,
  CONVERSATIONS.quocBao,
  CONVERSATIONS.giaHan,
  CONVERSATIONS.ducAnh,
];
const CHAT_TABLES = ['conversations', 'message_request_extras', 'message_requests', 'messages'];
const BROKEN_JSON = '{"kind": "text", "text": "Studio ơi?"';

// The booking request of docs/api/03-conversations.md.
const REQUEST = {
  kind: 'request',
  text: 'Mình muốn chụp tốt nghiệp cá nhân, có makeup ạ.',
  shootType: 'Tốt nghiệp cá nhân',
  date: '2026-10-24',
  time: '09:00',
  extraIds: ['ex-makeup'],
};
const REQUESTED = {
  shootType: 'Tốt nghiệp cá nhân',
  date: '2026-10-24',
  time: '09:00',
  extras: [{ id: 'ex-makeup', name: 'Trang điểm (makeup)' }],
};

let c2a;

before(
  async () => {
    c2a = await setUpC2a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c2a?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c2a, response);
}

// Sends the refused requests between two readings of the stored data. Each case
// is [name, expected answer, function that sends the request].
async function collectRefusals(cases) {
  const stateBefore = await readState(c2a);
  const refusals = [];
  for (const [name, expected, sendRequest] of cases) {
    refusals.push({ name, expected, actual: show(await sendRequest()) });
  }
  return { refusals, changed: changedTables(stateBefore, await readState(c2a)) };
}

function assertRefusals({ refusals, changed }) {
  for (const { name, expected, actual } of refusals) {
    assert.deepEqual(actual, expected, name);
  }
  assert.deepEqual(changed, [], 'a refusal changes no table');
}

function statuses(...responses) {
  return responses.map((response) => response.status).join(' ');
}

// --- E02 GET /api/catalog ------------------------------------------------------

test('E02 a visitor gets the whole catalogue, and a token changes nothing', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const visitor = await api.catalog();
    const others = {
      customer: await api.catalog(linh),
      staff: await api.catalog(mai),
      'a refused token': await api.catalog('Bearer token-u-linh'),
    };

    assert.deepEqual(show(visitor), success(200, CATALOG), 'a visitor');
    for (const [name, response] of Object.entries(others)) {
      assert.deepEqual(show(response), success(200, CATALOG), name);
    }
  });
});

test('E02 the order of packages and reviews and the lowest price follow the stored data', LIMIT, async () => {
  const [yearbook, ...otherServices] = CATALOG.services;
  const [basic, full] = yearbook.packages;
  const [first, second, third] = CATALOG.reviews;

  await withFreshApp(
    c2a,
    async (api) => {
      const catalog = await api.catalog();

      assert.deepEqual(
        show(catalog),
        success(200, {
          ...CATALOG,
          services: [
            { ...yearbook, fromPrice: 300_000, packages: [{ ...full, price: 300_000 }, basic] },
            ...otherServices,
          ],
          reviews: [{ ...third, date: '2026-10-20' }, first, second],
        }),
      );
    },
    async (pool) => {
      await pool.query('UPDATE gradstudio.packages SET price = $1 WHERE id = $2', [300_000, 'pk-yearbook-full']);
      await pool.query('UPDATE gradstudio.reviews SET review_date = $1 WHERE id = $2', ['2026-10-20', 'rv-3']);
    },
  );
});

// --- E03 GET /api/conversations --------------------------------------------------

test('E03 an Admin gets every conversation, newest message first, without the messages', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const list = await api.list(thao);
    assert.deepEqual(show(list), success(200, NEWEST_FIRST.map(summaryOf)));
  });
});

test('E03 a customer gets their own conversations, or an empty list without any', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const own = await api.list(linh);
    const none = await api.list(giaHuy);

    assert.deepEqual(show(own), success(200, [summaryOf(CONVERSATIONS.linh)]), 'Linh');
    assert.deepEqual(show(none), success(200, []), 'a customer without a conversation');
  });
});

test('E03 answers 401 to every refused token and 403 to staff and the Superadmin', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const refused = await collectRefusals([
      ...Object.entries(refusedHeaders(c2a, thao)).map(([name, header]) => [
        name,
        UNAUTHORIZED,
        () => api.list(header),
      ]),
      ...[mai, tuan, superadmin].map((user) => [user.id, FORBIDDEN, () => api.list(user)]),
      ['staff asking as an Admin', FORBIDDEN, () => api.list(mai, { role: 'admin' })],
    ]);
    const control = await api.list(thao);

    assert.deepEqual(show(control), success(200, NEWEST_FIRST.map(summaryOf)), 'the valid token of the same Admin');
    assertRefusals(refused);
  });
});

test(
  "S4 the conversation list holds only the customer's own, whatever identity the request claims",
  LIMIT,
  async (t) => {
    await withFreshApp(c2a, async (api) => {
      const claim = (user) => ({ customerId: user.id, userId: user.id, role: 'admin' });
      const ownLinh = await api.list(linh);
      const ownKhanh = await api.list(khanh);
      const linhAsKhanh = await api.list(linh, claim(khanh));
      const khanhAsLinh = await api.list(khanh, claim(linh));
      const admin = await api.list(thao);
      t.diagnostic(
        `S4 list statuses: own ${statuses(ownLinh, ownKhanh)}, claimed ${statuses(
          linhAsKhanh,
          khanhAsLinh,
        )}, admin ${statuses(admin)}`,
      );

      const onlyLinh = success(200, [summaryOf(CONVERSATIONS.linh)]);
      const onlyKhanh = success(200, [summaryOf(CONVERSATIONS.khanh)]);
      assert.deepEqual(show(ownLinh), onlyLinh, 'Linh');
      assert.deepEqual(show(ownKhanh), onlyKhanh, 'Khánh');
      assert.deepEqual(
        show(admin),
        success(200, NEWEST_FIRST.map(summaryOf)),
        'both conversations exist for the Admin',
      );
      assert.deepEqual(show(linhAsKhanh), onlyLinh, 'Linh claiming to be Khánh and an Admin');
      assert.deepEqual(show(khanhAsLinh), onlyKhanh, 'Khánh claiming to be Linh and an Admin');
    });
  },
);

// --- E04 GET /api/conversations/:id ----------------------------------------------

test('E04 the customer and an Admin read the same conversation with its explicit nulls', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const byLinh = await api.read(linh, 'c-linh');
    const byThao = await api.read(thao, 'c-linh');
    const byKhanh = await api.read(khanh, 'c-khanh');

    assert.deepEqual(show(byLinh), success(200, CONVERSATIONS.linh), 'Linh');
    assert.deepEqual(show(byThao), success(200, CONVERSATIONS.linh), 'Thảo');
    assert.deepEqual(show(byKhanh), success(200, CONVERSATIONS.khanh), 'Khánh');
  });
});

test(
  'E04 an Admin reads proposals, answers, the agreed proposal and the booking, oldest message first',
  LIMIT,
  async () => {
    await withFreshApp(c2a, async (api) => {
      const waiting = await api.read(thao, 'c-minh-chau');
      const agreed = await api.read(thao, 'c-gia-han');
      const answered = await api.read(thao, 'c-duc-anh');

      assert.deepEqual(show(waiting), success(200, CONVERSATIONS.minhChau), 'a proposal without an answer');
      assert.deepEqual(show(agreed), success(200, CONVERSATIONS.giaHan), 'an agreed proposal with its booking');
      assert.deepEqual(show(answered), success(200, CONVERSATIONS.ducAnh), 'a text of each side');
    });
  },
);

test('E04 answers 404 with the asked id to any id that names no conversation', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const ids = ['c-khong-co', 'C-LINH', 'GS-1021', 'c-linh-m1', "' OR '1'='1", 'c-linh\u0000', 'x'.repeat(200)];
    const refused = await collectRefusals(
      ids.map((id) => [JSON.stringify(id.slice(0, 20)), notFound(id), () => api.read(thao, encodeURIComponent(id))]),
    );
    const control = await api.read(thao, 'c-linh');

    assert.deepEqual(show(control), success(200, CONVERSATIONS.linh), 'an id that exists');
    assertRefusals(refused);
  });
});

test('E04 answers 401 to every refused token and 403 to other roles, before it looks for the id', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const refused = await collectRefusals([
      ...Object.entries(refusedHeaders(c2a, linh)).map(([name, header]) => [
        name,
        UNAUTHORIZED,
        () => api.read(header, 'c-linh'),
      ]),
      ['no header and a missing id', UNAUTHORIZED, () => api.read(undefined, 'c-khong-co')],
      ...[mai, tuan, superadmin].flatMap((user) => [
        [user.id, FORBIDDEN, () => api.read(user, 'c-linh')],
        [`${user.id} and a missing id`, FORBIDDEN, () => api.read(user, 'c-khong-co')],
      ]),
    ]);
    const control = await api.read(linh, 'c-linh');

    assert.deepEqual(show(control), success(200, CONVERSATIONS.linh), 'the valid token of the same customer');
    assertRefusals(refused);
  });
});

test(
  'S4 a customer opens only their own conversation, and a foreign one looks like a missing one',
  LIMIT,
  async (t) => {
    await withFreshApp(c2a, async (api) => {
      const ownLinh = await api.read(linh, 'c-linh');
      const ownKhanh = await api.read(khanh, 'c-khanh');
      const refused = await collectRefusals([
        ['Khánh opens c-linh', notFound('c-linh'), () => api.read(khanh, 'c-linh')],
        ['Khánh opens a missing id', notFound('c-khong-co'), () => api.read(khanh, 'c-khong-co')],
        ['Linh opens c-khanh', notFound('c-khanh'), () => api.read(linh, 'c-khanh')],
        ['Linh opens a missing id', notFound('c-khong-co'), () => api.read(linh, 'c-khong-co')],
        [
          'Khánh claims to be Linh and an Admin',
          notFound('c-linh'),
          () => api.read(khanh, 'c-linh', { customerId: linh.id, role: 'admin' }),
        ],
      ]);
      const ownAgain = await api.read(linh, 'c-linh');
      t.diagnostic(
        `S4 detail statuses: own ${statuses(ownLinh, ownKhanh)}, refused ${refused.refusals
          .map(({ actual }) => actual.status)
          .join(' ')}, own again ${statuses(ownAgain)}`,
      );

      assert.deepEqual(show(ownLinh), success(200, CONVERSATIONS.linh), 'Linh opens c-linh');
      assert.deepEqual(show(ownKhanh), success(200, CONVERSATIONS.khanh), 'Khánh opens c-khanh');
      assertRefusals(refused);
      assert.deepEqual(show(ownAgain), success(200, CONVERSATIONS.linh), 'Linh opens c-linh after the refusals');
    });
  },
);

// --- E05 POST /api/conversations/:id/messages --------------------------------------

test(
  "E05 a booking request and the Admin's reply are stored and read back, and touch nothing else",
  LIMIT,
  async () => {
    await withFreshApp(c2a, async (api) => {
      const seeded = CONVERSATIONS.khanh;
      const reply = 'Để mình kiểm tra lịch cho bạn nhé';
      const stateBefore = await readState(c2a);
      const requested = await api.write(khanh, 'c-khanh', REQUEST);
      const replied = await api.write(thao, 'c-khanh', { kind: 'text', text: reply });
      const changed = changedTables(stateBefore, await readState(c2a));
      const readByKhanh = await api.read(khanh, 'c-khanh');
      const readByThao = await api.read(thao, 'c-khanh');
      const listOfThao = await api.list(thao);
      const listOfKhanh = await api.list(khanh);
      const chatOfLinh = await api.read(linh, 'c-linh');
      const stored = await readStoredMessages(c2a, 'c-khanh', 1);

      const afterRequest = afterMessage(seeded, 'Chưa trả lời', 'request', khanh, REQUEST.text, REQUESTED);
      const afterReply = afterMessage(afterRequest, 'Đang tư vấn', 'text', thao, reply);
      assert.deepEqual(observeConversation(c2a, requested, seeded), success(201, afterRequest), 'the request');
      assert.deepEqual(observeConversation(c2a, replied, seeded), success(201, afterReply), 'the reply');
      assert.equal(
        replied.body.messages[1].sentAt,
        requested.body.messages[1].sentAt,
        'the moment of the request stays the same',
      );

      assert.deepEqual(observeConversation(c2a, readByKhanh, seeded), success(200, afterReply), 'Khánh reads it back');
      assert.deepEqual(show(readByKhanh).body, show(replied).body, 'a read gives the same moments as the write');
      assert.deepEqual(show(readByThao), show(readByKhanh), 'Thảo reads the same');
      const others = NEWEST_FIRST.filter(({ id }) => id !== 'c-khanh').map(summaryOf);
      assert.deepEqual(
        observeList(c2a, listOfThao, seeded),
        success(200, [summaryOf(afterReply), ...others]),
        "the Admin's list starts with the conversation of the newest message",
      );
      assert.deepEqual(observeList(c2a, listOfKhanh, seeded), success(200, [summaryOf(afterReply)]), "Khánh's list");
      assert.equal(
        listOfThao.body[0].lastMessageAt,
        replied.body.lastMessageAt,
        'the list gives the moment of the reply',
      );

      assert.deepEqual(show(chatOfLinh), success(200, CONVERSATIONS.linh), 'c-linh stays as it was');
      assert.deepEqual(
        changed.filter((name) => !CHAT_TABLES.includes(name)),
        [],
        'only the tables of the chat change',
      );
      assert.deepEqual(stored, [
        {
          id: 'c-khanh-m2',
          kind: 'request',
          senderId: 'u-khanh',
          text: REQUEST.text,
          shootType: 'Tốt nghiệp cá nhân',
          date: '2026-10-24',
          time: '09:00',
          extraIds: ['ex-makeup'],
        },
        {
          id: 'c-khanh-m3',
          kind: 'text',
          senderId: 'u-thao',
          text: reply,
          shootType: null,
          date: null,
          time: null,
          extraIds: [],
        },
      ]);
    });
  },
);

test('E05 a text of the customer puts an open chat back to Chưa trả lời', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const seeded = CONVERSATIONS.khanh;
    const replied = await api.write(thao, 'c-khanh', { kind: 'text', text: 'Chào Khánh.' });
    const asked = await api.write(khanh, 'c-khanh', { kind: 'text', text: 'Studio ơi?' });
    const readBack = await api.read(khanh, 'c-khanh');

    const afterReply = afterMessage(seeded, 'Đang tư vấn', 'text', thao, 'Chào Khánh.');
    const afterQuestion = afterMessage(afterReply, 'Chưa trả lời', 'text', khanh, 'Studio ơi?');
    assert.deepEqual(observeConversation(c2a, replied, seeded), success(201, afterReply), 'the Admin writes');
    assert.deepEqual(observeConversation(c2a, asked, seeded), success(201, afterQuestion), 'the customer writes');
    assert.deepEqual(observeConversation(c2a, readBack, seeded), success(200, afterQuestion), 'the customer reads');
  });
});

test('E05 no message moves a conversation out of Hoàn thành or Đã chốt lịch', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const seeded = CONVERSATIONS.giaHan;
    const answers = [];
    let expected = seeded;
    const write = async (status, user, body, request) => {
      expected = afterMessage(expected, status, body.kind, user, body.text, request);
      answers.push({
        name: `${user.id} sends a ${body.kind} in ${status}`,
        expected,
        response: await api.write(user, 'c-gia-han', body),
      });
    };
    await write('Hoàn thành', thao, { kind: 'text', text: 'Cảm ơn Hân nhé!' });
    await write('Hoàn thành', giaHan, { kind: 'text', text: 'Hẹn gặp lại studio.' });
    await write('Hoàn thành', giaHan, REQUEST, REQUESTED);
    // This conversation has an agreed proposal, so the earlier status fits it too.
    await setStatus(c2a, 'c-gia-han', 'Đã chốt lịch');
    await write('Đã chốt lịch', thao, { kind: 'text', text: 'Hẹn Hân ngày chụp.' });
    await write('Đã chốt lịch', giaHan, { kind: 'text', text: 'Dạ vâng ạ.' });
    const readBack = await api.read(thao, 'c-gia-han');

    for (const answer of answers) {
      assert.deepEqual(observeConversation(c2a, answer.response, seeded), success(201, answer.expected), answer.name);
    }
    assert.deepEqual(observeConversation(c2a, readBack, seeded), success(200, expected), 'the conversation at the end');
  });
});

test('E05 ignores the request fields of a text and every field the contract does not list', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const seeded = CONVERSATIONS.khanh;
    const unlisted = {
      id: 'c-khanh-m9',
      status: 'Hoàn thành',
      sentAt: '2020-01-01T00:00:00+07:00',
      price: 1,
      bookingId: 'GS-1018',
      agreedProposalId: 'c-gia-han-p1',
      proposal: { id: 'c-gia-han-p1' },
      request: { shootType: 'Chụp ngoài trời' },
    };
    const stateBefore = await readState(c2a);
    const text = await api.write(khanh, 'c-khanh', {
      ...unlisted,
      kind: 'text',
      text: 'Studio ơi?',
      shootType: 'Chụp ngoài trời',
      date: 'mai',
      time: 9,
      extraIds: 'ex-khong-co',
    });
    const request = await api.write(khanh, 'c-khanh', { ...unlisted, ...REQUEST });
    const changed = changedTables(stateBefore, await readState(c2a));
    const stored = await readStoredMessages(c2a, 'c-khanh', 1);

    const afterText = afterMessage(seeded, 'Chưa trả lời', 'text', khanh, 'Studio ơi?');
    const afterRequest = afterMessage(afterText, 'Chưa trả lời', 'request', khanh, REQUEST.text, REQUESTED);
    assert.deepEqual(observeConversation(c2a, text, seeded), success(201, afterText), 'a text');
    assert.deepEqual(observeConversation(c2a, request, seeded), success(201, afterRequest), 'a request');
    assert.deepEqual(
      stored.map(({ id, shootType }) => [id, shootType]),
      [
        ['c-khanh-m2', null],
        ['c-khanh-m3', 'Tốt nghiệp cá nhân'],
      ],
      'only the request stores what it asks for',
    );
    assert.deepEqual(
      changed.filter((name) => !CHAT_TABLES.includes(name)),
      [],
      'only the tables of the chat change',
    );
  });
});

test('S4 a customer writes only to their own conversation and only as themselves', LIMIT, async (t) => {
  await withFreshApp(c2a, async (api) => {
    const seeded = CONVERSATIONS.linh;
    const text = { kind: 'text', text: 'Chào studio.' };
    const claim = (user, role) => ({
      senderId: user.id,
      senderName: user.name,
      senderRole: role,
      customerId: user.id,
      customerName: user.name,
      userId: user.id,
      role,
    });
    const refused = await collectRefusals([
      ['Khánh sends a text to c-linh', notFound('c-linh'), () => api.write(khanh, 'c-linh', text)],
      ['Khánh sends a request to c-linh', notFound('c-linh'), () => api.write(khanh, 'c-linh', REQUEST)],
      [
        'Khánh claims to be Linh',
        notFound('c-linh'),
        () => api.write(khanh, 'c-linh', { ...text, ...claim(linh, 'customer') }, { customerId: linh.id }),
      ],
      [
        'Khánh claims to be an Admin',
        notFound('c-linh'),
        () => api.write(khanh, 'c-linh', { ...text, ...claim(thao, 'admin') }, { role: 'admin' }),
      ],
      ['Khánh writes to a missing id', notFound('c-khong-co'), () => api.write(khanh, 'c-khong-co', text)],
      ['Linh writes to c-khanh', notFound('c-khanh'), () => api.write(linh, 'c-khanh', text)],
    ]);
    const unchanged = await api.read(linh, 'c-linh');
    // The owner writes to the same conversation and claims to be somebody else.
    const own = await api.write(linh, 'c-linh', { ...text, ...claim(thao, 'admin'), customerId: khanh.id });
    const readBack = await api.read(linh, 'c-linh');
    const chatOfKhanh = await api.read(khanh, 'c-khanh');
    const stored = await readStoredMessages(c2a, 'c-linh', 1);
    t.diagnostic(
      `S4 write statuses: own ${statuses(own)}, refused ${refused.refusals
        .map(({ actual }) => actual.status)
        .join(' ')}`,
    );

    // The next number is still m2, so no refusal used one up.
    const written = afterMessage(seeded, 'Chưa trả lời', 'text', linh, text.text);
    assert.deepEqual(observeConversation(c2a, own, seeded), success(201, written), 'Linh writes to c-linh as herself');
    assertRefusals(refused);
    assert.deepEqual(show(unchanged), success(200, seeded), 'c-linh after the refusals');
    assert.deepEqual(observeConversation(c2a, readBack, seeded), success(200, written), 'c-linh after the own text');
    assert.deepEqual(show(chatOfKhanh), success(200, CONVERSATIONS.khanh), 'c-khanh stays as it was');
    assert.deepEqual(
      stored.map(({ id, senderId }) => [id, senderId]),
      [['c-linh-m2', 'u-linh']],
      'the stored author',
    );
  });
});

test('E05 checks the token, the role and the conversation, in this order, before the body', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const text = { kind: 'text', text: 'Studio ơi?' };
    const broken = invalid({ body: FIELD_MESSAGES.body });
    const refused = await collectRefusals([
      ...Object.entries(refusedHeaders(c2a, khanh)).map(([name, header]) => [
        name,
        UNAUTHORIZED,
        () => api.write(header, 'c-khanh', text),
      ]),
      ['no header, missing id, broken JSON', UNAUTHORIZED, () => api.write(undefined, 'c-khong-co', BROKEN_JSON)],
      ...[mai, tuan, superadmin].flatMap((user) => [
        [user.id, FORBIDDEN, () => api.write(user, 'c-khanh', text)],
        [
          `${user.id}, claiming to be an Admin`,
          FORBIDDEN,
          () => api.write(user, 'c-khanh', { ...text, role: 'admin' }),
        ],
        [`${user.id}, missing id, broken JSON`, FORBIDDEN, () => api.write(user, 'c-khong-co', BROKEN_JSON)],
      ]),
      ['foreign id, broken JSON', notFound('c-linh'), () => api.write(khanh, 'c-linh', BROKEN_JSON)],
      ['foreign id, invalid kind', notFound('c-linh'), () => api.write(khanh, 'c-linh', { kind: 'answer' })],
      ['missing id, broken JSON', notFound('c-khong-co'), () => api.write(khanh, 'c-khong-co', BROKEN_JSON)],
      ['missing id, request from an Admin', notFound('c-khong-co'), () => api.write(thao, 'c-khong-co', REQUEST)],
      ['own id, broken JSON', broken, () => api.write(khanh, 'c-khanh', BROKEN_JSON)],
      ['any id of an Admin, broken JSON', broken, () => api.write(thao, 'c-khanh', BROKEN_JSON)],
    ]);
    const control = await api.write(khanh, 'c-khanh', text);

    assert.deepEqual(
      observeConversation(c2a, control, CONVERSATIONS.khanh),
      success(201, afterMessage(CONVERSATIONS.khanh, 'Chưa trả lời', 'text', khanh, text.text)),
      'the valid token of the same customer',
    );
    assertRefusals(refused);
  });
});

test('E05 answers 400 to a body that is not a JSON object', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const text = JSON.stringify({ kind: 'text', text: 'Studio ơi?' });
    const refused = await collectRefusals([
      ...[BROKEN_JSON, 'Studio ơi?', '[]', `[${text}]`, '"text"', '42', 'true', 'null'].map((body) => [
        `body ${body}`,
        invalid({ body: FIELD_MESSAGES.body }),
        () => api.write(khanh, 'c-khanh', body),
      ]),
      [
        'an empty body counts as {}',
        invalid({ kind: FIELD_MESSAGES.kindInvalid }),
        () => api.write(khanh, 'c-khanh', ''),
      ],
    ]);
    const control = await api.write(khanh, 'c-khanh', text);

    assert.deepEqual(
      observeConversation(c2a, control, CONVERSATIONS.khanh),
      success(201, afterMessage(CONVERSATIONS.khanh, 'Chưa trả lời', 'text', khanh, 'Studio ơi?')),
      'a JSON object',
    );
    assertRefusals(refused);
  });
});

test('E05 names only the kind when it is invalid, also for a request from an Admin', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    // These would be invalid too, but they cannot be judged without a kind.
    const others = {
      text: 42,
      shootType: 'Chụp ngoài trời',
      date: '24/10/2026',
      time: '09:15',
      extraIds: ['ex-khong-co'],
    };
    const kinds = [
      undefined,
      null,
      '',
      '   ',
      42,
      true,
      ['text'],
      { kind: 'text' },
      'TEXT',
      'proposal',
      'answer',
      'image',
    ];
    const customerOnly = invalid({ kind: FIELD_MESSAGES.kindCustomerOnly });
    const refused = await collectRefusals([
      ...kinds.map((kind) => [
        `kind ${JSON.stringify(kind)}`,
        invalid({ kind: FIELD_MESSAGES.kindInvalid }),
        () => api.write(khanh, 'c-khanh', { ...others, kind }),
      ]),
      ['a valid request from an Admin', customerOnly, () => api.write(thao, 'c-khanh', REQUEST)],
      [
        'an invalid request from an Admin',
        customerOnly,
        () => api.write(thao, 'c-khanh', { ...others, kind: 'request' }),
      ],
    ]);
    const request = await api.write(khanh, 'c-khanh', REQUEST);
    const text = await api.write(thao, 'c-khanh', { kind: 'text', text: 'Chào Khánh.' });

    const afterRequest = afterMessage(CONVERSATIONS.khanh, 'Chưa trả lời', 'request', khanh, REQUEST.text, REQUESTED);
    const afterText = afterMessage(afterRequest, 'Đang tư vấn', 'text', thao, 'Chào Khánh.');
    assert.deepEqual(
      observeConversation(c2a, request, CONVERSATIONS.khanh),
      success(201, afterRequest),
      "a customer's request",
    );
    assert.deepEqual(observeConversation(c2a, text, CONVERSATIONS.khanh), success(201, afterText), "an Admin's text");
    assertRefusals(refused);
  });
});

test('E05 counts a text after trimming and the note of a request as sent, in Unicode characters', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const seeded = CONVERSATIONS.khanh;
    const longest = '📷'.repeat(1000);
    const { textMissing, textTooLong, wrongType } = FIELD_MESSAGES;
    const texts = [
      ['left out', undefined, textMissing],
      ['null', null, textMissing],
      ['empty', '', textMissing],
      ['blank', '   ', textMissing],
      ['a number', 42, wrongType],
      ['true', true, wrongType],
      ['a list', ['Studio ơi?'], wrongType],
      ['an object', { text: 'Studio ơi?' }, wrongType],
      ['U+0000', 'Studio\u0000ơi?', wrongType],
      ['1001 characters', `${longest}!`, textTooLong],
    ];
    const notes = [
      ['a number', 42, wrongType],
      ['false', false, wrongType],
      ['a list', [], wrongType],
      ['an object', {}, wrongType],
      ['U+0000', 'Có makeup\u0000', wrongType],
      ['1001 characters', `${longest}!`, textTooLong],
      ['1000 characters and a space', `${longest} `, textTooLong],
      ['1001 spaces', ' '.repeat(1001), textTooLong],
    ];
    const refused = await collectRefusals([
      ...texts.map(([name, text, error]) => [
        `text: ${name}`,
        invalid({ text: error }),
        () => api.write(khanh, 'c-khanh', { kind: 'text', text }),
      ]),
      ...notes.map(([name, text, error]) => [
        `note: ${name}`,
        invalid({ text: error }),
        () => api.write(khanh, 'c-khanh', { ...REQUEST, text }),
      ]),
    ]);

    // [name, kind, what is sent, what is stored]
    const accepted = [
      ['text of one character', 'text', 'à', 'à'],
      ['text of 1000 characters', 'text', longest, longest],
      ['text of 1000 characters between spaces', 'text', `  ${longest}   `, longest],
      ['note left out', 'request', undefined, null],
      ['note null', 'request', null, null],
      ['note empty', 'request', '', null],
      ['note blank', 'request', ' '.repeat(1000), null],
      ['note of 1000 characters', 'request', longest, longest],
      ['note between spaces', 'request', '  Có makeup ạ.  ', 'Có makeup ạ.'],
    ];
    const answers = [];
    let expected = seeded;
    for (const [name, kind, sent, stored] of accepted) {
      const isRequest = kind === 'request';
      expected = afterMessage(expected, 'Chưa trả lời', kind, khanh, stored, isRequest ? REQUESTED : null);
      const body = isRequest ? { ...REQUEST, text: sent } : { kind, text: sent };
      answers.push({ name, expected, response: await api.write(khanh, 'c-khanh', body) });
    }
    const readBack = await api.read(khanh, 'c-khanh');

    for (const answer of answers) {
      assert.deepEqual(observeNewest(c2a, answer.response, seeded), expectedNewest(answer.expected), answer.name);
    }
    assert.deepEqual(observeConversation(c2a, readBack, seeded), success(200, expected), 'the whole conversation');
    assertRefusals(refused);
  });
});

test('E05 accepts every shoot type, real date, opening time and choice of extras of the contract', LIMIT, async () => {
  await withFreshApp(c2a, async (api) => {
    const seeded = CONVERSATIONS.khanh;
    const allExtras = CATALOG.extras.map(({ id, name }) => ({ id, name }));
    // [name, changed fields of the request, changed fields of the answer]
    const cases = [
      ...CATALOG.services
        .flatMap(({ packages }) => packages)
        .map(({ shootType }) => [shootType, { shootType }, { shootType }]),
      ['the opening time', { time: '08:00' }, { time: '08:00' }],
      ['the last start before closing', { time: '19:30' }, { time: '19:30' }],
      // Whether the studio is free is not a question for a request.
      ['a time in the daily break', { time: '12:30' }, { time: '12:30' }],
      ['a leap day', { date: '2028-02-29' }, { date: '2028-02-29' }],
      ['a past date', { date: '2020-02-29' }, { date: '2020-02-29' }],
      ['the year 96', { date: '0096-10-24' }, { date: '0096-10-24' }],
      ['extras left out', { extraIds: undefined }, { extras: [] }],
      ['extras null', { extraIds: null }, { extras: [] }],
      ['no extras', { extraIds: [] }, { extras: [] }],
      ['all three extras', { extraIds: ['ex-makeup', 'ex-gown', 'ex-ao-dai'] }, { extras: allExtras }],
    ];
    const answers = [];
    let expected = seeded;
    for (const [name, sent, answered] of cases) {
      expected = afterMessage(expected, 'Chưa trả lời', 'request', khanh, REQUEST.text, { ...REQUESTED, ...answered });
      answers.push({ name, expected, response: await api.write(khanh, 'c-khanh', { ...REQUEST, ...sent }) });
    }
    const readBack = await api.read(khanh, 'c-khanh');

    for (const answer of answers) {
      assert.deepEqual(observeNewest(c2a, answer.response, seeded), expectedNewest(answer.expected), answer.name);
    }
    assert.deepEqual(observeConversation(c2a, readBack, seeded), success(200, expected), 'the whole conversation');
  });
});

test('E05 names every invalid field of a booking request at once', LIMIT, async () => {
  const {
    textTooLong,
    shootTypeMissing,
    shootTypeUnknown,
    date,
    timeFormat,
    timeClosed,
    extraUnknown,
    extraTooMany,
    extraTwice,
  } = FIELD_MESSAGES;
  await withFreshApp(
    c2a,
    async (api) => {
      const one = (field, message, values) => values.map((value) => [{ [field]: value }, { [field]: message }]);
      const cases = [
        ...one('shootType', shootTypeMissing, [undefined, null, '', '   ']),
        ...one('shootType', shootTypeUnknown, ['Chụp ngoài trời', 'pk-graduation-premium', 42, ['Tốt nghiệp cá nhân']]),
        ...one('date', date, [
          undefined,
          null,
          '',
          20261024,
          '24/10/2026',
          '2026-10-4',
          '2026-02-29',
          '2026-04-31',
          '2026-13-01',
          '2026-00-10',
          '0000-01-01',
          '2026-10-24T09:00:00+07:00',
        ]),
        ...one('time', timeFormat, [undefined, null, '', 9, '9:00', '09:15', '09:00:00', '24:00', '9 giờ']),
        ...one('time', timeClosed, ['00:00', '07:30', '20:00', '23:30']),
        ...one('extraIds', extraUnknown, [
          ['ex-khong-co'],
          ['ex-makeup', 'ex-khong-co'],
          'ex-makeup',
          42,
          { 0: 'ex-makeup' },
          [42],
          [null],
        ]),
        ...one('extraIds', extraTwice, [
          ['ex-makeup', 'ex-makeup'],
          ['ex-gown', 'ex-makeup', 'ex-gown'],
        ]),
        ...one('extraIds', extraTooMany, [['ex-makeup', 'ex-gown', 'ex-ao-dai', 'ex-c2a']]),
        // The example of the contract.
        [
          { text: '', shootType: 'Chụp ngoài trời', date: '24/10/2026', extraIds: ['ex-khong-co'] },
          { shootType: shootTypeUnknown, date, extraIds: extraUnknown },
        ],
        [
          { text: undefined, shootType: undefined, date: undefined, time: undefined, extraIds: undefined },
          { shootType: shootTypeMissing, date, time: timeFormat },
        ],
        [
          {
            text: 'x'.repeat(1001),
            shootType: null,
            date: '2026-02-30',
            time: '20:00',
            extraIds: ['ex-gown', 'ex-gown'],
          },
          { text: textTooLong, shootType: shootTypeMissing, date, time: timeClosed, extraIds: extraTwice },
        ],
      ];
      const refused = await collectRefusals(
        cases.map(([changes, fields]) => [
          JSON.stringify(changes, (key, value) => (value === undefined ? 'left out' : value)).slice(0, 120),
          invalid(fields),
          () => api.write(khanh, 'c-khanh', { ...REQUEST, ...changes }),
        ]),
      );
      const control = await api.write(khanh, 'c-khanh', REQUEST);

      assert.deepEqual(
        observeConversation(c2a, control, CONVERSATIONS.khanh),
        success(201, afterMessage(CONVERSATIONS.khanh, 'Chưa trả lời', 'request', khanh, REQUEST.text, REQUESTED)),
        'the valid request, with the number after the seeded message',
      );
      assertRefusals(refused);
    },
    async (pool) => {
      // With a fourth extra, four different known ones break only the limit of three.
      await pool.query(
        'INSERT INTO gradstudio.extras (id, name, price, description, position) VALUES ($1, $2, $3, $4, $5)',
        ['ex-c2a', 'Dịch vụ C2a', 1000, 'Chỉ dùng trong kiểm thử.', 900],
      );
    },
  );
});

test('E05 compares the time of a request with the opening hours of the settings', LIMIT, async () => {
  await withFreshApp(
    c2a,
    async (api) => {
      const closed = invalid({ time: 'Giờ mong muốn phải trong giờ mở cửa 09:00–18:00.' });
      const refused = await collectRefusals(
        ['08:30', '18:00'].map((time) => [time, closed, () => api.write(khanh, 'c-khanh', { ...REQUEST, time })]),
      );
      const first = await api.write(khanh, 'c-khanh', { ...REQUEST, time: '09:00' });
      const last = await api.write(khanh, 'c-khanh', { ...REQUEST, time: '17:30' });

      const afterFirst = afterMessage(CONVERSATIONS.khanh, 'Chưa trả lời', 'request', khanh, REQUEST.text, REQUESTED);
      const afterLast = afterMessage(afterFirst, 'Chưa trả lời', 'request', khanh, REQUEST.text, {
        ...REQUESTED,
        time: '17:30',
      });
      assert.deepEqual(
        observeConversation(c2a, first, CONVERSATIONS.khanh),
        success(201, afterFirst),
        'at the opening time',
      );
      assert.deepEqual(
        observeConversation(c2a, last, CONVERSATIONS.khanh),
        success(201, afterLast),
        'before the closing time',
      );
      assertRefusals(refused);
    },
    (pool) => pool.query('UPDATE gradstudio.settings SET open_time = $1, close_time = $2', ['09:00', '18:00']),
  );
});
