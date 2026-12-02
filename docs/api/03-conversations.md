# Conversations, booking requests and proposals

Steps G3 (customer chat and booking request), G4 (Admin conversation list and reply), G5 (propose a time in the chat) and G6 (the customer agrees or declines in the chat).

## Objects

### Conversation

| Field | Type | Meaning |
|---|---|---|
| `id` | string | For example `c-linh`. |
| `customerId`, `customerName` | string | The customer the conversation belongs to. |
| `topic` | string | What the customer asks about, for example `Tốt nghiệp cá nhân`. |
| `status` | string | `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch` or `Hoàn thành`. |
| `bookingId` | string or null | The booking made from this conversation, once Tạo booking has run. |
| `agreedProposalId` | string or null | The proposal the customer agreed to. While it is `null`, Tạo booking stays disabled and the screen says the customer has not agreed yet. |
| `lastMessage` | string or null | Text of the newest message. |
| `lastMessageAt` | string | Moment of the newest message. |
| `messages` | list | Only in `GET /api/conversations/:id` and in the answers that change a conversation. Oldest first. |

### Message

Every message has the same fields; `request` and `proposal` are `null` when they do not apply.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `<conversation id>-m<n>`, for example `c-linh-m2`. |
| `kind` | string | `text` (a chat message), `request` (a booking request), `proposal` (the Admin proposes a time), `answer` (the customer agrees or declines). |
| `senderId`, `senderName` | string | Who wrote it. |
| `senderRole` | string | `customer` or `admin`. |
| `text` | string or null | What the sender wrote. |
| `sentAt` | string | Moment it was sent. |
| `request` | object or null | For `kind` `request`: `shootType`, `date`, `time` (the preferred start of the shoot) and `extras` (list of `id`, `name`). |
| `proposal` | object or null | For `kind` `proposal` and `answer`: the proposal, with its current status. |

### Proposal

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `<conversation id>-p<n>`, for example `c-linh-p1`. |
| `status` | string | `Chờ trả lời`, `Đã đồng ý` or `Đã từ chối`. |
| `date` | string | Date of the shoot. |
| `packageId`, `packageName` | string | The package the times are planned for. |
| `milestones` | list | The make-up (when there is one) and the shoot, in time order. Each milestone: `kind` (`makeup` or `shoot`), `from`, `to`, `staffId`, `staffName`, `roomId` (`null` for make-up), `place`. The rules that turn a time into milestones are in `04-schedule.md`. |

### How the conversation status changes

| Event | New status |
|---|---|
| The customer sends a text or a booking request | `Chưa trả lời`, unless the conversation is `Đã chốt lịch` or `Hoàn thành` (then it stays) |
| The Admin sends a text or a proposal | `Đang tư vấn`, unless the conversation is `Đã chốt lịch` or `Hoàn thành` (then it stays) |
| The customer agrees to a proposal | `Đã chốt lịch` |
| The customer declines a proposal | `Đang tư vấn` |
| The conversation's booking becomes `Hoàn thành` (Nhận ảnh, `05-bookings.md`) | `Hoàn thành` |

Agreeing to a proposal does not hold the slot. The slot is held only when the deposit succeeds (`06-payments.md`).

## Endpoints

### GET /api/conversations

Who may call: a customer (their own conversations) and an Admin (all conversations).

Path and query parameters: none.

Success: `200 OK` with a list of conversations without `messages`, newest `lastMessageAt` first.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 400, 404 or 409 for this endpoint.

#### Example: Thảo opens the conversation list (G4)

```http
GET /api/conversations
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"id": "c-linh", "customerId": "u-linh", "customerName": "Linh", "topic": "Tốt nghiệp cá nhân", "status": "Chưa trả lời", "bookingId": null, "agreedProposalId": null, "lastMessage": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?", "lastMessageAt": "2026-10-20T17:20:00+07:00"},
  {"id": "c-minh-chau", "customerId": "u-minh-chau", "customerName": "Nguyễn Hoàng Minh Châu", "topic": "Chân dung cá nhân", "status": "Đang tư vấn", "bookingId": null, "agreedProposalId": null, "lastMessage": "Chào Minh Châu, studio đề xuất chụp 15:00–16:00 ngày 31/10/2026 với Tuấn tại Phòng B, gói Chân dung/CV Cơ bản.", "lastMessageAt": "2026-10-20T16:10:00+07:00"},
  {"id": "c-quoc-bao", "customerId": "u-quoc-bao", "customerName": "Phạm Quốc Bảo", "topic": "Ảnh hồ sơ", "status": "Chưa trả lời", "bookingId": null, "agreedProposalId": null, "lastMessage": "Mình cần ảnh hồ sơ xin việc trong tuần này, studio còn lịch buổi tối không?", "lastMessageAt": "2026-10-20T08:45:00+07:00"},
  {"id": "c-gia-han", "customerId": "u-gia-han", "customerName": "Trần Gia Hân", "topic": "Chân dung đôi", "status": "Hoàn thành", "bookingId": "GS-1021", "agreedProposalId": "c-gia-han-p1", "lastMessage": "Ảnh đẹp lắm, cảm ơn studio!", "lastMessageAt": "2026-10-19T21:00:00+07:00"},
  {"id": "c-duc-anh", "customerId": "u-duc-anh", "customerName": "Võ Đức Anh", "topic": "Gia đình", "status": "Đang tư vấn", "bookingId": null, "agreedProposalId": null, "lastMessage": "Chào anh Đức Anh, phòng chụp của studio phù hợp nhóm tối đa 5 người. Anh cho studio biết thêm ngày mong muốn nhé.", "lastMessageAt": "2026-10-18T19:30:00+07:00"}
]
```

