import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actors,
  assertBody,
  assertError,
  changedTables,
  createStoryBooking,
  errors,
  readState,
  scenario,
} from './support/c6a-fixtures.js';
import { PLANS } from './support/c4-fixtures.js';

// docs/api/03-conversations.md, POST /api/conversations: a customer opens the next
// conversation once the earlier one has ended with its booking.

const GIA_HAN = ['u-gia-han', 'customer'];
const GIA_HUY = ['u-gia-huy', 'customer'];
const WISH = {
  shootType: 'Tốt nghiệp cá nhân',
  date: '2026-10-31',
  time: '14:00',
  extraIds: ['ex-gown'],
  text: ' Mình đặt lại ạ. ',
};
const WRITTEN = ['conversations', 'message_request_extras', 'message_requests', 'messages'];

const stillOpen = {
  code: 'ALREADY_EXISTS',
  message: 'Bạn đang có cuộc trò chuyện chưa kết thúc với studio, hãy gửi yêu cầu trong cuộc trò chuyện đó.',
};

function open(api, actor = actors.linh, body = WISH) {
  return api.request('post', '/api/conversations', actor).send(body);
}

async function read(api, path, actor = actors.admin) {
  const response = await api.request('get', path, actor);
  assert.equal(response.status, 200, 'Reading ' + path);
  return response.body;
}

async function change(api, id, body) {
  const response = await api.request('patch', '/api/bookings/' + id, actors.admin).send(body);
  assert.equal(response.status, 200, 'The Admin changes ' + id);
}

function assertOpened(response, id, [customerId, customerName]) {
  assert.equal(response.status, 201, 'The customer opens ' + id);
  const { lastMessageAt } = response.body;
  assert.ok(Number.isFinite(Date.parse(lastMessageAt)), 'The request has its moment');
  assertBody(
    response,
    201,
    {
      id,
      customerId,
      customerName,
      topic: WISH.shootType,
      status: 'Chưa trả lời',
      bookingId: null,
      agreedProposalId: null,
      lastMessage: 'Mình đặt lại ạ.',
      lastMessageAt,
      messages: [
        {
          id: id + '-m1',
          kind: 'request',
          senderId: customerId,
          senderName: customerName,
          senderRole: 'customer',
          text: 'Mình đặt lại ạ.',
          sentAt: lastMessageAt,
          proposal: null,
          request: {
            shootType: WISH.shootType,
            date: WISH.date,
            time: WISH.time,
            extras: [{ id: 'ex-gown', name: 'Thuê áo cử nhân' }],
          },
        },
      ],
    },
    'The new conversation',
  );
}

test('R2 a customer whose booking was cancelled can agree to a new time and get a new booking', () =>
  scenario(async (studio) => {
    const { api } = studio;
    await createStoryBooking(api);
    assertError(await open(api), 409, stillOpen);
    await change(api, 'GS-1024', { status: 'Đã hủy' });
    const oldChat = await read(api, '/api/conversations/c-linh');
    const oldBooking = await read(api, '/api/bookings/GS-1024');
    const before = await readState(studio);
    assertOpened(await open(api), 'c-linh-2', ['u-linh', 'Linh']);
    assert.deepEqual(changedTables(before, await readState(studio)), WRITTEN);
    const listed = await read(api, '/api/conversations', actors.linh);
    assert.deepEqual(listed.map(({ id }) => id).sort(), ['c-linh', 'c-linh-2'], 'The customer sees both conversations');

    const book = () =>
      api.request('post', '/api/bookings', actors.admin).send({ conversationId: 'c-linh-2', extraIds: [] });
    assertError(await book(), 409, {
      code: 'NOT_AGREED',
      message: 'Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking.',
    });
    const proposed = await api
      .request('post', '/api/conversations/c-linh-2/proposals', actors.admin)
      .send(PLANS.premium.body);
    assert.equal(proposed.status, 201, 'The Admin proposes in the new conversation');
    const agreed = await api
      .request('post', '/api/proposals/c-linh-2-p1/answer', actors.linh)
      .send({ answer: 'agree' });
    assert.equal(agreed.status, 200, 'The customer agrees again');
    const booked = await book();
    assert.equal(booked.status, 201, 'The new agreement gives a new booking');
    assert.deepEqual(
      [booked.body.id, booked.body.conversationId, booked.body.status, booked.body.paymentStatus],
      ['GS-1025', 'c-linh-2', 'Chờ cọc 30%', 'Chưa thanh toán'],
    );
    assert.deepEqual(await read(api, '/api/conversations/c-linh'), oldChat, 'The old conversation stays');
    assert.deepEqual(await read(api, '/api/bookings/GS-1024'), oldBooking, 'The cancelled booking stays cancelled');
    assertError(await open(api), 409, stillOpen);
  }));

