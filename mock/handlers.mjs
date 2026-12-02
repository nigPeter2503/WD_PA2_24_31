// One handler per endpoint of docs/api/, in the order of the contract files.
// Each handler gets ctx = { user, params, query, body, rawBody, headers } and returns [status, body],
// or throws an ApiError. Checks run in the contract's order: 401, 403, 404, 400, 409.

import {
  db, userById, packageById, extraById, conversationById, proposalById, bookingById, paymentById, bookingNumber,
  conversationView, bookingView, bookingShort, paymentView, jobView, reminderView, galleryView, allPackages,
} from './store.mjs';
import { BREAK, buildMilestones, clashReasons, suggestTimes, scheduleFieldErrors } from './schedule.mjs';
import {
  ApiError, unauthorized, forbidden, notFound, conflict, checkFields, isBlank, isPresent, charCount,
  isDate, isTime, isEmail, toMinutes, dateVN, formatMoment, nowMoment, momentOf, clone, parseMultipart,
  MSG_DATE, MSG_TIME,
} from './util.mjs';

const FAILED_PAYMENT = 'Thanh toán chưa thành công, bạn có thể thử lại.';
const SLOT_TAKEN = 'Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.';
const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** 401 without a known user, 403 when the user's role is not one of `roles`. */
function allow(ctx, ...roles) {
  if (!ctx.user) throw unauthorized();
  if (!roles.includes(ctx.user.role)) throw forbidden();
  return ctx.user;
}

/** Message for an optional text of at most 1000 characters, or null. */
function optionalTextError(text, message) {
  if (!isPresent(text)) return null;
  return typeof text !== 'string' || charCount(text.trim()) > 1000 ? message : null;
}

const trimmedOrNull = (text) => (typeof text === 'string' && text.trim() ? text.trim() : null);

function extraIdsError(ids) {
  if (!isPresent(ids)) return null;
  if (!Array.isArray(ids) || ids.some((id) => !extraById(id))) return 'Dịch vụ thêm không có trong danh mục.';
  if (ids.length > 3) return 'Chọn tối đa 3 dịch vụ thêm.';
  if (new Set(ids).size !== ids.length) return 'Mỗi dịch vụ thêm chỉ được chọn một lần.';
  return null;
}

// ================================================================ 01-auth.md

export function login(ctx) {
  const { email, password } = ctx.body;
  const fields = {};
  if (typeof email !== 'string' || email.trim() === '') fields.email = 'Vui lòng nhập e-mail.';
  else if (!isEmail(email.trim())) fields.email = 'E-mail không hợp lệ.';
  if (typeof password !== 'string' || password === '') fields.password = 'Vui lòng nhập mật khẩu.';
  else if (charCount(password) > 64) fields.password = 'Mật khẩu tối đa 64 ký tự.';
  checkFields(fields);
  const wanted = email.trim().toLowerCase();
  const user = db.users.find((u) => u.password && u.email && u.email.toLowerCase() === wanted && u.password === password);
  if (!user) throw new ApiError(401, 'INVALID_CREDENTIALS', 'E-mail hoặc mật khẩu không đúng.');
  return [200, { token: `token-${user.id}`, user: { id: user.id, name: user.name, role: user.role } }];
}

// ================================================================ 02-catalog.md

export function getCatalog() {
  return [200, db.catalog];
}

// ================================================================ 03-conversations.md

const SETTLED = ['Đã chốt lịch', 'Hoàn thành'];

/** The conversation, if the caller may see it (a customer only their own). */
function visibleConversation(ctx, id) {
  const c = conversationById(id);
  if (!c || (ctx.user.role === 'customer' && c.customerId !== ctx.user.id)) throw notFound(`Không tìm thấy cuộc trò chuyện ${id}.`);
  return c;
}

function addMessage(c, fields) {
  const message = {
    id: `${c.id}-m${c.messages.length + 1}`, kind: 'text', text: null, sentAt: nowMoment(), request: null, proposalId: null, ...fields,
  };
  c.messages.push(message);
  return message;
}

