import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { refusedHeaders, USERS } from './support/c2a-fixtures.js';
import {
  adminList,
  ALREADY_EXISTS,
  BOOKED_MILESTONES,
  collectRefusals,
  countStatuses,
  describeCredentials,
  emailOfLength,
  expectedSignIn,
  FIELD_MESSAGES,
  FORBIDDEN,
  invalid,
  INVALID_CREDENTIALS,
  makePassword,
  observe,
  observeRequest,
  observeSignIn,
  readBookedMilestones,
  readReminders,
  readSeededEmail,
  readStoredAccounts,
  readStoredSettings,
  REMINDERS,
  SEEDED_SETTINGS,
  setUpC8a,
  success,
  UNAUTHORIZED,
  watchTables,
  withApp,
  withFreshApp,
  withLowerCaseEmail,
} from './support/c8a-fixtures.js';

// POST /api/admins (E26), GET /api/settings (E27), PUT /api/settings (E28) and
// their part of the flaw S4.
//
// Every test starts from its own fresh seed. Every test of a refusal also holds
// a request with the same method and path that must succeed, and checks that one
// first. A server without the endpoint therefore fails there, with its 404.

const LIMIT = { timeout: 60_000 };
const { superadmin, thao, khanh, mai } = USERS;
const OTHER_ROLES = [thao, khanh, mai];
const NEW_SETTINGS = { openTime: '09:00', closeTime: '21:00', reminderHoursBefore: 48 };

let c8a;

before(
  async () => {
    c8a = await setUpC8a();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c8a?.tearDown();
  },
  { timeout: 30_000 },
);

function show(response) {
  return observe(c8a, response);
}

function phuong(password, changes = {}) {
  return { name: 'Phương', email: 'phuong@c8a.test', password, ...changes };
}

const PHUONG = { id: 'u-phuong', name: 'Phương', email: 'phuong@c8a.test' };

function assertRefusals(refusals) {
  for (const { name, expected, actual, changed } of refusals) {
    assert.deepEqual({ ...actual, changed }, { ...expected, changed: [] }, name);
  }
}

function describeChanges(changes) {
  return JSON.stringify(changes, (key, value) => (value === undefined ? 'left out' : value));
}

// Texts that are not a JSON object. The first one breaks off, and the second
// wraps a valid object in a list.
function brokenBodies(valid) {
  const text = JSON.stringify(valid);
  return {
    'an object that breaks off': text.slice(0, -1),
    'an object in a list': `[${text}]`,
    'plain text': 'GradStudio',
    'an empty list': '[]',
    'a string': '"GradStudio"',
    'a number': '42',
    'a boolean': 'true',
    null: 'null',
  };
}

// Every refused token and every other role, each with the valid body, with a body
// that is not JSON, and with values that claim to be the Superadmin.
function writeAccessCases(write, valid) {
  const notJson = '{"role": "superadmin"';
  const claim = { role: 'superadmin', userId: superadmin.id };
  return [
    ...Object.entries(refusedHeaders(c8a, superadmin)).flatMap(([name, header]) => [
      [`${name}, valid body`, UNAUTHORIZED, () => write(header, valid)],
      [`${name}, broken body`, UNAUTHORIZED, () => write(header, notJson)],
    ]),
    ...OTHER_ROLES.flatMap((user) => [
      [`${user.role}, valid body`, FORBIDDEN, () => write(user, valid)],
      [`${user.role}, claiming to be the Superadmin`, FORBIDDEN, () => write(user, { ...valid, ...claim }, claim)],
      [`${user.role}, empty object`, FORBIDDEN, () => write(user, {})],
      [`${user.role}, broken body`, FORBIDDEN, () => write(user, notJson)],
    ]),
  ];
}

// --- E26 POST /api/admins ------------------------------------------------------

