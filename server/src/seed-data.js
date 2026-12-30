// The starting data of docs/api/README.md section 5 and docs/api/02-catalog.md.
//
// Every list is named after its table, and every key after its column. A key
// that is left out is stored as null. Change the contract first, then this file.

const MAKEUP_AREA = 'Khu makeup';
const ROOM_NAMES = { 'room-a': 'Phòng A', 'room-b': 'Phòng B' };

function numbered(rows, column) {
  return rows.map((row, index) => ({ ...row, [column]: index + 1 }));
}

function makeup(staffId, startsAt, endsAt) {
  return { kind: 'makeup', staff_id: staffId, starts_at: startsAt, ends_at: endsAt, room_id: null, place: MAKEUP_AREA };
}

function shoot(staffId, startsAt, endsAt, roomId) {
  return {
    kind: 'shoot',
    staff_id: staffId,
    starts_at: startsAt,
    ends_at: endsAt,
    room_id: roomId,
    place: ROOM_NAMES[roomId],
  };
}

// --- People ----------------------------------------------------------------

export const users = numbered(
  [
    { id: 'u-linh', name: 'Linh', email: 'linh@gradstudio.test', role: 'customer' },
    { id: 'u-thao', name: 'Thảo', email: 'thao@gradstudio.test', role: 'admin' },
    { id: 'u-quynh', name: 'Quỳnh', email: 'quynh@gradstudio.test', role: 'admin' },
    { id: 'u-mai', name: 'Mai', email: 'mai@gradstudio.test', role: 'staff', skill: 'makeup' },
    { id: 'u-tuan', name: 'Tuấn', email: 'tuan@gradstudio.test', role: 'staff', skill: 'photographer' },
    { id: 'u-ha', name: 'Hà', email: 'ha@gradstudio.test', role: 'staff', skill: 'photographer' },
    { id: 'u-khanh', name: 'Khánh', email: 'khanh@gradstudio.test', role: 'customer' },
    { id: 'u-superadmin', name: 'Quản trị hệ thống', email: 'superadmin@gradstudio.test', role: 'superadmin' },
    // The contract gives no e-mail for these people.
    { id: 'u-minh-chau', name: 'Nguyễn Hoàng Minh Châu', role: 'customer' },
    { id: 'u-quoc-bao', name: 'Phạm Quốc Bảo', role: 'customer' },
    { id: 'u-gia-han', name: 'Trần Gia Hân', role: 'customer' },
    { id: 'u-duc-anh', name: 'Võ Đức Anh', role: 'customer' },
    { id: 'u-gia-huy', name: 'Hoàng Gia Huy', role: 'customer' },
  ],
  'created_order',
);

// Salted scrypt hashes of the public demo passwords in BACKEND.md. The people
// without a row here cannot sign in. To check a password: scrypt over its UTF-8
// bytes, exactly as typed, with the stored salt and settings, and as many bytes
// as the stored hash has.
const SCRYPT = { scrypt_n: 16384, scrypt_r: 8, scrypt_p: 5 };

