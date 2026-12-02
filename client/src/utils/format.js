// Turns the API's values (docs/api/README.md, section 2) into Vietnamese text.
// Dates and moments are read from the string itself, so the time shown is always Vietnam time.

const moneyFormat = new Intl.NumberFormat('vi-VN');

/** 1800000 → '1.800.000đ' */
export function formatMoney(amount) {
  return `${moneyFormat.format(amount)}đ`;
}

/** '2026-10-24' → '24/10/2026' */
export function formatDate(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  return match ? `${match[3]}/${match[2]}/${match[1]}` : date;
}

/** '2026-10-20T17:20:00+07:00' → '17:20 · 20/10/2026' */
export function formatMoment(moment) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(moment ?? '');
  return match ? `${match[4]}:${match[5]} · ${match[3]}/${match[2]}/${match[1]}` : moment;
}

/** Counts characters the way the API does (code points, not UTF-16 units). */
export function countCharacters(text) {
  return [...text].length;
}

const milestoneNames = { makeup: 'Makeup', shoot: 'Chụp' };

/** A proposal milestone in words: 'Makeup 13:00–14:00 với Mai tại Khu makeup' */
export function describeMilestone(milestone) {
  const name = milestoneNames[milestone.kind] ?? milestone.kind;
  return `${name} ${milestone.from}–${milestone.to} với ${milestone.staffName} tại ${milestone.place}`;
}

const statusClasses = {
  'Chưa trả lời': 'status-unanswered',
  'Đang tư vấn': 'status-advising',
  'Đã chốt lịch': 'status-confirmed',
  'Hoàn thành': 'status-complete',
  'Chờ trả lời': 'status-waiting',
  'Đã đồng ý': 'status-confirmed',
  'Đã từ chối': 'status-clash',
  'Chờ cọc 30%': 'status-waiting',
  'Đã đặt lịch': 'status-booked',
  'Đã hủy': 'status-clash',
  'Chờ thanh toán': 'status-waiting',
  'Thành công': 'status-booked',
  'Thất bại': 'status-clash',
};

/** The status-chip class (tokens.css) for an API status. */
export function statusClass(status) {
  return statusClasses[status] ?? 'status-advising';
}
