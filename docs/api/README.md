# GradStudio API contract

This folder is the contract between the React front end in `client/` and the Express server of PA#4. The front end calls only the endpoints in the table below. The PA#3 mock in `mock/` is kept as history: it answers the first version of this contract and does not follow the later changes.

Files, in the order the checker reads them: this README (no examples), then `01-auth.md`, `02-catalog.md`, `03-conversations.md`, `04-schedule.md`, `05-bookings.md`, `06-payments.md`, `07-jobs.md`, `08-photos.md`, `09-reminders.md`, `10-admin.md`.

## 1. Base path and who is calling

- Every endpoint starts with the base path `/api`. The front end calls relative paths (`/api/bookings`, never `http://localhost:3001/...`).
- A request says who is calling with the header `Authorization: Bearer <token>`.
- The token comes from the sign-in answer (`01-auth.md`). It is a JSON Web Token signed by the server with `JWT_SECRET` and the algorithm `HS256`. It names the user (`sub`) and the user's `role`, and expires eight hours after sign-in (`exp`), measured on the real clock and never on `APP_NOW`.
- On every request the server verifies the signature, accepts `HS256` only, and checks the expiry. The user and the role come from the verified token, never from a body, a query or an unverified token.
- Two endpoints need no token: `POST /api/auth/login` and `GET /api/catalog`. Every other endpoint answers `401 UNAUTHORIZED` when the header is missing or the token is refused. A token is refused when it is malformed, expired, edited, unsigned (`alg` `none`), signed with another secret or another algorithm, or names no user. Where a file says "an unknown token", it means any of these.
- The examples write `Authorization: Bearer {{token:<name>}}`. The checker replaces it with the token of that demo account: it signs in through the first sign-in example of the contract (Linh's, in `01-auth.md`), also when it sends the examples of one file only, and uses the token again wherever the name appears. The names are in the Demo accounts tables of `FRONTEND.md` and `BACKEND.md`; when both list a name, `FRONTEND.md` is used.
- There is no `/api/auth/me` and no logout endpoint. The front end keeps the user and the token from the sign-in answer; signing out only forgets them on the client.

## 2. Conventions

| Topic | Rule | Example |
|---|---|---|
| Format | Requests and answers are JSON in UTF-8 (`Content-Type: application/json`). There are two exceptions, both in `08-photos.md`: the preview upload is sent as `multipart/form-data`, and opening a preview answers with the bytes of a PNG or JPEG. Their errors are JSON like all others. | |
| File addresses | `photos[].url` is a relative `/api` path that needs the same `Authorization` header as every other request. No answer holds a public address of an uploaded file, a folder of the server or a token in an address. | `/api/photos/GS-1022-P01/file` |
| Ids | Readable strings. The rules for new ids are in section 5. | `u-linh`, `c-linh`, `GS-1024`, `pay-1024-1` |
| Dates | `YYYY-MM-DD`, a calendar date in Vietnam. | `2026-10-24` |
| Times | `HH:MM`, 24-hour clock, Vietnam time. Times sent by the client end in `:00` or `:30`. | `09:00` |
| Moments | ISO 8601 with the `+07:00` offset. | `2026-10-20T17:20:00+07:00` |
| Money | Integer number of đồng (VND), no separators. | `1800000` |
| Status values | Vietnamese strings, exactly as in the table below, diacritics included. | `Chờ cọc 30%` |
| Code values | English lowercase words for values the front end turns into its own labels: `role`, `kind`, `skill`, `answer`, `outcome`. | `deposit` |
| Empty lists | A list with nothing in it is `[]`, never `null` and never left out. | |
| Absent values | A value that does not exist yet is `null` (for example `finalLink` before the Admin adds it). | |
| Extra request fields | A field the contract does not list is ignored and never stored, for example a `price`, an `amount` or a `role` sent by the client. | |
| Past dates | The API never refuses, filters or hides a date because it is before today. The story's shoot date, 24/10/2026, is already past. | |
| Today | Business dates and due reminders read the story's time from `APP_NOW`, `2026-10-23T17:00:00+07:00`. Token lifetimes, a payment's `expiresAt` and the payment gateway's times use the real clock. | |

Status values, exactly:

| Field | Values |
|---|---|
| Conversation `status` | `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành` |
| Booking `status` | `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành`, `Đã hủy` |
| Booking `paymentStatus` | `Chưa thanh toán`, `Đã cọc 30%`, `Đã thanh toán đủ` |
| Proposal `status` | `Chờ trả lời`, `Đã đồng ý`, `Đã từ chối` |
| Payment `status` | `Chờ thanh toán`, `Thành công`, `Thất bại` |
| Job `status` | `Chưa bắt đầu`, `Đang thực hiện`, `Đã xong` |
| Reminder `emailStatus` | `Chờ gửi`, `Đã gửi` |

The review screen may show a booking in `Chờ cọc 30%` as `Đã thống nhất lịch · Chờ cọc 30%`; the API always sends `Chờ cọc 30%`.

Code values:

| Field | Values |
|---|---|
| User `role` | `customer`, `admin`, `staff`, `superadmin` |
| Message `kind` | `text`, `request`, `proposal`, `answer` |
| Milestone and job `kind` | `makeup`, `shoot` |
| Staff `skill` | `makeup`, `photographer` |
| Payment `kind` | `deposit`, `remainder` |
| Proposal `answer` | `agree`, `decline` |
| Payment `outcome` | `waiting`, `unknown`, `applied`, `review`, `failed`, `refunded` (`06-payments.md`) |
| Settlement `action` | `not_received`, `apply`, `refunded` (`06-payments.md`) |
| Package `priceUnit` | `người` (per person), `gói` (per package) |

## 3. Errors

Every error, from every endpoint, also from the one that answers with a picture, has this shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.",
    "fields": {
      "time": "Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30)."
    }
  }
}
```

- `code`: an `UPPER_SNAKE_CASE` word for the front end.
- `message`: a Vietnamese sentence the front end may show as it is.
- `fields`: only on 400 answers. One Vietnamese message per invalid request field, keyed by the field's name, all invalid fields at once. A body that cannot be read as a JSON object has the one key `body` (see Validation below).

| Status | `code` | When |
|---|---|---|
| 200 OK | | A read, or a change to something that exists, succeeded. Also when a payment is started again and the open attempt comes back, and when a gateway result was verified and is stored, now or earlier, whatever it says: a failed payment, money that waits for review, or a stored possible-debit warning (`needsReview` `true`). |
| 201 Created | | Something new was made: a message, a proposal, a booking, a payment, preview photos, an Admin account. |
| 400 Bad Request | `VALIDATION_ERROR` | The body or the query breaks a limit of the endpoint. |
| 400 Bad Request | `PAYMENT_NOT_VERIFIED` | A returned gateway result has no valid signature, or does not fit the payment. Nothing changes. `fields` has the key `gatewayResult`. Only `POST /api/payments/confirm`. |
| 401 Unauthorized | `UNAUTHORIZED` | No `Authorization` header, or a token the server refuses (section 1). |
| 401 Unauthorized | `INVALID_CREDENTIALS` | Sign-in with an e-mail and password that match no account. |
| 403 Forbidden | `FORBIDDEN` | The caller's role may not call this endpoint at all. |
| 404 Not Found | `NOT_FOUND` | The id in the path does not exist, or belongs to a record the caller may not see. |
| 409 Conflict | `SCHEDULE_CLASH` | The time clashes with a person, a room, the opening hours or the daily break. The message gives the reasons in words. |
| 409 Conflict | `NOT_AGREED` | A booking is created before the customer agreed to a proposed time. |
| 409 Conflict | `ALREADY_EXISTS` | The thing to create exists already (a booking for that conversation, an account with that e-mail). |
| 409 Conflict | `INVALID_STATE` | The request is valid, but the current status does not allow it. |
| 409 Conflict | `PAYMENT_PENDING` | The result of a payment is not known yet: an earlier attempt expired without a result or belongs to an earlier schedule, so no new one starts; or the gateway's verified result is not final, and the payment keeps the state it has. |
| 409 Conflict | `PAYMENT_IN_REVIEW` | A payment cannot start or continue, because received money or a possible-debit warning for the booking waits for the studio's review. |
| 500 Internal Server Error | `SERVER_ERROR` | Something failed on the server. The answer never shows a stack trace. Bad input never causes it. |

Fixed messages, the same on every endpoint:

| `code` | `message` |
|---|---|
| `VALIDATION_ERROR` | `Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.` |
| `UNAUTHORIZED` | `Bạn cần đăng nhập để tiếp tục.` |
| `FORBIDDEN` | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| `SERVER_ERROR` | `Hệ thống đang gặp sự cố, vui lòng thử lại sau.` |

`NOT_FOUND`, `SCHEDULE_CLASH`, `NOT_AGREED`, `ALREADY_EXISTS`, `INVALID_STATE` and the three `PAYMENT_` messages name the record or the reason; each resource file gives them.

The checks run in this order, and the first one that fails decides the answer: 401, then 403, then 404, then 400, then 409. An endpoint skips the checks that do not apply to it. A role that may not call the endpoint at all gets 403. A customer or a staff member whose role may call it, but who asks for a record that is not theirs (another customer's booking or photo, a job of another staff member), gets 404 with the same message as an id that does not exist. A refused request changes nothing.

One endpoint has another order. `POST /api/payments/confirm` finds its payment through a reference inside the signed text, so it checks the text and its signature (400) before it looks for the payment (404).

### Validation

These rules hold for every endpoint with a JSON body or a query.

| Topic | Rule |
|---|---|
| Broken body | A body that is not valid JSON, or is JSON but not an object, answers 400 with `fields.body`: `Nội dung gửi lên phải là một đối tượng JSON hợp lệ.` The order above still holds: without a token the same request answers 401. An empty body counts as `{}`. |
| Required fields | A required field that is left out, `null` or blank gets its message. |
| Optional fields | An optional field may be left out; `null` counts as left out. When it is present, its type and limits are checked. |
| Wrong type | A value of another JSON type (a number in `text`, a string in `groupSize`) is invalid and is never converted. It gets the message the endpoint gives for the field's format or choices; when the table has only an "empty" or a length message, it gets `Giá trị không đúng kiểu dữ liệu.` |
| All errors at once | Every invalid field is in `fields`, with one message each. When a field breaks several limits, the message is the first that applies: missing, wrong type, then the limits in the order the endpoint lists them. A field whose rule depends on another field that is itself invalid is checked only as far as it can be. |
| Text length | Counted in Unicode code points, so an emoji written as one code point counts as one. Optional notes (`text` of a request, a proposal or an answer, and `note`) are counted as sent, before spaces at the ends are removed. A limit that says "after trimming" is counted after. Text is stored without spaces at the ends; an optional note with nothing left is stored as `null`. |
| Characters | A text containing the character U+0000 is invalid and gets the wrong-type message. |
| Dates | Exactly `YYYY-MM-DD`: a four-digit year from 0001, two-digit month and day, and a day that exists in the calendar. The year is read as written: `0096` is the year 96, not 1996. |
| Times | Exactly `HH:MM` from `00:00` to `23:30`, minutes `00` or `30`. `24:00` is invalid. What happens around midnight is in `04-schedule.md`. |
| Path ids | Any id that names no record the caller may see answers 404, whatever its form. |
| Query values | A query parameter that appears twice is invalid. |
| Uploaded files | The preview upload has no JSON body. Its limits, its one field `photos` and the order of its messages are in `08-photos.md`. |

## 4. Roles and endpoints

| Role | Demo account | What the role does |
|---|---|---|
| Visitor | none (no token) | Reads the catalogue, signs in. |
| `customer` | `linh`, `customer2` | Own conversation, booking requests, answers to proposals, own bookings, payments, gallery, Nhận ảnh, reminders. |
| `admin` | `thao` | All conversations, replies and proposals, the resource calendar and clash check, bookings (create, change, cancel, final link), reading payments and which of them need review, settling those, opening any preview. |
| `staff` | `mai`, `tuan`, `staff3` | Own jobs, job status, adding and opening preview photos of bookings they work on. |
| `superadmin` | `superadmin` | Admin accounts and system settings. |

"own" below means the record belongs to the signed-in customer. "assigned" means the staff member has a job in that booking. A photo belongs to its booking, so both words mean the same for a photo.

| Method | Path | Roles | File | Step |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | visitor (no token) | `01-auth.md` | G2 |
| `GET` | `/api/catalog` | anyone (no token) | `02-catalog.md` | G1, G3, G5 |
| `GET` | `/api/conversations` | customer (own), admin | `03-conversations.md` | G3, G4 |
| `POST` | `/api/conversations` | customer | `03-conversations.md` | G3 |
| `GET` | `/api/conversations/:id` | customer (own), admin | `03-conversations.md` | G3, G4, G5, G6 |
| `POST` | `/api/conversations/:id/messages` | customer (own), admin | `03-conversations.md` | G3, G4 |
| `POST` | `/api/conversations/:id/proposals` | admin | `03-conversations.md` | G5 |
| `POST` | `/api/proposals/:id/answer` | customer (own) | `03-conversations.md` | G6 |
| `GET` | `/api/resources` | admin | `04-schedule.md` | G5 |
| `POST` | `/api/schedule/check` | admin | `04-schedule.md` | G5 |
| `POST` | `/api/bookings` | admin | `05-bookings.md` | G6 |
| `GET` | `/api/bookings` | customer (own), admin | `05-bookings.md` | G7, G10 |
| `GET` | `/api/bookings/:id` | customer (own), admin | `05-bookings.md` | G7, G9, G10 |
| `PATCH` | `/api/bookings/:id` | admin | `05-bookings.md` | G10 |
| `PUT` | `/api/bookings/:id/final-link` | admin | `05-bookings.md` | G10 |
| `POST` | `/api/bookings/:id/receive` | customer (own) | `05-bookings.md` | G9 |
| `POST` | `/api/bookings/:id/payments` | customer (own) | `06-payments.md` | G7, G9 |
| `GET` | `/api/payments/:id` | customer (own), admin | `06-payments.md` | G7, G9 |
| `POST` | `/api/payments/:id/settle` | admin | `06-payments.md` | G10 |
| `POST` | `/api/payments/confirm` | customer (own) | `06-payments.md` | G7, G9 |
| `GET` | `/api/jobs` | staff (own) | `07-jobs.md` | G8 |
| `PATCH` | `/api/jobs/:id` | staff (own) | `07-jobs.md` | G8 |
| `GET` | `/api/bookings/:id/photos` | customer (own), staff (assigned), admin | `08-photos.md` | G8, G9 |
| `POST` | `/api/bookings/:id/photos` | staff (assigned) | `08-photos.md` | G8 |
| `GET` | `/api/photos/:id/file` | customer (own), staff (assigned), admin | `08-photos.md` | G8, G9 |
| `PUT` | `/api/bookings/:id/selection` | customer (own) | `08-photos.md` | G9 |
| `GET` | `/api/reminders` | customer (own) | `09-reminders.md` | G7 |
| `GET` | `/api/admins` | superadmin | `10-admin.md` | G11 |
| `POST` | `/api/admins` | superadmin | `10-admin.md` | G11 |
| `GET` | `/api/settings` | superadmin | `10-admin.md` | G11 |
| `PUT` | `/api/settings` | superadmin | `10-admin.md` | G11 |

## 5. Seed data the examples rely on

The seed loads exactly this data, on an empty database and again on a seeded one, and the examples assume it. It tells the brief's story at `APP_NOW` `2026-10-23T17:00:00+07:00`: in `c-linh` Linh has asked her question, and nobody has answered yet. The other records exist so that each file and each check finds the state it needs.

### Users

| Id | Name | Role | E-mail | Demo sign-in |
|---|---|---|---|---|
| `u-linh` | Linh | `customer` | `linh@gradstudio.test` | `linh` |
| `u-thao` | Thảo | `admin` | `thao@gradstudio.test` | `thao` |
| `u-quynh` | Quỳnh | `admin` | `quynh@gradstudio.test` | none (second row of the admin list) |
| `u-mai` | Mai | `staff`, skill `makeup` | `mai@gradstudio.test` | `mai` |
| `u-tuan` | Tuấn | `staff`, skill `photographer` | `tuan@gradstudio.test` | `tuan` |
| `u-ha` | Hà | `staff`, skill `photographer` | `ha@gradstudio.test` | `staff3` |
| `u-khanh` | Khánh | `customer` | `khanh@gradstudio.test` | `customer2` |
| `u-superadmin` | Quản trị hệ thống | `superadmin` | `superadmin@gradstudio.test` | `superadmin` |

Passwords for the demo sign-ins are in the Demo accounts tables: `linh`, `thao`, `mai`, `tuan` and `superadmin` in `FRONTEND.md`, and all seven in `BACKEND.md`. Hà never works on GS-1024 or GS-1022, so `staff3` is the staff member not assigned to them.

Seed people without a password cannot sign in. An Admin account created with `POST /api/admins` signs in with its e-mail and password. People the data needs who have no demo account are listed below.

| Id | Name | Role | Why they are in the data |
|---|---|---|---|
| `u-minh-chau` | Nguyễn Hoàng Minh Châu | `customer` | Conversation `c-minh-chau` (the long name) |
| `u-quoc-bao` | Phạm Quốc Bảo | `customer` | Conversation `c-quoc-bao` |
| `u-gia-han` | Trần Gia Hân | `customer` | Conversation `c-gia-han` and booking GS-1021 |
| `u-duc-anh` | Võ Đức Anh | `customer` | Conversation `c-duc-anh` |
| `u-gia-huy` | Hoàng Gia Huy | `customer` | Booking GS-1023 |

Rooms: `room-a` (Phòng A) and `room-b` (Phòng B).

### Catalogue

The full catalogue is the answer shown in `02-catalog.md`. The ids the other examples use:

| Kind | Ids |
|---|---|
| Services | `yearbook` (Kỷ yếu lớp, from 350.000đ per person), `graduation` (Tốt nghiệp, from 1.800.000đ), `portrait-cv` (Chân dung/CV, from 690.000đ) |
| Packages | `pk-yearbook-basic`, `pk-yearbook-full`, `pk-graduation-premium` (Gói Tốt nghiệp Premium: 1.800.000đ, 120 minutes, 30 edited photos, make-up included), `pk-graduation-group`, `pk-portrait-cv-basic`, `pk-portrait-couple` |
| Extras | `ex-makeup` (300.000đ), `ex-gown` (150.000đ), `ex-ao-dai` (200.000đ) |
| Sample photos | `warm-paper`, `blue-frame`, `flower-study`, `paper-rosette`, `terracotta-arch`, `ink-notes`: the six PA#2 illustrations, served by the front end at `/samples/sample-<id>.svg` |
| Reviews | `rv-1`, `rv-2`, `rv-3` |

### Settings

Opening hours `08:00`–`20:00`; reminders `24` hours before the earliest milestone. Every day the studio also has a fixed break, `Nghỉ trưa` 12:00–13:00, when nothing is scheduled.

### Conversations

Sorted as the Admin's list shows them (newest message first).

| Id | Customer | Topic | Status | Booking | Agreed proposal |
|---|---|---|---|---|---|
| `c-linh` | `u-linh` Linh | Tốt nghiệp cá nhân | Chưa trả lời | none | none |
| `c-minh-chau` | `u-minh-chau` Nguyễn Hoàng Minh Châu | Chân dung cá nhân | Đang tư vấn | none | none |
| `c-khanh` | `u-khanh` Khánh | Tốt nghiệp cá nhân | Chưa trả lời | none | none |
| `c-quoc-bao` | `u-quoc-bao` Phạm Quốc Bảo | Ảnh hồ sơ | Chưa trả lời | none | none |
| `c-gia-han` | `u-gia-han` Trần Gia Hân | Chân dung đôi | Hoàn thành | GS-1021 | `c-gia-han-p1` |
| `c-duc-anh` | `u-duc-anh` Võ Đức Anh | Gia đình | Đang tư vấn | none | none |

`c-khanh` is a new question and has nothing to do with GS-1020 or GS-1022, which Khánh booked at the studio. `03-conversations.md` changes only `c-khanh`, so `c-linh` stays as the seed has it until `05-bookings.md`.

Messages:

| Id | Kind | Sender | Sent at | Text |
|---|---|---|---|---|
| `c-linh-m1` | `text` | Linh | 2026-10-20T17:20:00+07:00 | Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không? |
| `c-minh-chau-m1` | `text` | Nguyễn Hoàng Minh Châu | 2026-10-20T15:40:00+07:00 | Studio có chụp chân dung cá nhân phong cách tối giản không ạ? |
| `c-minh-chau-m2` | `proposal` (`c-minh-chau-p1`) | Thảo | 2026-10-20T16:10:00+07:00 | Chào Minh Châu, studio đề xuất chụp 15:00–16:00 ngày 31/10/2026 với Tuấn tại Phòng B, gói Chân dung/CV Cơ bản. |
| `c-khanh-m1` | `text` | Khánh | 2026-10-20T14:05:00+07:00 | Mình muốn chụp thêm một bộ ảnh tốt nghiệp cá nhân, studio tư vấn giúp mình nhé. |
| `c-quoc-bao-m1` | `text` | Phạm Quốc Bảo | 2026-10-20T08:45:00+07:00 | Mình cần ảnh hồ sơ xin việc trong tuần này, studio còn lịch buổi tối không? |
| `c-gia-han-m1` | `text` | Trần Gia Hân | 2026-10-02T19:00:00+07:00 | Mình muốn chụp ảnh đôi với bạn thân, mặc áo dài được không ạ? |
| `c-gia-han-m2` | `proposal` (`c-gia-han-p1`) | Thảo | 2026-10-02T19:20:00+07:00 | Studio đề xuất chụp 09:00–10:30 ngày 10/10/2026 với Tuấn tại Phòng B, có thuê áo dài. |
| `c-gia-han-m3` | `answer` (`c-gia-han-p1`) | Trần Gia Hân | 2026-10-02T19:25:00+07:00 | Dạ được ạ, hẹn studio ngày 10/10. |
| `c-gia-han-m4` | `text` | Trần Gia Hân | 2026-10-19T21:00:00+07:00 | Ảnh đẹp lắm, cảm ơn studio! |
| `c-duc-anh-m1` | `text` | Võ Đức Anh | 2026-10-18T19:10:00+07:00 | Studio có nhận chụp ảnh gia đình 6 người vào cuối tuần không? |
| `c-duc-anh-m2` | `text` | Thảo | 2026-10-18T19:30:00+07:00 | Chào anh Đức Anh, phòng chụp của studio phù hợp nhóm tối đa 5 người. Anh cho studio biết thêm ngày mong muốn nhé. |

Proposals:

| Id | Status | Date | Package | Milestones |
|---|---|---|---|---|
| `c-minh-chau-p1` | Chờ trả lời | 2026-10-31 | `pk-portrait-cv-basic` | shoot 15:00–16:00, Tuấn, Phòng B |
| `c-gia-han-p1` | Đã đồng ý | 2026-10-10 | `pk-portrait-couple` | shoot 09:00–10:30, Tuấn, Phòng B |

### Bookings

GS-1024 is not in the seed. The number is reserved for the first booking created: Thảo creates it for Linh in G6 (`05-bookings.md`). GS-1018 and GS-1019 are other bookings of Linh, and have nothing to do with `c-linh`.

| Id | Customer | Conversation | Package, extras | Date, milestones | Price, deposit, remainder | Status | Payment status | Final link | Note |
|---|---|---|---|---|---|---|---|---|---|
| GS-1018 | `u-linh` | none (booked at the studio) | `pk-portrait-cv-basic`, none | 2026-10-30, shoot 10:00–11:00, Tuấn, Phòng B | 690000, 207000, 483000 | Chờ cọc 30% | Chưa thanh toán | none | Ảnh thẻ và ảnh CV nền xanh nhạt. |
| GS-1019 | `u-linh` | none (booked at the studio) | `pk-graduation-premium`, none | 2026-10-23, make-up 13:00–14:00, Mai, Khu makeup; shoot 14:00–16:00, Tuấn, Phòng B | 1800000, 540000, 1260000 | Đã đặt lịch | Đã cọc 30% | none | Chụp cùng áo cử nhân của khoa. |
| GS-1020 | `u-khanh` | none (booked at the studio) | `pk-portrait-cv-basic`, none | 2026-10-17, shoot 10:00–11:00, Hà, Phòng A | 690000, 207000, 483000 | Đã đặt lịch | Đã thanh toán đủ | none | Ảnh hồ sơ nền xám, áo vest. |
| GS-1021 | `u-gia-han` | `c-gia-han` | `pk-portrait-couple`, `ex-ao-dai` | 2026-10-10, shoot 09:00–10:30, Tuấn, Phòng B | 1490000, 447000, 1043000 | Hoàn thành | Đã thanh toán đủ | `https://files.gradstudio.test/GS-1021` | Hai bạn mặc áo dài đôi màu xanh. |
| GS-1022 | `u-khanh` | none (booked at the studio) | `pk-portrait-cv-basic`, none | 2026-10-24, shoot 16:30–17:30, Tuấn, Phòng A | 690000, 207000, 483000 | Đã đặt lịch | Đã cọc 30% | none | Ảnh CV nền trắng, áo sơ mi. |
| GS-1023 | `u-gia-huy` | none (booked at the studio) | `pk-graduation-group`, `ex-gown` | 2026-10-31, shoot 08:00–11:00, Hà, Phòng A | 3350000, 1005000, 2345000 | Chờ cọc 30% | Chưa thanh toán | none | Nhóm 5 bạn, cần thêm 1 áo cử nhân. |