export const userCredentials = [
  {
    ...SCRYPT,
    user_id: 'u-linh',
    salt: '\\xcbd4dd10cade8b6b08d3d09d2d3460a7',
    password_hash:
      '\\x26c0f708ebae352dc98c621a074545b0aed96478e36eb1abf768972e9fab43288f9677e752655d1035c0c4436479c97b810450098d8ad87708adb3d8885ef404',
  },
  {
    ...SCRYPT,
    user_id: 'u-khanh',
    salt: '\\x22c250a0960a171f9c6e25dd511c302a',
    password_hash:
      '\\xf627c09cceba671c12dc9889d9aaea16c8c3a3402751297d8b0c29130a679323b9ab4de04e0f24ff63fc879610f926c3b855b3a07baf64dad1efb8c36de940be',
  },
  {
    ...SCRYPT,
    user_id: 'u-thao',
    salt: '\\xdce64a662bac20c60868b8d15f2e2e5a',
    password_hash:
      '\\x5aaea2d36bdbaffb3d93f88bbfc0e95ceeb3abaaf1f6847038d1bd6998820d81309548fc5a19e23b18342bdddb50d8e166972f3b58e9c2ed1e8ab647f5eb35a0',
  },
  {
    ...SCRYPT,
    user_id: 'u-mai',
    salt: '\\xf4f5159938ec39123e5118e8896c5457',
    password_hash:
      '\\x21490d0c92d81723b7132f30466e12dfeca63c2dab69db796cbc174447d81ed8c267b0c06aa4197d15dcdb4811f40e9596dfce321c2a3752c23f1f0adf427641',
  },
  {
    ...SCRYPT,
    user_id: 'u-tuan',
    salt: '\\x08ac90914cca4765b23d49caf830502e',
    password_hash:
      '\\x390e3c4f5d16602ddd2840d16b94e83500d0d1a5b62308df74cd2cb2ad4a4c09ad9b4da426ad00526044ccfcc646361774af9e10e6255172fe15d4b71d4e29f1',
  },
  {
    ...SCRYPT,
    user_id: 'u-ha',
    salt: '\\x160bea8346687a2329e1eb2e36e1b3f2',
    password_hash:
      '\\xc5af86b76b7fdaff42bc71e2e7fdb96ff2f09e87438fcf6ff64120240b89d85a530a7ab0b7ae03f2819d295400cf9fd42deff556c87db4413f1f2dce6d4159d8',
  },
  {
    ...SCRYPT,
    user_id: 'u-superadmin',
    salt: '\\x99eb7d47583020b678bb648da86e5601',
    password_hash:
      '\\x15186a8ab432028f34e85cb44260e9a006a9b1068d861112a70f5c51fa258e25a5d27b075262fcccca025712cad0b915d45c4b9049b7c72254a592833878b0fa',
  },
];

// --- Studio and catalogue --------------------------------------------------

export const settings = [{ id: 1, open_time: '08:00', close_time: '20:00', reminder_hours_before: 24 }];

export const dailyBreaks = [{ id: 'lunch', label: 'Nghỉ trưa', starts_at: '12:00', ends_at: '13:00' }];

export const rooms = numbered(
  Object.entries(ROOM_NAMES).map(([id, name]) => ({ id, name })),
  'position',
);

export const services = numbered(
  [
    {
      id: 'yearbook',
      name: 'Kỷ yếu lớp',
      description: 'Lưu lại khoảnh khắc đáng nhớ cùng lớp qua bộ ảnh tập thể nhiều sắc màu.',
    },
    {
      id: 'graduation',
      name: 'Tốt nghiệp',
      description: 'Bộ ảnh ngày ra trường riêng, có thể trao đổi thêm về makeup.',
    },
    {
      id: 'portrait-cv',
      name: 'Chân dung/CV',
      description: 'Ảnh chân dung chỉn chu cho hồ sơ, portfolio và những bước tiếp theo trong hành trình nghề nghiệp.',
    },
  ],
  'position',
);

