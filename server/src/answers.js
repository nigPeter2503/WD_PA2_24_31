import { isText } from './auth.js';
import { findConversation, lockConversation } from './conversations.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { addMessage, checkNote, refuseInvalid, trimNote } from './messages.js';

// Answering a proposed time. A waiting proposal takes exactly one answer, and
// only from the customer of its conversation. Agreeing holds nothing: the time
// stays free until a deposit succeeds, so it is not checked again here.

// Without a named parameter, for the same reason as the paths in conversations.js:
// a malformed escape must not fail before the checks for 401 and 403.
export const PROPOSAL_ANSWER_PATH = /^\/api\/proposals\/[^/]+\/answer\/?$/i;

// What each answer makes of the proposal and of its conversation.
const OUTCOMES = new Map([
  ['agree', { proposalStatus: 'Đã đồng ý', conversationStatus: 'Đã chốt lịch' }],
  ['decline', { proposalStatus: 'Đã từ chối', conversationStatus: 'Đang tư vấn' }],
]);

// An id that cannot be decoded names no proposal, so it stays as it was sent.
function readProposalId(req) {
  const segment = req.path.split('/')[3];
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function proposalNotFound(id) {
  return new ApiError(404, 'NOT_FOUND', `Không tìm thấy đề xuất ${id}.`);
}

// The conversation of the proposal, or undefined when the proposal does not
// exist or belongs to another customer. db is the pool or the client of a
// transaction.
async function findConversationId(db, proposalId, user) {
  // PostgreSQL refuses U+0000 in a parameter.
  if (!isText(proposalId)) {
    return undefined;
  }
  const {
    rows: [proposal],
  } = await db.query(
    `SELECT p.conversation_id AS "conversationId"
       FROM gradstudio.proposals p
       JOIN gradstudio.conversations c ON c.id = p.conversation_id
      WHERE p.id = $1 AND c.customer_id = $2`,
    [proposalId, user.id],
  );
  return proposal?.conversationId;
}

// Sets req.proposalId and req.conversationId, or answers 404. Mount it after the
// checks of the caller and before the body is read, because 404 comes before 400.
export function createRequireProposal({ pool }) {
  return async (req, res, next) => {
    const proposalId = readProposalId(req);
    const conversationId = await findConversationId(pool, proposalId, req.user);
    if (conversationId === undefined) {
      throw proposalNotFound(proposalId);
    }
    req.proposalId = proposalId;
    req.conversationId = conversationId;
    next();
  };
}

// Takes the lock that messages and proposals take too, and then checks again
// that the caller may see the proposal. That is a statement of its own: it has
// to see what the holder of the lock before this one has written.
async function lockProposal(client, { proposalId, conversationId, user }) {
  try {
    await lockConversation(client, conversationId, user);
  } catch (error) {
    // The caller asked for a proposal, so the 404 names that and not the chat.
    throw error instanceof ApiError ? proposalNotFound(proposalId) : error;
  }
  if ((await findConversationId(client, proposalId, user)) !== conversationId) {
    throw proposalNotFound(proposalId);
  }
}

// POST /api/proposals/:id/answer. Mount it after the check of the proposal and
// the reading of the body, so that no lock waits for the caller.
//
// appNow is the story's time for new messages. Without it the real clock counts.
export function createAnswerProposal({ appNow, pool }) {
  return async (req, res) => {
    const {
      body: { answer, text },
      conversationId,
      proposalId,
      user,
    } = req;
    refuseInvalid({
      answer: OUTCOMES.has(answer) ? undefined : 'Vui lòng chọn đồng ý hoặc từ chối.',
      text: checkNote(text),
    });
    const { proposalStatus, conversationStatus } = OUTCOMES.get(answer);

    const conversation = await withTransaction(pool, async (client) => {
      await lockProposal(client, { proposalId, conversationId, user });
      const { rowCount } = await client.query(
        `UPDATE gradstudio.proposals SET status = $3
          WHERE id = $1 AND conversation_id = $2 AND status = 'Chờ trả lời'`,
        [proposalId, conversationId, proposalStatus],
      );
      if (rowCount === 0) {
        throw new ApiError(409, 'INVALID_STATE', 'Đề xuất này đã được trả lời.');
      }
      await addMessage(client, {
        appNow,
        conversationId,
        user,
        message: { kind: 'answer', text: trimNote(text), request: null, proposalId },
      });
      // After addMessage, which marks the chat as if the customer had only written.
      await client.query('UPDATE gradstudio.conversations SET status = $2 WHERE id = $1', [
        conversationId,
        conversationStatus,
      ]);
      return findConversation(client, conversationId, user);
    });
    // The transaction is committed.
    res.json(conversation);
  };
}