export function listConversations(ctx) {
  const user = allow(ctx, 'customer', 'admin');
  const list = db.conversations
    .filter((c) => user.role === 'admin' || c.customerId === user.id)
    .map((c) => conversationView(c, false))
    .sort((a, b) => (b.lastMessageAt || '').localeCompare(a.lastMessageAt || ''));
  return [200, list];
}

export function getConversation(ctx) {
  allow(ctx, 'customer', 'admin');
  return [200, conversationView(visibleConversation(ctx, ctx.params.id), true)];
}

export function postMessage(ctx) {
  const user = allow(ctx, 'customer', 'admin');
  const c = visibleConversation(ctx, ctx.params.id);
  const b = ctx.body;
  const fields = {};
  const isRequest = b.kind === 'request';
  if (b.kind !== 'text' && !isRequest) fields.kind = 'Loại tin nhắn không hợp lệ.';
  else if (isRequest && user.role !== 'customer') fields.kind = 'Chỉ khách hàng mới gửi được yêu cầu đặt lịch.';

  if (b.kind === 'text') {
    const text = typeof b.text === 'string' ? b.text.trim() : '';
    if (!text) fields.text = 'Vui lòng nhập nội dung tin nhắn.';
    else if (charCount(text) > 1000) fields.text = 'Tin nhắn tối đa 1000 ký tự.';
  }
  if (isRequest && user.role === 'customer') {
    const textError = optionalTextError(b.text, 'Tin nhắn tối đa 1000 ký tự.');
    if (textError) fields.text = textError;
    const shootTypes = allPackages().map((p) => p.shootType);
    if (isBlank(b.shootType)) fields.shootType = 'Vui lòng chọn loại buổi chụp.';
    else if (!shootTypes.includes(b.shootType)) fields.shootType = 'Loại buổi chụp không có trong danh mục.';
    if (!isDate(b.date)) fields.date = MSG_DATE;
    const { openTime, closeTime } = db.settings;
    if (!isTime(b.time)) fields.time = MSG_TIME;
    else if (toMinutes(b.time) < toMinutes(openTime) || toMinutes(b.time) >= toMinutes(closeTime)) {
      fields.time = `Giờ mong muốn phải trong giờ mở cửa ${openTime}–${closeTime}.`;
    }
    const extraError = extraIdsError(b.extraIds);
    if (extraError) fields.extraIds = extraError;
  }
  checkFields(fields);

  if (isRequest) {
    const extras = (b.extraIds || []).map((id) => ({ id, name: extraById(id).name }));
    addMessage(c, {
      kind: 'request', senderId: user.id, text: trimmedOrNull(b.text),
      request: { shootType: b.shootType, date: b.date, time: b.time, extras },
    });
  } else {
    addMessage(c, { kind: 'text', senderId: user.id, text: b.text.trim() });
  }
  if (!SETTLED.includes(c.status)) c.status = user.role === 'customer' ? 'Chưa trả lời' : 'Đang tư vấn';
  return [201, conversationView(c, true)];
}

export function postProposal(ctx) {
  const user = allow(ctx, 'admin');
  const c = visibleConversation(ctx, ctx.params.id);
  const b = ctx.body;
  const fields = scheduleFieldErrors(b);
  const textError = optionalTextError(b.text, 'Tin nhắn tối đa 1000 ký tự.');
  if (textError) fields.text = textError;
  checkFields(fields);

  if (c.status === 'Hoàn thành') throw conflict('INVALID_STATE', 'Cuộc trò chuyện đã hoàn thành.');
  if (c.status === 'Đã chốt lịch' || c.agreedProposalId) throw conflict('INVALID_STATE', 'Khách đã chốt lịch, hãy đổi giờ trên booking.');
  if (db.proposals.some((p) => p.conversationId === c.id && p.status === 'Chờ trả lời')) {
    throw conflict('INVALID_STATE', 'Đang có đề xuất chờ khách trả lời.');
  }
  const milestones = buildMilestones(b);
  const reasons = clashReasons(b.date, milestones);
  if (reasons.length) throw conflict('SCHEDULE_CLASH', `Không thể đề xuất ${b.time} ngày ${dateVN(b.date)}: ${reasons.join(' ')}`);

  const count = db.proposals.filter((p) => p.conversationId === c.id).length;
  const proposal = { id: `${c.id}-p${count + 1}`, conversationId: c.id, status: 'Chờ trả lời', date: b.date, packageId: b.packageId, milestones };
  db.proposals.push(proposal);
  addMessage(c, { kind: 'proposal', senderId: user.id, text: trimmedOrNull(b.text), proposalId: proposal.id });
  c.status = 'Đang tư vấn';
  return [201, conversationView(c, true)];
}