export const packages = [
  {
    id: 'pk-yearbook-basic',
    service_id: 'yearbook',
    name: 'Gói Kỷ yếu Cơ bản',
    shoot_type: 'Kỷ yếu lớp',
    price: 350000,
    price_unit: 'người',
    duration_minutes: 180,
    edited_photos: 40,
    includes_makeup: false,
    description: 'Chụp tập thể và nhóm nhỏ, 40 ảnh chỉnh sửa cho cả lớp.',
  },
  {
    id: 'pk-yearbook-full',
    service_id: 'yearbook',
    name: 'Gói Kỷ yếu Trọn gói',
    shoot_type: 'Kỷ yếu lớp',
    price: 450000,
    price_unit: 'người',
    duration_minutes: 240,
    edited_photos: 60,
    includes_makeup: true,
    description: 'Thêm makeup nhẹ cho cả lớp, 60 ảnh chỉnh sửa.',
  },
  {
    id: 'pk-graduation-premium',
    service_id: 'graduation',
    name: 'Gói Tốt nghiệp Premium',
    shoot_type: 'Tốt nghiệp cá nhân',
    price: 1800000,
    price_unit: 'gói',
    duration_minutes: 120,
    edited_photos: 30,
    includes_makeup: true,
    description: 'Makeup trước giờ chụp, 2 giờ chụp tại phòng, 30 ảnh chỉnh sửa.',
  },
  {
    id: 'pk-graduation-group',
    service_id: 'graduation',
    name: 'Gói Tốt nghiệp Nhóm',
    shoot_type: 'Tốt nghiệp nhóm',
    price: 3200000,
    price_unit: 'gói',
    duration_minutes: 180,
    edited_photos: 50,
    includes_makeup: false,
    description: 'Cho nhóm đến 5 bạn, 3 giờ chụp tại phòng, 50 ảnh chỉnh sửa.',
  },
  {
    id: 'pk-portrait-cv-basic',
    service_id: 'portrait-cv',
    name: 'Gói Chân dung/CV Cơ bản',
    shoot_type: 'Chân dung/CV',
    price: 690000,
    price_unit: 'gói',
    duration_minutes: 60,
    edited_photos: 10,
    includes_makeup: false,
    description: '1 giờ chụp cho ảnh hồ sơ, CV và portfolio, 10 ảnh chỉnh sửa.',
  },
  {
    id: 'pk-portrait-couple',
    service_id: 'portrait-cv',
    name: 'Gói Chân dung đôi',
    shoot_type: 'Chân dung đôi',
    price: 1290000,
    price_unit: 'gói',
    duration_minutes: 90,
    edited_photos: 20,
    includes_makeup: false,
    description: 'Ảnh đôi cho bạn bè hoặc người thân, 90 phút chụp, 20 ảnh chỉnh sửa.',
  },
];

export const extras = numbered(
  [
    {
      id: 'ex-makeup',
      name: 'Trang điểm (makeup)',
      price: 300000,
      description: 'Makeup trong 60 phút trước giờ chụp, cho gói chưa có makeup.',
    },
    { id: 'ex-gown', name: 'Thuê áo cử nhân', price: 150000, description: 'Áo, mũ cử nhân và dây tua theo màu khoa.' },
    { id: 'ex-ao-dai', name: 'Thuê áo dài', price: 200000, description: 'Chọn mẫu áo dài tại studio trước giờ chụp.' },
  ],
  'position',
);

export const samplePhotos = numbered(
  [
    { id: 'warm-paper', title: 'Nắng trên trang giấy', alt: 'Minh họa quyển sổ màu kem dưới vệt nắng vàng' },
    { id: 'blue-frame', title: 'Khung trời tháng mười', alt: 'Minh họa khung cửa xanh mở ra bầu trời sáng' },
    { id: 'flower-study', title: 'Một nhành hoa nhỏ', alt: 'Minh họa bình hoa đỏ bên chồng sách' },
    { id: 'paper-rosette', title: 'Dải ruy băng', alt: 'Minh họa dải ruy băng tốt nghiệp trên nền giấy' },
    { id: 'terracotta-arch', title: 'Sắc gạch ấm', alt: 'Minh họa mái vòm màu đất nung với họa tiết hình học' },
    { id: 'ink-notes', title: 'Ghi chú ngày vui', alt: 'Minh họa những tấm thiệp và nét mực xanh' },
  ].map((sample) => ({ ...sample, image_url: `/samples/sample-${sample.id}.svg` })),
  'position',
);