What each booking is ready for:

| Id | State it gives | Still missing |
|---|---|---|
| GS-1018 | Can start its deposit: unpaid, and its time is free. | Everything after the deposit. |
| GS-1019 | Shoot done and 31 previews to choose from, one more than its limit of 30. | A saved choice of photos, so its remainder is refused until Linh saves one. |
| GS-1020 | Shoot done, photos chosen, fully paid. | The final link, then Nhận ảnh. |
| GS-1021 | Finished. | Nothing; only its link can be replaced. |
| GS-1022 | Deposit paid, slot held, shoot not done. | The shoot, previews and a choice before the remainder. |
| GS-1023 | Unpaid, so it holds nothing: Hà and Phòng A are free at its time. | Its customer has no sign-in, so only the Admin changes it. |

### Jobs and the 24/10/2026 schedule

A job is one milestone of work for one staff member. The resource calendar and the clash check read jobs: a staff member is busy during their jobs, and a room is busy during the jobs held in it. Jobs from PA#2's 24/10 schedule that came in before the studio used GradStudio have no booking (`bookingId` is `null`).

| Id | Staff | Booking | Kind | Title | Date | Time | Place | Status |
|---|---|---|---|---|---|---|---|---|
| `GS-1021-shoot` | Tuấn | GS-1021 | `shoot` | Chân dung đôi · Trần Gia Hân | 2026-10-10 | 09:00–10:30 | Phòng B | Đã xong |
| `GS-1020-shoot` | Hà | GS-1020 | `shoot` | Chân dung/CV · Khánh | 2026-10-17 | 10:00–11:00 | Phòng A | Đã xong |
| `GS-1019-makeup` | Mai | GS-1019 | `makeup` | Tốt nghiệp cá nhân · Linh | 2026-10-23 | 13:00–14:00 | Khu makeup | Đã xong |
| `GS-1019-shoot` | Tuấn | GS-1019 | `shoot` | Tốt nghiệp cá nhân · Linh | 2026-10-23 | 14:00–16:00 | Phòng B | Đã xong |
| `j-12a3-makeup` | Mai | none | `makeup` | Lớp 12A3 · Kỷ yếu lớp | 2026-10-24 | 08:00–09:00 | Khu makeup | Chưa bắt đầu |
| `j-bao-makeup` | Mai | none | `makeup` | Bảo 12A | 2026-10-24 | 09:00–10:00 | Khu makeup | Chưa bắt đầu |
| `j-totnghiep-makeup` | Mai | none | `makeup` | Tốt nghiệp | 2026-10-24 | 10:00–12:00 | Khu makeup | Chưa bắt đầu |
| `j-ngoc-shoot` | Hà | none | `shoot` | Gia đình · Ngọc | 2026-10-24 | 09:00–11:30 | Phòng A | Chưa bắt đầu |
| `j-minh-an-shoot` | Hà | none | `shoot` | Cặp đôi · Minh và An | 2026-10-24 | 14:00–16:00 | Phòng A | Chưa bắt đầu |
| `GS-1022-shoot` | Tuấn | GS-1022 | `shoot` | Chân dung/CV · Khánh | 2026-10-24 | 16:30–17:30 | Phòng A | Chưa bắt đầu |