test('E26 the Superadmin creates an Admin who signs in at once and is last in the list', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const password = makePassword(c8a);
    const { result: created, changed } = await watchTables(c8a, () =>
      api.createAdmin(superadmin, {
        ...phuong(password, { name: '  Phương ', email: ' phuong@c8a.test  ' }),
        id: 'u-c8a-chosen',
        role: 'superadmin',
        skill: 'makeup',
        createdOrder: 1,
        created_order: 1,
      }),
    );
    const signedIn = await api.signIn({ email: PHUONG.email, password });
    const list = await api.listAdmins(superadmin);
    const stored = await readStoredAccounts(c8a, ['u-phuong', 'u-c8a-chosen']);
    t.diagnostic(`E26 create ${created.status}, sign-in ${signedIn.status}, list ${list.status}`);

    assert.deepEqual(show(created), success(201, PHUONG), 'the new account has its id, name and e-mail only');
    assert.deepEqual(observeSignIn(c8a, signedIn), expectedSignIn(PHUONG), 'the new Admin signs in');
    assert.deepEqual(show(list), adminList(PHUONG), 'the Admin list');
    assert.deepEqual(stored, [{ ...PHUONG, role: 'admin', skill: null, credentialRows: 1 }], 'the stored account');
    assert.deepEqual(changed, ['user_credentials', 'users'], 'the tables that changed');
  });
});

test('E26 the new Admin manages neither accounts nor settings', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const password = makePassword(c8a);
    const another = { name: 'Lan', email: 'lan@c8a.test', password: makePassword(c8a) };
    const created = await api.createAdmin(superadmin, phuong(password));
    const signedIn = await api.signIn({ email: PHUONG.email, password });
    const bearer = `Bearer ${signedIn.body?.token}`;
    const refusals = await collectRefusals(c8a, [
      ['lists the Admins', FORBIDDEN, () => api.listAdmins(bearer)],
      ['creates an Admin', FORBIDDEN, () => api.createAdmin(bearer, another)],
      ['reads the settings', FORBIDDEN, () => api.readSettings(bearer)],
      ['changes the settings', FORBIDDEN, () => api.writeSettings(bearer, NEW_SETTINGS)],
    ]);
    const controls = {
      list: show(await api.listAdmins(superadmin)),
      create: show(await api.createAdmin(superadmin, another)),
      read: show(await api.readSettings(superadmin)),
      write: show(await api.writeSettings(superadmin, NEW_SETTINGS)),
    };
    t.diagnostic(
      `E26 create ${created.status}, new Admin ${countStatuses(refusals.map(({ actual }) => actual))}, Superadmin ${countStatuses(
        Object.values(controls),
      )}`,
    );

    assert.deepEqual(show(created), success(201, PHUONG), 'the new account');
    assert.deepEqual(
      controls,
      {
        list: adminList(PHUONG),
        create: success(201, { id: 'u-lan', name: 'Lan', email: 'lan@c8a.test' }),
        read: success(200, SEEDED_SETTINGS),
        write: success(200, NEW_SETTINGS),
      },
      'the Superadmin sends the same requests',
    );
    assert.deepEqual(observeSignIn(c8a, signedIn), expectedSignIn(PHUONG), 'the new Admin signs in');
    assertRefusals(refusals);
  });
});

test('E26 the id is the lower-case name of the address with the first free suffix', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const password = makePassword(c8a);
    const cases = [
      ['Phuong@c8a.test', 'u-phuong'],
      ['PHUONG@two.c8a.test', 'u-phuong-2'],
      ['phuonG@three.c8a.test', 'u-phuong-3'],
      // Takes -3 before anybody needs it, so the next ones have to find the gap.
      ['lan-3@c8a.test', 'u-lan-3'],
      ['Lan@c8a.test', 'u-lan'],
      ['LAN@two.c8a.test', 'u-lan-2'],
      ['lan@three.c8a.test', 'u-lan-4'],
      // The id of a customer of the seed is taken too.
      ['Linh@c8a.test', 'u-linh-2'],
    ].map(([email, id]) => ({ email, account: { id, name: `Quản trị ${id}`, email: email.toLowerCase() } }));
    const answers = [];
    for (const { email, account } of cases) {
      answers.push(show(await api.createAdmin(superadmin, { name: account.name, email, password })));
    }
    const list = show(await api.listAdmins(superadmin));
    t.diagnostic(`E26 create ${countStatuses(answers)}`);

    for (const [index, { email, account }] of cases.entries()) {
      assert.deepEqual(withLowerCaseEmail(answers[index]), success(201, account), email);
    }
    assert.deepEqual(
      Array.isArray(list.body) ? list.body.map(({ id }) => id) : list,
      ['u-thao', 'u-quynh', ...cases.map(({ account }) => account.id)],
      'the Admin list, oldest first',
    );
  });
});