export function answerProposal(ctx) {
  const user = allow(ctx, 'customer');
  const proposal = proposalById(ctx.params.id);
  const c = proposal ? conversationById(proposal.conversationId) : null;
  if (!proposal || !c || c.customerId !== user.id) throw notFound(`Không tìm thấy đề xuất ${ctx.params.id}.`);
  const b = ctx.body;
  const fields = {};
  if (b.answer !== 'agree' && b.answer !== 'decline') fields.answer = 'Vui lòng chọn đồng ý hoặc từ chối.';
  const textError = optionalTextError(b.text, 'Tin nhắn tối đa 1000 ký tự.');
  if (textError) fields.text = textError;
  checkFields(fields);
  if (proposal.status !== 'Chờ trả lời') throw conflict('INVALID_STATE', 'Đề xuất này đã được trả lời.');

  if (b.answer === 'agree') {
    proposal.status = 'Đã đồng ý';
    c.status = 'Đã chốt lịch';
    c.agreedProposalId = proposal.id;
  } else {
    proposal.status = 'Đã từ chối';
    c.status = 'Đang tư vấn';
  }
  addMessage(c, { kind: 'answer', senderId: user.id, text: trimmedOrNull(b.text), proposalId: proposal.id });
  return [200, conversationView(c, true)];
}

// ================================================================ 04-schedule.md

export function getResources(ctx) {
  allow(ctx, 'admin');
  const date = ctx.query.get('date');
  if (!isDate(date)) checkFields({ date: MSG_DATE });
  const jobs = db.jobs.filter((j) => j.date === date).sort((a, b) => toMinutes(a.from) - toMinutes(b.from));
  const busyView = (j) => ({ from: j.from, to: j.to, label: j.title, bookingId: j.bookingId });
  return [200, {
    date,
    openTime: db.settings.openTime,
    closeTime: db.settings.closeTime,
    breaks: [{ ...BREAK }],
    staff: db.users.filter((u) => u.role === 'staff').map((u) => ({
      id: u.id, name: u.name, skill: u.skill, busy: jobs.filter((j) => j.staffId === u.id).map(busyView),
    })),
    rooms: db.rooms.map((r) => ({ id: r.id, name: r.name, busy: jobs.filter((j) => j.place === r.name).map(busyView) })),
  }];
}

export function checkSchedule(ctx) {
  allow(ctx, 'admin');
  const b = ctx.body;
  checkFields(scheduleFieldErrors(b));
  const milestones = buildMilestones(b);
  const reasons = clashReasons(b.date, milestones);
  return [200, {
    date: b.date,
    time: b.time,
    clash: reasons.length > 0,
    milestones,
    reasons,
    suggestions: reasons.length ? suggestTimes(b.date, b) : [],
  }];
}

// ================================================================ 05-bookings.md

/** The booking, if the caller may see it (a customer only their own). */
function visibleBooking(ctx, id) {
  const b = bookingById(id);
  if (!b || (ctx.user.role === 'customer' && b.customerId !== ctx.user.id)) throw notFound(`Không tìm thấy booking ${id}.`);
  return b;
}

const reminderText = (bk) => {
  const parts = bk.milestones.map((m) => (m.kind === 'makeup'
    ? `makeup ${m.from}–${m.to} với ${m.staffName}`
    : `chụp ${m.from}–${m.to} với ${m.staffName} tại ${m.place}`));
  return `Nhắc lịch ${bk.id}: ${parts.join(', ')}, ngày ${dateVN(bk.date)}.`;
};

