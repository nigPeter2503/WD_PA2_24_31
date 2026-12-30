import { setTimeout as delay } from 'node:timers/promises';
import { createApp } from '../../src/app.js';
import { withTransaction } from '../../src/db.js';
import { claimsFor, signToken } from './c1-fixtures.js';
import { changedTables, readState, success, USERS } from './c2a-fixtures.js';
import {
  afterMessage,
  makeup,
  observe as observeAnswerOfC3,
  readStoredProposals,
  resetData,
  ROOM_B,
  shoot,
  TUAN,
} from './c3-fixtures.js';
import { withHttpServer } from './http.js';

// Setup, expected answers and safe observations for test/c2b-answers.test.js.
//
// Every scenario seeds the database that DATABASE_URL names, which puts its
// starting data back. Point the tests at a disposable database only.
//
// The expected answers are written down here from docs/api/03-conversations.md,
// 05-bookings.md and sections 3 and 5 of README.md. They never come from the
// seed module, from the database or from an answer of the server.

const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const TOKEN_LIFETIME_SECONDS = 600;
const BARRIER_TIMEOUT_MS = 5_000;
const BARRIER_POLL_MS = 10;

// --- Expected errors ---------------------------------------------------------

export const FIELD_MESSAGES = {
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
  answer: 'Vui lòng chọn đồng ý hoặc từ chối.',
  textTooLong: 'Tin nhắn tối đa 1000 ký tự.',
  wrongType: 'Giá trị không đúng kiểu dữ liệu.',
};

export const ALREADY_ANSWERED = success(409, {
  error: { code: 'INVALID_STATE', message: 'Đề xuất này đã được trả lời.' },
});

export function proposalNotFound(id) {
  return success(404, { error: { code: 'NOT_FOUND', message: `Không tìm thấy đề xuất ${id}.` } });
}

// --- The chat before an answer -----------------------------------------------

// The booking request, the reply and the proposal of docs/api/03-conversations.md.
export const WISH = {
  kind: 'request',
  text: 'Mình muốn chụp tốt nghiệp cá nhân, có makeup ạ.',
  shootType: 'Tốt nghiệp cá nhân',
  date: '2026-10-24',
  time: '09:00',
  extraIds: ['ex-makeup'],
};
export const WISHED = {
  shootType: 'Tốt nghiệp cá nhân',
  date: '2026-10-24',
  time: '09:00',
  extras: [{ id: 'ex-makeup', name: 'Trang điểm (makeup)' }],
};
export const REPLY = { kind: 'text', text: 'Để mình kiểm tra lịch cho bạn nhé' };

const PREMIUM = {
  date: '2026-10-24',
  packageId: 'pk-graduation-premium',
  makeupArtistId: 'u-mai',
  photographerId: 'u-tuan',
  roomId: 'room-b',
};
export const EVENING = {
  ...PREMIUM,
  time: '18:00',
  text:
    'Chào Khánh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 17:00–18:00 ' +
    'với Mai, sau đó chụp 18:00–20:00 với Tuấn tại Phòng B.',
};
export const EVENING_PLAN = [makeup('17:00', '18:00'), shoot('18:00', '20:00', TUAN, ROOM_B)];

// The proposal to Linh of docs/api/05-bookings.md.
export const AFTERNOON = {
  ...PREMIUM,
  time: '14:00',
  text:
    'Chào Linh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 13:00–14:00 ' +
    'với Mai, sau đó chụp 14:00–16:00 với Tuấn tại Phòng B.',
};
export const AFTERNOON_PLAN = [makeup('13:00', '14:00'), shoot('14:00', '16:00', TUAN, ROOM_B)];

// An hour without make-up on a day without work, proposed without a text.
export const PORTRAIT = {
  date: '2026-10-26',
  time: '15:00',
  packageId: 'pk-portrait-cv-basic',
  photographerId: 'u-tuan',
  roomId: 'room-b',
};
export const PORTRAIT_PLAN = [shoot('15:00', '16:00', TUAN, ROOM_B)];

const PACKAGE_NAMES = {
  'pk-graduation-premium': 'Gói Tốt nghiệp Premium',
  'pk-portrait-cv-basic': 'Gói Chân dung/CV Cơ bản',
};

// --- Expected conversations --------------------------------------------------