test('E26 answers 409 to an address of any account, whatever its case and outer spaces', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const password = makePassword(c8a);
    const other = makePassword(c8a);
    const tooShort = makePassword(c8a, (random) => random(7));
    const { nameMissing, passwordLength } = FIELD_MESSAGES;
    const [customerEmail, staffEmail, adminEmail, superadminEmail] = await Promise.all(
      ['u-linh', 'u-mai', 'u-quynh', 'u-superadmin'].map((id) => readSeededEmail(c8a, id)),
    );
    const created = await api.createAdmin(superadmin, phuong(password));
    const refusals = await collectRefusals(c8a, [
      ...Object.entries({
        'the same address': PHUONG.email,
        'in capitals': PHUONG.email.toUpperCase(),
        'between spaces': `  ${PHUONG.email} `,
        'in capitals between spaces': ` ${PHUONG.email.toUpperCase()}  `,
        'of a customer, in capitals': customerEmail.toUpperCase(),
        'of a staff member, between spaces': ` ${staffEmail} `,
        'of an Admin who has no password': adminEmail,
        'of the Superadmin, in capitals': superadminEmail.toUpperCase(),
      }).map(([name, email]) => [name, ALREADY_EXISTS, () => api.createAdmin(superadmin, phuong(other, { email }))]),
      // 400 comes before 409, and does not tell that the address is taken.
      [
        'taken address and no name',
        invalid({ name: nameMissing }),
        () => api.createAdmin(superadmin, phuong(other, { name: ' ' })),
      ],
      [
        'taken address and a short password',
        invalid({ password: passwordLength }),
        () => api.createAdmin(superadmin, phuong(tooShort)),
      ],
    ]);
    const signedIn = await api.signIn({ email: PHUONG.email, password });
    const withRefusedPassword = await api.signIn({ email: PHUONG.email, password: other });
    const next = await api.createAdmin(superadmin, phuong(other, { email: 'phuong@two.c8a.test' }));
    t.diagnostic(
      `E26 create ${created.status}, taken ${countStatuses(refusals.map(({ actual }) => actual))}, next ${next.status}`,
    );

    assert.deepEqual(show(created), success(201, PHUONG), 'the first account with the address');
    assertRefusals(refusals);
    assert.deepEqual(observeSignIn(c8a, signedIn), expectedSignIn(PHUONG), 'the first password still works');
    assert.deepEqual(show(withRefusedPassword), INVALID_CREDENTIALS, 'a refused password does not work');
    assert.deepEqual(
      show(next),
      success(201, { id: 'u-phuong-2', name: 'Phương', email: 'phuong@two.c8a.test' }),
      'no refusal used up a suffix',
    );
  });
});

test('E26 salts the same password differently for two accounts and keeps its outer spaces', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const password = makePassword(c8a, (random) => `  ${random(20)} `);
    const lan = { id: 'u-lan', name: 'Lan', email: 'lan@c8a.test' };
    const accounts = [PHUONG, lan];
    const created = [];
    for (const { name, email } of accounts) {
      created.push(show(await api.createAdmin(superadmin, { name, email, password })));
    }
    const facts = await describeCredentials(
      c8a,
      accounts.map(({ id }) => id),
      password,
    );
    const trimmedFacts = await describeCredentials(
      c8a,
      accounts.map(({ id }) => id),
      password.trim(),
    );
    const exact = [];
    const trimmed = [];
    for (const { email } of accounts) {
      exact.push(observeSignIn(c8a, await api.signIn({ email, password })));
      trimmed.push(show(await api.signIn({ email, password: password.trim() })));
    }
    t.diagnostic(
      `E26 create ${countStatuses(created)}, exact password ${countStatuses(exact)}, trimmed ${countStatuses(trimmed)}`,
    );

    assert.deepEqual(
      created,
      accounts.map((account) => success(201, account)),
      'both accounts',
    );
    assert.deepEqual(
      facts,
      {
        rows: 2,
        distinctSalts: 2,
        distinctHashes: 2,
        hasLongSalts: true,
        hasLongHashes: true,
        holdsPassword: false,
      },
      'the stored credentials',
    );
    assert.equal(trimmedFacts.holdsPassword, false, 'the password is not stored without its spaces either');
    assert.deepEqual(exact, accounts.map(expectedSignIn), 'the password as it was sent');
    assert.deepEqual(trimmed, [INVALID_CREDENTIALS, INVALID_CREDENTIALS], 'the password without its outer spaces');
  });
});

