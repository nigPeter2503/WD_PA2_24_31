import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { refusedHeaders, USERS } from './support/c2a-fixtures.js';
import { HA_STAFF, QUYNH } from './support/c4-fixtures.js';
import { claim, searchOf } from './support/c7a-fixtures.js';
import {
  bearerOf,
  bookingNotFound,
  collectUnchanged,
  createdGallery,
  declaredAs,
  DISGUISED,
  FILE_MESSAGES,
  FORBIDDEN,
  idsOf,
  invalidPhotos,
  jpeg,
  jpegWith,
  MAX_BYTES,
  NOT_SCHEDULED,
  observe,
  observePicture,
  photoNotFound,
  picture,
  png,
  pngOfSize,
  pngWith,
  raceOutcomes,
  SEEDED_PICTURES,
  seededCount,
  setUpC7b,
  shownGallery,
  storedPhotos,
  textPart,
  UNAUTHORIZED,
  VALID_JPEG,
  VALID_PNG,
  watchUploads,
  withApp,
  withFreshApp,
  withStudio,
} from './support/c7b-fixtures.js';

// GET /api/bookings/:id/photos (E21), POST /api/bookings/:id/photos (E22),
// GET /api/photos/:id/file (E29) and their part of the flaws S4 and S5.
//
// Every scenario starts from its own fresh seed and its own upload folder. Every
// test first sends a small valid request to each endpoint it tests, and that
// request must succeed. A server without the endpoint therefore fails there,
// with its 404, before any refusal or large upload is looked at.
//
// The choice of photos (E23), a cancellation or Nhận ảnh during an upload and a
// save that fails halfway are not tested here.

const LIMIT = { timeout: 60_000 };
const { linh, khanh, giaHan, giaHuy, thao, mai, tuan, superadmin } = USERS;
const ha = HA_STAFF;

let c7b;

before(
  async () => {
    // The settings, a signing key of this run and a pool to look at the tables.
    c7b = await setUpC7b();
  },
  { timeout: 30_000 },
);

after(
  async () => {
    await c7b?.tearDown();
  },
  { timeout: 30_000 },
);

// --- Assertions --------------------------------------------------------------

// The status comes first, so that a missing endpoint fails with one clear line.
function assertGallery(studio, response, bookingId, added, name) {
  assert.equal(response.status, 200, `E21 ${name}: an allowed caller must get the gallery`);
  assert.deepEqual(observe(studio, response), shownGallery(bookingId, added), name);
}

function assertPicture(studio, response, expected, name) {
  assert.equal(response.status, 200, `E29 ${name}: an allowed caller must get the picture`);
  assert.deepEqual(observePicture(studio, response), picture(expected), name);
}

// Uploads files and checks the answer, the tables, the stored rows and the files
// on the disk. earlier holds what this test uploaded to the booking before, and
// others the parts that must be ignored.
async function uploadAndCheck(
  t,
  api,
  studio,
  { caller, bookingId, files, earlier = [], others = [], search = '', name },
) {
  const watched = await watchUploads(studio, files, () => api.upload(caller, bookingId, [...others, ...files], search));
  const { result: response, stored, tables, otherFiles } = watched;
  if (earlier.length === 0) {
    t.diagnostic(`E22 ${name}: ${response.status}`);
  }
  assert.equal(response.status, 201, `E22 ${name}: the assigned staff member's valid upload must succeed`);
  assert.deepEqual(observe(studio, response), createdGallery(bookingId, [...earlier, ...files]), `${name}: the answer`);
  assert.deepEqual(tables, ['photos'], `${name}: the tables that changed`);
  const firstNumber = seededCount(bookingId) + earlier.length + 1;
  assert.deepEqual(stored, storedPhotos(bookingId, firstNumber, files), `${name}: the stored photos`);
  assert.deepEqual(otherFiles, [], `${name}: no other file appears, changes or goes`);
}

function assertUnchanged(observations) {
  for (const { name, expected, actual } of observations) {
    assert.deepEqual(actual, expected, name);
  }
}

function describe(value) {
  return JSON.stringify(value).slice(0, 60);
}

// Ids that name nothing, each encoded for the path. An invisible character or
// another case makes another id.
function strangeIds(id) {
  return [
    id.toLowerCase(),
    `${id} `,
    ` ${id}`,
    `${id}\u200b`,
    `${id}\u0000`,
    '\u0000',
    '%',
    "' OR '1'='1",
    'không-có',
    'x'.repeat(200),
  ];
}

const firstJpeg = jpeg('buoi-sang.jpg');
const firstPng = png('buoi-chieu.png');

// --- E21 GET /api/bookings/:id/photos ----------------------------------------

