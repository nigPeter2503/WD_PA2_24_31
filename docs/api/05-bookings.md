# Bookings

Steps G6 (Tạo booking after the customer agreed), G7 (Lịch chụp của tôi), G9 (Nhận ảnh) and G10 (the Admin's bookings: payment status, change or cancel with the clash check, final file link).

## The booking object

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `GS-` and a number, for example `GS-1024`. |
| `status` | string | `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành` or `Đã hủy`. |
| `paymentStatus` | string | `Chưa thanh toán`, `Đã cọc 30%` or `Đã thanh toán đủ`. |
| `customerId`, `customerName` | string | The customer. |
| `conversationId` | string or null | The conversation the booking was made from; `null` for the seed bookings made at the studio. |
| `packageId`, `packageName`, `shootType` | string | From the catalogue. |
| `durationMinutes`, `editedPhotos` | integer | From the package. `editedPhotos` is the gallery limit (30 for GS-1024). |
| `groupSize` | integer or null | Number of people for a package priced per person; `null` for a package priced per package. |
| `extras` | list | `id`, `name`, `price` of each extra in the booking. |
| `date` | string | Day of the shoot. |
| `milestones` | list | Make-up (when there is one) and shoot: `kind`, `from`, `to`, `staffId`, `staffName`, `roomId`, `place` (see `04-schedule.md`). |
| `price` | integer | Package price (times `groupSize` for a package priced per person) plus the extras. |
| `deposit` | integer | 30% of `price`, rounded to the nearest 1.000đ. |
| `remainder` | integer | `price` − `deposit`. |
| `note` | string or null | The Admin's note from the consultation. |
| `finalLink` | string or null | Link to the final files, once the Admin adds it. |

For GS-1024: `price` 1800000, `deposit` 540000, `remainder` 1260000.

## What each status allows

| Status | How a booking gets it | Change the time | Cancel | Final link | Nhận ảnh |
|---|---|---|---|---|---|
| `Chờ cọc 30%` | Tạo booking | yes, with the clash check | yes | no | no |
| `Đã đặt lịch` | the deposit succeeded (`06-payments.md`): the slot is held, the jobs and the reminder exist | yes, with the clash check; the jobs and the reminder move with it | yes; the jobs and the reminder are removed, and the slot is free again | yes, once `paymentStatus` is `Đã thanh toán đủ` | yes, once the final link is there |
| `Hoàn thành` | the customer pressed Nhận ảnh | no | no | can be replaced | no |
| `Đã hủy` | the Admin cancelled it | no | no | no | no |

Cancelling a booking ends any payment of that booking still in `Chờ thanh toán` as `Thất bại` with the message `Thanh toán chưa thành công, bạn có thể thử lại.` The booking keeps its `paymentStatus`. Refunds are handled outside the app. When a booking becomes `Hoàn thành`, its conversation becomes `Hoàn thành` too.

## Endpoints

### POST /api/bookings

Tạo booking. Who may call: an Admin.

Path and query parameters: none.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `conversationId` | string | yes | An existing conversation. Its agreed proposal gives the package, the date and the milestones; its customer is the booking's customer. |
| `extraIds` | list of strings | no (default `[]`) | At most 3 ids, each an extra of the catalogue, no id twice. Their prices are added to `price`. |
| `groupSize` | integer | only for a package priced per person (`priceUnit` `người`) | 10–60. Ignored for other packages. |
| `note` | string | no | 0–1000 characters. |

Success: `201 Created` with the new booking, `Chờ cọc 30%` and `Chưa thanh toán`. The conversation gets `bookingId`. Creating a booking does not hold the slot and creates no job.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit. | `fields.conversationId`: `Vui lòng chọn cuộc trò chuyện.` or `Không tìm thấy cuộc trò chuyện này.`; `fields.extraIds`: `Dịch vụ thêm không có trong danh mục.`, `Chọn tối đa 3 dịch vụ thêm.` or `Mỗi dịch vụ thêm chỉ được chọn một lần.`; `fields.groupSize`: `Gói tính giá theo người, vui lòng nhập số người từ 10 đến 60.`; `fields.note`: `Ghi chú tối đa 1000 ký tự.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 409 | `NOT_AGREED` | The conversation has no agreed proposal. This is why Tạo booking is disabled on the screen until the customer agrees. | `Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking.` |
| 409 | `ALREADY_EXISTS` | The conversation already has a booking. | `Cuộc trò chuyện này đã có booking <id>.` |

There is no 404: the conversation id is in the body, so an unknown one is a 400.

#### Example: Thảo creates GS-1024 after Linh agreed (G6)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "extraIds": [], "note": "Khách mang thêm một bộ áo dài cá nhân. Chuẩn bị áo cử nhân và bằng tốt nghiệp cho buổi chụp."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "GS-1024",
  "status": "Chờ cọc 30%",
  "paymentStatus": "Chưa thanh toán",
  "customerId": "u-linh",
  "customerName": "Linh",
  "conversationId": "c-linh",
  "packageId": "pk-graduation-premium",
  "packageName": "Gói Tốt nghiệp Premium",
  "shootType": "Tốt nghiệp cá nhân",
  "durationMinutes": 120,
  "editedPhotos": 30,
  "groupSize": null,
  "extras": [],
  "date": "2026-10-24",
  "milestones": [
    {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
    {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
  ],
  "price": 1800000,
  "deposit": 540000,
  "remainder": 1260000,
  "note": "Khách mang thêm một bộ áo dài cá nhân. Chuẩn bị áo cử nhân và bằng tốt nghiệp cho buổi chụp.",
  "finalLink": null
}
```

#### Example: 409, the conversation already has its booking

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "extraIds": []}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "ALREADY_EXISTS", "message": "Cuộc trò chuyện này đã có booking GS-1024."}}
```

#### Example: 409, the customer has not agreed yet (why Tạo booking is disabled)

Nguyễn Hoàng Minh Châu has not answered the proposal `c-minh-chau-p1`.

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-minh-chau", "extraIds": []}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "NOT_AGREED", "message": "Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking."}}
```