test('E26 answers 400 to a body that is not a JSON object', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const valid = phuong(makePassword(c8a));
    const { body, nameMissing, emailMissing, passwordLength } = FIELD_MESSAGES;
    const refusals = await collectRefusals(c8a, [
      ...Object.entries(brokenBodies(valid)).map(([name, text]) => [
        name,
        invalid({ body }),
        () => api.createAdmin(superadmin, text),
      ]),
      [
        'an empty body counts as {}',
        invalid({ name: nameMissing, email: emailMissing, password: passwordLength }),
        () => api.createAdmin(superadmin, ''),
      ],
    ]);
    const control = await api.createAdmin(superadmin, JSON.stringify(valid));
    t.diagnostic(`E26 control ${control.status}, broken bodies ${countStatuses(refusals.map(({ actual }) => actual))}`);

    assert.deepEqual(show(control), success(201, PHUONG), 'a JSON object');
    assertRefusals(refusals);
  });
});

test('E26 names every missing or invalid field at once', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const password = makePassword(c8a);
    const withNul = makePassword(c8a, (random) => `${random(8)}\u0000${random(8)}`);
    const { nameMissing, nameTooLong, emailMissing, emailInvalid, passwordLength, wrongType } = FIELD_MESSAGES;
    const one = (field, message, values) =>
      Object.entries(values).map(([name, value]) => [`${field}: ${name}`, { [field]: value }, { [field]: message }]);
    const missing = { 'left out': undefined, null: null, empty: '', blank: '   ' };
    const cases = [
      ...one('name', nameMissing, missing),
      ...one('name', wrongType, {
        number: 42,
        boolean: true,
        list: ['Phương'],
        object: { text: 'Phương' },
        'U+0000': 'Ph\u0000ương',
      }),
      ...one('email', emailMissing, missing),
      ...one('email', emailInvalid, {
        number: 42,
        boolean: false,
        list: [PHUONG.email],
        object: { $ne: null },
        'U+0000': `c8a\u0000${PHUONG.email}`,
        'without @': 'phuong.c8a.test',
        'without a name': '@c8a.test',
        'without a domain': 'phuong@',
      }),
      // Only spaces count as nothing entered, however many there are (DEC-26).
      ...one('password', passwordLength, {
        ...missing,
        '12 spaces': ' '.repeat(12),
        'tabs and line breaks': '\t\n \r\t\n \r\t\n',
      }),
      ...one('password', wrongType, {
        number: 1_234_567_890,
        boolean: true,
        list: [password],
        object: { text: password },
        'U+0000': withNul,
      }),
      [
        'all left out',
        { name: undefined, email: undefined, password: undefined },
        { name: nameMissing, email: emailMissing, password: passwordLength },
      ],
      [
        'all of a wrong type',
        { name: 42, email: false, password: [password] },
        { name: wrongType, email: emailInvalid, password: wrongType },
      ],
      [
        'the example of the contract',
        { name: '', email: 'phuong.c8a.test', password: password.slice(0, 5) },
        { name: nameMissing, email: emailInvalid, password: passwordLength },
      ],
      [
        'three different reasons',
        { name: 'x'.repeat(101), email: null, password: ' '.repeat(12) },
        { name: nameTooLong, email: emailMissing, password: passwordLength },
      ],
    ];
    const refusals = await collectRefusals(
      c8a,
      cases.map(([name, changes, fields]) => [
        name,
        invalid(fields),
        () => api.createAdmin(superadmin, phuong(password, changes)),
      ]),
    );
    const control = await api.createAdmin(superadmin, phuong(password));
    t.diagnostic(
      `E26 control ${control.status}, invalid fields ${countStatuses(refusals.map(({ actual }) => actual))}`,
    );

    assert.deepEqual(show(control), success(201, PHUONG), 'valid fields');
    assertRefusals(refusals);
  });
});