test('E21 answers the empty gallery of GS-1022 to its customer, its photographer and the Admins', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const control = await api.gallery(khanh, 'GS-1022');
    t.diagnostic(`E21 Khánh reads GS-1022: ${control.status}`);
    assertGallery(studio, control, 'GS-1022', [], 'Khánh');
    // The example of the contract in plain words, apart from the helper.
    assert.deepEqual(observe(studio, control).body, { bookingId: 'GS-1022', limit: 10, selectedCount: 0, photos: [] });

    assertUnchanged(
      await collectUnchanged(studio, [
        ...[khanh, tuan, thao, QUYNH].map((user) => [
          user.name,
          shownGallery('GS-1022'),
          () => api.gallery(user, 'GS-1022'),
        ]),
        // Bookings that wait for their deposit have a gallery too.
        ['Linh reads GS-1018', shownGallery('GS-1018'), () => api.gallery(linh, 'GS-1018')],
        ['Gia Huy reads GS-1023', shownGallery('GS-1023'), () => api.gallery(giaHuy, 'GS-1023')],
        ['Thảo reads GS-1023', shownGallery('GS-1023'), () => api.gallery(thao, 'GS-1023')],
      ]),
    );
  });
});

test('E21 answers every seeded photo in order with its choice, also more photos than the limit', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const control = await api.gallery(linh, 'GS-1019');
    t.diagnostic(`E21 Linh reads GS-1019: ${control.status}`);
    assertGallery(studio, control, 'GS-1019', [], 'Linh');
    const { limit, selectedCount, photos } = observe(studio, control).body;
    assert.deepEqual([limit, selectedCount, photos.length], [30, 0, 31]);
    assert.deepEqual(photos[30], {
      id: 'GS-1019-P31',
      fileName: 'linh-31.png',
      url: '/api/photos/GS-1019-P31/file',
      selected: false,
    });

    const cases = await collectUnchanged(studio, [
      ['the photographer reads GS-1019', shownGallery('GS-1019'), () => api.gallery(tuan, 'GS-1019')],
      [
        'a query changes nothing',
        shownGallery('GS-1019'),
        () => api.gallery(linh, 'GS-1019', '?limit=1&page=2&selected=true'),
      ],
      ['Khánh reads GS-1020', shownGallery('GS-1020'), () => api.gallery(khanh, 'GS-1020')],
      ['Hà reads GS-1020', shownGallery('GS-1020'), () => api.gallery(ha, 'GS-1020')],
      ['Tuấn reads the finished GS-1021', shownGallery('GS-1021'), () => api.gallery(tuan, 'GS-1021')],
      ['Gia Hân reads the finished GS-1021', shownGallery('GS-1021'), () => api.gallery(giaHan, 'GS-1021')],
    ]);
    assertUnchanged(cases);
    const [khanhReads, tuanReads] = [cases[2], cases[4]].map(({ actual }) => actual.answer.body);
    assert.deepEqual(
      khanhReads.photos.map(({ selected }) => selected),
      [true, true, true, false],
    );
    assert.deepEqual([khanhReads.selectedCount, tuanReads.selectedCount], [3, 4]);
  });
});

test('E21 answers the same 404 to every id that names no booking', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const control = await api.gallery(khanh, 'GS-1022');
    t.diagnostic(`E21 Khánh reads GS-1022: ${control.status}`);
    assertGallery(studio, control, 'GS-1022', [], 'Khánh');

    const missing = ['GS-9999', 'GS-1024', 'GS-1022-P01', ...strangeIds('GS-1022')];
    assertUnchanged(
      await collectUnchanged(
        studio,
        missing.flatMap((id) =>
          [khanh, tuan, thao].map((user) => [
            `${user.name} reads ${describe(id)}`,
            bookingNotFound(id),
            () => api.gallery(user, encodeURIComponent(id)),
          ]),
        ),
      ),
    );
  });
});

test('S4 E21 shows a gallery only to its customer, its staff and the Admins', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const controls = [
      [khanh, 'GS-1022'],
      [tuan, 'GS-1022'],
      [thao, 'GS-1022'],
      [linh, 'GS-1019'],
      [mai, 'GS-1019'],
      [ha, 'GS-1020'],
    ];
    for (const [user, id] of controls) {
      const control = await api.gallery(user, id);
      if (user === khanh) {
        t.diagnostic(`E21 Khánh reads GS-1022: ${control.status}`);
      }
      assertGallery(studio, control, id, [], `${user.name} reads ${id}`);
    }

    const hidden = [
      [linh, 'GS-1022', khanh],
      [khanh, 'GS-1019', linh],
      [giaHan, 'GS-1022', khanh],
      [khanh, 'GS-1021', giaHan],
      [ha, 'GS-1022', tuan],
      [mai, 'GS-1022', tuan],
      [ha, 'GS-1019', tuan],
      [tuan, 'GS-1020', ha],
      // Tuấn and Hà are planned for these two, but a job exists only after the deposit.
      [tuan, 'GS-1018', linh],
      [ha, 'GS-1023', thao],
    ];
    const denied = [
      ...hidden.flatMap(([user, id, other]) => [
        [`${user.name} reads ${id}`, bookingNotFound(id), () => api.gallery(user, id)],
        [
          `${user.name} reads ${id} as ${other.name}`,
          bookingNotFound(id),
          () => api.gallery(user, id, searchOf(claim(other))),
        ],
      ]),
      [`${linh.name} reads a missing booking`, bookingNotFound('GS-9999'), () => api.gallery(linh, 'GS-9999')],
      [`${ha.name} reads a missing booking`, bookingNotFound('GS-9999'), () => api.gallery(ha, 'GS-9999')],
      ['the Superadmin', FORBIDDEN, () => api.gallery(superadmin, 'GS-1022')],
      ['the Superadmin as Thảo', FORBIDDEN, () => api.gallery(superadmin, 'GS-1022', searchOf(claim(thao)))],
      ['the Superadmin, a missing booking', FORBIDDEN, () => api.gallery(superadmin, 'GS-9999')],
      ...Object.entries(refusedHeaders(studio, khanh)).flatMap(([name, header]) => [
        [name, UNAUTHORIZED, () => api.gallery(header, 'GS-1022')],
        [`${name}, a missing booking`, UNAUTHORIZED, () => api.gallery(header, 'GS-9999')],
      ]),
      [
        'a token in the address only',
        UNAUTHORIZED,
        () => api.gallery(undefined, 'GS-1022', tokenSearch(studio, khanh)),
      ],
    ];
    assertUnchanged(await collectUnchanged(studio, denied));
  });
});

