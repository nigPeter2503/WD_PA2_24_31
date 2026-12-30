import { ApiError } from './errors.js';

// Reading conversations, and which of them a caller may see.
//
// Every query takes the caller's id and whether the caller is an Admin from the
// verified token, and holds the ownership check itself.
//
// The number of a message is its place in the conversation, also when several
// messages have the same moment. The newest message is the one with the highest
// number.

// Express decodes a named path parameter before it calls any handler, so a
// malformed escape would fail before the checks for 401 and 403. These paths
// have no parameter: readConversationId decodes the id after those checks.
export const CONVERSATION_PATH = /^\/api\/conversations\/[^/]+\/?$/i;
export const CONVERSATION_MESSAGES_PATH = /^\/api\/conversations\/[^/]+\/messages\/?$/i;
export const CONVERSATION_PROPOSALS_PATH = /^\/api\/conversations\/[^/]+\/proposals\/?$/i;

// An id that cannot be decoded names no conversation, so it stays as it was sent.
function readConversationId(req) {
  const segment = req.path.split('/')[3];
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function conversationNotFound(id) {
  return new ApiError(404, 'NOT_FOUND', `Không tìm thấy cuộc trò chuyện ${id}.`);
}

export function isAdmin(user) {
  return user.role === 'admin';
}

// PostgreSQL cannot store U+0000 and refuses it in a parameter.
function canBeStored(id) {
  return !id.includes('\u0000');
}

// The conversation with all its messages, or undefined when it does not exist or
// belongs to another customer. One statement, so that the summary and the
// messages fit each other. db is the pool or the client of a transaction.
export async function findConversation(db, id, user) {
  if (!canBeStored(id)) {
    return undefined;
  }
  const {
    rows: [conversation],
  } = await db.query(
    `SELECT c.id,
            c.customer_id AS "customerId",
            customer.name AS "customerName",
            c.topic,
            c.status,
            b.id AS "bookingId",
            agreed.id AS "agreedProposalId",
            newest.text AS "lastMessage",
            to_char(newest.sent_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"') AS "lastMessageAt",
            (SELECT coalesce(json_agg(json_build_object(
                      'id', m.id,
                      'kind', m.kind,
                      'senderId', sender.id,
                      'senderName', sender.name,
                      'senderRole', sender.role,
                      'text', m.text,
                      'sentAt', to_char(m.sent_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"'),
                      'request', CASE WHEN r.message_id IS NOT NULL THEN json_build_object(
                        'shootType', r.shoot_type,
                        'date', to_char(r.preferred_date, 'YYYY-MM-DD'),
                        'time', to_char(r.preferred_time, 'HH24:MI'),
                        'extras', (SELECT coalesce(json_agg(json_build_object('id', e.id, 'name', e.name)
                                            ORDER BY chosen.position), '[]'::json)
                                     FROM gradstudio.message_request_extras chosen
                                     JOIN gradstudio.extras e ON e.id = chosen.extra_id
                                    WHERE chosen.message_id = m.id)
                      ) END,
                      'proposal', CASE WHEN p.id IS NOT NULL THEN json_build_object(
                        'id', p.id,
                        'status', p.status,
                        'date', to_char(p.shoot_date, 'YYYY-MM-DD'),
                        'packageId', p.package_id,
                        'packageName', package.name,
                        'milestones', (SELECT coalesce(json_agg(json_build_object(
                                                'kind', step.kind,
                                                'from', to_char(step.starts_at, 'HH24:MI'),
                                                'to', to_char(step.ends_at, 'HH24:MI'),
                                                'staffId', step.staff_id,
                                                'staffName', staff.name,
                                                'roomId', step.room_id,
                                                'place', step.place
                                              ) ORDER BY step.starts_at, step.kind), '[]'::json)
                                         FROM gradstudio.proposal_milestones step
                                         JOIN gradstudio.users staff ON staff.id = step.staff_id
                                        WHERE step.proposal_id = p.id)
                      ) END
                    ) ORDER BY m.number), '[]'::json)
               FROM gradstudio.messages m
               JOIN gradstudio.users sender ON sender.id = m.sender_id
               LEFT JOIN gradstudio.message_requests r ON r.message_id = m.id
               LEFT JOIN gradstudio.proposals p ON p.id = m.proposal_id
               LEFT JOIN gradstudio.packages package ON package.id = p.package_id
              WHERE m.conversation_id = c.id) AS messages
       FROM gradstudio.conversations c
       JOIN gradstudio.users customer ON customer.id = c.customer_id
       LEFT JOIN gradstudio.bookings b ON b.conversation_id = c.id
       LEFT JOIN gradstudio.proposals agreed ON agreed.conversation_id = c.id AND agreed.status = 'Đã đồng ý'
       LEFT JOIN LATERAL (
         SELECT m.text, m.sent_at FROM gradstudio.messages m
          WHERE m.conversation_id = c.id ORDER BY m.number DESC LIMIT 1
       ) newest ON true
      WHERE c.id = $1 AND ($2::boolean OR c.customer_id = $3)`,
    [id, isAdmin(user), user.id],
  );
  return conversation;
}

// GET /api/conversations: all of them for an Admin, their own for a customer,
// newest message first. Conversations whose newest messages have the same moment
// are ordered by id, by the code of its characters.
export function createListConversations({ pool }) {
  return async (req, res) => {
    const { rows } = await pool.query(
      `SELECT c.id,
              c.customer_id AS "customerId",
              customer.name AS "customerName",
              c.topic,
              c.status,
              b.id AS "bookingId",
              agreed.id AS "agreedProposalId",
              newest.text AS "lastMessage",
              to_char(newest.sent_at AT TIME ZONE INTERVAL '7 hours', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"') AS "lastMessageAt"
         FROM gradstudio.conversations c
         JOIN gradstudio.users customer ON customer.id = c.customer_id
         LEFT JOIN gradstudio.bookings b ON b.conversation_id = c.id
         LEFT JOIN gradstudio.proposals agreed ON agreed.conversation_id = c.id AND agreed.status = 'Đã đồng ý'
         LEFT JOIN LATERAL (
           SELECT m.text, m.sent_at FROM gradstudio.messages m
            WHERE m.conversation_id = c.id ORDER BY m.number DESC LIMIT 1
         ) newest ON true
        WHERE $1::boolean OR c.customer_id = $2
        ORDER BY newest.sent_at DESC NULLS LAST, c.id COLLATE "C"`,
      [isAdmin(req.user), req.user.id],
    );
    res.json(rows);
  };
}

// GET /api/conversations/:id
export function createReadConversation({ pool }) {
  return async (req, res) => {
    const id = readConversationId(req);
    const conversation = await findConversation(pool, id, req.user);
    if (!conversation) {
      throw conversationNotFound(id);
    }
    res.json(conversation);
  };
}

// Sets req.conversationId, or answers 404. Mount it after the checks of the
// caller and before the body is read, because 404 comes before 400.
export function createRequireConversation({ pool }) {
  return async (req, res, next) => {
    const id = readConversationId(req);
    if (!canBeStored(id)) {
      throw conversationNotFound(id);
    }
    const { rowCount } = await pool.query(
      'SELECT 1 FROM gradstudio.conversations WHERE id = $1 AND ($2::boolean OR customer_id = $3)',
      [id, isAdmin(req.user), req.user.id],
    );
    if (rowCount === 0) {
      throw conversationNotFound(id);
    }
    req.conversationId = id;
    next();
  };
}

// Locks the conversation until the transaction ends, or answers 404. The lock
// lets one writer in at a time, so that each new message or proposal gets the
// next number. Whether the caller may write is checked again under the lock.
export async function lockConversation(client, id, user) {
  const { rowCount } = await client.query(
    `SELECT 1 FROM gradstudio.conversations
      WHERE id = $1 AND ($2::boolean OR customer_id = $3) FOR UPDATE`,
    [id, isAdmin(user), user.id],
  );
  if (rowCount === 0) {
    throw conversationNotFound(id);
  }
}
