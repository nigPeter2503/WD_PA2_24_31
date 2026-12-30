import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { seed } from '../../src/seed.js';
import { setUpC2a } from './c2a-fixtures.js';
import { PLANS } from './c4-fixtures.js';
import { withHttpServer } from './http.js';

export { changedTables, readState } from './c2a-fixtures.js';

export const actors = {
  linh: ['u-linh', 'customer'],
  khanh: ['u-khanh', 'customer'],
  admin: ['u-thao', 'admin'],
  staff: ['u-tuan', 'staff'],
  superadmin: ['u-superadmin', 'superadmin'],
};

const gateway = {
  tmnCode: 'GSRTEST1',
  payUrl: 'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html',
  returnUrl: 'http://localhost:4173/payment-return.html',
};

export const depositBooking = {
  id: 'GS-1018',
  status: 'Chờ cọc 30%',
  paymentStatus: 'Chưa thanh toán',
};

export function payment(bookingId, amount, extra = {}) {
  return {
    id: 'pay-' + bookingId.slice(3) + '-1',
    bookingId,
    amount,
    kind: 'deposit',
    status: 'Chờ thanh toán',
    outcome: 'waiting',
    needsReview: false,
    canRetry: true,
    message: null,
    expiresAt: null,
    ...extra,
  };
}

export const paid = {
  payment: payment('GS-1019', 540000, {
    status: 'Thành công',
    outcome: 'applied',
    canRetry: false,
    message: 'Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.',
  }),
  booking: { id: 'GS-1019', status: 'Đã đặt lịch', paymentStatus: 'Đã cọc 30%' },
};

export const errors = {
  unauthorized: { code: 'UNAUTHORIZED', message: 'Bạn cần đăng nhập để tiếp tục.' },
  forbidden: { code: 'FORBIDDEN', message: 'Tài khoản của bạn không có quyền thực hiện thao tác này.' },
  invalidKind: {
    code: 'VALIDATION_ERROR',
    message: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
    fields: { kind: 'Vui lòng chọn loại thanh toán: deposit hoặc remainder.' },
  },
  paid: { code: 'INVALID_STATE', message: 'Booking GS-1019 đã thanh toán cọc.' },
  pending: {
    code: 'PAYMENT_PENDING',
    message:
      'Giao dịch pay-1018-1 chưa có kết quả từ cổng thanh toán. Vui lòng không thanh toán lại, studio sẽ đối soát.',
  },
  server: { code: 'SERVER_ERROR', message: 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.' },
};

export function assertBody(response, status, expected, label) {
  assert.equal(response.status, status, label + ' status');
  assert.equal(response.type, 'application/json', label + ' content type');
  // Never print an unexpected payment object, redirect URL or JWT.
  assert.ok(isDeepStrictEqual(response.body, expected), label + ' contract response body');
}

export function assertError(response, status, error) {
  assertBody(response, status, { error }, error.code);
}

function apiFor(client, jwtSecret) {
  function request(method, path, actor = null) {
    const result = client[method](path).timeout({ response: 8000, deadline: 12000 });
    if (actor) {
      const [id, role] = actor;
      result.set(
        'Authorization',
        'Bearer ' +
          jwt.sign({ role }, jwtSecret, {
            algorithm: 'HS256',
            subject: id,
            expiresIn: '8h',
          }),
      );
    }
    return result;
  }
  return {
    request,
    start(bookingId = 'GS-1018', actor = actors.linh, body = { kind: 'deposit' }) {
      return request('post', '/api/bookings/' + bookingId + '/payments', actor)
        .set('Content-Type', 'application/json')
        .send(body);
    },
    read(id = 'pay-1019-1', actor = actors.linh) {
      return request('get', '/api/payments/' + id, actor);
    },
  };
}

export async function scenario(work) {
  const studio = await setUpC2a();
  studio.config.vnpay = { ...gateway, hashSecret: randomBytes(32).toString('hex') };
  function withApp(callback, vnpay = studio.config.vnpay) {
    const config = { ...studio.config, vnpay };
    return withHttpServer(createApp({ config, pool: studio.pool }), (client) =>
      callback(apiFor(client, config.jwtSecret)),
    );
  }
  try {
    await seed(studio.config);
    await withApp(async (api) => {
      const existing = await api.request('get', '/api/bookings/GS-1018', actors.linh);
      assert.equal(existing.status, 200, 'Seeded booking HTTP preflight');
      await work({ ...studio, api, withApp, reseed: () => seed(studio.config) });
    });
  } finally {
    await studio.tearDown();
  }
}

export async function createStoryBooking(api) {
  const proposal = await api
    .request('post', '/api/conversations/c-linh/proposals', actors.admin)
    .send(PLANS.premium.body);
  assert.equal(proposal.status, 201, 'E06 story proposal');
  const proposalId = proposal.body.messages?.findLast(({ kind }) => kind === 'proposal')?.proposal?.id;
  assert.ok(typeof proposalId === 'string', 'E06 returns proposal ID');
  const agreed = await api
    .request('post', '/api/proposals/' + encodeURIComponent(proposalId) + '/answer', actors.linh)
    .send({ answer: 'agree', text: null });
  assert.equal(agreed.status, 200, 'E07 customer agreement');
  const booking = await api
    .request('post', '/api/bookings', actors.admin)
    .send({ conversationId: 'c-linh', extraIds: [] });
  assert.equal(booking.status, 201, 'E10 agreed booking creation');
  assert.equal(booking.body.id, 'GS-1024');
}

export function assertStart(response, bookingId = 'GS-1018', amount = 207000, status = 201) {
  assert.equal(response.status, status, 'Authorized E16 deposit status for ' + bookingId);
  const expected = payment(bookingId, amount);
  const { payment: payload, redirectUrl } = response.body ?? {};
  assert.ok(
    Number.isFinite(Date.parse(payload?.expiresAt)) && Date.parse(payload.expiresAt) > Date.now(),
    'Real-clock expiry is in the future',
  );
  assertBody(
    response,
    status,
    {
      payment: { ...expected, expiresAt: payload.expiresAt },
      redirectUrl,
    },
    'E16 start or continuation',
  );
  assert.ok(typeof redirectUrl === 'string' && URL.canParse(redirectUrl), 'Absolute gateway URL');
  const url = new URL(redirectUrl);
  assert.ok(
    url.origin + url.pathname === gateway.payUrl && !url.username && !url.password && !url.hash,
    'Only the configured HTTPS sandbox endpoint receives the redirect',
  );
  const fields = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_CurrCode: 'VND',
    vnp_Locale: 'vn',
    vnp_OrderType: 'other',
    vnp_IpAddr: '127.0.0.1',
    vnp_Amount: String(amount * 100),
    vnp_TmnCode: gateway.tmnCode,
    vnp_ReturnUrl: gateway.returnUrl,
    vnp_OrderInfo: 'GradStudio payment ' + expected.id,
  };
  for (const [name, value] of Object.entries(fields)) {
    assert.ok(isDeepStrictEqual(url.searchParams.getAll(name), [value]), 'Configured outbound field: ' + name);
  }
  assert.equal(url.searchParams.has('vnp_BankCode'), false);
  const reference = url.searchParams.get('vnp_TxnRef');
  assert.ok(/^[a-z\d]{1,100}$/i.test(reference ?? '') && reference !== expected.id, 'Distinct gateway reference');
  assert.ok(
    /^[a-f\d]{128}$/i.test(url.searchParams.get('vnp_SecureHash') ?? ''),
    'Redirect has the declared signature format',
  );
  for (const field of ['vnp_CreateDate', 'vnp_ExpireDate']) {
    assert.ok(/^\d{14}$/.test(url.searchParams.get(field) ?? ''), 'Gateway date format: ' + field);
  }
  return { ...response.body, reference };
}