// A valid token under the names a server could look for in the address.
function tokenSearch(studio, user) {
  const authorization = bearerOf(studio, user);
  const token = authorization.slice('Bearer '.length);
  return searchOf({ token, access_token: token, authorization });
}

// --- E22 POST /api/bookings/:id/photos ---------------------------------------

test('E22 adds one photo and then a mixed batch to GS-1022 in the order they were sent', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const add = (files, earlier, name) =>
      uploadAndCheck(t, api, studio, {
        caller: tuan,
        bookingId: 'GS-1022',
        files,
        earlier,
        name,
      });
    await add([firstJpeg], [], 'one JPEG');
    // Not in the order of their names, their types or their sizes.
    const batch = [png('z.png', pngWith('z')), jpeg('m.jpg', jpegWith('m')), png('a.png', pngWith('a and more'))];
    await add(batch, [firstJpeg], 'a mixed batch');
    await add([firstPng], [firstJpeg, ...batch], 'one PNG');

    const all = [firstJpeg, ...batch, firstPng];
    assertGallery(studio, await api.gallery(khanh, 'GS-1022'), 'GS-1022', all, 'Khánh afterwards');
    assertGallery(studio, await api.gallery(linh, 'GS-1019'), 'GS-1019', [], 'another gallery afterwards');
  });
});

test('E22 accepts ten photos in one request, ignores every other part and refuses eleven', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const numbered = (count, prefix) =>
      Array.from({ length: count }, (_, index) =>
        index % 2 === 0
          ? png(`${prefix}-${index + 1}.png`, pngWith(`${prefix} ${index}`))
          : jpeg(`${prefix}-${index + 1}.jpg`, jpegWith(`${prefix} ${index}`)),
      );
    const ten = numbered(10, 'muoi');
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: ten,
      others: [
        ...Object.entries({ ...claim(ha), bookingId: 'GS-1019', selected: 'true', fileName: 'x.png', number: '7' }).map(
          ([field, text]) => textPart(field, text),
        ),
        { ...png('anh-dai-dien.png', pngWith('avatar')), field: 'avatar' },
      ],
      search: searchOf({ ...claim(ha), bookingId: 'GS-1019' }),
      name: 'ten photos and other parts',
    });

    const eleven = numbered(11, 'muoi-mot');
    assertUnchanged(
      await collectUnchanged(studio, [
        ['eleven photos', invalidPhotos(FILE_MESSAGES.tooMany), () => api.upload(tuan, 'GS-1022', eleven)],
      ]),
    );
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      earlier: ten,
      name: 'P11 after the refusal',
    });
  });
});

test('E22 refuses a request without a readable photo and uses up no id', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'one JPEG',
    });

    const none = invalidPhotos(FILE_MESSAGES.none);
    const urlencoded = 'application/x-www-form-urlencoded';
    assertUnchanged(
      await collectUnchanged(studio, [
        ['only a note', none, () => api.upload(tuan, 'GS-1022', [textPart('note', 'Quên chọn ảnh')])],
        ['a text under photos', none, () => api.upload(tuan, 'GS-1022', [textPart('photos', 'valid.png')])],
        ['a picture under another name', none, () => api.upload(tuan, 'GS-1022', [{ ...firstPng, field: 'avatar' }])],
        ['a form without parts', none, () => api.upload(tuan, 'GS-1022', [])],
        ['no body', none, () => api.sendBody(tuan, 'GS-1022', {})],
        [
          'JSON',
          none,
          () =>
            api.sendBody(tuan, 'GS-1022', {
              type: 'application/json',
              bytes: Buffer.from('{"photos": ["valid.png"]}'),
            }),
        ],
        [
          'broken JSON',
          none,
          () =>
            api.sendBody(tuan, 'GS-1022', {
              type: 'application/json',
              bytes: Buffer.from('{"photos": '),
            }),
        ],
        [
          'a URL-encoded form',
          none,
          () =>
            api.sendBody(tuan, 'GS-1022', {
              type: urlencoded,
              bytes: Buffer.from('photos=valid.png'),
            }),
        ],
        [
          'the bytes of a picture alone',
          none,
          () => api.sendBody(tuan, 'GS-1022', { type: 'image/png', bytes: VALID_PNG }),
        ],
        [
          'multipart without a boundary',
          none,
          () =>
            api.sendBody(tuan, 'GS-1022', {
              type: 'multipart/form-data',
              bytes: Buffer.from('photos'),
            }),
        ],
      ]),
    );
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstPng],
      earlier: [firstJpeg],
      name: 'P02 after the refusals',
    });
  });
});

