import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { USERS, refusedHeaders } from './support/c2a-fixtures.js';
import { HA_STAFF } from './support/c4-fixtures.js';
import {
  bearerOf,
  collectUnchanged,
  watchUploads,
  png,
  pngWith,
  setUpC7b,
  withStudio,
} from './support/c7b-fixtures.js';
import {
  error,
  gallery,
  ids,
  invalid,
  MESSAGES,
  missing,
  notThisBooking,
  observe,
  withApp,
  withFreshApp,
} from './support/c7c-fixtures.js';

const LIMIT = { timeout: 60000 };
// Every test first requires a successful PUT on the same endpoint. Cancellation
// through E13 is deferred until its implementation can join this baseline.
const { linh, khanh, giaHan, thao, mai, tuan, superadmin } = USERS;
let setup;
before(
  async () => {
    setup = await setUpC7b();
  },
  { timeout: 30000 },
);
after(
  async () => {
    await setup?.tearDown();
  },
  { timeout: 30000 },
);

function chosen(studio, response, id, selected) {
  assert.equal(response.status, 200, 'E23 a valid owner selection must succeed');
  assert.deepEqual(observe(studio, response), gallery(id, selected));
}
async function unchanged(studio, cases) {
  for (const observation of await collectUnchanged(studio, cases, observe)) {
    assert.deepEqual(observation.actual, observation.expected, observation.name);
  }
}
const forbidden = error(403, 'FORBIDDEN', 'Tài khoản của bạn không có quyền thực hiện thao tác này.');
const unauthorized = error(401, 'UNAUTHORIZED', 'Bạn cần đăng nhập để tiếp tục.');

test('E23 accepts an empty gallery choice and ignores unlisted identity and amount fields', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(khanh, 'GS-1022', { photoIds: [] }), 'GS-1022', []);
    await unchanged(studio, [
      [
        'unknown fields do not change any row',
        gallery('GS-1022', []),
        () =>
          api.select(khanh, 'GS-1022', { photoIds: [], userId: linh.id, role: 'admin', amount: 1, selectedCount: 99 }),
      ],
    ]);
  });
});

test('R5 replaces and clears the complete choice while preserving preview order', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    const picks = ['GS-1020-P04', 'GS-1020-P02'];
    const saved = await watchUploads(studio, [], () => api.select(khanh, 'GS-1020', { photoIds: picks }));
    chosen(studio, saved.result, 'GS-1020', picks);
    assert.deepEqual(saved.tables, ['photos']);
    assert.deepEqual(saved.stored, []);
    assert.deepEqual(saved.otherFiles, []);
    chosen(studio, await api.gallery(khanh, 'GS-1020'), 'GS-1020', picks);
    chosen(studio, await api.select(khanh, 'GS-1020', { photoIds: ['GS-1020-P01'] }), 'GS-1020', ['GS-1020-P01']);
    chosen(studio, await api.select(khanh, 'GS-1020', { photoIds: [] }), 'GS-1020', []);
    await unchanged(studio, [
      ['clearing again is unchanged', gallery('GS-1020', []), () => api.select(khanh, 'GS-1020', { photoIds: [] })],
    ]);
  });
});

test('R5 Premium accepts exactly 30 photos and refuses 31 without changing the saved choice', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    const thirty = ids('GS-1019', 30);
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: thirty }), 'GS-1019', thirty);
    await unchanged(studio, [
      [
        '31 photos',
        invalid('Gói của bạn cho chọn tối đa 30 ảnh.'),
        () => api.select(linh, 'GS-1019', { photoIds: ids('GS-1019', 31) }),
      ],
    ]);
    chosen(studio, await api.gallery(linh, 'GS-1019'), 'GS-1019', thirty);
    const differentThirty = ids('GS-1019', 31).slice(1).reverse();
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: differentThirty }), 'GS-1019', differentThirty);
  });
});

