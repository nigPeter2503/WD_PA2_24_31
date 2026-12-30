import { execFile } from 'node:child_process';
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import { loadConfig } from '../../src/config.js';
import { createPool, withTransaction } from '../../src/db.js';
import { seed } from '../../src/seed.js';

// Setup and safe observations for test/c1-auth.test.js.
//
// The setup seeds the database that DATABASE_URL names, which puts its starting
// data back. Point the tests at a disposable database only.
//
// Assertions compare the observations made here, never a raw answer. A failure
// can therefore show a status or a text of the contract, but never a token, a
// password, a hash or a database address.

const APP_NOW = '2026-10-23T17:00:00+07:00';
const REQUEST_TIMEOUT = { response: 10_000, deadline: 15_000 };
const CHILD_TIMEOUT_MS = 20_000;

export const TOKEN_LIFETIME_SECONDS = 28_800;

export const MESSAGES = {
  VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
  INVALID_CREDENTIALS: 'E-mail hoặc mật khẩu không đúng.',
  UNAUTHORIZED: 'Bạn cần đăng nhập để tiếp tục.',
  FORBIDDEN: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
};

export const FIELD_MESSAGES = {
  emailMissing: 'Vui lòng nhập e-mail.',
  emailInvalid: 'E-mail không hợp lệ.',
  passwordMissing: 'Vui lòng nhập mật khẩu.',
  passwordTooLong: 'Mật khẩu tối đa 64 ký tự.',
  wrongType: 'Giá trị không đúng kiểu dữ liệu.',
  body: 'Nội dung gửi lên phải là một đối tượng JSON hợp lệ.',
};

// docs/api/10-admin.md, oldest first.
const SEEDED_ADMINS = [
  { id: 'u-thao', name: 'Thảo', email: 'thao@gradstudio.test' },
  { id: 'u-quynh', name: 'Quỳnh', email: 'quynh@gradstudio.test' },
];

// The younger Admin is inserted first and has no password, so neither the order
// of insertion nor the order of the ids gives the right list.
const PEOPLE = {
  youngerAdmin: {
    id: 'u-c1-admin-b',
    name: 'Quản trị C1 mới',
    email: 'c1-admin-b@c1.test',
    role: 'admin',
    order: 900_009,
  },
  customer: { id: 'u-c1-customer', name: 'Khách C1', email: 'c1-customer@c1.test', role: 'customer', order: 900_001 },
  staff: {
    id: 'u-c1-staff',
    name: 'Nhân viên C1',
    email: 'c1-staff@c1.test',
    role: 'staff',
    skill: 'makeup',
    order: 900_002,
  },
  admin: { id: 'u-c1-admin', name: 'Quản trị C1', email: 'c1-admin@c1.test', role: 'admin', order: 900_003 },
  superadmin: {
    id: 'u-c1-superadmin',
    name: 'Quản trị hệ thống C1',
    email: 'c1-superadmin@c1.test',
    role: 'superadmin',
    order: 900_004,
  },
};
const PEOPLE_IDS = Object.values(PEOPLE).map((person) => person.id);

const SCRYPT = { N: 16_384, r: 8, p: 5 };
const HASH_BYTES = 64;

// Everything an observation may repeat. Any other text is only counted as such.
const LISTED = new Set([
  'token',
  'user',
  'id',
  'name',
  'role',
  'email',
  'password',
  'body',
  'error',
  'code',
  'message',
  'fields',
  'HS256',
  'VALIDATION_ERROR',
  'INVALID_CREDENTIALS',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'SERVER_ERROR',
  'Không tìm thấy đường dẫn này.',
  'Hệ thống đang gặp sự cố, vui lòng thử lại sau.',
  ...Object.values(MESSAGES),
  ...Object.values(FIELD_MESSAGES),
  ...[...Object.values(PEOPLE), ...SEEDED_ADMINS].flatMap(({ id, name, email, role }) =>
    [id, name, email, role].filter(Boolean),
  ),
]);

