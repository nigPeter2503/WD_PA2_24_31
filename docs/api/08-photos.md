# Photos

Steps G8 (staff add preview photos to the booking) and G9 (the customer's gallery: choose photos up to the package limit). The end of this file also runs G9's Nhận ảnh and G10's final link for GS-1024 (README, Example run order, rows 18 and 19).

## The gallery object

Every endpoint in this file answers with a booking's whole gallery.

| Field | Type | Meaning |
|---|---|---|
| `bookingId` | string | The booking. |
| `limit` | integer | How many photos the customer may choose: the package's `editedPhotos` (30 for GS-1024). |
| `selectedCount` | integer | How many are chosen now. |
| `photos` | list | In upload order. `[]` before the first upload. |
| `photos[].id` | string | `<booking id>-P<nn>`, two digits, in upload order, for example `GS-1024-P01`. |
| `photos[].fileName` | string | The name of the uploaded file. |
| `photos[].url` | string | Where the front end shows the preview. The PA#3 mock keeps no image bytes: it answers the six sample illustrations in catalogue order (P01 `/samples/sample-warm-paper.svg`, P02 `/samples/sample-blue-frame.svg`, P03 `/samples/sample-flower-study.svg`, …, P07 starts again), which the front end serves. In PA#4 the server serves the uploaded file. |
| `photos[].selected` | boolean | Whether the customer chose it. |

## Endpoints

### GET /api/bookings/:id/photos

Who may call: the booking's customer, a staff member with a job in the booking, and an Admin.

Path parameters: `id`, the booking id. No query parameters.

Success: `200 OK` with the gallery.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, another customer's booking, or a booking the staff member has no job in. | `Không tìm thấy booking <id>.` |

There is no 400 or 409 for this endpoint.

#### Example: Linh's gallery before any preview (G9)

```http
GET /api/bookings/GS-1024/photos
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookingId": "GS-1024", "limit": 30, "selectedCount": 0, "photos": []}
```

#### Example: 401, no token

```http
GET /api/bookings/GS-1024/photos
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Superadmin has no gallery screen

```http
GET /api/bookings/GS-1024/photos
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, another customer's gallery

```http
GET /api/bookings/GS-1021/photos
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1021."}}
```

### POST /api/bookings/:id/photos

Add preview photos. Who may call: a staff member with a job in the booking.

Path parameters: `id`, the booking id. No query parameters.

Body: `multipart/form-data`, not JSON.

| Field | Type | Required | Limits |
|---|---|---|---|
| `photos` | file, repeated | yes | 1–10 files in one request. Each one PNG or JPEG (its type is `image/png` or `image/jpeg` and its first bytes are a PNG or JPEG signature) and at most 5 MB (5 242 880 bytes). |

The booking must be `Đã đặt lịch`. One invalid file refuses the whole request, and nothing is saved. New photos come after the ones already there.

Success: `201 Created` with the gallery.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | No file, too many files, a file of another type, or a file too big. | `fields.photos`: `Vui lòng chọn ít nhất một ảnh.`, `Mỗi lần tải tối đa 10 ảnh.`, `Chỉ nhận ảnh PNG hoặc JPEG.` or `Mỗi ảnh tối đa 5 MB.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, Admin or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or the staff member has no job in it. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is not `Đã đặt lịch`. | `Chỉ thêm ảnh xem trước khi booking ở trạng thái Đã đặt lịch.` |

#### Example: Tuấn adds three previews to GS-1024 (G8)

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1024/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:preview-01.png:200KB}};type=image/png" \
  -F "photos=@{{file:preview-02.png:200KB}};type=image/png" \
  -F "photos=@{{file:preview-03.png:200KB}};type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "bookingId": "GS-1024",
  "limit": 30,
  "selectedCount": 0,
  "photos": [
    {"id": "GS-1024-P01", "fileName": "preview-01.png", "url": "/samples/sample-warm-paper.svg", "selected": false},
    {"id": "GS-1024-P02", "fileName": "preview-02.png", "url": "/samples/sample-blue-frame.svg", "selected": false},
    {"id": "GS-1024-P03", "fileName": "preview-03.png", "url": "/samples/sample-flower-study.svg", "selected": false}
  ]
}
```

#### Example: 400, a PDF is not a photo

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1024/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:bao-gia.pdf:100KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Chỉ nhận ảnh PNG hoặc JPEG."}}}
```

#### Example: 400, a photo larger than 5 MB

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1024/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:preview-lon.png:6MB}};type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Mỗi ảnh tối đa 5 MB."}}}
```

#### Example: 401, no token

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1024/photos \
  -F "photos=@{{file:preview-04.png:200KB}};type=image/png"
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, a customer cannot add previews

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1024/photos \
  -H "Authorization: Bearer {{token:linh}}" \
  -F "photos=@{{file:preview-04.png:200KB}};type=image/png"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Mai has no job in GS-1022

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:mai}}" \
  -F "photos=@{{file:preview-04.png:200KB}};type=image/png"
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1022."}}
```

#### Example: 409, GS-1021 is already finished

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1021/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:preview-04.png:200KB}};type=image/png"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Chỉ thêm ảnh xem trước khi booking ở trạng thái Đã đặt lịch."}}
```