test('E26 counts name and e-mail after trimming and the password as sent, in Unicode characters', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const password = makePassword(c8a);
    const { nameTooLong, emailInvalid, passwordLength } = FIELD_MESSAGES;
    // 100 characters, but 101 UTF-16 units.
    const longestName = `${'ă'.repeat(99)}📷`;
    const longestEmail = emailOfLength(254);
    const accepted = [
      [
        'name of 1 character',
        { name: ' P ', email: 'name-1@c8a.test', password },
        { id: 'u-name-1', name: 'P', email: 'name-1@c8a.test' },
      ],
      [
        'name of 100 characters between spaces',
        { name: `  ${longestName} `, email: 'name-100@c8a.test', password },
        { id: 'u-name-100', name: longestName, email: 'name-100@c8a.test' },
      ],
      [
        'e-mail of 254 characters between spaces',
        { name: 'Phương', email: `  ${longestEmail} `, password },
        { id: `u-${'a'.repeat(64)}`, name: 'Phương', email: longestEmail },
      ],
      [
        'password of 8 characters with outer spaces',
        { name: 'Phương', email: 'password-8@c8a.test', password: makePassword(c8a, (random) => ` ${random(6)} `) },
        { id: 'u-password-8', name: 'Phương', email: 'password-8@c8a.test' },
      ],
      // 64 characters, but 65 UTF-16 units and more bytes.
      [
        'password of 64 characters with outer spaces',
        {
          name: 'Phương',
          email: 'password-64@c8a.test',
          password: makePassword(c8a, (random) => ` ${random(60)}ă📷 `),
        },
        { id: 'u-password-64', name: 'Phương', email: 'password-64@c8a.test' },
      ],
    ];
    const refusals = await collectRefusals(
      c8a,
      [
        ['name of 101 characters', { name: 'ă'.repeat(101) }, { name: nameTooLong }],
        ['e-mail of 255 characters', { email: emailOfLength(255) }, { email: emailInvalid }],
        [
          'password of 7 characters with outer spaces',
          { password: makePassword(c8a, (random) => ` ${random(5)} `) },
          { password: passwordLength },
        ],
        // 8 UTF-16 units and more bytes.
        [
          'password of 7 characters with an emoji',
          { password: makePassword(c8a, (random) => `${random(6)}📷`) },
          { password: passwordLength },
        ],
        // Within the limit only without its last space.
        [
          'password of 65 characters with an outer space',
          { password: makePassword(c8a, (random) => `${random(64)} `) },
          { password: passwordLength },
        ],
      ].map(([name, changes, fields]) => [
        name,
        invalid(fields),
        () => api.createAdmin(superadmin, phuong(password, changes)),
      ]),
    );
    const answers = [];
    for (const [name, body, account] of accepted) {
      answers.push({
        name,
        account,
        created: show(await api.createAdmin(superadmin, body)),
        signedIn: observeSignIn(c8a, await api.signIn({ email: body.email, password: body.password })),
      });
    }
    t.diagnostic(
      `E26 within the limits ${countStatuses(answers.map(({ created }) => created))}, beyond them ${countStatuses(
        refusals.map(({ actual }) => actual),
      )}`,
    );

    for (const { name, account, created, signedIn } of answers) {
      assert.deepEqual(created, success(201, account), name);
      assert.deepEqual(signedIn, expectedSignIn(account), `sign-in after: ${name}`);
    }
    assertRefusals(refusals);
  });
});

test('E26 checks the token and the role before the body', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const valid = phuong(makePassword(c8a));
    const refusals = await collectRefusals(c8a, writeAccessCases(api.createAdmin, valid));
    const control = await api.createAdmin(superadmin, valid);
    t.diagnostic(
      `E26 control ${control.status}, refused callers ${countStatuses(refusals.map(({ actual }) => actual))}`,
    );

    assert.deepEqual(show(control), success(201, PHUONG), 'the Superadmin sends the same body');
    assertRefusals(refusals);
  });
});

// --- E27 GET /api/settings -----------------------------------------------------

test('E27 the Superadmin reads exactly the three settings of the seed', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const { result: answer, changed } = await watchTables(c8a, () => api.readSettings(superadmin));
    t.diagnostic(`E27 read ${answer.status}`);

    assert.deepEqual(show(answer), success(200, SEEDED_SETTINGS));
    assert.deepEqual(changed, [], 'reading changes no table');
  });
});