#### Example: Linh sees only her own conversation (G3)

```http
GET /api/conversations
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"id": "c-linh", "customerId": "u-linh", "customerName": "Linh", "topic": "Tốt nghiệp cá nhân", "status": "Chưa trả lời", "bookingId": null, "agreedProposalId": null, "lastMessage": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?", "lastMessageAt": "2026-10-20T17:20:00+07:00"}
]
```

#### Example: 401, no token

```http
GET /api/conversations
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot read conversations

```http
GET /api/conversations
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### GET /api/conversations/:id

Who may call: the customer of the conversation, and an Admin.

Path parameters: `id`, the conversation id. No query parameters.

Success: `200 OK` with the conversation and all its `messages`, oldest first.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No conversation with this id, or a customer asks for another customer's conversation. | `Không tìm thấy cuộc trò chuyện <id>.` |

There is no 400 or 409 for this endpoint.

#### Example: Linh opens her conversation (G3)

```http
GET /api/conversations/c-linh
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "c-linh",
  "customerId": "u-linh",
  "customerName": "Linh",
  "topic": "Tốt nghiệp cá nhân",
  "status": "Chưa trả lời",
  "bookingId": null,
  "agreedProposalId": null,
  "lastMessage": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?",
  "lastMessageAt": "2026-10-20T17:20:00+07:00",
  "messages": [
    {"id": "c-linh-m1", "kind": "text", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?", "sentAt": "2026-10-20T17:20:00+07:00", "request": null, "proposal": null}
  ]
}
```

#### Example: 401, no token

```http
GET /api/conversations/c-linh
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot open a conversation

```http
GET /api/conversations/c-linh
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Linh asks for another customer's conversation

```http
GET /api/conversations/c-minh-chau
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy cuộc trò chuyện c-minh-chau."}}
```

### POST /api/conversations/:id/messages

Who may call: the customer of the conversation (a text or a booking request), and an Admin (a text).

Path parameters: `id`, the conversation id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `kind` | string | yes | `text` or `request`. Only a customer sends `request`. |
| `text` | string | yes for `text`; no for `request` | For `text`: 1–1000 characters after trimming spaces. For `request`: 0–1000 characters, a note with the request. |
| `shootType` | string | yes for `request` | One of the `shootType` values of the catalogue's packages (`02-catalog.md`). |
| `date` | string | yes for `request` | `YYYY-MM-DD`, a real calendar date. The preferred day. |
| `time` | string | yes for `request` | `HH:MM`, minutes `00` or `30`. The preferred start of the shoot must be at or after the opening time and earlier than the closing time (08:00 to 19:30 with the seed settings, so 20:00 is refused). |
| `extraIds` | list of strings | no (default `[]`) | At most 3 ids, each an extra of the catalogue, no id twice. |

For `kind` `text`, the fields `shootType`, `date`, `time` and `extraIds` are ignored. A request does not change the price of anything: the Admin chooses the package and the extras when creating the booking.