So on 24/10/2026 Mai is busy 08:00–12:00, Hà and Phòng A are busy 09:00–11:30 and 14:00–16:00, Phòng A also 16:30–17:30, Tuấn 16:30–17:30, and Phòng B is free all day. Linh's 09:00 request clashes only because of Mai. GS-1018 and GS-1023 have no job, because a booking that waits for its deposit holds nothing.

### Payments, photos, reminders

| Id | Booking | Kind | Amount | Status |
|---|---|---|---|---|
| `pay-1019-1` | GS-1019 | `deposit` | 540000 | Thành công |
| `pay-1020-1` | GS-1020 | `deposit` | 207000 | Thành công |
| `pay-1020-2` | GS-1020 | `remainder` | 483000 | Thành công |
| `pay-1021-1` | GS-1021 | `deposit` | 447000 | Thành công |
| `pay-1021-2` | GS-1021 | `remainder` | 1043000 | Thành công |
| `pay-1022-1` | GS-1022 | `deposit` | 207000 | Thành công |

These payments are made-up history. They hold no gateway reference and no signature, so nothing in the seed can be sent as a payment result. In the answers each has `outcome` `applied`, `needsReview` `false`, `canRetry` `false`, `expiresAt` `null` and the success message of its kind (`06-payments.md`). Every seed booking starts at its first schedule version.