test('E22 adds more previews than the package lets the customer choose and keeps the choice', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const files = Array.from({ length: 8 }, (_, index) => png(`them-${index + 1}.png`, pngWith(`more ${index}`)));
    // Four photos of the seed and these eight are more than the limit of ten.
    await uploadAndCheck(t, api, studio, { caller: ha, bookingId: 'GS-1020', files, name: 'Hà adds eight to GS-1020' });

    const shown = await api.gallery(khanh, 'GS-1020');
    assertGallery(studio, shown, 'GS-1020', files, 'Khánh afterwards');
    const { limit, selectedCount, photos } = observe(studio, shown).body;
    assert.deepEqual([limit, selectedCount, photos.length], [10, 3, 12]);
    assert.deepEqual(
      photos.filter(({ selected }) => selected).map(({ id }) => id),
      ['GS-1020-P01', 'GS-1020-P02', 'GS-1020-P03'],
    );
  });
});

test('E22 checks the files before the status, and a booking without jobs before both', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'a booking in Đã đặt lịch',
    });

    const note = [textPart('note', 'Quên chọn ảnh')];
    const disguised = [jpeg('photo.jpg', DISGUISED)];
    assertUnchanged(
      await collectUnchanged(studio, [
        ['the finished GS-1021, a PNG', NOT_SCHEDULED, () => api.upload(tuan, 'GS-1021', [firstPng])],
        ['the finished GS-1021, a JPEG', NOT_SCHEDULED, () => api.upload(tuan, 'GS-1021', [firstJpeg])],
        ['the finished GS-1021, no file', invalidPhotos(FILE_MESSAGES.none), () => api.upload(tuan, 'GS-1021', note)],
        [
          'the finished GS-1021, a disguised file',
          invalidPhotos(FILE_MESSAGES.type),
          () => api.upload(tuan, 'GS-1021', disguised),
        ],
        ...[
          [tuan, 'GS-1018'],
          [ha, 'GS-1023'],
        ].flatMap(([user, id]) => [
          [`${id} waits for its deposit, a PNG`, bookingNotFound(id), () => api.upload(user, id, [firstPng])],
          [`${id} waits for its deposit, no file`, bookingNotFound(id), () => api.upload(user, id, note)],
          [`${id} waits for its deposit, a disguised file`, bookingNotFound(id), () => api.upload(user, id, disguised)],
        ]),
      ]),
    );
  });
});

test('E22 answers the same 404 to every id that names no booking, before it judges the files', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'the id of a booking',
    });

    const missing = ['GS-9999', 'GS-1024', 'GS-1022-P01', ...strangeIds('GS-1022')];
    assertUnchanged(
      await collectUnchanged(
        studio,
        missing.flatMap((id) => [
          [
            `${describe(id)}, a valid file`,
            bookingNotFound(id),
            () => api.upload(tuan, encodeURIComponent(id), [firstPng]),
          ],
          [
            `${describe(id)}, no file`,
            bookingNotFound(id),
            () => api.upload(tuan, encodeURIComponent(id), [textPart('note', 'x')]),
          ],
        ]),
      ),
    );
  });
});