#### Example: 400, no conversation and an unknown extra

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "", "extraIds": ["ex-khong-co"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"conversationId": "Vui lòng chọn cuộc trò chuyện.", "extraIds": "Dịch vụ thêm không có trong danh mục."}}}
```

#### Example: 401, no token

```http
POST /api/bookings
Content-Type: application/json

{"conversationId": "c-linh", "extraIds": []}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, a customer cannot create a booking

```http
POST /api/bookings
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"conversationId": "c-linh", "extraIds": []}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### GET /api/bookings

Who may call: a customer (their own bookings) and an Admin (all bookings).

Path and query parameters: none.

Success: `200 OK` with a list of bookings, highest number first.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Staff or Superadmin. Staff see their work through `GET /api/jobs`. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 400, 404 or 409 for this endpoint.

#### Example: Linh opens Lịch chụp của tôi (G7)

```http
GET /api/bookings
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {
    "id": "GS-1024",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chưa thanh toán",
    "customerId": "u-linh",
    "customerName": "Linh",
    "conversationId": "c-linh",
    "packageId": "pk-graduation-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "durationMinutes": 120,
    "editedPhotos": 30,
    "groupSize": null,
    "extras": [],
    "date": "2026-10-24",
    "milestones": [
      {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
      {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
    ],
    "price": 1800000,
    "deposit": 540000,
    "remainder": 1260000,
    "note": "Khách mang thêm một bộ áo dài cá nhân. Chuẩn bị áo cử nhân và bằng tốt nghiệp cho buổi chụp.",
    "finalLink": null
  }
]
```

#### Example: Thảo sees every booking with its payment status (G10)

```http
GET /api/bookings
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {
    "id": "GS-1024",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chưa thanh toán",
    "customerId": "u-linh",
    "customerName": "Linh",
    "conversationId": "c-linh",
    "packageId": "pk-graduation-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "durationMinutes": 120,
    "editedPhotos": 30,
    "groupSize": null,
    "extras": [],
    "date": "2026-10-24",
    "milestones": [
      {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
      {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
    ],
    "price": 1800000,
    "deposit": 540000,
    "remainder": 1260000,
    "note": "Khách mang thêm một bộ áo dài cá nhân. Chuẩn bị áo cử nhân và bằng tốt nghiệp cho buổi chụp.",
    "finalLink": null
  },
  {
    "id": "GS-1023",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chưa thanh toán",
    "customerId": "u-gia-huy",
    "customerName": "Hoàng Gia Huy",
    "conversationId": null,
    "packageId": "pk-graduation-group",
    "packageName": "Gói Tốt nghiệp Nhóm",
    "shootType": "Tốt nghiệp nhóm",
    "durationMinutes": 180,
    "editedPhotos": 50,
    "groupSize": null,
    "extras": [{"id": "ex-gown", "name": "Thuê áo cử nhân", "price": 150000}],
    "date": "2026-10-31",
    "milestones": [
      {"kind": "shoot", "from": "08:00", "to": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "place": "Phòng A"}
    ],
    "price": 3350000,
    "deposit": 1005000,
    "remainder": 2345000,
    "note": "Nhóm 5 bạn, cần thêm 1 áo cử nhân.",
    "finalLink": null
  },
  {
    "id": "GS-1022",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%",
    "customerId": "u-khanh",
    "customerName": "Khánh",
    "conversationId": null,
    "packageId": "pk-portrait-cv-basic",
    "packageName": "Gói Chân dung/CV Cơ bản",
    "shootType": "Chân dung/CV",
    "durationMinutes": 60,
    "editedPhotos": 10,
    "groupSize": null,
    "extras": [],
    "date": "2026-10-24",
    "milestones": [
      {"kind": "shoot", "from": "16:30", "to": "17:30", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "place": "Phòng A"}
    ],
    "price": 690000,
    "deposit": 207000,
    "remainder": 483000,
    "note": "Ảnh CV nền trắng, áo sơ mi.",
    "finalLink": null
  },
  {
    "id": "GS-1021",
    "status": "Hoàn thành",
    "paymentStatus": "Đã thanh toán đủ",
    "customerId": "u-gia-han",
    "customerName": "Trần Gia Hân",
    "conversationId": "c-gia-han",
    "packageId": "pk-portrait-couple",
    "packageName": "Gói Chân dung đôi",
    "shootType": "Chân dung đôi",
    "durationMinutes": 90,
    "editedPhotos": 20,
    "groupSize": null,
    "extras": [{"id": "ex-ao-dai", "name": "Thuê áo dài", "price": 200000}],
    "date": "2026-10-10",
    "milestones": [
      {"kind": "shoot", "from": "09:00", "to": "10:30", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
    ],
    "price": 1490000,
    "deposit": 447000,
    "remainder": 1043000,
    "note": "Hai bạn mặc áo dài đôi màu xanh.",
    "finalLink": "https://files.gradstudio.test/GS-1021"
  }
]
```

#### Example: 401, no token

```http
GET /api/bookings
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff use their jobs instead

```http
GET /api/bookings
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### GET /api/bookings/:id

Who may call: the booking's customer, and an Admin.

Path parameters: `id`, the booking id. No query parameters.

Success: `200 OK` with the booking.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or a customer asks for another customer's booking. | `Không tìm thấy booking <id>.` |

There is no 400 or 409 for this endpoint.

#### Example: Linh opens GS-1024: package, agreed times, price, deposit and remainder (G7)

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1024",
  "status": "Chờ cọc 30%",
  "paymentStatus": "Chưa thanh toán",
  "customerId": "u-linh",
  "customerName": "Linh",
  "conversationId": "c-linh",
  "packageId": "pk-graduation-premium",
  "packageName": "Gói Tốt nghiệp Premium",
  "shootType": "Tốt nghiệp cá nhân",
  "durationMinutes": 120,
  "editedPhotos": 30,
  "groupSize": null,
  "extras": [],
  "date": "2026-10-24",
  "milestones": [
    {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
    {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
  ],
  "price": 1800000,
  "deposit": 540000,
  "remainder": 1260000,
  "note": "Khách mang thêm một bộ áo dài cá nhân. Chuẩn bị áo cử nhân và bằng tốt nghiệp cho buổi chụp.",
  "finalLink": null
}
```

#### Example: 401, no token

```http
GET /api/bookings/GS-1024
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot open a booking

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Linh asks for another customer's booking

```http
GET /api/bookings/GS-1022
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1022."}}
```

#### Example: 404, unknown booking

```http
GET /api/bookings/GS-9999
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

### PATCH /api/bookings/:id

Change the time, or cancel. Who may call: an Admin.

Path parameters: `id`, the booking id. No query parameters.

Body: either a new date and time, or a cancellation.

| Field | Type | Required | Limits |
|---|---|---|---|
| `date` | string | to change the time, with `time` | `YYYY-MM-DD`, a real calendar date. |
| `time` | string | to change the time, with `date` | `HH:MM`, minutes `00` or `30`. The new start of the shoot. |
| `status` | string | to cancel, alone | Only `Đã hủy`. |

A change keeps the package, the people and the room, computes the milestones again (`04-schedule.md`) and runs the clash check at the new time, without the booking's own jobs. For a booking in `Đã đặt lịch`, its jobs and its reminder move with it.

Cancelling a booking ends any payment of that booking still in `Chờ thanh toán` as `Thất bại` with the message `Thanh toán chưa thành công, bạn có thể thử lại.` The booking becomes `Đã hủy` and keeps its `paymentStatus`.

Success: `200 OK` with the changed booking.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit, or the body neither changes the time nor cancels, or does both. | `fields.date`: `Ngày không hợp lệ (dạng YYYY-MM-DD).` or `Vui lòng chọn ngày và giờ mới, hoặc hủy booking.`; `fields.time`: `Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).`; `fields.status`: `Chỉ có thể đổi trạng thái sang Đã hủy.` or `Không thể vừa đổi giờ vừa hủy booking.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is `Hoàn thành` or `Đã hủy`. | `Booking <id> đã hoàn thành, không thể đổi giờ hoặc hủy.` or `Booking <id> đã hủy, không thể đổi giờ hoặc hủy.` |
| 409 | `SCHEDULE_CLASH` | The new time clashes. | `Không đổi được giờ: <reasons>` |

#### Example: 409, moving GS-1022 to 10:00 clashes with Phòng A (G10)

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "10:00"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CLASH", "message": "Không đổi được giờ: Phòng A bận 09:00–11:30, trùng giờ chụp 10:00–11:00."}}
```

#### Example: Thảo moves GS-1022 to 18:00 (G10)

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "18:00"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1022",
  "status": "Đã đặt lịch",
  "paymentStatus": "Đã cọc 30%",
  "customerId": "u-khanh",
  "customerName": "Khánh",
  "conversationId": null,
  "packageId": "pk-portrait-cv-basic",
  "packageName": "Gói Chân dung/CV Cơ bản",
  "shootType": "Chân dung/CV",
  "durationMinutes": 60,
  "editedPhotos": 10,
  "groupSize": null,
  "extras": [],
  "date": "2026-10-24",
  "milestones": [
    {"kind": "shoot", "from": "18:00", "to": "19:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "place": "Phòng A"}
  ],
  "price": 690000,
  "deposit": 207000,
  "remainder": 483000,
  "note": "Ảnh CV nền trắng, áo sơ mi.",
  "finalLink": null
}
```

#### Example: Thảo cancels GS-1023 (G10)

```http
PATCH /api/bookings/GS-1023
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đã hủy"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1023",
  "status": "Đã hủy",
  "paymentStatus": "Chưa thanh toán",
  "customerId": "u-gia-huy",
  "customerName": "Hoàng Gia Huy",
  "conversationId": null,
  "packageId": "pk-graduation-group",
  "packageName": "Gói Tốt nghiệp Nhóm",
  "shootType": "Tốt nghiệp nhóm",
  "durationMinutes": 180,
  "editedPhotos": 50,
  "groupSize": null,
  "extras": [{"id": "ex-gown", "name": "Thuê áo cử nhân", "price": 150000}],
  "date": "2026-10-31",
  "milestones": [
    {"kind": "shoot", "from": "08:00", "to": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "place": "Phòng A"}
  ],
  "price": 3350000,
  "deposit": 1005000,
  "remainder": 2345000,
  "note": "Nhóm 5 bạn, cần thêm 1 áo cử nhân.",
  "finalLink": null
}
```

#### Example: 409, a finished booking cannot be cancelled

```http
PATCH /api/bookings/GS-1021
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đã hủy"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1021 đã hoàn thành, không thể đổi giờ hoặc hủy."}}
```

#### Example: 400, a date and a time that do not exist

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-02-30", "time": "25:00"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"date": "Ngày không hợp lệ (dạng YYYY-MM-DD).", "time": "Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30)."}}}
```