Photos: GS-1019 has 31 different previews, `GS-1019-P01` to `GS-1019-P31` (file names `linh-01.png` to `linh-31.png`), none selected. GS-1020 has four, `GS-1020-P01` to `GS-1020-P04` (`khanh-01.png` to `khanh-04.png`), and P01–P03 are selected. GS-1021 has six previews, `GS-1021-P01` to `GS-1021-P06` (file names `gia-han-01.png` to `gia-han-06.png`), and P01–P04 are selected. No other booking has photos. Every one of these previews is a real PNG file that the seed puts in the server's private upload folder, so `GET /api/photos/:id/file` opens it. They are drawn illustrations, never photos of people.

| Id | Booking | Send at | Channels | E-mail status | Text |
|---|---|---|---|---|---|
| `GS-1019-R1` | GS-1019 | 2026-10-22T13:00:00+07:00 | Email, Trong tài khoản | Đã gửi | Nhắc lịch GS-1019: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 23/10/2026. |
| `GS-1020-R1` | GS-1020 | 2026-10-16T10:00:00+07:00 | Email, Trong tài khoản | Đã gửi | Nhắc lịch GS-1020: chụp 10:00–11:00 với Hà tại Phòng A, ngày 17/10/2026. |
| `GS-1021-R1` | GS-1021 | 2026-10-09T09:00:00+07:00 | Email, Trong tài khoản | Đã gửi | Nhắc lịch GS-1021: chụp 09:00–10:30 với Tuấn tại Phòng B, ngày 10/10/2026. |
| `GS-1022-R1` | GS-1022 | 2026-10-23T16:30:00+07:00 | Email, Trong tài khoản | Chờ gửi | Nhắc lịch GS-1022: chụp 16:30–17:30 với Tuấn tại Phòng A, ngày 24/10/2026. |