test('E22 two uploads at once both succeed with ids that do not overlap and leave no gap', LIMIT, async (t) => {
  // Launched together. Whether they really meet inside the server is not observed.
  const uploads = [
    [png('mot-a.png', pngWith('one a')), jpeg('mot-b.jpg', jpegWith('one b'))],
    [jpeg('hai-a.jpg', jpegWith('two a')), png('hai-b.png', pngWith('two b')), png('hai-c.png', pngWith('two c'))],
  ];
  const outcomes = raceOutcomes('GS-1022', uploads);

  await withFreshApp(c7b, t, async (api, studio) => {
    // The control uses another booking, so that GS-1022 is still empty.
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1019',
      files: [firstJpeg],
      name: 'one upload alone',
    });

    const watched = await watchUploads(studio, uploads.flat(), () =>
      Promise.allSettled(uploads.map((files) => api.upload(tuan, 'GS-1022', files))),
    );
    assert.deepEqual(
      watched.result.map(({ status }) => status),
      ['fulfilled', 'fulfilled'],
      'both requests are answered',
    );
    const answers = watched.result.map(({ value }) => value);
    assert.deepEqual(
      answers.map(({ status }) => status),
      [201, 201],
      'both uploads succeed',
    );

    const outcome = outcomes.find(({ files }) => files[0].label === watched.stored[0]?.fileName);
    assert.ok(outcome, 'P01 is the first file of one of the uploads');
    t.diagnostic(`E22 the ids of upload ${outcome.firstUpload + 1} come first`);
    assert.deepEqual(watched.stored, outcome.stored, 'the stored photos are one whole upload after the other');
    assert.deepEqual(watched.tables, ['photos'], 'the tables that changed');
    assert.deepEqual(watched.otherFiles, [], 'no other file appears, changes or goes');
    for (const [index, answer] of answers.entries()) {
      const actual = observe(studio, answer);
      const allowed = outcome.answers[index];
      // Compared with the answer of the same length, so that a failure is readable.
      const expected = allowed.find(({ body }) => body.photos.length === actual.body.photos?.length) ?? allowed[0];
      assert.deepEqual(actual, expected, `the answer to upload ${index + 1}`);
    }

    assert.deepEqual(observe(studio, await api.gallery(khanh, 'GS-1022')), outcome.gallery, 'the gallery afterwards');
    const ids = idsOf('GS-1022', 1, outcome.files);
    for (const [index, file] of outcome.files.entries()) {
      assertPicture(studio, await api.open(khanh, ids[index]), file, ids[index]);
    }
  });
});

test('S4 E22 lets only assigned staff add previews, and checks the caller before the files', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'the photographer of GS-1022',
    });
    // Mai did the make-up of GS-1019.
    await uploadAndCheck(t, api, studio, {
      caller: mai,
      bookingId: 'GS-1019',
      files: [firstPng],
      name: 'the make-up artist of GS-1019',
    });

    const bodies = [
      ['a valid file', [firstPng]],
      ['no file', [textPart('note', 'Quên chọn ảnh')]],
      ['a disguised file', [jpeg('photo.jpg', DISGUISED)]],
    ];
    const claims = Object.entries(claim(tuan)).map(([field, text]) => textPart(field, text));
    const denied = [];
    for (const user of [khanh, linh, thao, QUYNH, superadmin]) {
      for (const [sent, parts] of bodies) {
        denied.push(
          [`${user.name}, ${sent}`, FORBIDDEN, () => api.upload(user, 'GS-1022', parts)],
          [`${user.name}, ${sent}, a missing booking`, FORBIDDEN, () => api.upload(user, 'GS-9999', parts)],
        );
      }
      denied.push([
        `${user.name} as Tuấn`,
        FORBIDDEN,
        () => api.upload(user, 'GS-1022', [...claims, firstPng], searchOf(claim(tuan))),
      ]);
    }
    for (const [user, id] of [
      [ha, 'GS-1022'],
      [mai, 'GS-1022'],
      [ha, 'GS-1019'],
      [tuan, 'GS-1020'],
      [ha, 'GS-1021'],
      [ha, 'GS-9999'],
    ]) {
      for (const [sent, parts] of bodies) {
        denied.push([`${user.name} adds to ${id}, ${sent}`, bookingNotFound(id), () => api.upload(user, id, parts)]);
      }
      denied.push([
        `${user.name} adds to ${id} as Tuấn`,
        bookingNotFound(id),
        () => api.upload(user, id, [...claims, firstPng], searchOf(claim(tuan))),
      ]);
    }
    for (const [name, header] of Object.entries(refusedHeaders(studio, tuan))) {
      denied.push([name, UNAUTHORIZED, () => api.upload(header, 'GS-1022', [firstPng])]);
    }
    denied.push(
      ['no header, no file', UNAUTHORIZED, () => api.upload(undefined, 'GS-1022', bodies[1][1])],
      ['no header, a disguised file', UNAUTHORIZED, () => api.upload(undefined, 'GS-1022', bodies[2][1])],
      ['no header, a missing booking', UNAUTHORIZED, () => api.upload(undefined, 'GS-9999', [firstPng])],
      [
        'a token in the address only',
        UNAUTHORIZED,
        () => api.upload(undefined, 'GS-1022', [firstPng], tokenSearch(studio, tuan)),
      ],
    );
    assertUnchanged(await collectUnchanged(studio, denied));

    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstPng],
      earlier: [firstJpeg],
      name: 'P02 after the refusals',
    });
  });
});

// --- E29 GET /api/photos/:id/file --------------------------------------------

test('E29 answers the whole bytes of the seeded pictures with the private headers', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const control = await api.open(linh, 'GS-1019-P01');
    t.diagnostic(`E29 Linh opens GS-1019-P01: ${control.status}`);
    assertPicture(studio, control, SEEDED_PICTURES['GS-1019-P01'], 'Linh opens GS-1019-P01');

    const open = (user, id, options) => [
      `${user.name} opens ${id}`,
      picture(SEEDED_PICTURES[id]),
      () => api.open(user, id, options),
    ];
    assertUnchanged(
      await collectUnchanged(
        studio,
        [
          open(linh, 'GS-1019-P31'),
          open(khanh, 'GS-1020-P01'),
          open(tuan, 'GS-1021-P06'),
          open(thao, 'GS-1021-P06'),
          // Always the whole file, and always the type the server verified.
          open(linh, 'GS-1019-P01', { headers: { Range: 'bytes=0-9' } }),
          open(linh, 'GS-1019-P01', { headers: { Accept: 'text/html' }, search: '?type=text/html&download=1' }),
        ],
        observePicture,
      ),
    );
  });
});