export async function storedAttempt(studio, bookingId = 'GS-1018') {
  const { rows } = await studio.pool.query(
    'SELECT id, customer_id, kind, amount, currency, merchant_reference, merchant_code, started_at, expires_at, status' +
      ' FROM gradstudio.payments WHERE booking_id = $1 ORDER BY number',
    [bookingId],
  );
  assert.equal(rows.length, 1, 'Exactly one payment attempt');
  return rows[0];
}

export async function assertStoredStart(studio, started, earliest) {
  const row = await storedAttempt(studio, started.payment.bookingId);
  assert.equal(row.id, started.payment.id);
  assert.equal(row.customer_id, actors.linh[0]);
  assert.equal(row.amount, started.payment.amount);
  assert.equal(row.kind, 'deposit');
  assert.equal(row.currency, 'VND');
  assert.equal(row.status, 'Chờ thanh toán');
  assert.ok(row.merchant_reference === started.reference, 'Redirect reference matches the saved attempt');
  assert.ok(row.merchant_code === gateway.tmnCode, 'Saved merchant matches the configured merchant');
  assert.ok(
    row.started_at.getTime() >= earliest - 1000 && row.started_at.getTime() <= Date.now() + 1000,
    'Attempt starts on the real clock instead of the story clock',
  );
  assert.equal(row.expires_at.getTime() - row.started_at.getTime(), 15 * 60 * 1000);
  assert.ok(
    Math.abs(Date.parse(started.payment.expiresAt) - row.expires_at.getTime()) < 1000,
    'Public expiry matches persisted expiry to seconds',
  );
}

export async function ageAttempt(studio, id) {
  const result = await studio.pool.query(
    'UPDATE gradstudio.payments SET started_at = clock_timestamp() - $2::interval,' +
      ' expires_at = clock_timestamp() - $3::interval WHERE id = $1',
    [id, '16 minutes', '1 minute'],
  );
  assert.equal(result.rowCount, 1, 'Expiry fixture updates the existing attempt');
}
