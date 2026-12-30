import { checkEmail, countCharacters, hashPassword, isMissing, isText, PASSWORD_MAX } from './auth.js';
import { withTransaction } from './db.js';
import { ApiError, invalidFields } from './errors.js';

// The Admin accounts, which only the Superadmin lists and creates.

const NAME_MAX = 100;
const PASSWORD_MIN = 8;

const WRONG_TYPE = 'Giá trị không đúng kiểu dữ liệu.';
const PASSWORD_LENGTH = 'Mật khẩu từ 8 đến 64 ký tự.';

// GET /api/admins: every Admin account, oldest first, also one that has no
// password yet.
export function createListAdmins({ pool }) {
  return async (req, res) => {
    const { rows } = await pool.query(
      `SELECT id, name, email FROM gradstudio.users WHERE role = 'admin' ORDER BY created_order`,
    );
    res.json(rows);
  };
}

// --- Checks of the fields ----------------------------------------------------

function checkName(value) {
  if (isMissing(value)) {
    return 'Vui lòng nhập họ tên.';
  }
  if (!isText(value)) {
    return WRONG_TYPE;
  }
  return countCharacters(value.trim()) > NAME_MAX ? 'Họ tên tối đa 100 ký tự.' : undefined;
}

// Only spaces count as nothing entered, however many there are. In any other
// password every space counts, also at the ends.
function checkNewPassword(value) {
  if (isMissing(value)) {
    return PASSWORD_LENGTH;
  }
  if (!isText(value)) {
    return WRONG_TYPE;
  }
  const length = countCharacters(value);
  return length < PASSWORD_MIN || length > PASSWORD_MAX ? PASSWORD_LENGTH : undefined;
}

// Returns only what will be used. The role is never read from the body.
function readNewAdmin({ name, email, password }) {
  const errors = { name: checkName(name), email: checkEmail(email), password: checkNewPassword(password) };
  if (Object.values(errors).some(Boolean)) {
    // JSON leaves out the fields without a message.
    throw invalidFields(errors);
  }
  return { name: name.trim(), email: email.trim(), password };
}

// --- Writing -----------------------------------------------------------------

// The first id that no user has: firstId, then firstId-2, firstId-3 and so on.
// One of the candidates is free, because there is one more than there are users
// whose id starts like this. PostgreSQL compares them, so an id counts as taken
// here exactly when the table would refuse it.
async function findFreeId(client, firstId) {
  const {
    rows: [{ id }],
  } = await client.query(
    `SELECT candidate.id
       FROM generate_series(1, (SELECT count(*) + 1 FROM gradstudio.users WHERE starts_with(id, $1::text))) AS n
      CROSS JOIN LATERAL (SELECT CASE n WHEN 1 THEN $1::text ELSE $1::text || '-' || n END AS id) AS candidate
      WHERE NOT EXISTS (SELECT 1 FROM gradstudio.users u WHERE u.id = candidate.id)
      ORDER BY n LIMIT 1`,
    [firstId],
  );
  return id;
}

// Two requests can choose the same id or bring the same address. The unique
// indexes decide: the later INSERT waits for the other transaction and then adds
// nothing. Each statement sees what was committed before it, so the one after
// the INSERT finds out which of the two was taken.
async function insertAdmin(client, { name, email }) {
  const firstId = `u-${email.slice(0, email.indexOf('@')).toLowerCase()}`;
  for (;;) {
    const id = await findFreeId(client, firstId);
    const {
      rows: [admin],
    } = await client.query(
      `INSERT INTO gradstudio.users (id, name, email, role) VALUES ($1, $2, $3, 'admin')
       ON CONFLICT DO NOTHING RETURNING id, name, email`,
      [id, name, email],
    );
    if (admin) {
      return admin;
    }
    const {
      rows: [taken],
    } = await client.query(
      `SELECT EXISTS (SELECT 1 FROM gradstudio.users WHERE lower(email) = lower($1)) AS email,
              EXISTS (SELECT 1 FROM gradstudio.users WHERE id = $2) AS id`,
      [email, id],
    );
    if (taken.email) {
      throw new ApiError(409, 'ALREADY_EXISTS', 'E-mail này đã được dùng cho một tài khoản khác.');
    }
    // Only a taken id is a reason to try the next one.
    if (!taken.id) {
      throw new Error('The account was refused for an unknown reason.');
    }
  }
}

// POST /api/admins
export function createCreateAdmin({ pool }) {
  return async (req, res) => {
    const { name, email, password } = readNewAdmin(req.body);
    // Slow on purpose, so it is done before the transaction holds anything.
    const credentials = await hashPassword(password);

    const admin = await withTransaction(pool, async (client) => {
      const added = await insertAdmin(client, { name, email });
      await client.query(
        `INSERT INTO gradstudio.user_credentials (user_id, scrypt_n, scrypt_r, scrypt_p, salt, password_hash)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          added.id,
          credentials.scrypt_n,
          credentials.scrypt_r,
          credentials.scrypt_p,
          credentials.salt,
          credentials.password_hash,
        ],
      );
      return added;
    });
    // The transaction is committed.
    res.status(201).json(admin);
  };
}