test('E29 answers the uploaded bytes of both types and of a photo sent with a path as its name', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const seeded = await api.open(khanh, 'GS-1020-P01');
    t.diagnostic(`E29 Khánh opens GS-1020-P01: ${seeded.status}`);
    assertPicture(studio, seeded, SEEDED_PICTURES['GS-1020-P01'], 'a seeded picture');

    // The two uploads of the contract. The third photo has bytes of its own.
    const pair = [jpeg('valid.jpg', VALID_JPEG), png('valid.png', VALID_PNG)];
    const third = jpeg('../../outside.jpg', jpegWith('the third photo'), 'outside.jpg');
    const add = (files, earlier, name) =>
      uploadAndCheck(t, api, studio, {
        caller: tuan,
        bookingId: 'GS-1022',
        files,
        earlier,
        name,
      });
    await add(pair, [], 'a JPEG and a PNG');
    await add([third], pair, 'a path as the name');

    const files = [...pair, third];
    const ids = ['GS-1022-P01', 'GS-1022-P02', 'GS-1022-P03'];
    assert.deepEqual(
      files.map(({ type }) => type),
      ['image/jpeg', 'image/png', 'image/jpeg'],
    );
    assertUnchanged(
      await collectUnchanged(
        studio,
        [khanh, tuan, thao].flatMap((user) =>
          ids.map((id, index) => [`${user.name} opens ${id}`, picture(files[index]), () => api.open(user, id)]),
        ),
        observePicture,
      ),
    );
  });
});

test('E29 answers the same 404 to every id that names no photo', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const control = await api.open(linh, 'GS-1019-P01');
    t.diagnostic(`E29 Linh opens GS-1019-P01: ${control.status}`);
    assertPicture(studio, control, SEEDED_PICTURES['GS-1019-P01'], 'Linh opens GS-1019-P01');

    const missing = [
      'GS-1019-P99',
      'GS-1019-P32',
      'GS-1019-P1',
      'GS-1019-P001',
      'GS-1022-P01',
      'GS-1019',
      'linh-01.png',
      '../../package.json',
      '..\\..\\package.json',
      ...strangeIds('GS-1019-P01'),
    ];
    assertUnchanged(
      await collectUnchanged(
        studio,
        missing.flatMap((id) =>
          [linh, tuan, thao].map((user) => [
            `${user.name} opens ${describe(id)}`,
            photoNotFound(id),
            () => api.open(user, encodeURIComponent(id)),
          ]),
        ),
        observePicture,
      ),
    );
  });
});

test(
  'E29 keeps the uploaded pictures and the gallery when the app is made again on the same data',
  LIMIT,
  async (t) => {
    // A new app, listener and pool in this process, not a restart of the server.
    const files = [jpeg('giu-lai.jpg', jpegWith('kept')), png('giu-lai.png', pngWith('kept'))];
    await withStudio(c7b, t, async (studio) => {
      await withApp(studio, async (api) => {
        const seeded = await api.open(khanh, 'GS-1020-P01');
        t.diagnostic(`E29 Khánh opens GS-1020-P01: ${seeded.status}`);
        assertPicture(studio, seeded, SEEDED_PICTURES['GS-1020-P01'], 'a seeded picture');
        assertGallery(studio, await api.gallery(khanh, 'GS-1022'), 'GS-1022', [], 'before the upload');
        await uploadAndCheck(t, api, studio, { caller: tuan, bookingId: 'GS-1022', files, name: 'two photos' });
      });

      await withApp(studio, async (api) => {
        assertGallery(studio, await api.gallery(khanh, 'GS-1022'), 'GS-1022', files, 'the new app');
        assertPicture(studio, await api.open(khanh, 'GS-1022-P01'), files[0], 'the JPEG from the new app');
        assertPicture(studio, await api.open(khanh, 'GS-1022-P02'), files[1], 'the PNG from the new app');
        assertPicture(studio, await api.open(khanh, 'GS-1020-P01'), SEEDED_PICTURES['GS-1020-P01'], 'a seeded picture');
        await uploadAndCheck(t, api, studio, {
          caller: tuan,
          bookingId: 'GS-1022',
          files: [firstJpeg],
          earlier: files,
          name: 'P03 with the new app',
        });
      });
    });
  },
);