test('E27 shows no setting to a refused token or to another role', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const refusals = await collectRefusals(c8a, [
      ...Object.entries(refusedHeaders(c8a, superadmin)).map(([name, header]) => [
        name,
        UNAUTHORIZED,
        () => api.readSettings(header),
      ]),
      ...OTHER_ROLES.flatMap((user) => [
        [user.role, FORBIDDEN, () => api.readSettings(user)],
        [
          `${user.role}, claiming to be the Superadmin`,
          FORBIDDEN,
          () => api.readSettings(user, { role: 'superadmin' }),
        ],
      ]),
    ]);
    const control = await api.readSettings(superadmin);
    t.diagnostic(
      `E27 control ${control.status}, refused callers ${countStatuses(refusals.map(({ actual }) => actual))}`,
    );

    assert.deepEqual(show(control), success(200, SEEDED_SETTINGS), 'the Superadmin');
    assertRefusals(refusals);
  });
});

// --- E28 PUT /api/settings -----------------------------------------------------

test('E28 replaces the three settings together, also for a server that starts again', LIMIT, async (t) => {
  const cases = [
    { openTime: '08:30', closeTime: '19:30', reminderHoursBefore: 48 },
    { openTime: '00:00', closeTime: '23:30', reminderHoursBefore: 1 },
    { openTime: '23:00', closeTime: '23:30', reminderHoursBefore: 72 },
    { openTime: '00:00', closeTime: '00:30', reminderHoursBefore: 24 },
    NEW_SETTINGS,
  ];
  const { result: answers, changed } = await withFreshApp(c8a, (api) =>
    watchTables(c8a, async () => {
      const written = [];
      for (const settings of cases) {
        written.push({
          settings,
          // Fields the contract does not list are ignored.
          answer: show(await api.writeSettings(superadmin, { ...settings, id: 2, breaks: [], role: 'admin' })),
          readBack: show(await api.readSettings(superadmin)),
          stored: await readStoredSettings(c8a),
        });
      }
      return written;
    }),
  );
  const afterRestart = await withApp(c8a, (api) => api.readSettings(superadmin));
  t.diagnostic(
    `E28 write ${countStatuses(answers.map(({ answer }) => answer))}, read ${countStatuses(
      answers.map(({ readBack }) => readBack),
    )}, after a restart ${afterRestart.status}`,
  );

  for (const { settings, answer, readBack, stored } of answers) {
    const name = describeChanges(settings);
    assert.deepEqual(answer, success(200, settings), `the answer to ${name}`);
    assert.deepEqual(readBack, success(200, settings), `GET after ${name}`);
    assert.deepEqual(stored, [settings], `the one stored row after ${name}`);
  }
  assert.deepEqual(show(afterRestart), success(200, NEW_SETTINGS), 'the last change after a restart');
  assert.deepEqual(changed, ['settings'], 'the tables that changed');
});

test('E28 leaves the times of bookings and the reminders already made as they are', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const longerLead = { ...SEEDED_SETTINGS, reminderHoursBefore: 48 };
    // Every booked time is outside these hours, at least in part.
    const shorterDay = { openTime: '11:00', closeTime: '13:00', reminderHoursBefore: 48 };
    const before = { milestones: await readBookedMilestones(c8a), reminders: await readReminders(c8a) };
    const { result: answers, changed } = await watchTables(c8a, async () => [
      show(await api.writeSettings(superadmin, longerLead)),
      show(await api.writeSettings(superadmin, shorterDay)),
    ]);
    const afterwards = { milestones: await readBookedMilestones(c8a), reminders: await readReminders(c8a) };
    t.diagnostic(
      `E28 write ${countStatuses(answers)}, ${afterwards.milestones.length} milestones, ${afterwards.reminders.length} reminders`,
    );

    const expected = { milestones: BOOKED_MILESTONES, reminders: REMINDERS };
    assert.deepEqual(before, expected, 'the seven milestones and four reminders of the seed');
    assert.deepEqual(answers, [success(200, longerLead), success(200, shorterDay)], 'both changes');
    assert.deepEqual(afterwards, expected, 'the milestones and reminders after the changes');
    assert.deepEqual(changed, ['settings'], 'the tables that changed');
  });
});

