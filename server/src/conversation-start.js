import { findConversation } from './conversations.js';
import { withTransaction } from './db.js';
import { ApiError } from './errors.js';
import { addMessage, readRequest } from './messages.js';

// POST /api/conversations: a customer opens a conversation with a booking request.
// A conversation takes one agreement and one booking, so it ends with that booking,
// and the customer needs another one to book again.

// The first free id of c-linh, c-linh-2, c-linh-3 and so on.
async function findFreeId(client, customerId) {
  const base = `c-${customerId.replace(/^u-/, '')}`;
  const { rows } = await client.query('SELECT id FROM gradstudio.conversations WHERE starts_with(id, $1)', [base]);
  const taken = new Set(rows.map(({ id }) => id));
  let id = base;
  for (let suffix = 2; taken.has(id); suffix += 1) {
    id = `${base}-${suffix}`;
  }
  return id;
}

async function requireNoOpenConversation(client, customerId) {
  const { rowCount } = await client.query(
    `SELECT 1 FROM gradstudio.conversations c
      WHERE c.customer_id = $1 AND c.status <> 'Hoàn thành' AND NOT EXISTS (
        SELECT 1 FROM gradstudio.bookings b
         WHERE b.conversation_id = c.id AND b.status IN ('Đã hủy', 'Hoàn thành'))
      LIMIT 1`,
    [customerId],
  );
  if (rowCount > 0) {
    throw new ApiError(
      409,
      'ALREADY_EXISTS',
      'Bạn đang có cuộc trò chuyện chưa kết thúc với studio, hãy gửi yêu cầu trong cuộc trò chuyện đó.',
    );
  }
}

// Mount it after the reading of the body, so that no lock waits for the caller. The
// customer comes from the verified token only.
//
// appNow is the story's time for new messages. Without it the real clock counts.
export function createOpenConversation({ appNow, pool }) {
  return async (req, res) => {
    const { body, user } = req;
    const message = await readRequest(body, pool);

    const conversation = await withTransaction(pool, async (client) => {
      // One customer opens one conversation at a time. This lock lets messages that
      // only refer to the customer go on.
      await client.query('SELECT 1 FROM gradstudio.users WHERE id = $1 FOR NO KEY UPDATE', [user.id]);
      await requireNoOpenConversation(client, user.id);
      const id = await findFreeId(client, user.id);
      await client.query(
        "INSERT INTO gradstudio.conversations (id, customer_id, topic, status) VALUES ($1, $2, $3, 'Chưa trả lời')",
        [id, user.id, message.request.shootType],
      );
      await addMessage(client, { appNow, conversationId: id, user, message });
      return findConversation(client, id, user);
    });
    // The transaction is committed.
    res.status(201).json(conversation);
  };
}