test('S4 E29 opens a picture only for its customer, its staff and the Admins, on every request', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    const allowed = [
      [linh, 'GS-1019-P01'],
      [mai, 'GS-1019-P01'],
      [tuan, 'GS-1019-P01'],
      [thao, 'GS-1019-P01'],
      [QUYNH, 'GS-1019-P01'],
      [khanh, 'GS-1020-P01'],
      [ha, 'GS-1020-P01'],
      [giaHan, 'GS-1021-P06'],
    ];
    for (const [user, id] of allowed) {
      const control = await api.open(user, id);
      if (user === linh) {
        t.diagnostic(`E29 Linh opens GS-1019-P01: ${control.status}`);
      }
      assertPicture(studio, control, SEEDED_PICTURES[id], `${user.name} opens ${id}`);
    }

    const hidden = [
      [khanh, 'GS-1019-P01', linh],
      [linh, 'GS-1020-P01', khanh],
      [linh, 'GS-1021-P06', giaHan],
      [ha, 'GS-1019-P01', tuan],
      [mai, 'GS-1020-P01', ha],
      [tuan, 'GS-1020-P01', ha],
      [mai, 'GS-1021-P06', tuan],
    ];
    const denied = [
      ...hidden.flatMap(([user, id, other]) => [
        [`${user.name} opens ${id}`, photoNotFound(id), () => api.open(user, id)],
        [
          `${user.name} opens ${id} as ${other.name}`,
          photoNotFound(id),
          () => api.open(user, id, { search: searchOf(claim(other)) }),
        ],
      ]),
      [`${khanh.name} opens a missing photo`, photoNotFound('GS-1019-P99'), () => api.open(khanh, 'GS-1019-P99')],
      [`${ha.name} opens a missing photo`, photoNotFound('GS-1019-P99'), () => api.open(ha, 'GS-1019-P99')],
      ['the Superadmin', FORBIDDEN, () => api.open(superadmin, 'GS-1019-P01')],
      [
        'the Superadmin as Thảo',
        FORBIDDEN,
        () => api.open(superadmin, 'GS-1019-P01', { search: searchOf(claim(thao)) }),
      ],
      ['the Superadmin, a missing photo', FORBIDDEN, () => api.open(superadmin, 'GS-1019-P99')],
      ...Object.entries(refusedHeaders(studio, linh)).flatMap(([name, header]) => [
        [name, UNAUTHORIZED, () => api.open(header, 'GS-1019-P01')],
        [`${name}, a missing photo`, UNAUTHORIZED, () => api.open(header, 'GS-1019-P99')],
      ]),
      [
        'a token in the address only',
        UNAUTHORIZED,
        () => api.open(undefined, 'GS-1019-P01', { search: tokenSearch(studio, linh) }),
      ],
    ];
    assertUnchanged(await collectUnchanged(studio, denied, observePicture));
    // The refusals between the two are not answered from memory, nor is this one.
    assertPicture(studio, await api.open(linh, 'GS-1019-P01'), SEEDED_PICTURES['GS-1019-P01'], 'Linh afterwards');
  });
});

// --- S5 uploads --------------------------------------------------------------

test('S5 accepts a picture of exactly 5242880 bytes and refuses one byte more', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'a small JPEG',
    });

    const largest = png('vua-du.png', pngOfSize(MAX_BYTES));
    assert.equal(largest.bytes.length, 5_242_880);
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [largest],
      earlier: [firstJpeg],
      name: 'exactly the limit',
    });
    assertPicture(studio, await api.open(khanh, 'GS-1022-P02'), largest, 'the largest picture');

    const tooBig = png('qua-lon.png', pngOfSize(MAX_BYTES + 1));
    assert.equal(tooBig.bytes.length, 5_242_881);
    assertUnchanged(
      await collectUnchanged(studio, [
        ['one byte more', invalidPhotos(FILE_MESSAGES.size), () => api.upload(tuan, 'GS-1022', [tooBig])],
        [
          'one byte more behind a good file',
          invalidPhotos(FILE_MESSAGES.size),
          () => api.upload(tuan, 'GS-1022', [firstPng, tooBig]),
        ],
      ]),
    );
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstPng],
      earlier: [firstJpeg, largest],
      name: 'P03 after the refusals',
    });
  });
});

test('S5 refuses a file whose first bytes are not those of its declared PNG or JPEG type', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstPng],
      name: 'a PNG declared as PNG',
    });

    const gif = Buffer.from('R0lGODlhAQABAAAAACw=', 'base64');
    const wrong = {
      'HTML named photo.jpg and declared as JPEG': jpeg('photo.jpg', DISGUISED),
      'HTML named photo.png and declared as PNG': png('photo.png', DISGUISED),
      'PNG bytes declared as JPEG': jpeg('that.jpg', VALID_PNG),
      'JPEG bytes declared as PNG': png('that.png', VALID_JPEG),
      'a PNG declared as a PDF': declaredAs('application/pdf', firstPng),
      'a PNG declared as HTML': declaredAs('text/html', firstPng),
      'a PNG declared as SVG': declaredAs('image/svg+xml', firstPng),
      'a JPEG declared as image/jpg': declaredAs('image/jpg', firstJpeg),
      'a PNG without a declared type': declaredAs(null, firstPng),
      'a GIF': declaredAs('image/gif', png('dong.gif', gif)),
      'a GIF declared as PNG': png('dong.png', gif),
      'an empty PNG': png('rong.png', Buffer.alloc(0)),
      'an empty JPEG': jpeg('rong.jpg', Buffer.alloc(0)),
      'a PNG signature without its last byte': png('thieu.png', VALID_PNG.subarray(0, 7)),
      'a JPEG signature without its last byte': jpeg('thieu.jpg', VALID_JPEG.subarray(0, 2)),
      'a PNG behind one other byte': png('lech.png', Buffer.concat([Buffer.from([0]), VALID_PNG])),
    };
    assertUnchanged(
      await collectUnchanged(
        studio,
        Object.entries(wrong).map(([name, file]) => [
          name,
          invalidPhotos(FILE_MESSAGES.type),
          () => api.upload(tuan, 'GS-1022', [file]),
        ]),
      ),
    );
    // The name does not decide what a file is.
    const misnamed = [jpeg('trang.html', jpegWith('named html')), png('anh.jpg', pngWith('named jpg'))];
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: misnamed,
      earlier: [firstPng],
      name: 'P02 and P03 with other extensions',
    });
  });
});

