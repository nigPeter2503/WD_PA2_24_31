# Bookings

Steps G6 (Tạo booking after the customer agreed), G7 (Lịch chụp của tôi), G9 (Nhận ảnh) and G10 (the Admin's bookings: payment status, change or cancel with the clash check, final file link).

GS-1024 is not in the seed. The first examples below make Linh's agreement in `c-linh` and then create it. The other bookings used here come from the seed (`README.md`, section 5).

## The booking object

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `GS-` and a number, for example `GS-1024`. |
| `status` | string | `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành` or `Đã hủy`. |
| `paymentStatus` | string | `Chưa thanh toán`, `Đã cọc 30%` or `Đã thanh toán đủ`. |
| `customerId`, `customerName` | string | The customer. |
| `conversationId` | string or null | The conversation the booking was made from; `null` for a booking made at the studio. |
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
| `payments` | list | Only in the answers of `GET /api/bookings` and `GET /api/bookings/:id`: every payment of the booking, oldest first, `[]` when there is none. Each has the fields of the payment object in `06-payments.md`. |

For GS-1024: `price` 1800000, `deposit` 540000, `remainder` 1260000.

`payments` is how the customer and the Admin find a payment again after a reload, and see that its outcome is unknown or that money waits for the studio's review (`needsReview`). When any payment of a booking has `needsReview` `true`, the booking takes no new payment until an Admin has settled that one (`POST /api/payments/:id/settle`). The list never holds the address of the gateway's page.

The answers of the requests that change a booking (create, change, cancel, final link, Nhận ảnh) are the booking without `payments`, because none of those requests changes a stored payment. They can still change what a payment allows: after a move or a cancellation its `canRetry` and `message` may be different. So a list of `payments` that was read earlier is out of date after a change of the booking, of its shoot job or of its choice of photos, and after a payment was started or a result was sent. The screen then stops offering to pay, reads `GET /api/bookings/:id` again with the caller's own token, and offers to start or continue a payment only from that new answer. When the read fails, it offers none. The server checks everything again at every start (`06-payments.md`).

## What each status allows

| Status | How a booking gets it | Change the time | Cancel | Final link | Nhận ảnh |
|---|---|---|---|---|---|
| `Chờ cọc 30%` | Tạo booking | yes, with the clash check | yes | no | no |
| `Đã đặt lịch` | the deposit succeeded (`06-payments.md`): the slot is held, the jobs and the reminder exist | yes, with the clash check; the jobs and an unsent reminder move with it | yes; the jobs are removed, an unsent reminder is stopped, and the slot is free again | yes, once `paymentStatus` is `Đã thanh toán đủ` | yes, once the final link is there |
| `Hoàn thành` | the customer pressed Nhận ảnh | no | no | can be replaced | no |
| `Đã hủy` | the Admin cancelled it | no | no | no | no |

A booking becomes `Đã đặt lịch` and `Đã thanh toán đủ` only through a payment confirmed by the server, never through a request that names a status. The whole table of transitions is in `README.md`, section 7.

Every accepted move gives the booking a new schedule version, also a move back to an earlier time. A payment counts only for the schedule it was started for: when the booking is moved while a payment has no result, that payment cannot be continued, and money that arrives for it is recorded for the studio's review instead of confirming the new time. A move is never refused because of a payment (`06-payments.md`).

Cancelling a booking keeps its `paymentStatus` and changes none of its payments. A payment still in `Chờ thanh toán` keeps that status until the gateway's result is known or an Admin settles it; money that arrives after the cancellation is recorded for the studio's review and does not bring the booking back (`06-payments.md`). Refunds are handled outside the app. When a booking becomes `Hoàn thành`, its conversation, if it has one, becomes `Hoàn thành` too.

## Endpoints

### POST /api/bookings

Tạo booking. Who may call: an Admin.

Path and query parameters: none.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `conversationId` | string | yes | An existing conversation. Its agreed proposal gives the package, the date and the milestones; its customer is the booking's customer. |
| `extraIds` | list of strings | no (default `[]`) | At most 3 ids, each an extra of the catalogue, no id twice. Their prices are added to `price`. `ex-makeup` is refused when the agreed package already includes make-up (`includesMakeup` in `02-catalog.md`). |
| `groupSize` | integer | only for a package priced per person (`priceUnit` `người`) | 10–60. Ignored for other packages. |
| `note` | string | no | 0–1000 characters as sent, before trimming. |

Success: `201 Created` with the new booking, `Chờ cọc 30%` and `Chưa thanh toán`. The conversation gets `bookingId`. Creating a booking does not hold the slot and creates no job.

The server computes `price`, `deposit` and `remainder` from the catalogue. The body has no field for them, so a `price`, a `deposit` or any other amount sent by the client is ignored. A conversation gets one booking: of two requests sent at once, one creates it and the other gets `ALREADY_EXISTS`.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit. | `fields.conversationId`: `Vui lòng chọn cuộc trò chuyện.` or `Không tìm thấy cuộc trò chuyện này.`; `fields.extraIds`: `Dịch vụ thêm không có trong danh mục.`, `Chọn tối đa 3 dịch vụ thêm.`, `Mỗi dịch vụ thêm chỉ được chọn một lần.` or `Gói này đã gồm makeup, không thể thêm dịch vụ makeup.`; `fields.groupSize`: `Gói tính giá theo người, vui lòng nhập số người từ 10 đến 60.`; `fields.note`: `Ghi chú tối đa 1000 ký tự.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 409 | `NOT_AGREED` | The conversation has no agreed proposal. This is why Tạo booking is disabled on the screen until the customer agrees. | `Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking.` |
| 409 | `ALREADY_EXISTS` | The conversation already has a booking. | `Cuộc trò chuyện này đã có booking <id>.` |

There is no 404: the conversation id is in the body, so an unknown one is a 400. Without an agreed proposal the package is not known, so `groupSize` and the make-up extra are not checked and the answer is `NOT_AGREED`.

#### Example: 409, Linh has not agreed to any time yet (why Tạo booking is disabled)

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "extraIds": []}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "NOT_AGREED", "message": "Khách hàng chưa đồng ý giờ đề xuất nên chưa thể tạo booking."}}
```

#### Example: setup, Thảo proposes 14:00 to Linh

This request and the next belong to `03-conversations.md`. They create the agreement that a booking needs.

```http
POST /api/conversations/c-linh/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "14:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b", "text": "Chào Linh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 13:00–14:00 với Mai, sau đó chụp 14:00–16:00 với Tuấn tại Phòng B."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "c-linh",
  "customerId": "u-linh",
  "customerName": "Linh",
  "topic": "Tốt nghiệp cá nhân",
  "status": "Đang tư vấn",
  "bookingId": null,
  "agreedProposalId": null,
  "lastMessage": "Chào Linh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 13:00–14:00 với Mai, sau đó chụp 14:00–16:00 với Tuấn tại Phòng B.",
  "lastMessageAt": "…",
  "messages": [
    {"id": "c-linh-m1", "kind": "text", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?", "sentAt": "2026-10-20T17:20:00+07:00", "request": null, "proposal": null},
    {"id": "c-linh-m2", "kind": "proposal", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "Chào Linh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 13:00–14:00 với Mai, sau đó chụp 14:00–16:00 với Tuấn tại Phòng B.", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Chờ trả lời", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": [
        {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
        {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
      ]}}
  ]
}
```

#### Example: setup, Linh agrees

```http
POST /api/proposals/c-linh-p1/answer
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"answer": "agree", "text": "Dạ em chốt lịch 14:00 ạ."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "c-linh",
  "customerId": "u-linh",
  "customerName": "Linh",
  "topic": "Tốt nghiệp cá nhân",
  "status": "Đã chốt lịch",
  "bookingId": null,
  "agreedProposalId": "c-linh-p1",
  "lastMessage": "Dạ em chốt lịch 14:00 ạ.",
  "lastMessageAt": "…",
  "messages": [
    {"id": "c-linh-m1", "kind": "text", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?", "sentAt": "2026-10-20T17:20:00+07:00", "request": null, "proposal": null},
    {"id": "c-linh-m2", "kind": "proposal", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "Chào Linh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 13:00–14:00 với Mai, sau đó chụp 14:00–16:00 với Tuấn tại Phòng B.", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Đã đồng ý", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": [
        {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
        {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
      ]}},
    {"id": "c-linh-m3", "kind": "answer", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Dạ em chốt lịch 14:00 ạ.", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Đã đồng ý", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": [
        {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
        {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
      ]}}
  ]
}
```

#### Example: 400, the package already includes make-up

Gói Tốt nghiệp Premium has `includesMakeup` `true`, so its price already covers make-up. No booking is created.

```http
POST /api/bookings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId": "c-linh", "extraIds": ["ex-makeup"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"extraIds": "Gói này đã gồm makeup, không thể thêm dịch vụ makeup."}}}
```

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

#### Example: 409, a proposal is waiting but not answered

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

Success: `200 OK` with a list of bookings, highest number first, each with its `payments`.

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
    "finalLink": null,
    "payments": []
  },
  {
    "id": "GS-1019",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%",
    "customerId": "u-linh",
    "customerName": "Linh",
    "conversationId": null,
    "packageId": "pk-graduation-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "durationMinutes": 120,
    "editedPhotos": 30,
    "groupSize": null,
    "extras": [],
    "date": "2026-10-23",
    "milestones": [
      {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
      {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
    ],
    "price": 1800000,
    "deposit": 540000,
    "remainder": 1260000,
    "note": "Chụp cùng áo cử nhân của khoa.",
    "finalLink": null,
    "payments": [
      {"id": "pay-1019-1", "bookingId": "GS-1019", "kind": "deposit", "amount": 540000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."}
    ]
  },
  {
    "id": "GS-1018",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chưa thanh toán",
    "customerId": "u-linh",
    "customerName": "Linh",
    "conversationId": null,
    "packageId": "pk-portrait-cv-basic",
    "packageName": "Gói Chân dung/CV Cơ bản",
    "shootType": "Chân dung/CV",
    "durationMinutes": 60,
    "editedPhotos": 10,
    "groupSize": null,
    "extras": [],
    "date": "2026-10-30",
    "milestones": [
      {"kind": "shoot", "from": "10:00", "to": "11:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
    ],
    "price": 690000,
    "deposit": 207000,
    "remainder": 483000,
    "note": "Ảnh thẻ và ảnh CV nền xanh nhạt.",
    "finalLink": null,
    "payments": []
  }
]
```

#### Example: Khánh sees only the bookings Khánh made

```http
GET /api/bookings
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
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
    "finalLink": null,
    "payments": [
      {"id": "pay-1022-1", "bookingId": "GS-1022", "kind": "deposit", "amount": 207000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."}
    ]
  },
  {
    "id": "GS-1020",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã thanh toán đủ",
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
    "date": "2026-10-17",
    "milestones": [
      {"kind": "shoot", "from": "10:00", "to": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "place": "Phòng A"}
    ],
    "price": 690000,
    "deposit": 207000,
    "remainder": 483000,
    "note": "Ảnh hồ sơ nền xám, áo vest.",
    "finalLink": null,
    "payments": [
      {"id": "pay-1020-1", "bookingId": "GS-1020", "kind": "deposit", "amount": 207000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."},
      {"id": "pay-1020-2", "bookingId": "GS-1020", "kind": "remainder", "amount": 483000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán phần còn lại thành công."}
    ]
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
    "finalLink": null,
    "payments": []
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
    "finalLink": null,
    "payments": []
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
    "finalLink": null,
    "payments": [
      {"id": "pay-1022-1", "bookingId": "GS-1022", "kind": "deposit", "amount": 207000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."}
    ]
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
    "finalLink": "https://files.gradstudio.test/GS-1021",
    "payments": [
      {"id": "pay-1021-1", "bookingId": "GS-1021", "kind": "deposit", "amount": 447000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."},
      {"id": "pay-1021-2", "bookingId": "GS-1021", "kind": "remainder", "amount": 1043000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán phần còn lại thành công."}
    ]
  },
  {
    "id": "GS-1020",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã thanh toán đủ",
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
    "date": "2026-10-17",
    "milestones": [
      {"kind": "shoot", "from": "10:00", "to": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "place": "Phòng A"}
    ],
    "price": 690000,
    "deposit": 207000,
    "remainder": 483000,
    "note": "Ảnh hồ sơ nền xám, áo vest.",
    "finalLink": null,
    "payments": [
      {"id": "pay-1020-1", "bookingId": "GS-1020", "kind": "deposit", "amount": 207000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."},
      {"id": "pay-1020-2", "bookingId": "GS-1020", "kind": "remainder", "amount": 483000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán phần còn lại thành công."}
    ]
  },
  {
    "id": "GS-1019",
    "status": "Đã đặt lịch",
    "paymentStatus": "Đã cọc 30%",
    "customerId": "u-linh",
    "customerName": "Linh",
    "conversationId": null,
    "packageId": "pk-graduation-premium",
    "packageName": "Gói Tốt nghiệp Premium",
    "shootType": "Tốt nghiệp cá nhân",
    "durationMinutes": 120,
    "editedPhotos": 30,
    "groupSize": null,
    "extras": [],
    "date": "2026-10-23",
    "milestones": [
      {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
      {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
    ],
    "price": 1800000,
    "deposit": 540000,
    "remainder": 1260000,
    "note": "Chụp cùng áo cử nhân của khoa.",
    "finalLink": null,
    "payments": [
      {"id": "pay-1019-1", "bookingId": "GS-1019", "kind": "deposit", "amount": 540000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."}
    ]
  },
  {
    "id": "GS-1018",
    "status": "Chờ cọc 30%",
    "paymentStatus": "Chưa thanh toán",
    "customerId": "u-linh",
    "customerName": "Linh",
    "conversationId": null,
    "packageId": "pk-portrait-cv-basic",
    "packageName": "Gói Chân dung/CV Cơ bản",
    "shootType": "Chân dung/CV",
    "durationMinutes": 60,
    "editedPhotos": 10,
    "groupSize": null,
    "extras": [],
    "date": "2026-10-30",
    "milestones": [
      {"kind": "shoot", "from": "10:00", "to": "11:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
    ],
    "price": 690000,
    "deposit": 207000,
    "remainder": 483000,
    "note": "Ảnh thẻ và ảnh CV nền xanh nhạt.",
    "finalLink": null,
    "payments": []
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

Success: `200 OK` with the booking and its `payments`.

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
  "finalLink": null,
  "payments": []
}
```

#### Example: Khánh opens GS-1022

```http
GET /api/bookings/GS-1022
Authorization: Bearer {{token:customer2}}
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
    {"kind": "shoot", "from": "16:30", "to": "17:30", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "place": "Phòng A"}
  ],
  "price": 690000,
  "deposit": 207000,
  "remainder": 483000,
  "note": "Ảnh CV nền trắng, áo sơ mi.",
  "finalLink": null,
  "payments": [
    {"id": "pay-1022-1", "bookingId": "GS-1022", "kind": "deposit", "amount": 207000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."}
  ]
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

#### Example: 404, Khánh asks for Linh's booking

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1024."}}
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
| `status` | string | to cancel, alone | `Đã hủy`. Another booking status is understood but refused with 409; any other word is a 400. |

A change keeps the package, the people and the room, computes the milestones again (`04-schedule.md`) and runs the clash check at the new time, without the booking's own jobs. For a booking in `Đã đặt lịch`, its jobs and its unsent reminder move with it, and its old time is free. A moved job goes back to `Chưa bắt đầu`, whatever its status was and also after a move back, because the work at the new time is not done yet. Previews and the choice of photos stay. The remainder therefore waits until the new shoot is `Đã xong` (`06-payments.md`). Sending the date and time the booking already has is not a move: it answers 200 and changes nothing. A payment that was started before the move cannot be continued afterwards, also not after a move back (`06-payments.md`). A refused change leaves everything as it was, the schedule version included.

Cancelling makes the booking `Đã hủy` and frees its people and room: its jobs are removed and an unsent reminder is stopped. It keeps its `paymentStatus`, and its payments do not change, not even one still in `Chờ thanh toán` (`06-payments.md`).

No request can set `Chờ cọc 30%`, `Đã đặt lịch` or `Hoàn thành`: the first comes from creating the booking, the second from a confirmed deposit, the third from Nhận ảnh. Asking for one of them is a jump that the current state does not allow, so it is 409, not 400.

Success: `200 OK` with the changed booking.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit, or the body neither changes the time nor cancels, or does both. | `fields.date`: `Ngày không hợp lệ (dạng YYYY-MM-DD).` or `Vui lòng chọn ngày và giờ mới, hoặc hủy booking.`; `fields.time`: `Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).`; `fields.status`: `Chỉ có thể đổi trạng thái sang Đã hủy.` or `Không thể vừa đổi giờ vừa hủy booking.` When `status` is sent with `date` or `time`, `fields.status` gets one of its two messages (the first when the word is not a booking status), and a sent `date` or `time` that is invalid gets its own message too. When only one of `date` and `time` is sent without `status`, the missing one gets its message. |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is `Hoàn thành` or `Đã hủy`. | `Booking <id> đã hoàn thành, không thể đổi giờ hoặc hủy.` or `Booking <id> đã hủy, không thể đổi giờ hoặc hủy.` |
| 409 | `INVALID_STATE` | `status` is `Chờ cọc 30%`, `Đã đặt lịch` or `Hoàn thành`, and the booking is neither `Hoàn thành` nor `Đã hủy`. | `Không thể chuyển booking <id> sang <status>.` |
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

#### Example: Thảo moves GS-1022 back to 16:30

The first move freed 16:30–17:30, so the booking can return. The other files then find GS-1022 as the seed has it.

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "16:30"}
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
    {"kind": "shoot", "from": "16:30", "to": "17:30", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "place": "Phòng A"}
  ],
  "price": 690000,
  "deposit": 207000,
  "remainder": 483000,
  "note": "Ảnh CV nền trắng, áo sơ mi.",
  "finalLink": null
}
```

#### Example: 409, GS-1022 cannot jump to Hoàn thành

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Hoàn thành"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Không thể chuyển booking GS-1022 sang Hoàn thành."}}
```

#### Example: 400, a word that is not a booking status

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đã xác nhận"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"status": "Chỉ có thể đổi trạng thái sang Đã hủy."}}}
```

#### Example: 400, a cancellation together with a wrong date and time

```http
PATCH /api/bookings/GS-1022
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đã hủy", "date": "2026-02-30", "time": "25:00"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"status": "Không thể vừa đổi giờ vừa hủy booking.", "date": "Ngày không hợp lệ (dạng YYYY-MM-DD).", "time": "Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30)."}}}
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

#### Example: 409, a cancelled booking cannot be moved

```http
PATCH /api/bookings/GS-1023
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-31", "time": "08:00"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1023 đã hủy, không thể đổi giờ hoặc hủy."}}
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
| `finalLink` | string | yes | Starts with `http://` or `https://`, at most 500 characters after spaces at the ends are removed, no spaces inside. |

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

GS-1024 can get its link only after both payments, which only the gateway can confirm, so this file shows its refusal. The successful link and Nhận ảnh are shown on GS-1020, which the seed has fully paid.

#### Example: 409, Nhận ảnh is refused while GS-1020 has no link

```http
POST /api/bookings/GS-1020/receive
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh."}}
```

#### Example: Thảo adds the final link of GS-1020 (G10)

```http
PUT /api/bookings/GS-1020/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"finalLink": "https://files.gradstudio.test/GS-1020"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1020",
  "status": "Đã đặt lịch",
  "paymentStatus": "Đã thanh toán đủ",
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
  "date": "2026-10-17",
  "milestones": [
    {"kind": "shoot", "from": "10:00", "to": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "place": "Phòng A"}
  ],
  "price": 690000,
  "deposit": 207000,
  "remainder": 483000,
  "note": "Ảnh hồ sơ nền xám, áo vest.",
  "finalLink": "https://files.gradstudio.test/GS-1020"
}
```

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

Success: `200 OK` with the booking, now `Hoàn thành`. Its conversation, if it has one, becomes `Hoàn thành`. Of two requests sent at once, one succeeds and the other gets `INVALID_STATE`.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or it belongs to another customer. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is `Hoàn thành` or `Đã hủy`, or it is not fully paid, or it has no final link yet. | `Booking <id> đã hoàn thành.`, `Booking <id> đã hủy.` or `Chỉ nhận ảnh được khi booking đã thanh toán đủ và có link file ảnh.` |

There is no 400: the request has no body.

#### Example: Khánh presses Nhận ảnh: GS-1020 becomes Hoàn thành (G9)

GS-1020 got its link in the previous section.

```http
POST /api/bookings/GS-1020/receive
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1020",
  "status": "Hoàn thành",
  "paymentStatus": "Đã thanh toán đủ",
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
  "date": "2026-10-17",
  "milestones": [
    {"kind": "shoot", "from": "10:00", "to": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "place": "Phòng A"}
  ],
  "price": 690000,
  "deposit": 207000,
  "remainder": 483000,
  "note": "Ảnh hồ sơ nền xám, áo vest.",
  "finalLink": "https://files.gradstudio.test/GS-1020"
}
```

#### Example: 409, Nhận ảnh a second time

```http
POST /api/bookings/GS-1020/receive
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1020 đã hoàn thành."}}
```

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

### After a cancellation

A cancelled booking never comes back. Its customer opens a new conversation (`POST /api/conversations`, `03-conversations.md`), and the Admin proposes, waits for the agreement and creates a new booking there.

#### Example: Thảo cancels GS-1024

```http
PATCH /api/bookings/GS-1024
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đã hủy"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1024",
  "status": "Đã hủy",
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

#### Example: Linh asks for another time in a new conversation

This request belongs to `03-conversations.md`. Before the cancellation it is refused with 409.

```http
POST /api/conversations
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"text": "Mình muốn đặt lại sang tuần sau ạ.", "shootType": "Tốt nghiệp cá nhân", "date": "2026-10-31", "time": "14:00", "extraIds": []}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "c-linh-2",
  "customerId": "u-linh",
  "customerName": "Linh",
  "topic": "Tốt nghiệp cá nhân",
  "status": "Chưa trả lời",
  "bookingId": null,
  "agreedProposalId": null,
  "lastMessage": "Mình muốn đặt lại sang tuần sau ạ.",
  "lastMessageAt": "…",
  "messages": [
    {"id": "c-linh-2-m1", "kind": "request", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Mình muốn đặt lại sang tuần sau ạ.", "sentAt": "…",
      "request": {"shootType": "Tốt nghiệp cá nhân", "date": "2026-10-31", "time": "14:00", "extras": []},
      "proposal": null}
  ]
}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: made the file work alone and wrote down the booking rules PA#4 checks. The refusal before the agreement, the proposal and Linh's answer now come before GS-1024 is created; the final link and Nhận ảnh are shown on GS-1020 from the seed; GS-1022 is moved back after its move; Khánh's own list and reads show who may see what. The make-up extra is refused when the package includes make-up, so nobody pays twice; a jump to another known status is 409; every wrong field of a mixed change is reported; cancelling no longer ends a waiting payment as failed, because its outcome is not known. Setup: an agreement in `c-linh`, made by the second and third examples; everything else is in the seed. GS-1024 never gets past `Chờ cọc 30%` here, because only the payment gateway can confirm a deposit.
- 2026-12-22: `GET /api/bookings` and `GET /api/bookings/:id` now also answer with `payments`, so that the customer and the Admin can find a payment after a reload and see one that is unknown or under review; the other answers keep their fields. Said that a move gives the booking a new schedule version, so that money paid for one time never confirms another. Setup: as before, an agreement in `c-linh` made by the second and third examples; the payments shown are the seed's, and GS-1024 has none because this file starts no payment.
- 2026-12-22: said that a list of `payments` is out of date after a change of the booking and must be read again before the screen offers to pay, because a move or a cancellation can close a payment that looked open; and that settling a payment outside the app does not open the booking for a new one. No answer or example changed: `payments` stays in the two reads only. Setup: as before, an agreement in `c-linh` made by the second and third examples. This file starts no payment; money that arrives after a move or a cancellation needs the gateway (`06-payments.md`).
- 2026-12-29: said that the jobs of a moved booking go back to `Chưa bắt đầu`, because a booking whose shoot was `Đã xong` could be moved to a later day and its remainder paid before the new shoot, against rule R6. Said that sending the current date and time is not a move. No endpoint, field, message or example changed. Setup: as before, an agreement in `c-linh` made by the second and third examples; the case needs GS-1019, whose shoot is done in the seed, and is a check in the server's own tests.
- 2026-12-29: said that an Admin can settle a payment that needs review, because such a payment closed the booking for good (`06-payments.md`). No endpoint, field, message or example of this file changed. Setup: as before.
- 2026-12-29: showed at the end how Linh books again after GS-1024 was cancelled, with the new `POST /api/conversations` of `03-conversations.md`. No endpoint of this file changed. Setup: as before, an agreement in `c-linh` made by the second and third examples; the last two examples cancel GS-1024 and leave `c-linh-2` open.