test('R2 a customer without a conversation or with a finished booking can open one', () =>
  scenario(async ({ api }) => {
    assertOpened(await open(api, GIA_HAN), 'c-gia-han-2', ['u-gia-han', 'Trần Gia Hân']);
    assertOpened(await open(api, GIA_HUY), 'c-gia-huy', ['u-gia-huy', 'Hoàng Gia Huy']);
    assertError(await open(api, GIA_HAN), 409, stillOpen);
  }));

test('R2 of two new conversations at once only one opens', () =>
  scenario(async (studio) => {
    const { api } = studio;
    await createStoryBooking(api);
    await change(api, 'GS-1024', { status: 'Đã hủy' });
    const answers = await Promise.all([open(api), open(api), open(api)]);
    assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409, 409]);
    const own = await read(api, '/api/conversations', actors.linh);
    assert.deepEqual(own.map(({ id }) => id).sort(), ['c-linh', 'c-linh-2']);
  }));

test('S4 only a customer opens a conversation and only for themself', () =>
  scenario(async (studio) => {
    const { api } = studio;
    await createStoryBooking(api);
    await change(api, 'GS-1024', { status: 'Đã hủy' });
    const before = await readState(studio);
    assertError(await open(api, null), 401, errors.unauthorized);
    for (const actor of [actors.admin, actors.staff, actors.superadmin]) {
      assertError(await open(api, actor, {}), 403, errors.forbidden);
    }
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    const forged = { ...WISH, customerId: 'u-khanh', id: 'c-khanh', status: 'Đã chốt lịch', kind: 'text', topic: 'x' };
    assertOpened(await open(api, actors.linh, forged), 'c-linh-2', ['u-linh', 'Linh']);
    assertError(await api.request('get', '/api/conversations/c-linh-2', actors.khanh), 404, {
      code: 'NOT_FOUND',
      message: 'Không tìm thấy cuộc trò chuyện c-linh-2.',
    });
  }));

test('R2 the request of a new conversation is checked before anything is stored', () =>
  scenario(async (studio) => {
    const { api } = studio;
    const before = await readState(studio);
    const wrong = (fields) => ({
      code: 'VALIDATION_ERROR',
      message: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.',
      fields,
    });
    const date = 'Ngày không hợp lệ (dạng YYYY-MM-DD).';
    assertError(
      await open(api, GIA_HUY, {}),
      400,
      wrong({
        shootType: 'Vui lòng chọn loại buổi chụp.',
        date,
        time: 'Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).',
      }),
    );
    assertError(
      await open(api, GIA_HUY, { shootType: 'Đám cưới', date: '2026-02-30', time: '20:00', extraIds: ['x'], text: 5 }),
      400,
      wrong({
        shootType: 'Loại buổi chụp không có trong danh mục.',
        date,
        time: 'Giờ mong muốn phải trong giờ mở cửa 08:00–20:00.',
        extraIds: 'Dịch vụ thêm không có trong danh mục.',
        text: 'Giá trị không đúng kiểu dữ liệu.',
      }),
    );
    assertError(
      await open(api, actors.linh, { ...WISH, text: 'a'.repeat(1001) }),
      400,
      wrong({ text: 'Tin nhắn tối đa 1000 ký tự.' }),
    );
    assert.deepEqual(changedTables(before, await readState(studio)), []);
    assertOpened(await open(api, GIA_HUY), 'c-gia-huy', ['u-gia-huy', 'Hoàng Gia Huy']);
  }));