const earliestMoment = (bk) => momentOf(bk.date, bk.milestones[0].from);

export function createBooking(ctx) {
  allow(ctx, 'admin');
  const b = ctx.body;
  const fields = {};
  let c = null;
  if (isBlank(b.conversationId)) fields.conversationId = 'Vui lòng chọn cuộc trò chuyện.';
  else if (!(c = conversationById(b.conversationId))) fields.conversationId = 'Không tìm thấy cuộc trò chuyện này.';
  const extraError = extraIdsError(b.extraIds);
  if (extraError) fields.extraIds = extraError;
  const proposal = c?.agreedProposalId ? proposalById(c.agreedProposalId) : null;
  const pkg = proposal ? packageById(proposal.packageId) : null;
  const perPerson = pkg?.priceUnit === 'người';
  if (perPerson && !(Number.isInteger(b.groupSize) && b.groupSize >= 10 && b.groupSize <= 60)) {
    fields.groupSize = 'Gói tính giá theo người, vui lòng nhập số người từ 10 đến 60.';
  }
  const noteError = optionalTextError(b.note, 'Ghi chú tối đa 1000 ký tự.');
  if (noteError) fields.note = noteError;
  checkFields(fields);

  if (c.bookingId) throw conflict('ALREADY_EXISTS', `Cuộc trò chuyện này đã có booking ${c.bookingId}.`);
  if (!proposal) throw conflict('NOT_AGREED', 'Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking.');

  const extraIds = b.extraIds || [];
  const groupSize = perPerson ? b.groupSize : null;
  const price = pkg.price * (groupSize ?? 1) + extraIds.reduce((sum, id) => sum + extraById(id).price, 0);
  const deposit = Math.round((price * 3) / 10000) * 1000;
  const number = Math.max(...db.bookings.map((bk) => bookingNumber(bk.id))) + 1;
  const booking = {
    id: `GS-${number}`, status: 'Chờ cọc 30%', paymentStatus: 'Chưa thanh toán', customerId: c.customerId, conversationId: c.id,
    packageId: pkg.id, groupSize, extraIds: [...extraIds], date: proposal.date, milestones: clone(proposal.milestones),
    price, deposit, remainder: price - deposit, note: trimmedOrNull(b.note), finalLink: null,
  };
  db.bookings.push(booking);
  c.bookingId = booking.id;
  return [201, bookingView(booking)];
}

export function listBookings(ctx) {
  const user = allow(ctx, 'customer', 'admin');
  const list = db.bookings
    .filter((b) => user.role === 'admin' || b.customerId === user.id)
    .sort((a, b) => bookingNumber(b.id) - bookingNumber(a.id))
    .map(bookingView);
  return [200, list];
}

export function getBooking(ctx) {
  allow(ctx, 'customer', 'admin');
  return [200, bookingView(visibleBooking(ctx, ctx.params.id))];
}