// The proposals of an expected conversation, oldest first, each one once.
function proposalsOf({ messages }) {
  return messages.filter(({ kind }) => kind === 'proposal').map(({ proposal }) => proposal);
}

// The conversation after one more proposal of Thảo, which has the next number.
export function afterProposal(before, { date, packageId, text = null }, milestones) {
  const proposal = {
    id: `${before.id}-p${proposalsOf(before).length + 1}`,
    status: 'Chờ trả lời',
    date,
    packageId,
    packageName: PACKAGE_NAMES[packageId],
    milestones,
  };
  return afterMessage(before, 'Đang tư vấn', { kind: 'proposal', sender: USERS.thao, text, proposal });
}

// The conversation after its customer answered. Every message that carries the
// proposal shows the new status, and nothing else of the older messages changes.
export function afterAnswer(before, customer, proposalId, answer, text = null) {
  const isAgreed = answer === 'agree';
  const messages = before.messages.map((message) =>
    message.proposal?.id === proposalId
      ? { ...message, proposal: { ...message.proposal, status: isAgreed ? 'Đã đồng ý' : 'Đã từ chối' } }
      : message,
  );
  const { proposal } = messages.find((message) => message.proposal?.id === proposalId);
  return afterMessage(
    { ...before, agreedProposalId: isAgreed ? proposalId : before.agreedProposalId, messages },
    isAgreed ? 'Đã chốt lịch' : 'Đang tư vấn',
    { kind: 'answer', sender: customer, text, proposal },
  );
}

// The tables an answer writes to. Declining leaves the status of a chat in
// Đang tư vấn as it is.
export function tablesOfAnswer(answer) {
  return answer === 'agree' ? ['conversations', 'messages', 'proposals'] : ['messages', 'proposals'];
}

// --- Setup -------------------------------------------------------------------

// Report only a validated error code.
function safeError(step, error) {
  const code = /^[A-Z0-9_]{3,40}$/.test(error?.code) ? error.code : 'unknown';
  return new Error(`${step} failed: code ${code}`);
}

async function guarded(step, work) {
  try {
    return await work();
  } catch (error) {
    throw safeError(step, error);
  }
}

// Serves the real app on a fresh seed, so that no scenario needs another one.
export async function withFreshApp(c2b, callback) {
  await resetData(c2b);
  const app = createApp({ config: c2b.config, pool: c2b.pool });
  return withHttpServer(app, (client) => callback(createApi(c2b, client)));
}

// --- Requests ----------------------------------------------------------------

function bearerOf(c2b, user) {
  const claims = claimsFor(user);
  return `Bearer ${signToken({ ...claims, exp: claims.iat + TOKEN_LIFETIME_SECONDS }, c2b.config.jwtSecret)}`;
}

// The caller is a seeded user, a whole Authorization header, or undefined for a
// visitor. An id goes into the path as it is, so it must be encoded already. A
// string is sent as the body as it is, also when it is not JSON.
function createApi(c2b, client) {
  const send = (request, caller, body) => {
    const authorization = typeof caller === 'object' ? bearerOf(c2b, caller) : caller;
    if (authorization !== undefined) {
      request.set('Authorization', authorization);
    }
    if (body !== undefined) {
      request.set('Content-Type', 'application/json').send(typeof body === 'string' ? body : JSON.stringify(body));
    }
    return guarded('The HTTP request', async () => request.timeout(REQUEST_TIMEOUT));
  };
  return {
    answer: (caller, id, body, search = '') => send(client.post(`/api/proposals/${id}/answer${search}`), caller, body),
    propose: (caller, id, body) => send(client.post(`/api/conversations/${id}/proposals`), caller, body),
    write: (caller, id, body) => send(client.post(`/api/conversations/${id}/messages`), caller, body),
    read: (caller, id) => send(client.get(`/api/conversations/${id}`), caller),
    list: (caller) => send(client.get('/api/conversations'), caller),
    resources: (caller, date) => send(client.get(`/api/resources?date=${date}`), caller),
    check: (caller, body) => send(client.post('/api/schedule/check'), caller, body),
  };
}

// --- Two answers at once -------------------------------------------------------

async function countWaitingSessions(pool) {
  const {
    rows: [{ count }],
  } = await pool.query(
    `SELECT count(*)::int AS count FROM pg_stat_activity
      WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0`,
  );
  return count;
}