Linh's only reminder on a fresh seed is the one already sent for GS-1019; the one for GS-1024 is created when that deposit succeeds. At `APP_NOW` only `GS-1022-R1` is due and not sent.

### Ids for new records

A refused request uses up no number. The seed never holds a record with one of the ids below.

| Record | New id | First one in the examples |
|---|---|---|
| Conversation | `c-` followed by the customer's id without `u-`. If that id is taken, append the first available suffix in the sequence `-2`, `-3`, and so on. | `c-linh-2` (`05-bookings.md`) |
| Message | `<conversation id>-m<n>`, n = number of messages + 1 | `c-khanh-m2` (`03-conversations.md`), `c-linh-m2` (`05-bookings.md`) |
| Proposal | `<conversation id>-p<n>`, n = number of proposals + 1 | `c-khanh-p1`, `c-linh-p1` |
| Booking | `GS-` + (highest booking number + 1) | `GS-1024` |
| Payment | `pay-<booking number>-<n>`, n = number of payments of that booking + 1. The reference sent to the gateway is a different, random value. | `pay-1018-1` (`06-payments.md`) |
| Job | `<booking id>-makeup`, `<booking id>-shoot` | `GS-1024-makeup` |
| Reminder | `<booking id>-R<n>` | `GS-1024-R1` |
| Photo | `<booking id>-P<nn>`, at least two digits, in upload order | `GS-1022-P01` (`08-photos.md`) |
| Admin account | `u-` followed by the part of the e-mail before `@` in lower case. If that id is taken, append the first available suffix in the sequence `-2`, `-3`, and so on. | `u-phuong` |

## 6. Running the examples

### One file at a time

Each file is checked alone: stop the server, run the seed, start the server, then send that file's examples from top to bottom. No file relies on what another file did. When a file needs a state the seed does not have, it creates it with its own earlier requests. Each check in `BACKEND.md` starts the same way, on its own fresh seed. Refused examples never change anything.