Success: `201 Created` with the whole conversation, the new message last. The status changes as in the table above.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit. | `fields.kind`: `Loại tin nhắn không hợp lệ.` or `Chỉ khách hàng mới gửi được yêu cầu đặt lịch.`; `fields.text`: `Vui lòng nhập nội dung tin nhắn.` or `Tin nhắn tối đa 1000 ký tự.`; `fields.shootType`: `Vui lòng chọn loại buổi chụp.` or `Loại buổi chụp không có trong danh mục.`; `fields.date`: `Ngày không hợp lệ (dạng YYYY-MM-DD).`; `fields.time`: `Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).` or, for a time before opening or at or after closing, `Giờ mong muốn phải trong giờ mở cửa 08:00–20:00.` (seed settings); `fields.extraIds`: `Dịch vụ thêm không có trong danh mục.`, `Chọn tối đa 3 dịch vụ thêm.` or `Mỗi dịch vụ thêm chỉ được chọn một lần.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No conversation with this id, or a customer writes to another customer's conversation. | `Không tìm thấy cuộc trò chuyện <id>.` |

There is no 409 for this endpoint: a message can be sent in every status.

#### Example: Linh sends a booking request (G3)

```http
POST /api/conversations/c-linh/messages
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "request", "text": "Em muốn chụp tốt nghiệp cá nhân, có makeup ạ.", "shootType": "Tốt nghiệp cá nhân", "date": "2026-10-24", "time": "09:00", "extraIds": ["ex-makeup"]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "c-linh",
  "customerId": "u-linh",
  "customerName": "Linh",
  "topic": "Tốt nghiệp cá nhân",
  "status": "Chưa trả lời",
  "bookingId": null,
  "agreedProposalId": null,
  "lastMessage": "Em muốn chụp tốt nghiệp cá nhân, có makeup ạ.",
  "lastMessageAt": "…",
  "messages": [
    {"id": "c-linh-m1", "kind": "text", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?", "sentAt": "2026-10-20T17:20:00+07:00", "request": null, "proposal": null},
    {"id": "c-linh-m2", "kind": "request", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Em muốn chụp tốt nghiệp cá nhân, có makeup ạ.", "sentAt": "…",
      "request": {"shootType": "Tốt nghiệp cá nhân", "date": "2026-10-24", "time": "09:00", "extras": [{"id": "ex-makeup", "name": "Trang điểm (makeup)"}]},
      "proposal": null}
  ]
}
```

#### Example: Thảo replies (G4)

```http
POST /api/conversations/c-linh/messages
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"kind": "text", "text": "Để mình kiểm tra lịch cho bạn nhé"}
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
  "lastMessage": "Để mình kiểm tra lịch cho bạn nhé",
  "lastMessageAt": "…",
  "messages": [
    {"id": "c-linh-m1", "kind": "text", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?", "sentAt": "2026-10-20T17:20:00+07:00", "request": null, "proposal": null},
    {"id": "c-linh-m2", "kind": "request", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Em muốn chụp tốt nghiệp cá nhân, có makeup ạ.", "sentAt": "…",
      "request": {"shootType": "Tốt nghiệp cá nhân", "date": "2026-10-24", "time": "09:00", "extras": [{"id": "ex-makeup", "name": "Trang điểm (makeup)"}]},
      "proposal": null},
    {"id": "c-linh-m3", "kind": "text", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "Để mình kiểm tra lịch cho bạn nhé", "sentAt": "…", "request": null, "proposal": null}
  ]
}
```

#### Example: 400, a booking request with a wrong shoot type, date and extra

```http
POST /api/conversations/c-linh/messages
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "request", "text": "", "shootType": "Chụp ngoài trời", "date": "24/10/2026", "time": "09:00", "extraIds": ["ex-khong-co"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"shootType": "Loại buổi chụp không có trong danh mục.", "date": "Ngày không hợp lệ (dạng YYYY-MM-DD).", "extraIds": "Dịch vụ thêm không có trong danh mục."}}}
```

#### Example: 400, an empty chat message

```http
POST /api/conversations/c-linh/messages
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"kind": "text", "text": "   "}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"text": "Vui lòng nhập nội dung tin nhắn."}}}
```

#### Example: 401, no token

```http
POST /api/conversations/c-linh/messages
Content-Type: application/json