// Holds the rows of the chat and its proposal while sendAll() starts the
// requests, so that none of them can finish its write before the others began.
// Lets go when all of them wait, when one is answered already, or after the time
// limit. It returns the responses in the order sent and how many requests it saw
// waiting. That number is only reported: how the server waits is its own choice.
export async function answerAtOnce(c2b, conversationId, proposalId, sendAll) {
  let outcomes;
  const waiting = await guarded('Holding the rows', () =>
    withTransaction(c2b.pool, async (client) => {
      await client.query("SET LOCAL lock_timeout = '5s'");
      await client.query('SELECT 1 FROM gradstudio.conversations WHERE id = $1 FOR UPDATE', [conversationId]);
      await client.query('SELECT 1 FROM gradstudio.proposals WHERE id = $1 FOR UPDATE', [proposalId]);

      const requests = sendAll();
      // Takes every error at once, so that none is left without a handler.
      outcomes = Promise.allSettled(requests);
      let isAnswered = false;
      Promise.race(requests)
        .catch(() => {})
        .finally(() => {
          isAnswered = true;
        });

      const giveUpAt = Date.now() + BARRIER_TIMEOUT_MS;
      let seen = 0;
      while (!isAnswered && seen < requests.length && Date.now() < giveUpAt) {
        await delay(BARRIER_POLL_MS);
        seen = Math.max(seen, await countWaitingSessions(c2b.pool));
      }
      return seen;
    }),
  );
  const responses = (await outcomes).map(({ value, reason }) => {
    if (reason) {
      throw reason;
    }
    return value;
  });
  return { responses, waiting };
}

// --- Observations ------------------------------------------------------------

// The observation of C3 does not know the field "answer" and hides its message.
// Only the message of the contract is shown for it.
export function observe(c2b, response) {
  const observed = observeAnswerOfC3(c2b, response);
  const message = response.body?.error?.fields?.answer;
  if (message !== undefined) {
    observed.body.error.fields.answer = message === FIELD_MESSAGES.answer ? message : '<another message>';
  }
  return observed;
}

// Sends refused requests and compares every table before and after each one.
// Each case is [name, expected answer, function that sends the request].
export async function collectRefusals(c2b, cases) {
  const refusals = [];
  let before = await readState(c2b);
  for (const [name, expected, sendRequest] of cases) {
    const actual = observe(c2b, await sendRequest());
    const after = await readState(c2b);
    refusals.push({ name, expected, actual, changed: changedTables(before, after) });
    before = after;
  }
  return refusals;
}

// --- Stored data -------------------------------------------------------------

// The rows of a chat: its status, the place and author of every message, and its
// proposals with their milestones and the messages that carry them.
export async function readStoredChat(c2b, conversationId) {
  const { status, messages } = await guarded('Reading the chat', async () => {
    const {
      rows: [chat],
    } = await c2b.pool.query(
      `SELECT c.status,
              (SELECT json_agg(json_build_object('id', m.id, 'number', m.number, 'kind', m.kind,
                                                 'senderId', m.sender_id, 'proposalId', m.proposal_id) ORDER BY m.number)
                 FROM gradstudio.messages m WHERE m.conversation_id = c.id) AS messages
         FROM gradstudio.conversations c WHERE c.id = $1`,
      [conversationId],
    );
    return chat;
  });
  return { status, messages, proposals: await readStoredProposals(c2b, conversationId) };
}

// The rows behind an expected conversation.
export function storedChat(expected) {
  const messages = expected.messages.map((message, index) => ({ ...message, number: index + 1 }));
  return {
    status: expected.status,
    messages: messages.map(({ id, number, kind, senderId, proposal }) => ({
      id,
      number,
      kind,
      senderId,
      proposalId: proposal?.id ?? null,
    })),
    proposals: proposalsOf(expected).map(({ id, status, date, packageId, milestones }, index) => ({
      id,
      number: index + 1,
      status,
      date,
      packageId,
      milestones: milestones.map((stored) => {
        const milestone = { ...stored };
        delete milestone.staffName;
        return milestone;
      }),
      messages: messages
        .filter(({ proposal }) => proposal?.id === id)
        .map(({ number, kind, senderId, text, sentAt, ...message }) => ({
          id: message.id,
          number,
          kind,
          senderId,
          text,
          sentAt,
        })),
    })),
  };
}