test('E23 validates the required list and each item type before accepting any choice', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: ['GS-1019-P02'] }), 'GS-1019', ['GS-1019-P02']);
    const bodies = [
      {},
      { photoIds: null },
      { photoIds: '' },
      { photoIds: 'GS-1019-P01' },
      { photoIds: 0 },
      { photoIds: false },
      { photoIds: {} },
      ...[null, 1, true, {}, []].map((item) => ({ photoIds: ['GS-1019-P01', item] })),
    ];
    await unchanged(
      studio,
      bodies.map((body, index) => [
        'invalid list ' + index,
        invalid(MESSAGES.list),
        () => api.select(linh, 'GS-1019', body),
      ]),
    );
  });
});

test('E23 applies shape then package limit then membership then duplicate validation priority', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: [] }), 'GS-1019', []);
    await unchanged(studio, [
      [
        'item type before count',
        invalid(MESSAGES.list),
        () => api.select(linh, 'GS-1019', { photoIds: [...ids('GS-1019', 30), 1] }),
      ],
      [
        'count before membership and duplicates',
        invalid('Gói của bạn cho chọn tối đa 30 ảnh.'),
        () => api.select(linh, 'GS-1019', { photoIds: Array(31).fill('GS-1020-P01') }),
      ],
      [
        'membership before duplicate',
        notThisBooking('GS-1020-P01'),
        () => api.select(linh, 'GS-1019', { photoIds: ['GS-1019-P01', 'GS-1020-P01', 'GS-1019-P01'] }),
      ],
      [
        'first foreign id is named',
        notThisBooking('missing-first'),
        () => api.select(linh, 'GS-1019', { photoIds: ['missing-first', 'GS-1020-P01'] }),
      ],
    ]);
  });
});

test('R5 refuses foreign photos, missing photos and duplicate ids atomically', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    const saved = ['GS-1019-P01', 'GS-1019-P03'];
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: saved }), 'GS-1019', saved);
    const badIds = [
      'GS-1020-P01',
      'GS-1019-P99',
      'GS-1019-P1',
      'gs-1019-p01',
      ' GS-1019-P01',
      'GS-1019-P01 ',
      "x' OR '1'='1",
      'x'.repeat(200),
    ];
    await unchanged(studio, [
      ...badIds.map((id) => [
        'nonmember ' + JSON.stringify(id).slice(0, 45),
        notThisBooking(id),
        () => api.select(linh, 'GS-1019', { photoIds: ['GS-1019-P02', id] }),
      ]),
      [
        'duplicate',
        invalid(MESSAGES.duplicate),
        () => api.select(linh, 'GS-1019', { photoIds: ['GS-1019-P02', 'GS-1019-P02'] }),
      ],
    ]);
    chosen(studio, await api.gallery(linh, 'GS-1019'), 'GS-1019', saved);
  });
});

test('S4 E23 allows only the owner and rejects roles and hidden records before invalid bodies', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(khanh, 'GS-1022', { photoIds: [] }), 'GS-1022', []);
    const cases = [];
    for (const caller of [thao, mai, tuan, HA_STAFF, superadmin]) {
      cases.push(
        ['forbidden role', forbidden, () => api.select(caller, 'GS-1022', { photoIds: [] })],
        ['forbidden before malformed JSON', forbidden, () => api.raw(caller, 'GS-9999', '{')],
      );
    }
    cases.push(
      ['foreign owner', missing('GS-1022'), () => api.select(linh, 'GS-1022', { photoIds: [] })],
      ['foreign before malformed JSON', missing('GS-1022'), () => api.raw(linh, 'GS-1022', '{')],
      [
        'body and query identity cannot impersonate owner',
        missing('GS-1022'),
        () =>
          api.select(
            linh,
            'GS-1022',
            { photoIds: [], customerId: khanh.id, role: 'customer' },
            '?customerId=' + khanh.id,
          ),
      ],
    );
    await unchanged(studio, cases);
  });
});

test('S4 E23 refuses every invalid token and never authenticates from a query parameter', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: [] }), 'GS-1019', []);
    await unchanged(studio, [
      ...Object.entries(refusedHeaders(studio, linh)).map(([name, header]) => [
        name,
        unauthorized,
        () => api.raw(header, 'GS-1019', '{'),
      ]),
      [
        'identity in query only',
        unauthorized,
        () =>
          api.select(
            undefined,
            'GS-1019',
            { photoIds: [] },
            '?token=' + encodeURIComponent(bearerOf(studio, linh).slice(7)) + '&userId=' + linh.id,
          ),
      ],
    ]);
  });
});