### PUT /api/bookings/:id/selection

Choose the photos to edit. Who may call: the booking's customer.

Path parameters: `id`, the booking id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `photoIds` | list of strings | yes | Ids of this booking's photos, no id twice, at most `limit` (30 for GS-1024). `[]` clears the choice. |

The list replaces the whole choice. The booking must be `Đã đặt lịch`. When the list breaks more than one rule, `fields.photoIds` gives the first one, in the order of the table below.

Success: `200 OK` with the gallery.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `photoIds` is missing or not a list; more ids than `limit`; an id that is not a photo of this booking; an id twice. | `fields.photoIds`: `Vui lòng gửi danh sách ảnh đã chọn.`, `Gói của bạn cho chọn tối đa <limit> ảnh.`, `Ảnh <id> không thuộc booking này.` or `Mỗi ảnh chỉ được chọn một lần.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or another customer's booking. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is `Chờ cọc 30%`, `Hoàn thành` or `Đã hủy`. | `Booking <id> chưa đặt cọc, chưa thể chọn ảnh.`, `Booking <id> đã hoàn thành, không thể đổi ảnh đã chọn.` or `Booking <id> đã hủy.` |

#### Example: Linh chooses P01 and P03 (G9)

```http
PUT /api/bookings/GS-1024/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1024-P01", "GS-1024-P03"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1024",
  "limit": 30,
  "selectedCount": 2,
  "photos": [
    {"id": "GS-1024-P01", "fileName": "preview-01.png", "url": "/samples/sample-warm-paper.svg", "selected": true},
    {"id": "GS-1024-P02", "fileName": "preview-02.png", "url": "/samples/sample-blue-frame.svg", "selected": false},
    {"id": "GS-1024-P03", "fileName": "preview-03.png", "url": "/samples/sample-flower-study.svg", "selected": true}
  ]
}
```

#### Example: 400, more photos than the package allows

```http
PUT /api/bookings/GS-1024/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1024-P01", "GS-1024-P02", "GS-1024-P03", "GS-1024-P04", "GS-1024-P05", "GS-1024-P06", "GS-1024-P07", "GS-1024-P08", "GS-1024-P09", "GS-1024-P10", "GS-1024-P11", "GS-1024-P12", "GS-1024-P13", "GS-1024-P14", "GS-1024-P15", "GS-1024-P16", "GS-1024-P17", "GS-1024-P18", "GS-1024-P19", "GS-1024-P20", "GS-1024-P21", "GS-1024-P22", "GS-1024-P23", "GS-1024-P24", "GS-1024-P25", "GS-1024-P26", "GS-1024-P27", "GS-1024-P28", "GS-1024-P29", "GS-1024-P30", "GS-1024-P31"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Gói của bạn cho chọn tối đa 30 ảnh."}}}
```

#### Example: 400, a photo of another booking

```http
PUT /api/bookings/GS-1024/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1024-P01", "GS-1021-P01"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Ảnh GS-1021-P01 không thuộc booking này."}}}
```

#### Example: 401, no token

```http
PUT /api/bookings/GS-1024/selection
Content-Type: application/json

{"photoIds": ["GS-1024-P01"]}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot choose for the customer

```http
PUT /api/bookings/GS-1024/selection
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"photoIds": ["GS-1024-P01"]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, another customer's booking

```http
PUT /api/bookings/GS-1021/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1021-P01"]}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1021."}}
```

## Finishing GS-1024: final link and Nhận ảnh

These two examples belong to `05-bookings.md` but run here, after the remainder (`06-payments.md`) and the choice of photos (README, Example run order, rows 18 and 19).

#### Example: Thảo adds the final file link (G10)

```http
PUT /api/bookings/GS-1024/final-link
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"finalLink": "https://files.gradstudio.test/GS-1024"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1024",
  "status": "Đã đặt lịch",
  "paymentStatus": "Đã thanh toán đủ",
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
  "finalLink": "https://files.gradstudio.test/GS-1024"
}
```

#### Example: Linh presses Nhận ảnh: GS-1024 becomes Hoàn thành (G9)

```http
POST /api/bookings/GS-1024/receive
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1024",
  "status": "Hoàn thành",
  "paymentStatus": "Đã thanh toán đủ",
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
  "finalLink": "https://files.gradstudio.test/GS-1024"
}
```

#### Example: Linh's conversation is Hoàn thành too

```http
GET /api/conversations
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"id": "c-linh", "customerId": "u-linh", "customerName": "Linh", "topic": "Tốt nghiệp cá nhân", "status": "Hoàn thành", "bookingId": "GS-1024", "agreedProposalId": "c-linh-p1", "lastMessage": "Dạ em chốt lịch 14:00 ạ.", "lastMessageAt": "…"}
]
```

#### Example: 409, the choice of photos is closed once the booking is finished

```http
PUT /api/bookings/GS-1024/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1024-P01"]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1024 đã hoàn thành, không thể đổi ảnh đã chọn."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