test('E28 a later closing time counts for the next booking request', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const requestAt = (time) => ({
      kind: 'request',
      text: 'Mình muốn chụp buổi tối ạ.',
      shootType: 'Tốt nghiệp cá nhân',
      date: '2026-10-26',
      time,
      extraIds: [],
    });
    const ask = async (time) => observeRequest(c8a, await api.sendRequest(khanh, 'c-khanh', requestAt(time)));
    const accepted = (time) => ({ status: 201, time, fields: null });
    const closed = (hours) => ({
      status: 400,
      time: null,
      fields: { time: `Giờ mong muốn phải trong giờ mở cửa ${hours}.` },
    });
    const settings = { ...SEEDED_SETTINGS, closeTime: '21:00' };

    // The accepted requests are written outside the watched part.
    const control = await ask('19:30');
    const refusedBefore = await ask('20:00');
    const { result: change, changed } = await watchTables(c8a, () => api.writeSettings(superadmin, settings));
    const { result: acceptedAfter, changed: changedByRequest } = await watchTables(c8a, () => ask('20:00'));
    const refusedAfter = await ask('21:00');
    t.diagnostic(
      `E28 write ${change.status}; E05 at 19:30 ${control.status}, at 20:00 ${refusedBefore.status} then ${
        acceptedAfter.status
      }, at 21:00 ${refusedAfter.status}`,
    );

    assert.deepEqual(control, accepted('19:30'), 'E05 at 19:30 with the hours of the seed');
    assert.deepEqual(refusedBefore, closed('08:00–20:00'), 'E05 at 20:00 with the hours of the seed');
    assert.deepEqual(show(change), success(200, settings), 'the later closing time');
    assert.deepEqual(changed, ['settings'], 'the tables the change wrote to');
    assert.deepEqual(acceptedAfter, accepted('20:00'), 'the same E05 request at 20:00 after the change');
    assert.deepEqual(refusedAfter, closed('08:00–21:00'), 'E05 at the new closing time');
    assert.deepEqual(changedByRequest, ['message_requests', 'messages'], 'a request reserves nothing');
  });
});

test('E28 answers 400 to a body that is not a JSON object', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const { body, time, reminderHours } = FIELD_MESSAGES;
    const refusals = await collectRefusals(c8a, [
      ...Object.entries(brokenBodies(NEW_SETTINGS)).map(([name, text]) => [
        name,
        invalid({ body }),
        () => api.writeSettings(superadmin, text),
      ]),
      [
        'an empty body counts as {}',
        invalid({ openTime: time, closeTime: time, reminderHoursBefore: reminderHours }),
        () => api.writeSettings(superadmin, ''),
      ],
    ]);
    const control = await api.writeSettings(superadmin, JSON.stringify(NEW_SETTINGS));
    t.diagnostic(`E28 control ${control.status}, broken bodies ${countStatuses(refusals.map(({ actual }) => actual))}`);

    assert.deepEqual(show(control), success(200, NEW_SETTINGS), 'a JSON object');
    assertRefusals(refusals);
  });
});