export function patchBooking(ctx) {
  allow(ctx, 'admin');
  const bk = visibleBooking(ctx, ctx.params.id);
  const b = ctx.body;
  const changesTime = isPresent(b.date) || isPresent(b.time);
  const cancels = isPresent(b.status);
  const fields = {};
  if (!changesTime && !cancels) fields.date = 'Vui lòng chọn ngày và giờ mới, hoặc hủy booking.';
  else if (changesTime && cancels) fields.status = 'Không thể vừa đổi giờ vừa hủy booking.';
  else if (cancels) {
    if (b.status !== 'Đã hủy') fields.status = 'Chỉ có thể đổi trạng thái sang Đã hủy.';
  } else {
    if (!isDate(b.date)) fields.date = MSG_DATE;
    if (!isTime(b.time)) fields.time = MSG_TIME;
  }
  checkFields(fields);
  if (bk.status === 'Hoàn thành') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hoàn thành, không thể đổi giờ hoặc hủy.`);
  if (bk.status === 'Đã hủy') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hủy, không thể đổi giờ hoặc hủy.`);

  if (cancels) {
    bk.status = 'Đã hủy';
    for (const p of db.payments) {
      if (p.bookingId === bk.id && p.status === 'Chờ thanh toán') {
        p.status = 'Thất bại';
        p.message = FAILED_PAYMENT;
      }
    }
    db.jobs = db.jobs.filter((j) => j.bookingId !== bk.id);
    db.reminders = db.reminders.filter((r) => r.bookingId !== bk.id);
    return [200, bookingView(bk)];
  }

  const makeup = bk.milestones.find((m) => m.kind === 'makeup');
  const shoot = bk.milestones.find((m) => m.kind === 'shoot');
  const milestones = buildMilestones({
    time: b.time, packageId: bk.packageId, makeupArtistId: makeup ? makeup.staffId : null,
    photographerId: shoot.staffId, roomId: shoot.roomId,
  });
  const reasons = clashReasons(b.date, milestones, bk.id);
  if (reasons.length) throw conflict('SCHEDULE_CLASH', `Không đổi được giờ: ${reasons.join(' ')}`);

  const oldStart = earliestMoment(bk);
  bk.date = b.date;
  bk.milestones = milestones;
  const newStart = earliestMoment(bk);
  for (const job of db.jobs.filter((j) => j.bookingId === bk.id)) {
    const m = milestones.find((x) => x.kind === job.kind);
    Object.assign(job, { date: bk.date, from: m.from, to: m.to, place: m.place });
  }
  for (const r of db.reminders.filter((x) => x.bookingId === bk.id)) {
    // the reminder keeps how long before the shoot it goes out
    r.sendAt = formatMoment(newStart - (oldStart - Date.parse(r.sendAt)));
    r.text = reminderText(bk);
  }
  return [200, bookingView(bk)];
}