#### Example: 401, no token

```http
PATCH /api/bookings/GS-1022
Content-Type: application/json

{"date": "2026-10-24", "time": "18:00"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, a customer cannot change or cancel a booking

```http
PATCH /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"status": "Đã hủy"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, unknown booking

```http
PATCH /api/bookings/GS-9999
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đã hủy"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

### PUT /api/bookings/:id/final-link

Add or replace the link to the final files. Who may call: an Admin.

Path parameters: `id`, the booking id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `finalLink` | string | yes | Starts with `http://` or `https://`, at most 500 characters. |

The booking must be fully paid (`Đã thanh toán đủ`) and in `Đã đặt lịch` or `Hoàn thành` (a link of a finished booking can be replaced).

Success: `200 OK` with the booking and its new `finalLink`. The status does not change: the customer still presses Nhận ảnh.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `finalLink` missing or not a link. | `fields.finalLink`: `Vui lòng nhập link file ảnh (bắt đầu bằng http:// hoặc https://).` or `Link tối đa 500 ký tự.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is not fully paid, or is `Đã hủy`. | `Chỉ thêm link file khi booking đã thanh toán đủ.` or `Booking <id> đã hủy.` |

GS-1024 gets its link at the end of `08-photos.md`, after the remainder is paid in `06-payments.md` (README, Example run order, row 18).

#### Example: Thảo replaces the final link of GS-1021 (G10)

```http
PUT /api/bookings/GS-1021/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"finalLink": "https://files.gradstudio.test/GS-1021-ban-moi"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1021",
  "status": "Hoàn thành",
  "paymentStatus": "Đã thanh toán đủ",
  "customerId": "u-gia-han",
  "customerName": "Trần Gia Hân",
  "conversationId": "c-gia-han",
  "packageId": "pk-portrait-couple",
  "packageName": "Gói Chân dung đôi",
  "shootType": "Chân dung đôi",
  "durationMinutes": 90,
  "editedPhotos": 20,
  "groupSize": null,
  "extras": [{"id": "ex-ao-dai", "name": "Thuê áo dài", "price": 200000}],
  "date": "2026-10-10",
  "milestones": [
    {"kind": "shoot", "from": "09:00", "to": "10:30", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
  ],
  "price": 1490000,
  "deposit": 447000,
  "remainder": 1043000,
  "note": "Hai bạn mặc áo dài đôi màu xanh.",
  "finalLink": "https://files.gradstudio.test/GS-1021-ban-moi"
}
```

#### Example: 409, GS-1024 is not paid yet

```http
PUT /api/bookings/GS-1024/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"finalLink": "https://files.gradstudio.test/GS-1024"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Chỉ thêm link file khi booking đã thanh toán đủ."}}
```

#### Example: 400, not a link

```http
PUT /api/bookings/GS-1021/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"finalLink": "files.gradstudio.test/GS-1021"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"finalLink": "Vui lòng nhập link file ảnh (bắt đầu bằng http:// hoặc https://)."}}}
```

#### Example: 401, no token

```http
PUT /api/bookings/GS-1021/final-link
Content-Type: application/json