{"kind": "text", "text": "Studio ơi?"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot write in a conversation

```http
POST /api/conversations/c-linh/messages
Authorization: Bearer {{token:mai}}
Content-Type: application/json

{"kind": "text", "text": "Mai đã nhận lịch."}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Linh writes to another customer's conversation

```http
POST /api/conversations/c-quoc-bao/messages
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "text", "text": "Chào studio."}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy cuộc trò chuyện c-quoc-bao."}}
```

### POST /api/conversations/:id/proposals

Who may call: an Admin.

Path parameters: `id`, the conversation id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `date` | string | yes | `YYYY-MM-DD`, a real calendar date. |
| `time` | string | yes | `HH:MM`, minutes `00` or `30`. The start of the shoot. |
| `packageId` | string | yes | A package of the catalogue. Its `durationMinutes` gives the end of the shoot. |
| `makeupArtistId` | string or null | yes when the package includes make-up; otherwise optional | A staff member with skill `makeup`. When given, the make-up milestone is the 60 minutes before the shoot. |
| `photographerId` | string | yes | A staff member with skill `photographer`. |
| `roomId` | string | yes | `room-a` or `room-b`. |
| `text` | string | no | 0–1000 characters: the chat message that carries the proposal. |

The proposed time must pass the clash check of `04-schedule.md`. A conversation has at most one proposal in `Chờ trả lời`. After the customer agreed (`Đã chốt lịch`) a new time goes through the booking (`PATCH /api/bookings/:id`), not a new proposal.

Success: `201 Created` with the whole conversation; the new message has `kind` `proposal` and its `proposal` is `Chờ trả lời`. The conversation becomes `Đang tư vấn`.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit. | `fields.date`: `Ngày không hợp lệ (dạng YYYY-MM-DD).`; `fields.time`: `Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).`; `fields.packageId`: `Vui lòng chọn gói chụp.` or `Gói chụp không có trong danh mục.`; `fields.makeupArtistId`: `Gói này có makeup, vui lòng chọn chuyên viên makeup.` or `Người này không phải chuyên viên makeup.`; `fields.photographerId`: `Vui lòng chọn nhiếp ảnh gia.` or `Người này không phải nhiếp ảnh gia.`; `fields.roomId`: `Vui lòng chọn phòng chụp.` or `Phòng chụp không tồn tại.`; `fields.text`: `Tin nhắn tối đa 1000 ký tự.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No conversation with this id. | `Không tìm thấy cuộc trò chuyện <id>.` |
| 409 | `INVALID_STATE` | A proposal is already waiting, the customer already agreed, or the conversation is `Hoàn thành`. | `Đang có đề xuất chờ khách trả lời.`, `Khách đã chốt lịch, hãy đổi giờ trên booking.` or `Cuộc trò chuyện đã hoàn thành.` |
| 409 | `SCHEDULE_CLASH` | The time clashes (`04-schedule.md`). The message gives every reason. | `Không thể đề xuất <time> ngày <dd/mm/yyyy>: <reasons>` |

When both 409s apply, `INVALID_STATE` wins.

#### Example: 409, Thảo tries Linh's 09:00 and Mai is busy (G5)

```http
POST /api/conversations/c-linh/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "09:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b", "text": "Studio đề xuất 09:00 như bạn hỏi."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CLASH", "message": "Không thể đề xuất 09:00 ngày 24/10/2026: Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00."}}
```

#### Example: Thảo proposes make-up 13:00–14:00 and the shoot 14:00–16:00 (G5)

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
    {"id": "c-linh-m2", "kind": "request", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Em muốn chụp tốt nghiệp cá nhân, có makeup ạ.", "sentAt": "…",
      "request": {"shootType": "Tốt nghiệp cá nhân", "date": "2026-10-24", "time": "09:00", "extras": [{"id": "ex-makeup", "name": "Trang điểm (makeup)"}]},
      "proposal": null},
    {"id": "c-linh-m3", "kind": "text", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "Để mình kiểm tra lịch cho bạn nhé", "sentAt": "…", "request": null, "proposal": null},
    {"id": "c-linh-m4", "kind": "proposal", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "Chào Linh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 13:00–14:00 với Mai, sau đó chụp 14:00–16:00 với Tuấn tại Phòng B.", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Chờ trả lời", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": [
        {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
        {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
      ]}}
  ]
}
```

#### Example: 409, a second proposal while Linh has not answered

```http
POST /api/conversations/c-linh/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "18:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Đang có đề xuất chờ khách trả lời."}}
```

#### Example: 400, a half-filled proposal form

```http
POST /api/conversations/c-linh/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "14:15", "packageId": "pk-graduation-premium", "photographerId": "u-mai", "roomId": "room-c"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"time": "Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).", "makeupArtistId": "Gói này có makeup, vui lòng chọn chuyên viên makeup.", "photographerId": "Người này không phải nhiếp ảnh gia.", "roomId": "Phòng chụp không tồn tại."}}}
```

#### Example: 401, no token

```http
POST /api/conversations/c-linh/proposals
Content-Type: application/json