export function putFinalLink(ctx) {
  allow(ctx, 'admin');
  const bk = visibleBooking(ctx, ctx.params.id);
  const link = typeof ctx.body.finalLink === 'string' ? ctx.body.finalLink.trim() : '';
  if (!/^https?:\/\/\S+$/.test(link)) checkFields({ finalLink: 'Vui lòng nhập link file ảnh (bắt đầu bằng http:// hoặc https://).' });
  if (charCount(link) > 500) checkFields({ finalLink: 'Link tối đa 500 ký tự.' });
  if (bk.status === 'Đã hủy') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hủy.`);
  if (bk.paymentStatus !== 'Đã thanh toán đủ') throw conflict('INVALID_STATE', 'Chỉ thêm link file khi booking đã thanh toán đủ.');
  bk.finalLink = link;
  return [200, bookingView(bk)];
}

export function receivePhotos(ctx) {
  allow(ctx, 'customer');
  const bk = visibleBooking(ctx, ctx.params.id);
  if (bk.status === 'Hoàn thành') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hoàn thành.`);
  if (bk.status === 'Đã hủy') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hủy.`);
  if (bk.status !== 'Đã đặt lịch' || bk.paymentStatus !== 'Đã thanh toán đủ' || !bk.finalLink) {
    throw conflict('INVALID_STATE', 'Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh.');
  }
  bk.status = 'Hoàn thành';
  const c = bk.conversationId ? conversationById(bk.conversationId) : null;
  if (c) c.status = 'Hoàn thành';
  return [200, bookingView(bk)];
}

// ================================================================ 06-payments.md

/** The payment, if the caller may see it (a customer only the payments of their bookings). */
function visiblePayment(ctx, id) {
  const p = paymentById(id);
  const bk = p ? bookingById(p.bookingId) : null;
  if (!p || !bk || (ctx.user.role === 'customer' && bk.customerId !== ctx.user.id)) throw notFound(`Không tìm thấy giao dịch ${id}.`);
  return { payment: p, booking: bk };
}

function holdSlot(bk) {
  const pkg = packageById(bk.packageId);
  const title = `${pkg.shootType} · ${userById(bk.customerId).name}`;
  db.jobs = db.jobs.filter((j) => j.bookingId !== bk.id);
  for (const m of bk.milestones) {
    db.jobs.push({
      id: `${bk.id}-${m.kind}`, staffId: m.staffId, bookingId: bk.id, kind: m.kind, title,
      date: bk.date, from: m.from, to: m.to, place: m.place, status: 'Chưa bắt đầu',
    });
  }
  const count = db.reminders.filter((r) => r.bookingId === bk.id).length;
  db.reminders.push({
    id: `${bk.id}-R${count + 1}`,
    bookingId: bk.id,
    sendAt: formatMoment(earliestMoment(bk) - db.settings.reminderHoursBefore * 3600 * 1000),
    channels: ['Email', 'Trong tài khoản'],
    emailStatus: 'Chờ gửi',
    text: reminderText(bk),
  });
}

export function startPayment(ctx) {
  allow(ctx, 'customer');
  const bk = visibleBooking(ctx, ctx.params.id);
  const kind = ctx.body.kind;
  if (kind !== 'deposit' && kind !== 'remainder') checkFields({ kind: 'Vui lòng chọn loại thanh toán: deposit hoặc remainder.' });
  if (bk.status === 'Đã hủy') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hủy.`);
  if (kind === 'deposit') {
    if (bk.paymentStatus !== 'Chưa thanh toán') throw conflict('INVALID_STATE', `Booking ${bk.id} đã thanh toán cọc.`);
    if (clashReasons(bk.date, bk.milestones, bk.id).length) throw conflict('SCHEDULE_CLASH', SLOT_TAKEN);
  } else {
    if (bk.paymentStatus === 'Chưa thanh toán') throw conflict('INVALID_STATE', 'Cần thanh toán cọc 30% trước khi thanh toán phần còn lại.');
    if (bk.paymentStatus === 'Đã thanh toán đủ') throw conflict('INVALID_STATE', `Booking ${bk.id} đã thanh toán đủ.`);
  }

  const ofBooking = db.payments.filter((p) => p.bookingId === bk.id);
  for (const p of ofBooking) {
    if (p.status === 'Chờ thanh toán') {
      p.status = 'Thất bại';
      p.message = FAILED_PAYMENT;
    }
  }
  const payment = {
    id: `pay-${bookingNumber(bk.id)}-${ofBooking.length + 1}`, bookingId: bk.id, kind,
    amount: kind === 'deposit' ? bk.deposit : bk.remainder, status: 'Chờ thanh toán', message: null,
  };
  db.payments.push(payment);
  return [201, { payment: paymentView(payment), redirectUrl: `/#/test-payment/${payment.id}` }];
}

export function getPayment(ctx) {
  allow(ctx, 'customer', 'admin');
  const { payment, booking } = visiblePayment(ctx, ctx.params.id);
  return [200, { payment: paymentView(payment), booking: bookingShort(booking) }];
}

export function completePayment(ctx) {
  allow(ctx, 'customer');
  const { payment, booking } = visiblePayment(ctx, ctx.params.id);
  const result = ctx.body.result;
  if (result !== 'success' && result !== 'failed') checkFields({ result: 'Vui lòng chọn kết quả: success hoặc failed.' });
  if (payment.status !== 'Chờ thanh toán') throw conflict('INVALID_STATE', 'Giao dịch này đã kết thúc.');

  if (result === 'failed') {
    payment.status = 'Thất bại';
    payment.message = FAILED_PAYMENT;
  } else if (payment.kind === 'deposit') {
    if (clashReasons(booking.date, booking.milestones, booking.id).length) {
      payment.status = 'Thất bại';
      payment.message = SLOT_TAKEN;
    } else {
      payment.status = 'Thành công';
      payment.message = 'Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.';
      booking.status = 'Đã đặt lịch';
      booking.paymentStatus = 'Đã cọc 30%';
      holdSlot(booking);
    }
  } else {
    payment.status = 'Thành công';
    payment.message = 'Thanh toán phần còn lại thành công.';
    booking.paymentStatus = 'Đã thanh toán đủ';
  }
  return [200, { payment: paymentView(payment), booking: bookingShort(booking), returnUrl: `/#/payments/${payment.id}` }];
}

