import { findConversation, lockConversation } from './conversations.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { addMessage, checkNote, refuseInvalid, trimNote } from './messages.js';
import { readDay } from './resources.js';
import { checkPlan, readPlan } from './schedule.js';

// Proposing a time in a conversation. A proposal holds nothing: it makes no job,
// so its time stays free until a deposit succeeds.

function invalidState(message) {
  return new ApiError(409, 'INVALID_STATE', message);
}

// A finished conversation has an agreed proposal too, so it is checked first.
function requireOpen({ status, isAgreed, isWaiting }) {
  if (status === 'Hoàn thành') {
    throw invalidState('Cuộc trò chuyện đã hoàn thành.');
  }
  if (status === 'Đã chốt lịch' || isAgreed) {
    throw invalidState('Khách đã chốt lịch, hãy đổi giờ trên booking.');
  }
  if (isWaiting) {
    throw invalidState('Đang có đề xuất chờ khách trả lời.');
  }
}

function requireFree({ date, time }, reasons) {
  if (reasons.length > 0) {
    const day = date.split('-').reverse().join('/');
    throw new ApiError(409, 'SCHEDULE_CLASH', `Không thể đề xuất ${time} ngày ${day}: ${reasons.join(' ')}`);
  }
}

async function readProposalState(client, conversationId) {
  const {
    rows: [state],
  } = await client.query(
    `SELECT c.status,
            EXISTS (SELECT 1 FROM gradstudio.proposals p
                     WHERE p.conversation_id = c.id AND p.status = 'Đã đồng ý') AS "isAgreed",
            EXISTS (SELECT 1 FROM gradstudio.proposals p
                     WHERE p.conversation_id = c.id AND p.status = 'Chờ trả lời') AS "isWaiting",
            (SELECT coalesce(max(p.number), 0) + 1 FROM gradstudio.proposals p
              WHERE p.conversation_id = c.id) AS "nextNumber"
       FROM gradstudio.conversations c WHERE c.id = $1`,
    [conversationId],
  );
  return state;
}

// Returns the id of the new proposal.
async function storeProposal(client, { conversationId, number, plan, milestones }) {
  const id = `${conversationId}-p${number}`;
  await client.query(
    `INSERT INTO gradstudio.proposals (id, conversation_id, number, status, shoot_date, package_id)
     VALUES ($1, $2, $3, 'Chờ trả lời', $4, $5)`,
    [id, conversationId, number, plan.date, plan.packageId],
  );
  for (const { kind, from, to, staffId, roomId, place } of milestones) {
    await client.query(
      `INSERT INTO gradstudio.proposal_milestones (proposal_id, kind, starts_at, ends_at, staff_id, room_id, place)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, kind, from, to, staffId, roomId, place],
    );
  }
  return id;
}

// POST /api/conversations/:id/proposals. Mount it after the check of the
// conversation and the reading of the body, so that no lock waits for the caller.
//
// appNow is the story's time for new messages. Without it the real clock counts.
export function createProposeTime({ appNow, pool }) {
  return async (req, res) => {
    const { body, conversationId, user } = req;
    const { errors, plan } = await readPlan(pool, body);
    refuseInvalid({ ...errors, text: checkNote(body.text) });

    const conversation = await withTransaction(pool, async (client) => {
      // The settings row comes before any other lock. Sharing it lets other
      // proposals go on, while a change of the calendar waits for this decision.
      await client.query('SELECT id FROM gradstudio.settings WHERE id = 1 FOR SHARE');
      await lockConversation(client, conversationId, user);
      // Statements of their own after both locks: they have to see what the
      // holders before this one have written.
      const state = await readProposalState(client, conversationId);
      requireOpen(state);
      const { milestones, reasons } = checkPlan(plan, await readDay(client, plan.date));
      requireFree(plan, reasons);

      const proposalId = await storeProposal(client, {
        conversationId,
        number: state.nextNumber,
        plan,
        milestones,
      });
      await addMessage(client, {
        appNow,
        conversationId,
        user,
        message: { kind: 'proposal', text: trimNote(body.text), request: null, proposalId },
      });
      return findConversation(client, conversationId, user);
    });
    // The transaction is committed.
    res.status(201).json(conversation);
  };
}