| File | What it needs beyond the seed | What it changes |
|---|---|---|
| `01-auth.md` | nothing | nothing |
| `02-catalog.md` | nothing | nothing |
| `03-conversations.md` | nothing: it sends the request, the reply and the proposal before the answer | `c-khanh`: messages m2–m5, `c-khanh-p1` agreed, Đã chốt lịch, no booking |
| `04-schedule.md` | nothing | nothing |
| `05-bookings.md` | an agreement in `c-linh`: it sends the proposal and Linh's answer first, then creates GS-1024 | `c-linh` agreed and linked to GS-1024; GS-1022 moved and moved back; GS-1023 cancelled; GS-1021's link replaced; GS-1020 linked and Hoàn thành; at the end GS-1024 cancelled and `c-linh-2` opened |
| `06-payments.md` | nothing: it chooses a photo of GS-1019 before it starts that remainder. The server needs the gateway's settings to start a payment | `pay-1018-1` and `pay-1019-2` started and left `Chờ thanh toán`; GS-1019's choice made and cleared |
| `07-jobs.md` | nothing: it uses `GS-1022-shoot` | `GS-1022-shoot` marked done and put back |
| `08-photos.md` | previews in GS-1022: Tuấn uploads them first; the files are in `docs/api/fixtures/` | GS-1022 has three previews and no choice; GS-1019 has 30 photos chosen; GS-1018 cancelled |
| `09-reminders.md` | nothing: it only reads | nothing |
| `10-admin.md` | nothing: it creates the Admin Phương before Phương signs in | one more Admin; closing time 21:00 |

Only the gateway can make a signed payment result. `06-payments.md` therefore shows `POST /api/payments/confirm` through its refusals, and lists the checks that need a real result separately.

The upload examples send files from `docs/api/fixtures/` with paths from the root of the repository. Only the file that is one byte too big is made by the checker. An answer that is a picture is shown without a body, and the checker then compares the status alone; `08-photos.md` and `09-reminders.md` each end with the checks that need their own tests.

### All files on one seed (optional)

Sending every file in order to one freshly seeded server also shows that every endpoint has an example. The files are written so that this works too: `03-conversations.md` leaves `c-linh` alone, `05-bookings.md` puts GS-1022 back at 16:30, `06-payments.md` clears its choice of GS-1019, and `07-jobs.md` puts its job back. `08-photos.md` therefore finds GS-1022 without photos, and reads GS-1020 in a way that does not depend on `05-bookings.md` having finished it. `06-payments.md` leaves two payments in `Chờ thanh toán`: that of GS-1018 stays so when `08-photos.md` cancels the booking, whose answer has no `payments`, and that of GS-1019 does not stop `08-photos.md` from choosing photos. The reminders of `09-reminders.md` are the same before and after the other files. A run of each file alone decides when the two disagree.

### The story in business order

This is the order of the whole story, for a walk through the app or a check that needs all of it. It is not a list of examples that run one after another in the files. A step marked **gateway** happens only when the payment gateway returns a signed result that the server has verified. No unsigned request can stand in for it, so a file shows it through its refusals.

| # | Who | Step | State before | State after |
|---|---|---|---|---|
| 1 | Linh | Sends her booking request in `c-linh` | Chưa trả lời | Chưa trả lời |
| 2 | Thảo | Replies | Chưa trả lời | Đang tư vấn |
| 3 | Thảo | Proposes 24/10 at 14:00 | no waiting proposal; Mai, Tuấn and Phòng B free | `c-linh-p1` Chờ trả lời |
| 4 | Linh | Agrees | `c-linh-p1` Chờ trả lời | `c-linh-p1` Đã đồng ý; `c-linh` Đã chốt lịch |
| 5 | Thảo | Creates the booking | agreed, no booking; highest booking GS-1023 | GS-1024 Chờ cọc 30%, Chưa thanh toán; nothing held |
| 6 | Linh | Starts the deposit | GS-1024 Chờ cọc 30%; its time still free | one payment of 540000 Chờ thanh toán |
| 7 | **gateway** | Returns a failed or cancelled result | payment Chờ thanh toán | payment Thất bại; GS-1024 unchanged |
| 8 | Linh | Starts the deposit again | the earlier attempt is Thất bại | a new payment of 540000 Chờ thanh toán |
| 9 | **gateway** | Returns a successful result | payment Chờ thanh toán; the time still free | payment Thành công; GS-1024 Đã đặt lịch, Đã cọc 30%; jobs `GS-1024-makeup` and `GS-1024-shoot`; reminder `GS-1024-R1` Chờ gửi |
| 10 | Tuấn | Uploads previews | GS-1024 Đã đặt lịch; Tuấn assigned | previews, none selected |
| 11 | Tuấn | Marks the shoot done | `GS-1024-shoot` Chưa bắt đầu | `GS-1024-shoot` Đã xong |
| 12 | Linh | Saves her choice of photos | previews; none selected | at least one, at most 30 selected |
| 13 | Linh | Starts the remainder | Đã cọc 30%, shoot Đã xong, choice saved | one payment of 1260000 Chờ thanh toán |
| 14 | **gateway** | Returns a successful result | the conditions of row 13 still hold | payment Thành công; GS-1024 Đã thanh toán đủ, still Đã đặt lịch |
| 15 | Thảo | Adds the final link | Đã thanh toán đủ | GS-1024 has its link |
| 16 | Linh | Presses Nhận ảnh | Đã đặt lịch, Đã thanh toán đủ, link present | GS-1024 Hoàn thành; `c-linh` Hoàn thành |

Rows 10 and 11 may change places. Rows 13 to 16 cannot come earlier. The steps from row 10 on can be shown without the gateway on the seed: GS-1022 takes previews and a choice (`08-photos.md`), GS-1019 has its shoot done and waits for a choice, and GS-1020 is fully paid and waits for its link (`05-bookings.md`). The reminder of row 9 is sent by the command in `09-reminders.md`, not by a step of this table.

## 7. Team choices

These are the team's choices where the brief leaves room. They are not product-owner decisions; any product-owner decision the front end relies on is linked in `FRONTEND.md`.

- A cancelled booking has status `Đã hủy` and keeps its `paymentStatus` and its payments. Cancelling frees the people and the room, removes the jobs and stops a reminder that is not sent yet. It never changes a payment: one still in `Chờ thanh toán` stays so until the gateway's result is known or an Admin settles it. The rules for payments are below.
- A booking's payment status is one of `Chưa thanh toán`, `Đã cọc 30%`, `Đã thanh toán đủ`.
- When a verified final failure or gateway cancellation closes an unresolved deposit attempt, only that payment becomes `Thất bại`. The booking keeps its current status. A booking awaiting its deposit stays `Chờ cọc 30%`. A booking already cancelled stays `Đã hủy`. The payment message is `Thanh toán chưa thành công, bạn có thể thử lại.` when `canRetry` is `true` and `Thanh toán chưa thành công. Hiện không thể bắt đầu thanh toán mới cho khoản này.` when it is `false` (`06-payments.md`).
- A conversation becomes `Hoàn thành` when its booking becomes `Hoàn thành`.
- A customer has one open conversation at most. It ends when its booking is `Đã hủy` or `Hoàn thành`, and the customer then opens the next one with a booking request (`03-conversations.md`). The ended conversation, its agreement and its booking stay as they are.

The contract also uses these choices:

- Proposal statuses `Chờ trả lời`, `Đã đồng ý`, `Đã từ chối`; payment statuses `Chờ thanh toán`, `Thành công`, `Thất bại`; job statuses `Chưa bắt đầu`, `Đang thực hiện`, `Đã xong`; reminder e-mail statuses `Chờ gửi`, `Đã gửi`.
- Make-up takes the 60 minutes right before the shoot, in the Khu makeup, which is not a bookable room. Times are free only outside `Nghỉ trưa` 12:00–13:00 and inside the opening hours.
- The slot is held only when the deposit succeeds. Before that, a `Chờ cọc 30%` booking holds nothing and makes nobody busy, so a deposit checks the agreed time again when it starts and when it is confirmed (`06-payments.md`).
- The remaining 70% can be paid only after the booking's shoot job is `Đã xong` and the customer has saved a choice of at least one photo. Both are checked when the payment starts and again when it is confirmed. The Admin can add the final link only once the booking is fully paid.
- A staff member may correct a job's status and the customer may change or clear the choice of photos while the booking is `Đã đặt lịch`. What counts for the remainder is the state at the moment it is checked: shoot job `Đã xong` and at least one photo chosen. So replacing the choice with another one of at least one photo keeps a booking with a finished shoot eligible. Clearing the choice, or putting the shoot job back to another status, makes it ineligible until both hold again. A move does the second: every job of the moved booking goes back to `Chưa bắt đầu`, so the shoot at the new time has to be done first. After the remainder is confirmed, no such change takes anything back: the payment and `Đã thanh toán đủ` stay.
- Make-up that a package includes cannot be bought again as the extra `ex-makeup` (`05-bookings.md`).
- Preview photos are private: only the booking's customer, its staff and an Admin can open them, each time with a token (`08-photos.md`).
- Each booking gets one reminder, 24 hours (the setting) before its earliest milestone, by e-mail and in the account. The e-mails go out with the command `npm run reminders`, not through an endpoint. A booking that is `Đã hủy` or `Hoàn thành` gets none any more. A reminder that was sent stays as it was sent, also when the booking is moved or cancelled later, and an e-mail that may have been sent is never sent again by itself (`09-reminders.md`).
- The gateway is the VNPay sandbox. A payment's `redirectUrl` is an absolute address on the gateway, never a route of the app. The gateway sends the browser back to a small page of the front end, `http://localhost:4173/payment-return.html`, which hands the signed text to `/#/payments/return`; `/#/payments/<payment id>` then reads the payment from the API (`06-payments.md`).

### Booking transitions

These are all the ways a booking changes. Two changes of the same booking are handled one after the other, and each reads the state the one before it left.

| Booking is | Who | Action | Needs | Effect | Refused with |
|---|---|---|---|---|---|
| (none) | Admin | create the booking (Tạo booking) | the customer agreed to a proposal; the conversation has no booking | `Chờ cọc 30%`, `Chưa thanh toán`, linked to the conversation; holds nothing | 409 `NOT_AGREED`; 409 `ALREADY_EXISTS` |
| `Chờ cọc 30%` | Admin | move (`PATCH` with `date`, `time`) | the new time is free | new milestones and a new schedule version; still holds nothing | 409 `SCHEDULE_CLASH` |
| `Chờ cọc 30%` | customer | start the deposit | the schedule the customer saw is the current one, nothing paid, no payment unknown, under review or left from an earlier schedule, the time is free | a waiting payment, or the open one again; the booking does not change | 409 `INVALID_STATE`; 409 `PAYMENT_PENDING`; 409 `PAYMENT_IN_REVIEW`; 409 `SCHEDULE_CLASH` |
| `Chờ cọc 30%` | server | confirm the deposit from the gateway's verified result | the schedule is the one the payment was started for, and the time is still free | `Đã đặt lịch`, `Đã cọc 30%`, the jobs and one reminder, all together or not at all | not an error: 200, the booking stays `Chờ cọc 30%`, and the receipt is kept for review with the reason |
| `Đã đặt lịch` | Admin | move | the new time is free, its own jobs not counted | milestones, jobs and an unsent reminder move; the jobs go back to `Chưa bắt đầu`; a new schedule version; the old time is free | 409 `SCHEDULE_CLASH` |
| `Đã đặt lịch` | customer | start the remainder | the schedule the customer saw is the current one, `Đã cọc 30%`, shoot job `Đã xong`, a saved choice of at least one photo, no payment unknown, under review or left from an earlier schedule | a waiting payment, or the open one again; the booking does not change | 409 `INVALID_STATE`; 409 `PAYMENT_PENDING`; 409 `PAYMENT_IN_REVIEW` |
| `Đã đặt lịch` | server | confirm the remainder from the gateway's verified result | the schedule, the shoot and the choice still fit | `Đã thanh toán đủ`; the status stays `Đã đặt lịch` | not an error: 200, the booking does not change, and the receipt is kept for review with the reason |
| any | Admin | close a payment as not received, or record its money as given back | the payment needs review; not received only after the attempt has expired | the payment only; the booking does not change | 409 `INVALID_STATE` |
| `Chờ cọc 30%`, `Đã đặt lịch` | Admin | apply money that waits for review | a verified receipt; the conditions of the confirmed deposit or remainder hold now, the current time still free for a deposit | as the server's confirmation of that installment | 409 `INVALID_STATE`; 409 `SCHEDULE_CLASH` |
| `Đã đặt lịch` | Admin | add the final link | `Đã thanh toán đủ` | `finalLink` is set | 409 `INVALID_STATE` |
| `Đã đặt lịch` | customer | Nhận ảnh | `Đã thanh toán đủ` and a final link | `Hoàn thành`, and its conversation too | 409 `INVALID_STATE` |
| `Chờ cọc 30%`, `Đã đặt lịch` | Admin | cancel (`PATCH` with `status` `Đã hủy`) | nothing else | `Đã hủy`; people and room free, jobs removed, unsent reminder stopped, payments kept | none |
| `Hoàn thành` | Admin | replace the final link | nothing else | a new `finalLink` | none |
| `Hoàn thành`, `Đã hủy` | anyone | any other change, or the start of a payment | never allowed | none | 409 `INVALID_STATE` |
| `Hoàn thành`, `Đã hủy` | server | take the gateway's verified result for an attempt that was made earlier | the customer who started it | the booking does not change; new money is recorded once for review, a possible debit is held for review without a receipt, a verified failure closes an open attempt, an exact repetition changes nothing | never because of the booking's status; `06-payments.md` gives every answer |

Asking for a jump that is not in the table is refused by what was sent. A known booking status that the action cannot set (`Hoàn thành` or `Đã đặt lịch` in `PATCH /api/bookings/:id`) is `409 INVALID_STATE`. A word that is not a booking status, or fields that do not go together, is 400.

### Payments: unknown, late and repeated results