function listed(value) {
  return LISTED.has(value) ? value : `<unlisted ${value === null ? 'null' : typeof value}>`;
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Only the messages of the project's own errors are known to be free of values.
function safeError(step, error) {
  const isOwn = ['ConfigError', 'SeedError', 'PreviewError'].includes(error?.name);
  const code = /^[A-Z0-9_]{3,40}$/.test(error?.code) ? error.code : 'unknown';
  return new Error(`${step} failed: ${isOwn ? error.message : `code ${code}`}`);
}

async function guarded(step, work) {
  try {
    return await work();
  } catch (error) {
    throw safeError(step, error);
  }
}

// --- Setup -----------------------------------------------------------------

function createPasswords() {
  const random = () => randomBytes(18).toString('base64url');
  return {
    // Spaces at the ends belong to the password.
    customer: `  ${random()} `,
    // Exactly 64 code points, but 65 UTF-16 units and more bytes.
    staff: `${randomBytes(31).toString('hex')}ă📷`,
    admin: random(),
    superadmin: random(),
  };
}

async function insertPeople(pool, passwords) {
  const hashes = {};
  for (const [key, password] of Object.entries(passwords)) {
    const salt = randomBytes(16);
    hashes[key] = { salt, hash: await promisify(scrypt)(password, salt, HASH_BYTES, SCRYPT) };
  }
  await withTransaction(pool, async (client) => {
    for (const [key, person] of Object.entries(PEOPLE)) {
      await client.query(
        'INSERT INTO gradstudio.users (id, name, email, role, skill, created_order) VALUES ($1, $2, $3, $4, $5, $6)',
        [person.id, person.name, person.email, person.role, person.skill ?? null, person.order],
      );
      if (hashes[key]) {
        await client.query(
          `INSERT INTO gradstudio.user_credentials (user_id, scrypt_n, scrypt_r, scrypt_p, salt, password_hash)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [person.id, SCRYPT.N, SCRYPT.r, SCRYPT.p, hashes[key].salt, hashes[key].hash],
        );
      }
    }
  });
  return Object.values(hashes)
    .flatMap(({ salt, hash }) => [salt, hash])
    .flatMap((bytes) => [bytes.toString('hex'), bytes.toString('base64'), bytes.toString('base64url')]);
}

async function removePeople(pool) {
  await withTransaction(pool, async (client) => {
    await client.query('DELETE FROM gradstudio.user_credentials WHERE user_id = ANY($1)', [PEOPLE_IDS]);
    await client.query('DELETE FROM gradstudio.users WHERE id = ANY($1)', [PEOPLE_IDS]);
  });
}

export async function setUpC1() {
  const settings = await guarded('Reading the settings', loadConfig);
  const config = {
    ...settings,
    jwtSecret: randomBytes(48).toString('base64url'),
    appNow: APP_NOW,
    // The private folder of the project when the setting is blank.
    uploadDir: settings.uploadDir ?? './uploads',
  };
  await guarded('Seeding', () => seed(config));

  const pool = createPool(config.databaseUrl);
  try {
    const passwords = createPasswords();
    const storedValues = await guarded('Adding the test accounts', () => insertPeople(pool, passwords));
    const accounts = Object.fromEntries(
      Object.entries(PEOPLE).map(([key, person]) => [key, { ...person, password: passwords[key] }]),
    );
    return {
      pool,
      config,
      accounts,
      wrongSecret: randomBytes(48).toString('base64url'),
      secrets: [config.jwtSecret, ...Object.values(passwords), ...storedValues],
      expectedAdmins: [...SEEDED_ADMINS, PEOPLE.admin, PEOPLE.youngerAdmin].map(({ id, name, email }) => ({
        id,
        name,
        email,
      })),
      async tearDown() {
        try {
          await guarded('Removing the test accounts', () => removePeople(pool));
        } finally {
          await pool.end();
        }
      },
    };
  } catch (error) {
    await pool.end();
    throw error;
  }
}

// One digest of every row of every table, so that any change shows.
export async function readDatabaseDigest(c1) {
  return guarded('Reading the database digest', async () => {
    const { rows } = await c1.pool.query(
      `SELECT encode(sha256(convert_to(schema_to_xml('gradstudio', true, false, '')::text, 'UTF8')), 'hex') AS digest`,
    );
    return rows[0].digest;
  });
}

// --- Requests --------------------------------------------------------------

// A supertest error can carry the raw answer, so only its code is passed on.
async function send(request) {
  const sentAt = Math.floor(Date.now() / 1000);
  const response = await guarded('The HTTP request', () => request.timeout(REQUEST_TIMEOUT));
  return { response, sentAt, receivedAt: Math.floor(Date.now() / 1000) };
}

export function signIn(client, body, headers = {}) {
  return send(client.post('/api/auth/login').set(headers).send(body));
}

// Sends the text as it is, also when it is not JSON.
export function signInWithText(client, text) {
  return send(client.post('/api/auth/login').set('Content-Type', 'application/json').send(text));
}

export function listAdmins(client, authorization, query = {}) {
  const request = client.get('/api/admins').query(query);
  return send(authorization === undefined ? request : request.set('Authorization', authorization));
}

export function credentials({ email, password }) {
  return { email, password };
}

// --- Tokens ----------------------------------------------------------------

export function claimsFor({ id, role }) {
  const iat = Math.floor(Date.now() / 1000);
  return { sub: id, role, iat, exp: iat + TOKEN_LIFETIME_SECONDS };
}

export function signToken(claims, secret, algorithm = 'HS256') {
  return jwt.sign(claims, secret, { algorithm });
}

function encodePart(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

// Other claims under the signature of the given token.
export function replaceClaims(token, claims) {
  const [header, , signature] = token.split('.');
  return [header, encodePart(claims), signature].join('.');
}

export function createUnsignedToken(claims) {
  return `${encodePart({ alg: 'none', typ: 'JWT' })}.${encodePart(claims)}.`;
}

// --- Observations ----------------------------------------------------------

function observeAnswer(c1, response) {
  return {
    status: response.status,
    isJson: /^application\/json\b/.test(response.headers['content-type'] ?? ''),
    showsSecret: c1.secrets.some((secret) => response.text?.includes(secret)),
  };
}

function observeToken(c1, token, { sentAt, receivedAt }) {
  if (typeof token !== 'string') {
    return 'no token';
  }
  let verified;
  try {
    verified = jwt.verify(token, c1.config.jwtSecret, { algorithms: ['HS256'], complete: true });
  } catch (error) {
    return `refused by an independent check (${error.name})`;
  }
  const { header, payload } = verified;
  return {
    alg: listed(header.alg),
    sub: listed(payload.sub),
    role: listed(payload.role),
    isIssuedDuringRequest: Number.isInteger(payload.iat) && payload.iat >= sentAt && payload.iat <= receivedAt,
    lifetimeSeconds: payload.exp - payload.iat,
    showsSecret: c1.secrets.some((secret) => JSON.stringify(payload).includes(secret)),
  };
}

export function observeSignIn(c1, answer) {
  const { body } = answer.response;
  const user = isObject(body?.user) ? body.user : null;
  return {
    ...observeAnswer(c1, answer.response),
    // In the order sent: the contract puts the token first.
    keys: isObject(body) ? Object.keys(body).map(listed) : 'not an object',
    userKeys: user ? Object.keys(user).map(listed).sort() : 'no user',
    user: user ? { id: listed(user.id), name: listed(user.name), role: listed(user.role) } : 'no user',
    token: observeToken(c1, body?.token, answer),
  };
}

export function expectedSignIn({ id, name, role }) {
  return {
    status: 200,
    isJson: true,
    showsSecret: false,
    keys: ['token', 'user'],
    userKeys: ['id', 'name', 'role'],
    user: { id, name, role },
    token: {
      alg: 'HS256',
      sub: id,
      role,
      isIssuedDuringRequest: true,
      lifetimeSeconds: TOKEN_LIFETIME_SECONDS,
      showsSecret: false,
    },
  };
}

export function observeRefusal(c1, { response }) {
  const { body } = response;
  const error = isObject(body?.error) ? body.error : null;
  return {
    ...observeAnswer(c1, response),
    keys: isObject(body) ? Object.keys(body).map(listed) : 'not an object',
    errorKeys: error ? Object.keys(error).map(listed).sort() : 'no error',
    code: listed(error?.code),
    message: listed(error?.message),
    fields: isObject(error?.fields)
      ? Object.fromEntries(Object.entries(error.fields).map(([name, text]) => [listed(name), listed(text)]))
      : 'no fields',
  };
}

export function expectedRefusal(status, code, fields) {
  return {
    status,
    isJson: true,
    showsSecret: false,
    keys: ['error'],
    errorKeys: fields ? ['code', 'fields', 'message'] : ['code', 'message'],
    code,
    message: MESSAGES[code],
    fields: fields ?? 'no fields',
  };
}

export function observeAdmins(c1, { response }) {
  const { body } = response;
  return {
    ...observeAnswer(c1, response),
    admins: Array.isArray(body)
      ? body.map((admin) =>
          isObject(admin)
            ? Object.fromEntries(Object.entries(admin).map(([key, value]) => [listed(key), listed(value)]))
            : 'not an object',
        )
      : 'not a list',
  };
}

export function expectedAdminList(c1) {
  return { status: 200, isJson: true, showsSecret: false, admins: c1.expectedAdmins };
}

export function observeAllowedOrigin({ response }, origin) {
  const allowed = response.headers['access-control-allow-origin'];
  if (allowed === undefined) {
    return 'no header';
  }
  if (allowed.includes('*')) {
    return 'wildcard';
  }
  return allowed.toLowerCase().includes(origin.toLowerCase()) ? "the caller's origin" : 'another origin';
}

// --- The app factory in its own process --------------------------------------

// Reads its settings from standard input and never listens. An error of the
// factory is not caught here: Node itself reports it and ends with a code.
const FACTORY_SCRIPT = `
let text = '';
for await (const chunk of process.stdin) text += chunk;
const { appUrl, dbUrl, config } = JSON.parse(text);
const { createApp } = await import(appUrl);
const { createPool } = await import(dbUrl);
const pool = createPool(config.databaseUrl);
console.log('settings ready');
createApp({ config, pool });
console.log('app built');
await pool.end();
`;

export async function buildAppInChild(c1, jwtSecret) {
  const input = JSON.stringify({
    appUrl: new URL('../../src/app.js', import.meta.url).href,
    dbUrl: new URL('../../src/db.js', import.meta.url).href,
    // JSON leaves out a key without a value.
    config: { ...c1.config, jwtSecret },
  });
  const { error, stdout, stderr } = await new Promise((resolve) => {
    const child = execFile(
      process.execPath,
      ['--input-type=module', '--eval', FACTORY_SCRIPT],
      { env: { NODE_ENV: 'test' }, timeout: CHILD_TIMEOUT_MS, killSignal: 'SIGKILL', windowsHide: true },
      (childError, out, err) => resolve({ error: childError, stdout: out, stderr: err }),
    );
    // A child that ended early closes its input. Its exit code tells the story.
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
  const databasePassword = new URL(c1.config.databaseUrl).password;
  const privateValues = [
    c1.config.databaseUrl,
    databasePassword,
    decodeURIComponent(databasePassword),
    ...c1.secrets,
  ].filter(Boolean);
  let exit = 'zero';
  if (error) {
    exit = Number.isInteger(error.code) ? 'nonzero' : 'stopped or not started';
  }
  return {
    isReady: stdout.includes('settings ready'),
    isBuilt: stdout.includes('app built'),
    exit,
    namesJwtSecret: stderr.includes('JWT_SECRET'),
    showsPrivateValue: privateValues.some((value) => `${stdout}${stderr}`.includes(value)),
  };
}
