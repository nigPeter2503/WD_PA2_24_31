import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import express from 'express';
import jwt from 'jsonwebtoken';
import { ApiError, invalidFields } from './errors.js';

// Sign-in, and the checks of the caller that every protected route uses.

const TOKEN_ALGORITHM = 'HS256';
const TOKEN_LIFETIME_SECONDS = 8 * 60 * 60;
const ROLES = ['customer', 'admin', 'staff', 'superadmin'];

const EMAIL_MAX = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;
export const PASSWORD_MAX = 64;

const deriveKey = promisify(scrypt);

// The settings of new password hashes. Each hash is stored with its own, so old
// accounts still sign in after a change here.
const NEW_HASH = { scrypt_n: 16_384, scrypt_r: 8, scrypt_p: 5 };
const SALT_BYTES = 16;
const HASH_BYTES = 64;

// Checked when an address has no password to compare with, so that the time of
// the answer does not tell which addresses exist. Same cost as a stored one.
const NO_CREDENTIALS = {
  ...NEW_HASH,
  salt: Buffer.alloc(SALT_BYTES),
  password_hash: Buffer.alloc(HASH_BYTES),
};

function unauthorized() {
  return new ApiError(401, 'UNAUTHORIZED', 'Bạn cần đăng nhập để tiếp tục.');
}

// --- Request bodies ----------------------------------------------------------

function invalidBody() {
  return invalidFields({ body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.' });
}

// Whatever type the caller declares, the body has to be JSON.
const parseJson = express.json({ type: () => true });

// Leaves a JSON object in req.body. Mount it after the checks of the caller,
// because 401 and 403 come before 400.
export function readJsonObject(req, res, next) {
  parseJson(req, res, (error) => {
    if (error) {
      // The parser marks what the caller caused with a 4xx status.
      next(error.status >= 400 && error.status < 500 ? invalidBody() : error);
      return;
    }
    req.body ??= {};
    next(typeof req.body === 'object' && !Array.isArray(req.body) ? undefined : invalidBody());
  });
}

export function isMissing(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

export function isText(value) {
  return typeof value === 'string' && !value.includes('\u0000');
}

// A string counts its characters in code points when it is spread.
export function countCharacters(text) {
  return [...text].length;
}

export function checkEmail(value) {
  if (isMissing(value)) {
    return 'Vui lòng nhập e-mail.';
  }
  if (!isText(value) || countCharacters(value.trim()) > EMAIL_MAX || !EMAIL_PATTERN.test(value.trim())) {
    return 'E-mail không hợp lệ.';
  }
  return undefined;
}

// Only spaces count as nothing entered. In any other password every space
// counts, also at the ends.
function checkPassword(value) {
  if (isMissing(value)) {
    return 'Vui lòng nhập mật khẩu.';
  }
  if (!isText(value)) {
    return 'Giá trị không đúng kiểu dữ liệu.';
  }
  if (countCharacters(value) > PASSWORD_MAX) {
    return 'Mật khẩu tối đa 64 ký tự.';
  }
  return undefined;
}

function readCredentials(body) {
  const fields = {};
  const emailError = checkEmail(body.email);
  const passwordError = checkPassword(body.password);
  if (emailError) {
    fields.email = emailError;
  }
  if (passwordError) {
    fields.password = passwordError;
  }
  if (emailError || passwordError) {
    throw invalidFields(fields);
  }
  return { email: body.email.trim(), password: body.password };
}

// --- Passwords ---------------------------------------------------------------

function deriveHash(password, salt, length, { scrypt_n: N, scrypt_r: r, scrypt_p: p }) {
  // What these settings need. Node's fixed limit would refuse higher ones.
  const maxmem = 128 * r * (N + p + 2);
  return deriveKey(password, salt, length, { N, r, p, maxmem });
}

// The columns of user_credentials for a new password, with a salt of its own.
export async function hashPassword(password) {
  const salt = randomBytes(SALT_BYTES);
  return { ...NEW_HASH, salt, password_hash: await deriveHash(password, salt, HASH_BYTES, NEW_HASH) };
}

async function matchesPassword(password, stored) {
  const { salt, password_hash: expected } = stored;
  const actual = await deriveHash(password, salt, expected.length, stored);
  return timingSafeEqual(actual, expected);
}

// --- Sign-in -----------------------------------------------------------------

// POST /api/auth/login
export function createSignIn({ jwtSecret, pool }) {
  return async (req, res) => {
    const { email, password } = readCredentials(req.body);
    const {
      rows: [account],
    } = await pool.query(
      `SELECT u.id, u.name, u.role, c.scrypt_n, c.scrypt_r, c.scrypt_p, c.salt, c.password_hash
         FROM gradstudio.users u JOIN gradstudio.user_credentials c ON c.user_id = u.id
        WHERE lower(u.email) = lower($1)`,
      [email],
    );
    const isMatch = await matchesPassword(password, account ?? NO_CREDENTIALS);
    if (!account || !isMatch) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'E-mail hoặc mật khẩu không đúng.');
    }

    const { id, name, role } = account;
    const token = jwt.sign({ role }, jwtSecret, {
      algorithm: TOKEN_ALGORITHM,
      subject: id,
      expiresIn: TOKEN_LIFETIME_SECONDS,
    });
    res.json({ token, user: { id, name, role } });
  };
}

// --- Checks of the caller ----------------------------------------------------

// Returns the claims of a token this server signed, or undefined. It works on
// the header alone, so every error in here is an error of the token.
function readClaims(authorization, jwtSecret) {
  const token = /^Bearer +(\S+)$/i.exec(authorization ?? '')?.[1];
  if (!token) {
    return undefined;
  }
  let claims;
  try {
    claims = jwt.verify(token, jwtSecret, { algorithms: [TOKEN_ALGORITHM] });
  } catch {
    return undefined;
  }
  const isComplete =
    typeof claims.sub === 'string' &&
    claims.sub !== '' &&
    ROLES.includes(claims.role) &&
    Number.isInteger(claims.iat) &&
    Number.isInteger(claims.exp);
  return isComplete ? claims : undefined;
}

// Sets req.user to the id and the role of the verified token, or answers 401.
// A database that fails is not a refused token: its error goes on as a 500.
export function createAuthenticate({ jwtSecret, pool }) {
  return async (req, res, next) => {
    const claims = readClaims(req.get('Authorization'), jwtSecret);
    if (!claims) {
      throw unauthorized();
    }
    const { rowCount } = await pool.query('SELECT 1 FROM gradstudio.users WHERE id = $1', [claims.sub]);
    if (rowCount === 0) {
      throw unauthorized();
    }
    req.user = { id: claims.sub, role: claims.role };
    next();
  };
}

// Mount it after the authentication.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'FORBIDDEN', 'Tài khoản của bạn không có quyền thực hiện thao tác này.');
    }
    next();
  };
}
