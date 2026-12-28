# Jobs

Step G8: a staff member sees their assigned work (when, where, what) and updates a job's status. Adding preview photos is in `08-photos.md`.

## The job object

A job is one milestone of work for one staff member. A booking's jobs are created when its deposit succeeds (`06-payments.md`), move and go back to `Chưa bắt đầu` when the Admin changes its time, and are removed when it is cancelled (`05-bookings.md`). The clash check and the resource calendar read the same jobs (`04-schedule.md`).

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `<booking id>-makeup` or `<booking id>-shoot`; seed jobs without a booking have their own ids, for example `j-12a3-makeup`. |
| `bookingId` | string or null | The booking; `null` for the seed jobs from PA#2's 24/10 schedule that have no booking. |
| `kind` | string | `makeup` or `shoot`. |
| `title` | string | What the work is: `<shoot type> · <customer name>` for a booking's job, for example `Tốt nghiệp cá nhân · Linh`. |
| `date` | string | Day of the job. |
| `from`, `to` | string | Start and end time. |
| `place` | string | `Khu makeup` for make-up, otherwise the room (`Phòng A`, `Phòng B`). |
| `status` | string | `Chưa bắt đầu`, `Đang thực hiện` or `Đã xong`. |

## Endpoints

### GET /api/jobs

The signed-in staff member's jobs. Who may call: staff.

Path and query parameters: none.

Success: `200 OK` with the caller's jobs, sorted by date, then start time. All of them, past dates included.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, Admin or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 400, 404 or 409 for this endpoint.

#### Example: Mai's jobs (G8)

```http
GET /api/jobs
Authorization: Bearer {{token:mai}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"id": "GS-1019-makeup", "bookingId": "GS-1019", "kind": "makeup", "title": "Tốt nghiệp cá nhân · Linh", "date": "2026-10-23", "from": "13:00", "to": "14:00", "place": "Khu makeup", "status": "Đã xong"},
  {"id": "j-12a3-makeup", "bookingId": null, "kind": "makeup", "title": "Lớp 12A3 · Kỷ yếu lớp", "date": "2026-10-24", "from": "08:00", "to": "09:00", "place": "Khu makeup", "status": "Chưa bắt đầu"},
  {"id": "j-bao-makeup", "bookingId": null, "kind": "makeup", "title": "Bảo 12A", "date": "2026-10-24", "from": "09:00", "to": "10:00", "place": "Khu makeup", "status": "Chưa bắt đầu"},
  {"id": "j-totnghiep-makeup", "bookingId": null, "kind": "makeup", "title": "Tốt nghiệp", "date": "2026-10-24", "from": "10:00", "to": "12:00", "place": "Khu makeup", "status": "Chưa bắt đầu"}
]
```

#### Example: Tuấn's jobs (G8)

```http
GET /api/jobs
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"id": "GS-1021-shoot", "bookingId": "GS-1021", "kind": "shoot", "title": "Chân dung đôi · Trần Gia Hân", "date": "2026-10-10", "from": "09:00", "to": "10:30", "place": "Phòng B", "status": "Đã xong"},
  {"id": "GS-1019-shoot", "bookingId": "GS-1019", "kind": "shoot", "title": "Tốt nghiệp cá nhân · Linh", "date": "2026-10-23", "from": "14:00", "to": "16:00", "place": "Phòng B", "status": "Đã xong"},
  {"id": "GS-1022-shoot", "bookingId": "GS-1022", "kind": "shoot", "title": "Chân dung/CV · Khánh", "date": "2026-10-24", "from": "16:30", "to": "17:30", "place": "Phòng A", "status": "Chưa bắt đầu"}
]
```

#### Example: Hà sees only her own jobs