- **Only a verified result counts.** A payment becomes `Thành công` only from a result whose signature, merchant, reference, owner and amount the server has verified. It becomes `Thất bại` from such a result, or when an Admin closes an expired attempt for which the studio received no money. A forged or changed result is refused and changes nothing: it is not a failed payment, and it is not money received.
- **One attempt at a time.** Each installment has at most one unfinished attempt. During the provisional 15-minute window, starting again gives back the same attempt and URL only if the installment remains eligible, the schedule is unchanged and there is no review hold.
- **Unknown stays unknown.** When an attempt is no longer valid and no verified result has come, it stays `Chờ thanh toán`. Time passing alone never makes it `Thất bại`. A new payment of that installment is refused until a verified result or an Admin closes the attempt, because the customer may already have been charged. The Admin looks in the gateway's own records first, and only after the attempt has expired. A closed attempt allows a retry only when the booking is still eligible and has no review hold. What the studio and the customer settle outside the app counts when an Admin records it with `POST /api/payments/:id/settle`.
- **One schedule per attempt.** An attempt belongs to the schedule it was started for. The front end sends the date and time on its screen with the start, and a start for a schedule that has changed is refused before an attempt is made. After a move, also after a move back, it cannot be continued, no new attempt starts until it is closed, and a success that still arrives is kept for review.
- **A verified final failure** closes an unresolved attempt as `Thất bại` without changing the booking. Recompute `canRetry` from the current state. An exact replay of a recorded failure returns 200 with the current state. A different failure after a recorded success returns 409. Neither changes the payment or its receipts.
- **A verified success is applied once.** An exact repetition of a recorded result changes nothing and gets 200 with the payment as it is now, also when the booking is finished or cancelled. A new failure for a payment that was received gets 409. An ordinary inconclusive result gets 409 and never puts a payment back to `Chờ thanh toán`. A fully matched result carrying a possible-debit signal gets 200 and records or preserves a review warning. Without an actual verified success it makes no receipt and does not change the payment's money status. See `06-payments.md` for the classification and required fields.
- **Money that cannot be used is still recorded.** When a verified success arrives but the schedule was changed, the time was taken, the remainder's conditions no longer hold, or the booking was cancelled, the receipt is kept as money received, apart from the booking's `paymentStatus`, which does not change. The payment has `outcome` `review`, `needsReview` `true`, `canRetry` `false` and a reason. A second receipt for a payment that is already applied leaves `outcome` `applied` and preserves its success message while setting `needsReview`. A distinct receipt for an attempt already in `review` remains under review even if the original reason no longer holds. A receipt under review or a possible-debit warning prevents any new or continued payment of that booking. The studio agrees a new time with the customer or gives the money back outside the app. An Admin then applies the received money to the booking's current time, which is checked like at a confirmation, or records the refund, which lets a new payment start. The server never applies such money by itself, never brings a cancelled booking back and never picks another time. The app sends no money back and asks the gateway nothing about a payment.
- **A cancelled booking** takes no new payment, and cancelling changes none of its payments. A verified result that arrives afterwards is still taken: a failure closes its attempt, and a success is recorded once for review. Neither brings the booking back.

`06-payments.md` gives the fields that show these cases (`outcome`, `needsReview`, `canRetry`), every message, and what must still be checked in the gateway's guide before the server is written. The customer and the Admin see the same fields in `payments` of the booking (`05-bookings.md`).

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-02: specified lower case in the new Admin id rule, so the shared id table agrees with the Admin endpoint documentation (no behaviour change; the mock already worked this way).
- 2026-12-22: prepared the shared rules for the PA#4 server, so that each file can be checked alone on a fresh seed: signed tokens with an eight-hour life; validation rules for broken bodies, types, lengths, dates and combined errors; seven demo sign-ins; seed records GS-1018, GS-1019, GS-1020 and `c-khanh`; independent file setups instead of one chain; the remainder only after the shoot and a saved choice of photos; one table of booking transitions; cancelling and late payments no longer turn an unknown payment into a failed one. Setup: this file has no examples; section 6 says what each other file needs.
- 2026-12-22: added `GET /api/photos/:id/file` to the endpoints and said that previews are private, because a preview may be opened only by its customer, its staff and the Admin; `08-photos.md` and `09-reminders.md` now work alone, so only `06-payments.md` is left; said that replacing a choice of photos keeps the remainder open while clearing it closes it; said how reminders are sent and what happens to a sent one. The seed's records are the same; its previews are now real PNG files. Setup: this file has no examples; section 6 says what each other file needs.
- 2026-12-22: replaced the endpoint where the browser reported a payment's result by `POST /api/payments/confirm`, which accepts only the gateway's signed result, because an unsigned word from the browser must never confirm a payment. Added the payment `outcome` values and the errors `PAYMENT_NOT_VERIFIED`, `PAYMENT_PENDING` and `PAYMENT_IN_REVIEW`; a payment now belongs to the schedule it was started for; `06-payments.md` works alone. The create row of the booking transitions no longer repeats the endpoint, so that the checker counts each endpoint once. Setup: this file has no examples; section 6 says what each other file needs, and which payment steps only the gateway can produce.
- 2026-12-22: made the shared payment rules agree with `06-payments.md`, because some cases had two answers: a finished or cancelled booking refuses new payments, but not the gateway's result for an earlier attempt; only a verified failure, never a settlement outside the app or time passing, lets a new payment start after an unknown one; a failed payment invites a retry only when `canRetry` is `true`; exact repetitions, contradictions and results that are not final each have one answer. No endpoint, error code or field changed. Setup: this file has no examples; section 6 is unchanged, and the cases with a signed result still need the gateway.
- 2026-12-22: said that a verified final failure closes only an attempt without a result, and that the booking keeps the status it has, because the earlier sentences could be read as putting a cancelled booking back to `Chờ cọc 30%` or as turning a payment whose money was received into a failed one. No endpoint, field, error code or message changed. Setup: unchanged, this file has no examples and section 6 says what each other file needs; a verified failure still comes only from the gateway.
- 2026-12-23: aligned the shared payment summaries with the stored possible-debit warning, repeat-start eligibility and the treatment of additional receipts in `06-payments.md`. Setup: this file has no examples. The payment examples still need a fresh seed and the gateway settings, and signed results still need separate sandbox checks.
- 2026-12-29: a move puts the booking's jobs back to `Chưa bắt đầu`, because the remainder may be paid only after the shoot (R6) and the shoot at the new time has not happened. Setup: this file has no examples and section 6 is unchanged.
- 2026-12-29: a payment start may say which schedule the customer saw and is refused when it has changed (`06-payments.md`), so that nobody pays for a time they have not seen. Setup: unchanged, this file has no examples.
- 2026-12-29: added `POST /api/payments/:id/settle` for the Admin, the outcome `refunded` and their rules, because an attempt without a result or money under review closed a booking for good. A booking still moves only on money that the gateway has confirmed. Setup: unchanged, this file has no examples.
- 2026-12-29: added `POST /api/conversations` and the ids of new conversations, so that a customer can book again after a booking was cancelled or finished. Setup: this file has no examples; section 6 says what `05-bookings.md` leaves behind now.
- 2026-12-29: section 7 says that a finished booking gets no reminder any more, as `09-reminders.md` does. Setup: unchanged, this file has no examples.
- 2026-12-30: removed the statements that access to the sandbox is not confirmed and that the return page is not built, because both are out of date. Setup: unchanged, this file has no examples.