{"finalLink": "https://files.gradstudio.test/GS-1021"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot add the final link

```http
PUT /api/bookings/GS-1021/final-link
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"finalLink": "https://files.gradstudio.test/GS-1021"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, unknown booking

```http
PUT /api/bookings/GS-9999/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"finalLink": "https://files.gradstudio.test/GS-9999"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

### POST /api/bookings/:id/receive

Nhận ảnh. Who may call: the booking's customer.

Path parameters: `id`, the booking id. No query parameters. No body.

The booking must be `Đã đặt lịch`, fully paid (`Đã thanh toán đủ`) and have its `finalLink`.

Success: `200 OK` with the booking, now `Hoàn thành`. Its conversation becomes `Hoàn thành`.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or it belongs to another customer. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is `Hoàn thành` or `Đã hủy`, or it is not fully paid, or it has no final link yet. | `Booking <id> đã hoàn thành.`, `Booking <id> đã hủy.` or `Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh.` |

There is no 400: the request has no body.

The successful Nhận ảnh on GS-1024 runs at the end of `08-photos.md`, after the remainder (`06-payments.md`) and the final link (README, Example run order, row 19).

#### Example: 409, Nhận ảnh before GS-1024 is paid and has its link

```http
POST /api/bookings/GS-1024/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh."}}
```

#### Example: 401, no token

```http
POST /api/bookings/GS-1024/receive
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Admin cannot press Nhận ảnh for the customer

```http
POST /api/bookings/GS-1024/receive
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, another customer's booking

```http
POST /api/bookings/GS-1021/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1021."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