test('E23 checks valid fields before refusing waiting or completed booking states', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: [] }), 'GS-1019', []);
    await unchanged(studio, [
      [
        'waiting',
        error(409, 'INVALID_STATE', 'Booking GS-1018 chưa đặt cọc, chưa thể chọn ảnh.'),
        () => api.select(linh, 'GS-1018', { photoIds: [] }),
      ],
      ['waiting malformed field', invalid(MESSAGES.list), () => api.select(linh, 'GS-1018', {})],
      [
        'completed',
        error(409, 'INVALID_STATE', 'Booking GS-1021 đã hoàn thành, không thể đổi ảnh đã chọn.'),
        () => api.select(giaHan, 'GS-1021', { photoIds: [] }),
      ],
      ['completed malformed field', invalid(MESSAGES.list), () => api.select(giaHan, 'GS-1021', {})],
    ]);
  });
});

test('E23 returns hidden 404 for invisible ids and 400 for malformed owner JSON', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(khanh, 'GS-1022', { photoIds: [] }), 'GS-1022', []);
    const invisible = [
      'GS-9999',
      'GS-1024',
      'gs-1022',
      'GS-1022 ',
      'GS-1022\u200b',
      'GS-1022\u0000',
      '%',
      "x' OR '1'='1",
      'x'.repeat(200),
    ];
    await unchanged(studio, [
      ...invisible.map((id) => [
        'invisible id ' + JSON.stringify(id).slice(0, 40),
        missing(id),
        () => api.raw(khanh, encodeURIComponent(id), '{'),
      ]),
      ...['{', 'null', '[]', 'true', '"text"'].map((body) => [
        'invalid JSON object',
        invalid(MESSAGES.json, 'body'),
        () => api.raw(khanh, 'GS-1022', body),
      ]),
      ['missing body', invalid(MESSAGES.list), () => api.raw(khanh, 'GS-1022', undefined)],
    ]);
  });
});

test('R5 concurrent owner choices each return their own complete replacement', LIMIT, async (t) => {
  await withFreshApp(setup, t, async (api, studio) => {
    chosen(studio, await api.select(linh, 'GS-1019', { photoIds: [] }), 'GS-1019', []);
    const choices = [ids('GS-1019', 30), ['GS-1019-P31']];
    const replies = await Promise.all(choices.map((photoIds) => api.select(linh, 'GS-1019', { photoIds })));
    replies.forEach((reply, index) => chosen(studio, reply, 'GS-1019', choices[index]));
    const final = observe(studio, await api.gallery(linh, 'GS-1019'));
    assert.ok(
      choices.some((choice) => isDeepStrictEqual(final, gallery('GS-1019', choice))),
      'the final choice is one complete request',
    );
  });
});

test('R5 saved choices survive new uploads and app recreation without changing photo order', LIMIT, async (t) => {
  await withStudio(setup, t, async (studio) => {
    const selected = ['GS-1020-P01', 'GS-1020-P03'];
    await withApp(studio, async (api) => {
      chosen(studio, await api.select(khanh, 'GS-1020', { photoIds: selected }), 'GS-1020', selected);
      const upload = await api.upload(HA_STAFF, 'GS-1020', [png('later.png', pngWith('later'))]);
      assert.equal(upload.status, 201);
      const expected = gallery('GS-1020', selected).body;
      expected.photos.push({
        id: 'GS-1020-P05',
        fileName: 'later.png',
        url: '/api/photos/GS-1020-P05/file',
        selected: false,
      });
      assert.deepEqual(observe(studio, upload), { ...gallery('GS-1020', selected), status: 201, body: expected });
    });
    await withApp(studio, async (api) => {
      const response = await api.gallery(khanh, 'GS-1020');
      const expected = gallery('GS-1020', selected).body;
      expected.photos.push({
        id: 'GS-1020-P05',
        fileName: 'later.png',
        url: '/api/photos/GS-1020-P05/file',
        selected: false,
      });
      assert.deepEqual(observe(studio, response), { ...gallery('GS-1020', selected), body: expected });
    });
  });
});