export const reviews = [
  {
    id: 'rv-1',
    customer_name: 'Trần Gia Hân',
    service_id: 'portrait-cv',
    rating: 5,
    text: 'Ảnh đôi rất tự nhiên, studio hướng dẫn tạo dáng kỹ và giao ảnh đúng hẹn.',
    review_date: '2026-10-19',
  },
  {
    id: 'rv-2',
    customer_name: 'Phạm Ngọc Anh',
    service_id: 'graduation',
    rating: 4,
    text: 'Makeup nhẹ nhàng, bộ ảnh tốt nghiệp đẹp. Mong studio có thêm vài góc chụp ngoài trời.',
    review_date: '2026-07-02',
  },
  {
    id: 'rv-3',
    customer_name: 'Đại diện lớp 12A1',
    service_id: 'yearbook',
    rating: 5,
    text: 'Cả lớp được chụp nhanh gọn, ảnh tập thể rất có hồn.',
    review_date: '2026-06-15',
  },
];

// --- Conversations ---------------------------------------------------------

export const conversations = [
  { id: 'c-linh', customer_id: 'u-linh', topic: 'Tốt nghiệp cá nhân', status: 'Chưa trả lời' },
  { id: 'c-minh-chau', customer_id: 'u-minh-chau', topic: 'Chân dung cá nhân', status: 'Đang tư vấn' },
  { id: 'c-khanh', customer_id: 'u-khanh', topic: 'Tốt nghiệp cá nhân', status: 'Chưa trả lời' },
  { id: 'c-quoc-bao', customer_id: 'u-quoc-bao', topic: 'Ảnh hồ sơ', status: 'Chưa trả lời' },
  { id: 'c-gia-han', customer_id: 'u-gia-han', topic: 'Chân dung đôi', status: 'Hoàn thành' },
  { id: 'c-duc-anh', customer_id: 'u-duc-anh', topic: 'Gia đình', status: 'Đang tư vấn' },
];

export const proposals = [
  {
    id: 'c-minh-chau-p1',
    conversation_id: 'c-minh-chau',
    number: 1,
    status: 'Chờ trả lời',
    shoot_date: '2026-10-31',
    package_id: 'pk-portrait-cv-basic',
  },
  {
    id: 'c-gia-han-p1',
    conversation_id: 'c-gia-han',
    number: 1,
    status: 'Đã đồng ý',
    shoot_date: '2026-10-10',
    package_id: 'pk-portrait-couple',
  },
];

export const proposalMilestones = [
  { proposal_id: 'c-minh-chau-p1', ...shoot('u-tuan', '15:00', '16:00', 'room-b') },
  { proposal_id: 'c-gia-han-p1', ...shoot('u-tuan', '09:00', '10:30', 'room-b') },
];

function message(conversationId, number, kind, senderId, sentAt, text, proposalId = null) {
  return {
    id: `${conversationId}-m${number}`,
    conversation_id: conversationId,
    number,
    kind,
    sender_id: senderId,
    sent_at: sentAt,
    text,
    proposal_id: proposalId,
  };
}