test('S5 one bad file refuses the whole batch and leaves no file, record or used id', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'one good file',
    });

    const good = [png('tot-1.png', pngWith('good 1')), jpeg('tot-2.jpg', jpegWith('good 2'))];
    const disguised = jpeg('photo.jpg', DISGUISED);
    const pdf = declaredAs('application/pdf', png('tai-lieu.png', pngWith('pdf')));
    const refused = invalidPhotos(FILE_MESSAGES.type);
    assertUnchanged(
      await collectUnchanged(studio, [
        ['the bad file last', refused, () => api.upload(tuan, 'GS-1022', [...good, disguised])],
        ['the bad file first', refused, () => api.upload(tuan, 'GS-1022', [disguised, ...good])],
        ['the bad file between', refused, () => api.upload(tuan, 'GS-1022', [good[0], pdf, good[1]])],
      ]),
    );
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: good,
      earlier: [firstJpeg],
      name: 'P02 and P03 without the bad file',
    });
  });
});

test('S5 a path in the name of a file never decides where it is stored', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'a plain name',
    });

    const paths = [
      jpeg('../../index.js', jpegWith('path 1'), 'index.js'),
      jpeg('../../outside.jpg', jpegWith('path 2'), 'outside.jpg'),
      png('..\\..\\outside.png', pngWith('path 3'), 'outside.png'),
      png('album/2026\\bia-sach.png', pngWith('path 4'), 'bia-sach.png'),
      png('album\\2026/bia-lung.png', pngWith('path 5'), 'bia-lung.png'),
      jpeg('../outside.jpg', jpegWith('path 6'), 'outside.jpg'),
    ];
    // uploadAndCheck looks at every file of the scenario's folder, which holds the
    // upload folder five levels down: each photo lies inside the upload folder
    // under a name without the sent one, and no file appears anywhere else.
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: paths,
      earlier: [firstJpeg],
      name: 'paths as names',
    });
    const ids = idsOf('GS-1022', 2, paths);
    for (const [index, file] of paths.entries()) {
      assertPicture(studio, await api.open(khanh, ids[index]), file, ids[index]);
    }
  });
});

test('S5 shows each name as a clean label of at most 255 characters, with a fallback by type', LIMIT, async (t) => {
  await withFreshApp(c7b, t, async (api, studio) => {
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: [firstJpeg],
      name: 'a plain name',
    });

    const label = (name, shown, index) => png(name, pngWith(`label ${index}`), shown);
    const cleaned = [
      ['Ảnh tốt nghiệp của Khánh 🎓.png', 'Ảnh tốt nghiệp của Khánh 🎓.png'],
      ['  hai dau cach.png   ', 'hai dau cach.png'],
      // A tab and two control characters of the range U+0080 to U+009F.
      ['dieu\tkhien\u0085-\u009fkhac.png', 'dieukhien-khac.png'],
      ['trung-ten.png', 'trung-ten.png'],
      ['trung-ten.png', 'trung-ten.png'],
      [`${'ă'.repeat(251)}.png`, `${'ă'.repeat(251)}.png`],
      [`${'b'.repeat(252)}.png`, `${'b'.repeat(252)}.pn`],
      // One code point each, although JavaScript counts two units.
      ['📷'.repeat(256), '📷'.repeat(255)],
    ].map(([name, shown], index) => label(name, shown, index));
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: cleaned,
      earlier: [firstJpeg],
      name: 'cleaned names',
    });

    const fallback = [
      ...['   ', '.', '..', '../..', 'album/'].map((name, index) =>
        png(name, pngWith(`none ${index}`), 'anh-xem-truoc.png'),
      ),
      ...['   ', '..\\..', 'album\\ '].map((name, index) => jpeg(name, jpegWith(`none ${index}`), 'anh-xem-truoc.jpg')),
    ];
    await uploadAndCheck(t, api, studio, {
      caller: tuan,
      bookingId: 'GS-1022',
      files: fallback,
      earlier: [firstJpeg, ...cleaned],
      name: 'names with nothing left',
    });
  });
});