// ================================================================ 07-jobs.md

const JOB_STATUSES = ['Chưa bắt đầu', 'Đang thực hiện', 'Đã xong'];

export function listJobs(ctx) {
  const user = allow(ctx, 'staff');
  const list = db.jobs
    .filter((j) => j.staffId === user.id)
    .sort((a, b) => a.date.localeCompare(b.date) || toMinutes(a.from) - toMinutes(b.from))
    .map(jobView);
  return [200, list];
}

export function patchJob(ctx) {
  const user = allow(ctx, 'staff');
  const job = db.jobs.find((j) => j.id === ctx.params.id);
  if (!job || job.staffId !== user.id) throw notFound(`Không tìm thấy công việc ${ctx.params.id}.`);
  if (!JOB_STATUSES.includes(ctx.body.status)) {
    checkFields({ status: 'Trạng thái phải là Chưa bắt đầu, Đang thực hiện hoặc Đã xong.' });
  }
  job.status = ctx.body.status;
  return [200, jobView(job)];
}

// ================================================================ 08-photos.md

/** The booking, if the caller may see its gallery: own (customer), assigned (staff) or any (admin). */
function galleryBooking(ctx, id) {
  const bk = bookingById(id);
  const { role, id: userId } = ctx.user;
  const visible = bk && (role === 'admin'
    || (role === 'customer' && bk.customerId === userId)
    || (role === 'staff' && db.jobs.some((j) => j.bookingId === bk.id && j.staffId === userId)));
  if (!visible) throw notFound(`Không tìm thấy booking ${id}.`);
  return bk;
}

const isPng = (data) => data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
const isJpeg = (data) => data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

export function getPhotos(ctx) {
  allow(ctx, 'customer', 'staff', 'admin');
  return [200, galleryView(galleryBooking(ctx, ctx.params.id))];
}

export function uploadPhotos(ctx) {
  allow(ctx, 'staff');
  const bk = galleryBooking(ctx, ctx.params.id);
  const files = parseMultipart(ctx.rawBody, ctx.headers['content-type'])
    .filter((part) => part.name === 'photos' && part.filename !== null);
  if (files.length === 0) checkFields({ photos: 'Vui lòng chọn ít nhất một ảnh.' });
  if (files.length > 10) checkFields({ photos: 'Mỗi lần tải tối đa 10 ảnh.' });
  const okType = (f) => ['image/png', 'image/jpeg'].includes(f.type) && (isPng(f.data) || isJpeg(f.data));
  if (!files.every(okType)) checkFields({ photos: 'Chỉ nhận ảnh PNG hoặc JPEG.' });
  if (files.some((f) => f.data.length > MAX_FILE_BYTES)) checkFields({ photos: 'Mỗi ảnh tối đa 5 MB.' });
  if (bk.status !== 'Đã đặt lịch') throw conflict('INVALID_STATE', 'Chỉ thêm ảnh xem trước khi booking ở trạng thái Đã đặt lịch.');

  const samples = db.catalog.samples.map((s) => s.imageUrl);
  let count = db.photos.filter((p) => p.bookingId === bk.id).length;
  for (const f of files) {
    count += 1;
    db.photos.push({
      id: `${bk.id}-P${String(count).padStart(2, '0')}`, bookingId: bk.id, fileName: f.filename,
      url: samples[(count - 1) % samples.length], selected: false,
    });
  }
  return [201, galleryView(bk)];
}