export const messages = [
  message(
    'c-linh',
    1,
    'text',
    'u-linh',
    '2026-10-20T17:20:00+07:00',
    'Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?',
  ),
  message(
    'c-minh-chau',
    1,
    'text',
    'u-minh-chau',
    '2026-10-20T15:40:00+07:00',
    'Studio có chụp chân dung cá nhân phong cách tối giản không ạ?',
  ),
  message(
    'c-minh-chau',
    2,
    'proposal',
    'u-thao',
    '2026-10-20T16:10:00+07:00',
    'Chào Minh Châu, studio đề xuất chụp 15:00–16:00 ngày 31/10/2026 với Tuấn tại Phòng B, gói Chân dung/CV Cơ bản.',
    'c-minh-chau-p1',
  ),
  message(
    'c-khanh',
    1,
    'text',
    'u-khanh',
    '2026-10-20T14:05:00+07:00',
    'Mình muốn chụp thêm một bộ ảnh tốt nghiệp cá nhân, studio tư vấn giúp mình nhé.',
  ),
  message(
    'c-quoc-bao',
    1,
    'text',
    'u-quoc-bao',
    '2026-10-20T08:45:00+07:00',
    'Mình cần ảnh hồ sơ xin việc trong tuần này, studio còn lịch buổi tối không?',
  ),
  message(
    'c-gia-han',
    1,
    'text',
    'u-gia-han',
    '2026-10-02T19:00:00+07:00',
    'Mình muốn chụp ảnh đôi với bạn thân, mặc áo dài được không ạ?',
  ),
  message(
    'c-gia-han',
    2,
    'proposal',
    'u-thao',
    '2026-10-02T19:20:00+07:00',
    'Studio đề xuất chụp 09:00–10:30 ngày 10/10/2026 với Tuấn tại Phòng B, có thuê áo dài.',
    'c-gia-han-p1',
  ),
  message(
    'c-gia-han',
    3,
    'answer',
    'u-gia-han',
    '2026-10-02T19:25:00+07:00',
    'Dạ được ạ, hẹn studio ngày 10/10.',
    'c-gia-han-p1',
  ),
  message('c-gia-han', 4, 'text', 'u-gia-han', '2026-10-19T21:00:00+07:00', 'Ảnh đẹp lắm, cảm ơn studio!'),
  message(
    'c-duc-anh',
    1,
    'text',
    'u-duc-anh',
    '2026-10-18T19:10:00+07:00',
    'Studio có nhận chụp ảnh gia đình 6 người vào cuối tuần không?',
  ),
  message(
    'c-duc-anh',
    2,
    'text',
    'u-thao',
    '2026-10-18T19:30:00+07:00',
    'Chào anh Đức Anh, phòng chụp của studio phù hợp nhóm tối đa 5 người. Anh cho studio biết thêm ngày mong muốn nhé.',
  ),
];

// --- Bookings and jobs -----------------------------------------------------

// GS-1024 is left out on purpose: it is the first booking the server creates.
export const bookings = [
  {
    number: 1018,
    customer_id: 'u-linh',
    package_id: 'pk-portrait-cv-basic',
    shoot_date: '2026-10-30',
    price: 690000,
    deposit: 207000,
    remainder: 483000,
    status: 'Chờ cọc 30%',
    payment_status: 'Chưa thanh toán',
    note: 'Ảnh thẻ và ảnh CV nền xanh nhạt.',
  },
  {
    number: 1019,
    customer_id: 'u-linh',
    package_id: 'pk-graduation-premium',
    shoot_date: '2026-10-23',
    price: 1800000,
    deposit: 540000,
    remainder: 1260000,
    status: 'Đã đặt lịch',
    payment_status: 'Đã cọc 30%',
    note: 'Chụp cùng áo cử nhân của khoa.',
  },
  {
    number: 1020,
    customer_id: 'u-khanh',
    package_id: 'pk-portrait-cv-basic',
    shoot_date: '2026-10-17',
    price: 690000,
    deposit: 207000,
    remainder: 483000,
    status: 'Đã đặt lịch',
    payment_status: 'Đã thanh toán đủ',
    note: 'Ảnh hồ sơ nền xám, áo vest.',
  },
  {
    number: 1021,
    customer_id: 'u-gia-han',
    conversation_id: 'c-gia-han',
    package_id: 'pk-portrait-couple',
    shoot_date: '2026-10-10',
    price: 1490000,
    deposit: 447000,
    remainder: 1043000,
    status: 'Hoàn thành',
    payment_status: 'Đã thanh toán đủ',
    note: 'Hai bạn mặc áo dài đôi màu xanh.',
    final_link: 'https://files.gradstudio.test/GS-1021',
  },
  {
    number: 1022,
    customer_id: 'u-khanh',
    package_id: 'pk-portrait-cv-basic',
    shoot_date: '2026-10-24',
    price: 690000,
    deposit: 207000,
    remainder: 483000,
    status: 'Đã đặt lịch',
    payment_status: 'Đã cọc 30%',
    note: 'Ảnh CV nền trắng, áo sơ mi.',
  },
  {
    number: 1023,
    customer_id: 'u-gia-huy',
    package_id: 'pk-graduation-group',
    shoot_date: '2026-10-31',
    price: 3350000,
    deposit: 1005000,
    remainder: 2345000,
    status: 'Chờ cọc 30%',
    payment_status: 'Chưa thanh toán',
    note: 'Nhóm 5 bạn, cần thêm 1 áo cử nhân.',
  },
].map((booking) => ({ ...booking, id: `GS-${booking.number}`, schedule_version: 1 }));