```http
GET /api/jobs
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"id": "GS-1020-shoot", "bookingId": "GS-1020", "kind": "shoot", "title": "Chân dung/CV · Khánh", "date": "2026-10-17", "from": "10:00", "to": "11:00", "place": "Phòng A", "status": "Đã xong"},
  {"id": "j-ngoc-shoot", "bookingId": null, "kind": "shoot", "title": "Gia đình · Ngọc", "date": "2026-10-24", "from": "09:00", "to": "11:30", "place": "Phòng A", "status": "Chưa bắt đầu"},
  {"id": "j-minh-an-shoot", "bookingId": null, "kind": "shoot", "title": "Cặp đôi · Minh và An", "date": "2026-10-24", "from": "14:00", "to": "16:00", "place": "Phòng A", "status": "Chưa bắt đầu"}
]
```

#### Example: 401, no token

```http
GET /api/jobs
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, a customer has no jobs

```http
GET /api/jobs
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### PATCH /api/jobs/:id

Update a job's status. Who may call: the staff member the job belongs to.

Path parameters: `id`, the job id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `status` | string | yes | `Chưa bắt đầu`, `Đang thực hiện` or `Đã xong`. Any of the three, in any order, so a mistake can be put right. |

The status of a job does not change the booking's status or `paymentStatus`, and the time stays busy. The shoot job does decide one thing: the remaining 70% can be paid only while the booking's shoot job is `Đã xong` and a choice of photos is saved (`06-payments.md`). Putting the shoot back to another status before the remainder is confirmed closes that payment again. Doing so afterwards takes nothing back: the booking stays `Đã thanh toán đủ`.

A change of a job, a choice of photos and a remainder payment of the same booking are handled one after the other, so a payment is never confirmed on a status that has just been corrected.

Success: `200 OK` with the job.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `status` is missing or another value. | `fields.status`: `Trạng thái phải là Chưa bắt đầu, Đang thực hiện hoặc Đã xong.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, Admin or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No job with this id, another staff member's job, or a job removed because its booking was cancelled. | `Không tìm thấy công việc <id>.` |

There is no 409 for this endpoint.

#### Example: Tuấn marks Khánh's shoot done (G8)

```http
PATCH /api/jobs/GS-1022-shoot
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Đã xong"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"id": "GS-1022-shoot", "bookingId": "GS-1022", "kind": "shoot", "title": "Chân dung/CV · Khánh", "date": "2026-10-24", "from": "16:30", "to": "17:30", "place": "Phòng A", "status": "Đã xong"}
```

#### Example: Tuấn corrects the mistake

The shoot is on 24/10 and has not happened yet, so Tuấn puts the job back. The booking is still `Đã đặt lịch`.

```http
PATCH /api/jobs/GS-1022-shoot
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Chưa bắt đầu"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"id": "GS-1022-shoot", "bookingId": "GS-1022", "kind": "shoot", "title": "Chân dung/CV · Khánh", "date": "2026-10-24", "from": "16:30", "to": "17:30", "place": "Phòng A", "status": "Chưa bắt đầu"}
```

#### Example: 400, a status that does not exist

```http
PATCH /api/jobs/GS-1022-shoot
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"status": "Xong rồi"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"status": "Trạng thái phải là Chưa bắt đầu, Đang thực hiện hoặc Đã xong."}}}
```

#### Example: 401, no token

```http
PATCH /api/jobs/GS-1022-shoot
Content-Type: application/json

{"status": "Đang thực hiện"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Admin does not update jobs

```http
PATCH /api/jobs/GS-1022-shoot
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đang thực hiện"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Hà cannot update Tuấn's job

```http
PATCH /api/jobs/GS-1022-shoot
Authorization: Bearer {{token:staff3}}
Content-Type: application/json

{"status": "Đang thực hiện"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy công việc GS-1022-shoot."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: the examples use `GS-1022-shoot` from the seed instead of a job that only a paid GS-1024 has, so the file can be checked alone; added Hà's own list and a corrected status; said how the shoot job decides whether the remainder can be paid. Setup: none; the file runs on a fresh seed and leaves `GS-1022-shoot` as it found it.
- 2026-12-29: said that a moved job goes back to `Chưa bắt đầu`, because the work at the new time is not done yet (`05-bookings.md`). No endpoint, field or example changed. Setup: none, as before.
