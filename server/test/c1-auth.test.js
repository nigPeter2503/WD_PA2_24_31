import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import {
  buildAppInChild,
  claimsFor,
  createUnsignedToken,
  credentials,
  expectedAdminList,
  expectedRefusal,
  expectedSignIn,
  FIELD_MESSAGES,
  listAdmins,
  observeAdmins,
  observeAllowedOrigin,
  observeRefusal,
  observeSignIn,
  readDatabaseDigest,
  replaceClaims,
  setUpC1,
  signIn,
  signInWithText,
  signToken,
  TOKEN_LIFETIME_SECONDS,
} from './support/c1-fixtures.js';
import { withHttpServer } from './support/http.js';

// POST /api/auth/login (E01), GET /api/admins (E25) and the flaws S1 to S3 on
// sign-in. Every test of a refusal also holds a request that must succeed.

const LIMIT = { timeout: 60_000 };

let c1;

before(
  async () => {
    c1 = await setUpC1();
  },
  { timeout: 120_000 },
);

after(
  async () => {
    await c1?.tearDown();
  },
  { timeout: 30_000 },
);

function withApp(callback) {
  return withHttpServer(createApp({ config: c1.config, pool: c1.pool }), callback);
}

function bearerFor(account) {
  return `Bearer ${signToken(claimsFor(account), c1.config.jwtSecret)}`;
}

// --- E01 POST /api/auth/login ------------------------------------------------

test('E01 every role signs in and gets its profile and an eight-hour HS256 token', LIMIT, async () => {
  await withApp(async (client) => {
    const { customer, staff, admin, superadmin } = c1.accounts;
    let superadminToken;
    for (const account of [customer, staff, admin, superadmin]) {
      const answer = await signIn(client, credentials(account));
      assert.deepEqual(observeSignIn(c1, answer), expectedSignIn(account), `sign-in as ${account.role}`);
      superadminToken = answer.response.body.token;
    }

    const list = await listAdmins(client, `Bearer ${superadminToken}`);
    assert.deepEqual(observeAdmins(c1, list), expectedAdminList(c1), 'the superadmin uses the token of the sign-in');
  });
});

test(
  'E01 ignores the case and the outer spaces of the e-mail but keeps the spaces of the password',
  LIMIT,
  async () => {
    await withApp(async (client) => {
      const { customer } = c1.accounts;
      const typed = await signIn(client, { email: `  ${customer.email.toUpperCase()} `, password: customer.password });
      const trimmed = await signIn(client, { email: customer.email, password: customer.password.trim() });

      assert.deepEqual(observeSignIn(c1, typed), expectedSignIn(customer), 'e-mail in capitals between spaces');
      assert.deepEqual(
        observeRefusal(c1, trimmed),
        expectedRefusal(401, 'INVALID_CREDENTIALS'),
        'password without its spaces',
      );
    });
  },
);

test('E01 ignores a role sent with the sign-in', LIMIT, async () => {
  await withApp(async (client) => {
    const { customer } = c1.accounts;
    const answer = await signIn(client, { ...credentials(customer), role: 'superadmin' });
    assert.deepEqual(observeSignIn(c1, answer), expectedSignIn(customer));

    const list = await listAdmins(client, `Bearer ${answer.response.body.token}`);
    assert.deepEqual(
      observeRefusal(c1, list),
      expectedRefusal(403, 'FORBIDDEN'),
      'the token is still that of a customer',
    );
  });
});

test('E01 gives a wrong password and an unknown e-mail the same 401', LIMIT, async () => {
  await withApp(async (client) => {
    const { customer, admin, youngerAdmin } = c1.accounts;
    const digestBefore = await readDatabaseDigest(c1);
    const control = await signIn(client, credentials(customer));
    const refusals = {
      'wrong password': await signIn(client, { email: customer.email, password: admin.password }),
      'unknown e-mail': await signIn(client, { email: 'c1-nobody@c1.test', password: customer.password }),
      'person without a password': await signIn(client, { email: youngerAdmin.email, password: admin.password }),
    };
    const digestAfter = await readDatabaseDigest(c1);

    assert.deepEqual(observeSignIn(c1, control), expectedSignIn(customer), 'the right password');
    for (const [name, answer] of Object.entries(refusals)) {
      assert.deepEqual(observeRefusal(c1, answer), expectedRefusal(401, 'INVALID_CREDENTIALS'), name);
    }
    assert.ok(
      refusals['wrong password'].response.text === refusals['unknown e-mail'].response.text,
      'a wrong password and an unknown e-mail must get the same text',
    );
    assert.equal(digestAfter, digestBefore, 'a sign-in changes no data');
  });
});