export const bookingExtras = [
  { booking_id: 'GS-1021', extra_id: 'ex-ao-dai', position: 1, price: 200000 },
  { booking_id: 'GS-1023', extra_id: 'ex-gown', position: 1, price: 150000 },
];

export const bookingMilestones = [
  { booking_id: 'GS-1018', ...shoot('u-tuan', '10:00', '11:00', 'room-b') },
  { booking_id: 'GS-1019', ...makeup('u-mai', '13:00', '14:00') },
  { booking_id: 'GS-1019', ...shoot('u-tuan', '14:00', '16:00', 'room-b') },
  { booking_id: 'GS-1020', ...shoot('u-ha', '10:00', '11:00', 'room-a') },
  { booking_id: 'GS-1021', ...shoot('u-tuan', '09:00', '10:30', 'room-b') },
  { booking_id: 'GS-1022', ...shoot('u-tuan', '16:30', '17:30', 'room-a') },
  { booking_id: 'GS-1023', ...shoot('u-ha', '08:00', '11:00', 'room-a') },
];

// GS-1018 and GS-1023 wait for their deposit, so they have no job.
export const jobs = [
  {
    id: 'GS-1021-shoot',
    booking_id: 'GS-1021',
    title: 'Chân dung đôi · Trần Gia Hân',
    work_date: '2026-10-10',
    ...shoot('u-tuan', '09:00', '10:30', 'room-b'),
    status: 'Đã xong',
  },
  {
    id: 'GS-1020-shoot',
    booking_id: 'GS-1020',
    title: 'Chân dung/CV · Khánh',
    work_date: '2026-10-17',
    ...shoot('u-ha', '10:00', '11:00', 'room-a'),
    status: 'Đã xong',
  },
  {
    id: 'GS-1019-makeup',
    booking_id: 'GS-1019',
    title: 'Tốt nghiệp cá nhân · Linh',
    work_date: '2026-10-23',
    ...makeup('u-mai', '13:00', '14:00'),
    status: 'Đã xong',
  },
  {
    id: 'GS-1019-shoot',
    booking_id: 'GS-1019',
    title: 'Tốt nghiệp cá nhân · Linh',
    work_date: '2026-10-23',
    ...shoot('u-tuan', '14:00', '16:00', 'room-b'),
    status: 'Đã xong',
  },
  {
    id: 'j-12a3-makeup',
    title: 'Lớp 12A3 · Kỷ yếu lớp',
    work_date: '2026-10-24',
    ...makeup('u-mai', '08:00', '09:00'),
    status: 'Chưa bắt đầu',
  },
  {
    id: 'j-bao-makeup',
    title: 'Bảo 12A',
    work_date: '2026-10-24',
    ...makeup('u-mai', '09:00', '10:00'),
    status: 'Chưa bắt đầu',
  },
  {
    id: 'j-totnghiep-makeup',
    title: 'Tốt nghiệp',
    work_date: '2026-10-24',
    ...makeup('u-mai', '10:00', '12:00'),
    status: 'Chưa bắt đầu',
  },
  {
    id: 'j-ngoc-shoot',
    title: 'Gia đình · Ngọc',
    work_date: '2026-10-24',
    ...shoot('u-ha', '09:00', '11:30', 'room-a'),
    status: 'Chưa bắt đầu',
  },
  {
    id: 'j-minh-an-shoot',
    title: 'Cặp đôi · Minh và An',
    work_date: '2026-10-24',
    ...shoot('u-ha', '14:00', '16:00', 'room-a'),
    status: 'Chưa bắt đầu',
  },
  {
    id: 'GS-1022-shoot',
    booking_id: 'GS-1022',
    title: 'Chân dung/CV · Khánh',
    work_date: '2026-10-24',
    ...shoot('u-tuan', '16:30', '17:30', 'room-a'),
    status: 'Chưa bắt đầu',
  },
];