{"date": "2026-10-24", "time": "14:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, a customer cannot propose

```http
POST /api/conversations/c-linh/proposals
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"date": "2026-10-24", "time": "09:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, unknown conversation

```http
POST /api/conversations/c-khong-co/proposals
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "14:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy cuộc trò chuyện c-khong-co."}}
```

### POST /api/proposals/:id/answer

Who may call: the customer of the proposal's conversation.

Path parameters: `id`, the proposal id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `answer` | string | yes | `agree` or `decline`. |
| `text` | string | no | 0–1000 characters: what the customer writes with the answer. |

Success: `200 OK` with the whole conversation. A new message with `kind` `answer` comes last, and the proposal shows its new status in both messages that carry it.

- `agree`: the proposal becomes `Đã đồng ý`, the conversation `Đã chốt lịch`, and `agreedProposalId` is set. Tạo booking (`POST /api/bookings`) can run from now on.
- `decline`: the proposal becomes `Đã từ chối`, the conversation `Đang tư vấn`, and `agreedProposalId` stays `null`. The Admin can then propose another time.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit. | `fields.answer`: `Vui lòng chọn đồng ý hoặc từ chối.`; `fields.text`: `Tin nhắn tối đa 1000 ký tự.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No proposal with this id, or it belongs to another customer's conversation. | `Không tìm thấy đề xuất <id>.` |
| 409 | `INVALID_STATE` | The proposal is no longer `Chờ trả lời`. | `Đề xuất này đã được trả lời.` |

#### Example: 403, the Admin cannot answer for the customer

```http
POST /api/proposals/c-linh-p1/answer
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"answer": "agree"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: Linh agrees in the chat (G6)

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
    {"id": "c-linh-m2", "kind": "request", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Em muốn chụp tốt nghiệp cá nhân, có makeup ạ.", "sentAt": "…",
      "request": {"shootType": "Tốt nghiệp cá nhân", "date": "2026-10-24", "time": "09:00", "extras": [{"id": "ex-makeup", "name": "Trang điểm (makeup)"}]},
      "proposal": null},
    {"id": "c-linh-m3", "kind": "text", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "Để mình kiểm tra lịch cho bạn nhé", "sentAt": "…", "request": null, "proposal": null},
    {"id": "c-linh-m4", "kind": "proposal", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "Chào Linh, khung 09:00 đang trùng lịch của Mai. Mai bận 08:00–12:00. Studio đề xuất makeup 13:00–14:00 với Mai, sau đó chụp 14:00–16:00 với Tuấn tại Phòng B.", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Đã đồng ý", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": [
        {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
        {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
      ]}},
    {"id": "c-linh-m5", "kind": "answer", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Dạ em chốt lịch 14:00 ạ.", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Đã đồng ý", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": [
        {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
        {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
      ]}}
  ]
}
```

#### Example: 409, Linh answers the same proposal again

```http
POST /api/proposals/c-linh-p1/answer
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"answer": "decline"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Đề xuất này đã được trả lời."}}
```

#### Example: 400, neither agree nor decline

```http
POST /api/proposals/c-linh-p1/answer
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"answer": "maybe"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"answer": "Vui lòng chọn đồng ý hoặc từ chối."}}}
```

#### Example: 401, no token

```http
POST /api/proposals/c-linh-p1/answer
Content-Type: application/json

{"answer": "agree"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 404, Linh answers another customer's proposal

```http
POST /api/proposals/c-minh-chau-p1/answer
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"answer": "agree"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy đề xuất c-minh-chau-p1."}}
```

#### Declining (not sent by the checker)

For a waiting proposal, sending `{"answer": "decline", "text": "Dạ giờ này em bận, studio xem giúp em giờ khác ạ."}` to `POST /api/proposals/:id/answer` returns `200 OK` with the whole conversation. The `…` entries stand for unchanged content.

```json
{
  "id": "c-linh",
  "customerId": "u-linh",
  "customerName": "Linh",
  "topic": "Tốt nghiệp cá nhân",
  "status": "Đang tư vấn",
  "bookingId": null,
  "agreedProposalId": null,
  "lastMessage": "Dạ giờ này em bận, studio xem giúp em giờ khác ạ.",
  "lastMessageAt": "…",
  "messages": [
    "…",
    {"id": "c-linh-m4", "kind": "proposal", "senderId": "u-thao", "senderName": "Thảo", "senderRole": "admin", "text": "…", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Đã từ chối", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": ["…"]}},
    {"id": "c-linh-m5", "kind": "answer", "senderId": "u-linh", "senderName": "Linh", "senderRole": "customer", "text": "Dạ giờ này em bận, studio xem giúp em giờ khác ạ.", "sentAt": "…", "request": null,
      "proposal": {"id": "c-linh-p1", "status": "Đã từ chối", "date": "2026-10-24", "packageId": "pk-graduation-premium", "packageName": "Gói Tốt nghiệp Premium", "milestones": ["…"]}}
  ]
}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-02: clarified the opening and closing limits and when the time error applies, so the booking-request form validates the same start times as the API (no behaviour change; the mock already worked this way).