test('E01 names every missing or invalid field in one 400', LIMIT, async () => {
  await withApp(async (client) => {
    const { customer, staff } = c1.accounts;
    const { email, password } = customer;
    const { emailMissing, emailInvalid, passwordMissing, passwordTooLong, wrongType } = FIELD_MESSAGES;
    // No part of the address is longer than an address allows, only the whole.
    const emailOfLength = (length) => {
      const start = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.`;
      return `${start}${'d'.repeat(length - start.length - '.test'.length)}.test`;
    };

    const cases = [
      ['no fields', {}, { email: emailMissing, password: passwordMissing }],
      ['no e-mail', { password }, { email: emailMissing }],
      ['null e-mail', { email: null, password }, { email: emailMissing }],
      ['empty e-mail', { email: '', password }, { email: emailMissing }],
      ['blank e-mail', { email: '   ', password }, { email: emailMissing }],
      ['number as e-mail', { email: 42, password }, { email: emailInvalid }],
      ['object as e-mail', { email: { $ne: null }, password }, { email: emailInvalid }],
      ['list as e-mail', { email: [email], password }, { email: emailInvalid }],
      ['e-mail with U+0000', { email: `c1\u0000${email}`, password }, { email: emailInvalid }],
      ['e-mail without @', { email: 'c1-customer.c1.test', password }, { email: emailInvalid }],
      ['e-mail without a name', { email: '@c1.test', password }, { email: emailInvalid }],
      ['e-mail without a domain', { email: 'c1-customer@', password }, { email: emailInvalid }],
      ['e-mail of 255 characters', { email: emailOfLength(255), password }, { email: emailInvalid }],
      ['no password', { email }, { password: passwordMissing }],
      ['null password', { email, password: null }, { password: passwordMissing }],
      ['empty password', { email, password: '' }, { password: passwordMissing }],
      ['number as password', { email, password: 42 }, { password: wrongType }],
      ['object as password', { email, password: { $ne: null } }, { password: wrongType }],
      ['list as password', { email, password: [password] }, { password: wrongType }],
      ['password with U+0000', { email, password: 'c1\u0000c1' }, { password: wrongType }],
      ['password of 65 characters', { email, password: 'x'.repeat(65) }, { password: passwordTooLong }],
      [
        'both invalid',
        { email: 'c1-customer.c1.test', password: '' },
        { email: emailInvalid, password: passwordMissing },
      ],
      ['both of a wrong type', { email: false, password: true }, { email: emailInvalid, password: wrongType }],
    ];
    const control = await signIn(client, credentials(customer));
    // The password of this account has exactly 64 characters.
    const longestPassword = await signIn(client, credentials(staff));
    const unknownLongest = await signIn(client, { email: ` ${emailOfLength(254)} `, password });
    const answers = [];
    for (const [name, body, fields] of cases) {
      answers.push({ name, fields, answer: await signIn(client, body) });
    }

    assert.deepEqual(observeSignIn(c1, control), expectedSignIn(customer), 'valid fields');
    assert.deepEqual(observeSignIn(c1, longestPassword), expectedSignIn(staff), 'password of 64 characters');
    assert.deepEqual(
      observeRefusal(c1, unknownLongest),
      expectedRefusal(401, 'INVALID_CREDENTIALS'),
      'e-mail of 254 characters between spaces is valid but unknown',
    );
    for (const { name, fields, answer } of answers) {
      assert.deepEqual(observeRefusal(c1, answer), expectedRefusal(400, 'VALIDATION_ERROR', fields), name);
    }
  });
});

test('E01 answers 400 to a body that is not a JSON object', LIMIT, async () => {
  await withApp(async (client) => {
    const { customer } = c1.accounts;
    const control = await signInWithText(client, JSON.stringify(credentials(customer)));
    const answers = {};
    for (const text of ['{"email": "c1-customer@c1.test"', 'c1', '[]', '"c1"', '42', 'true', 'null']) {
      answers[text] = await signInWithText(client, text);
    }
    const empty = await signInWithText(client, '');

    assert.deepEqual(observeSignIn(c1, control), expectedSignIn(customer), 'a JSON object');
    for (const [text, answer] of Object.entries(answers)) {
      assert.deepEqual(
        observeRefusal(c1, answer),
        expectedRefusal(400, 'VALIDATION_ERROR', { body: FIELD_MESSAGES.body }),
        `body ${text}`,
      );
    }
    assert.deepEqual(
      observeRefusal(c1, empty),
      expectedRefusal(400, 'VALIDATION_ERROR', {
        email: FIELD_MESSAGES.emailMissing,
        password: FIELD_MESSAGES.passwordMissing,
      }),
      'an empty body counts as {}',
    );
  });
});

// --- E25 GET /api/admins -------------------------------------------------------

// These tests sign their own tokens, so they do not need a working sign-in.

test('E25 lists every Admin account to a superadmin, oldest first', LIMIT, async () => {
  await withApp(async (client) => {
    const list = await listAdmins(client, bearerFor(c1.accounts.superadmin));
    assert.deepEqual(observeAdmins(c1, list), expectedAdminList(c1));
  });
});

test('E25 answers 403 to an admin, a staff member and a customer', LIMIT, async () => {
  await withApp(async (client) => {
    const { superadmin, admin, staff, customer } = c1.accounts;
    const digestBefore = await readDatabaseDigest(c1);
    // A role in the query is not part of the contract and must not count.
    const control = await listAdmins(client, bearerFor(superadmin), { role: 'customer' });
    const refusals = [];
    for (const account of [admin, staff, customer]) {
      refusals.push([account.role, await listAdmins(client, bearerFor(account))]);
      refusals.push([
        `${account.role} asking as superadmin`,
        await listAdmins(client, bearerFor(account), { role: 'superadmin' }),
      ]);
    }
    const digestAfter = await readDatabaseDigest(c1);

    assert.deepEqual(observeAdmins(c1, control), expectedAdminList(c1), 'the superadmin');
    for (const [name, answer] of refusals) {
      assert.deepEqual(observeRefusal(c1, answer), expectedRefusal(403, 'FORBIDDEN'), name);
    }
    assert.equal(digestAfter, digestBefore, 'a refusal changes no data');
  });
});

test('E25 answers 401 to a missing token and to every token the server must refuse', LIMIT, async () => {
  await withApp(async (client) => {
    const { superadmin, customer } = c1.accounts;
    const { jwtSecret } = c1.config;
    // Each token below differs from this valid one in the named way only.
    const claims = claimsFor(superadmin);
    const valid = signToken(claims, jwtSecret);
    const claimsWithoutUser = { ...claims };
    delete claimsWithoutUser.sub;
    const expiredAt = claims.iat - 60;
    const headers = {
      'no header': undefined,
      'no token after Bearer': 'Bearer',
      'token without Bearer': valid,
      'another scheme': `Basic ${valid}`,
      'not a JWT': 'Bearer c1-not-a-token',
      'token without its signature part': `Bearer ${valid.split('.').slice(0, 2).join('.')}`,
      expired: `Bearer ${signToken({ ...claims, iat: expiredAt - TOKEN_LIFETIME_SECONDS, exp: expiredAt }, jwtSecret)}`,
      'customer token edited to superadmin': `Bearer ${replaceClaims(signToken(claimsFor(customer), jwtSecret), claims)}`,
      'alg none': `Bearer ${createUnsignedToken(claims)}`,
      'another secret': `Bearer ${signToken(claims, c1.wrongSecret)}`,
      HS384: `Bearer ${signToken(claims, jwtSecret, 'HS384')}`,
      HS512: `Bearer ${signToken(claims, jwtSecret, 'HS512')}`,
      'unknown user': `Bearer ${signToken({ ...claims, sub: 'u-c1-nobody' }, jwtSecret)}`,
      'no user': `Bearer ${signToken(claimsWithoutUser, jwtSecret)}`,
    };
    const digestBefore = await readDatabaseDigest(c1);
    const control = await listAdmins(client, `Bearer ${valid}`);
    const refusals = [];
    for (const [name, header] of Object.entries(headers)) {
      refusals.push([name, await listAdmins(client, header)]);
    }
    const controlAfter = await listAdmins(client, `Bearer ${valid}`);
    const digestAfter = await readDatabaseDigest(c1);

    assert.deepEqual(observeAdmins(c1, control), expectedAdminList(c1), 'the valid token');
    for (const [name, answer] of refusals) {
      assert.deepEqual(observeRefusal(c1, answer), expectedRefusal(401, 'UNAUTHORIZED'), name);
    }
    assert.deepEqual(observeAdmins(c1, controlAfter), expectedAdminList(c1), 'the valid token after the refusals');
    assert.equal(digestAfter, digestBefore, 'a refusal changes no data');
  });
});

// --- S1 to S3 ------------------------------------------------------------------

test('S1 SQL in a sign-in field never signs in, breaks the server or changes data', LIMIT, async (t) => {
  await withApp(async (client) => {
    const { customer } = c1.accounts;
    const invalidEmail = expectedRefusal(400, 'VALIDATION_ERROR', { email: FIELD_MESSAGES.emailInvalid });
    const wrongCredentials = expectedRefusal(401, 'INVALID_CREDENTIALS');
    const inputs = ["' OR '1'='1", "'; DROP TABLE users; --"];
    const digestBefore = await readDatabaseDigest(c1);

    const control = await signIn(client, credentials(customer));
    const refusals = [];
    for (const input of inputs) {
      refusals.push([
        `e-mail ${input}`,
        invalidEmail,
        await signIn(client, { email: input, password: customer.password }),
      ]);
      refusals.push([
        `password ${input}`,
        wrongCredentials,
        await signIn(client, { email: customer.email, password: input }),
      ]);
    }
    // Shaped like an address, so it can pass validation and reach the query. In
    // a query built from strings it would find the customer and sign in.
    const address = await signIn(client, { email: `'or(email)='${customer.email}`, password: customer.password });
    const controlAfter = await signIn(client, credentials(customer));
    const digestAfter = await readDatabaseDigest(c1);
    t.diagnostic(
      `S1 statuses: control ${control.response.status}, inputs ${[...refusals.map(([, , answer]) => answer), address]
        .map((answer) => answer.response.status)
        .join(' ')}, control again ${controlAfter.response.status}`,
    );

    assert.deepEqual(observeSignIn(c1, control), expectedSignIn(customer), 'the valid sign-in');
    for (const [name, expected, answer] of refusals) {
      assert.deepEqual(observeRefusal(c1, answer), expected, name);
    }
    assert.deepEqual(
      observeRefusal(c1, address),
      address.response.status === 400 ? invalidEmail : wrongCredentials,
      'e-mail with SQL in the shape of an address',
    );
    assert.deepEqual(observeSignIn(c1, controlAfter), expectedSignIn(customer), 'the valid sign-in after the refusals');
    assert.equal(digestAfter, digestBefore, 'no input changes data');
  });
});

test('S2 sign-in uses the configured JWT_SECRET and the app refuses to be built without one', LIMIT, async () => {
  const { customer } = c1.accounts;
  const answer = await withApp((client) => signIn(client, credentials(customer)));
  const withKey = await buildAppInChild(c1, c1.config.jwtSecret);
  const withoutKey = await buildAppInChild(c1, undefined);

  assert.deepEqual(
    withKey,
    { isReady: true, isBuilt: true, exit: 'zero', namesJwtSecret: false, showsPrivateValue: false },
    'the same process with a key builds the app',
  );
  // Compared together, so that a failure shows both observations.
  assert.deepEqual(
    { signIn: observeSignIn(c1, answer), withoutKey },
    {
      signIn: expectedSignIn(customer),
      withoutKey: { isReady: true, isBuilt: false, exit: 'nonzero', namesJwtSecret: true, showsPrivateValue: false },
    },
  );
});

test('S3 a sign-in from another origin succeeds without allowing that origin', LIMIT, async (t) => {
  await withApp(async (client) => {
    const { customer } = c1.accounts;
    const origin = 'http://attacker.example';
    const answer = await signIn(client, credentials(customer), { Origin: origin });
    const allowed = observeAllowedOrigin(answer, origin);
    t.diagnostic(`S3 status ${answer.response.status}, Access-Control-Allow-Origin: ${allowed}`);

    assert.deepEqual(observeSignIn(c1, answer), expectedSignIn(customer), 'the sign-in itself');
    assert.ok(allowed === 'no header' || allowed === 'another origin', `Access-Control-Allow-Origin holds ${allowed}`);
  });
});