// --- Payments, photos, reminders -------------------------------------------

// Made-up history: no gateway reference, result, receipt or moment.
export const payments = [
  { booking_id: 'GS-1019', number: 1, customer_id: 'u-linh', kind: 'deposit', amount: 540000 },
  { booking_id: 'GS-1020', number: 1, customer_id: 'u-khanh', kind: 'deposit', amount: 207000 },
  { booking_id: 'GS-1020', number: 2, customer_id: 'u-khanh', kind: 'remainder', amount: 483000 },
  { booking_id: 'GS-1021', number: 1, customer_id: 'u-gia-han', kind: 'deposit', amount: 447000 },
  { booking_id: 'GS-1021', number: 2, customer_id: 'u-gia-han', kind: 'remainder', amount: 1043000 },
  { booking_id: 'GS-1022', number: 1, customer_id: 'u-khanh', kind: 'deposit', amount: 207000 },
].map((payment) => ({
  ...payment,
  id: `pay-${payment.booking_id.slice('GS-'.length)}-${payment.number}`,
  currency: 'VND',
  status: 'Thành công',
  schedule_version: 1,
}));

export const paymentApplications = payments.map((payment) => ({
  payment_id: payment.id,
  booking_id: payment.booking_id,
  kind: payment.kind,
}));

function gallery(bookingId, count, selectedCount, filePrefix, motif) {
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    const label = String(number).padStart(2, '0');
    return {
      id: `${bookingId}-P${label}`,
      bookingId,
      number,
      fileName: `${filePrefix}-${label}.png`,
      isSelected: number <= selectedCount,
      motif,
    };
  });
}

// Not rows yet: the seed draws each picture and adds what it learns about it.
export const previews = [
  ...gallery('GS-1019', 31, 0, 'linh', 'graduation'),
  ...gallery('GS-1020', 4, 3, 'khanh', 'profile'),
  ...gallery('GS-1021', 6, 4, 'gia-han', 'couple'),
];

export const reminders = [
  {
    booking_id: 'GS-1019',
    send_at: '2026-10-22T13:00:00+07:00',
    state: 'sent',
    text: 'Nhắc lịch GS-1019: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 23/10/2026.',
  },
  {
    booking_id: 'GS-1020',
    send_at: '2026-10-16T10:00:00+07:00',
    state: 'sent',
    text: 'Nhắc lịch GS-1020: chụp 10:00–11:00 với Hà tại Phòng A, ngày 17/10/2026.',
  },
  {
    booking_id: 'GS-1021',
    send_at: '2026-10-09T09:00:00+07:00',
    state: 'sent',
    text: 'Nhắc lịch GS-1021: chụp 09:00–10:30 với Tuấn tại Phòng B, ngày 10/10/2026.',
  },
  {
    booking_id: 'GS-1022',
    send_at: '2026-10-23T16:30:00+07:00',
    state: 'waiting',
    text: 'Nhắc lịch GS-1022: chụp 16:30–17:30 với Tuấn tại Phòng A, ngày 24/10/2026.',
  },
].map((reminder) => ({
  ...reminder,
  id: `${reminder.booking_id}-R1`,
  hours_before: 24,
  channels: ['Email', 'Trong tài khoản'],
  stopped: false,
  version: 1,
}));