export function putSelection(ctx) {
  allow(ctx, 'customer');
  const bk = visibleBooking(ctx, ctx.params.id);
  const ids = ctx.body.photoIds;
  const photos = db.photos.filter((p) => p.bookingId === bk.id);
  const limit = packageById(bk.packageId).editedPhotos;
  if (!Array.isArray(ids)) checkFields({ photoIds: 'Vui lòng gửi danh sách ảnh đã chọn.' });
  if (ids.length > limit) checkFields({ photoIds: `Gói của bạn cho chọn tối đa ${limit} ảnh.` });
  const stranger = ids.find((id) => !photos.some((p) => p.id === id));
  if (stranger !== undefined) checkFields({ photoIds: `Ảnh ${stranger} không thuộc booking này.` });
  if (new Set(ids).size !== ids.length) checkFields({ photoIds: 'Mỗi ảnh chỉ được chọn một lần.' });
  if (bk.status === 'Chờ cọc 30%') throw conflict('INVALID_STATE', `Booking ${bk.id} chưa đặt cọc, chưa thể chọn ảnh.`);
  if (bk.status === 'Hoàn thành') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hoàn thành, không thể đổi ảnh đã chọn.`);
  if (bk.status === 'Đã hủy') throw conflict('INVALID_STATE', `Booking ${bk.id} đã hủy.`);
  for (const p of photos) p.selected = ids.includes(p.id);
  return [200, galleryView(bk)];
}

// ================================================================ 09-reminders.md

export function listReminders(ctx) {
  const user = allow(ctx, 'customer');
  const own = new Set(db.bookings.filter((b) => b.customerId === user.id).map((b) => b.id));
  const list = db.reminders
    .filter((r) => own.has(r.bookingId))
    .sort((a, b) => Date.parse(a.sendAt) - Date.parse(b.sendAt))
    .map(reminderView);
  return [200, list];
}

// ================================================================ 10-admin.md

const adminView = (u) => ({ id: u.id, name: u.name, email: u.email });

export function listAdmins(ctx) {
  allow(ctx, 'superadmin');
  return [200, db.users.filter((u) => u.role === 'admin').map(adminView)];
}

export function createAdmin(ctx) {
  allow(ctx, 'superadmin');
  const { name, email, password } = ctx.body;
  const fields = {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName) fields.name = 'Vui lòng nhập họ tên.';
  else if (charCount(cleanName) > 100) fields.name = 'Họ tên tối đa 100 ký tự.';
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  if (!cleanEmail) fields.email = 'Vui lòng nhập e-mail.';
  else if (!isEmail(cleanEmail)) fields.email = 'E-mail không hợp lệ.';
  if (typeof password !== 'string' || charCount(password) < 8 || charCount(password) > 64) fields.password = 'Mật khẩu từ 8 đến 64 ký tự.';
  checkFields(fields);
  if (db.users.some((u) => u.email && u.email.toLowerCase() === cleanEmail.toLowerCase())) {
    throw conflict('ALREADY_EXISTS', 'E-mail này đã được dùng cho một tài khoản khác.');
  }
  const base = `u-${cleanEmail.slice(0, cleanEmail.indexOf('@')).toLowerCase()}`;
  let id = base;
  for (let n = 2; userById(id); n += 1) id = `${base}-${n}`;
  const admin = { id, name: cleanName, role: 'admin', email: cleanEmail, password };
  db.users.push(admin);
  return [201, adminView(admin)];
}

export function getSettings(ctx) {
  allow(ctx, 'superadmin');
  return [200, { ...db.settings }];
}

export function putSettings(ctx) {
  allow(ctx, 'superadmin');
  const { openTime, closeTime, reminderHoursBefore } = ctx.body;
  const fields = {};
  if (!isTime(openTime)) fields.openTime = MSG_TIME;
  if (!isTime(closeTime)) fields.closeTime = MSG_TIME;
  else if (isTime(openTime) && toMinutes(closeTime) <= toMinutes(openTime)) fields.closeTime = 'Giờ đóng cửa phải sau giờ mở cửa.';
  if (!Number.isInteger(reminderHoursBefore) || reminderHoursBefore < 1 || reminderHoursBefore > 72) {
    fields.reminderHoursBefore = 'Số giờ nhắc trước phải là số nguyên từ 1 đến 72.';
  }
  checkFields(fields);
  db.settings = { openTime, closeTime, reminderHoursBefore };
  return [200, { ...db.settings }];
}