test('E28 names every missing or invalid setting at once and stores none of the others', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const { time, closeNotAfterOpen, reminderHours } = FIELD_MESSAGES;
    const one = (field, message, values) => values.map((value) => [{ [field]: value }, { [field]: message }]);
    const notTimes = [
      undefined,
      null,
      '',
      '   ',
      900,
      true,
      ['09:00'],
      { at: '09:00' },
      '9:00',
      '09:15',
      '09:60',
      '09:00:00',
      ' 09:00',
      '09:00\u0000',
      '24:00',
      '25:00',
      '9 giờ',
    ];
    // Every other field holds a valid value that differs from the stored one.
    const cases = [
      ...one('openTime', time, notTimes),
      ...one('closeTime', time, notTimes),
      ...one('reminderHoursBefore', reminderHours, [
        undefined,
        null,
        '',
        '48',
        24.5,
        0,
        -1,
        73,
        2_147_483_648,
        true,
        [48],
        { hours: 48 },
      ]),
      [{ openTime: '21:00', closeTime: '21:00' }, { closeTime: closeNotAfterOpen }],
      [{ openTime: '21:00', closeTime: '09:00' }, { closeTime: closeNotAfterOpen }],
      [{ openTime: '09:30', closeTime: '09:00' }, { closeTime: closeNotAfterOpen }],
      // Hours are compared only when both are valid times.
      [{ openTime: '24:00', closeTime: '08:00' }, { openTime: time }],
      [{ openTime: '21:00', closeTime: '08:15' }, { closeTime: time }],
      // The example of the contract.
      [
        { openTime: '21:00', closeTime: '08:00', reminderHoursBefore: 0 },
        { closeTime: closeNotAfterOpen, reminderHoursBefore: reminderHours },
      ],
      [
        { openTime: undefined, closeTime: undefined, reminderHoursBefore: undefined },
        { openTime: time, closeTime: time, reminderHoursBefore: reminderHours },
      ],
      [
        { openTime: 900, closeTime: '24:00', reminderHoursBefore: '48' },
        { openTime: time, closeTime: time, reminderHoursBefore: reminderHours },
      ],
    ];
    const refusals = await collectRefusals(
      c8a,
      cases.map(([changes, fields]) => [
        describeChanges(changes),
        invalid(fields),
        () => api.writeSettings(superadmin, { ...NEW_SETTINGS, ...changes }),
      ]),
    );
    const stored = await readStoredSettings(c8a);
    const control = await api.writeSettings(superadmin, NEW_SETTINGS);
    t.diagnostic(
      `E28 control ${control.status}, invalid settings ${countStatuses(refusals.map(({ actual }) => actual))}`,
    );

    assert.deepEqual(show(control), success(200, NEW_SETTINGS), 'valid settings');
    assertRefusals(refusals);
    assert.deepEqual(stored, [SEEDED_SETTINGS], 'the stored settings after the refusals');
  });
});

test('E28 checks the token and the role before the body', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const refusals = await collectRefusals(c8a, writeAccessCases(api.writeSettings, NEW_SETTINGS));
    const control = await api.writeSettings(superadmin, NEW_SETTINGS);
    t.diagnostic(
      `E28 control ${control.status}, refused callers ${countStatuses(refusals.map(({ actual }) => actual))}`,
    );

    assert.deepEqual(show(control), success(200, NEW_SETTINGS), 'the Superadmin sends the same body');
    assertRefusals(refusals);
  });
});

// --- S4 ------------------------------------------------------------------------

test('S4 Thảo cannot create an Admin account and the Superadmin can', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const account = phuong(makePassword(c8a));
    const refusals = await collectRefusals(c8a, [
      ['Thảo creates an Admin', FORBIDDEN, () => api.createAdmin(thao, account)],
    ]);
    const signedIn = await api.signIn({ email: account.email, password: account.password });
    const listAfterRefusal = await api.listAdmins(superadmin);
    const control = await api.createAdmin(superadmin, account);
    const listAfterControl = await api.listAdmins(superadmin);
    t.diagnostic(`S4 create: Thảo ${refusals[0].actual.status}, Superadmin ${control.status}`);

    assert.deepEqual(show(control), success(201, PHUONG), 'the Superadmin sends the same request');
    assertRefusals(refusals);
    assert.deepEqual(show(signedIn), INVALID_CREDENTIALS, 'the refused account cannot sign in');
    assert.deepEqual(show(listAfterRefusal), adminList(), 'the Admin list after the refusal');
    assert.deepEqual(show(listAfterControl), adminList(PHUONG), 'the Admin list after the allowed request');
  });
});

test('S4 Thảo cannot change the settings and the Superadmin can', LIMIT, async (t) => {
  await withFreshApp(c8a, async (api) => {
    const refusals = await collectRefusals(c8a, [
      ['Thảo changes the settings', FORBIDDEN, () => api.writeSettings(thao, NEW_SETTINGS)],
    ]);
    const afterRefusal = await api.readSettings(superadmin);
    const control = await api.writeSettings(superadmin, NEW_SETTINGS);
    const afterControl = await api.readSettings(superadmin);
    t.diagnostic(`S4 settings: Thảo ${refusals[0].actual.status}, Superadmin ${control.status}`);

    assert.deepEqual(show(control), success(200, NEW_SETTINGS), 'the Superadmin sends the same request');
    assertRefusals(refusals);
    assert.deepEqual(show(afterRefusal), success(200, SEEDED_SETTINGS), 'the settings after the refusal');
    assert.deepEqual(show(afterControl), success(200, NEW_SETTINGS), 'the settings after the allowed request');
  });
});
