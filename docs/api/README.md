# GradStudio API contract (PA#3)

This folder is the contract between the React front end in `client/` and the mock in `mock/server.mjs`. In PA#4 the Express server answers the same examples. The front end calls only the endpoints in the table below.

Files, in the order the examples run: this README (no examples), then `01-auth.md`, `02-catalog.md`, `03-conversations.md`, `04-schedule.md`, `05-bookings.md`, `06-payments.md`, `07-jobs.md`, `08-photos.md`, `09-reminders.md`, `10-admin.md`.

## 1. Base path and who is calling

- Every endpoint starts with the base path `/api`. The front end calls relative paths (`/api/bookings`, never `http://localhost:3001/...`).
- A request says who is calling with the header `Authorization: Bearer <token>`.
- The token comes from the sign-in answer (`01-auth.md`). In PA#3 it has the form `token-<user id>`, for example `token-u-linh`. It stays valid after the mock restarts.
- Two endpoints need no token: `POST /api/auth/login` and `GET /api/catalog`. Every other endpoint answers 401 when the header is missing or the token names no user.
- There is no `/api/auth/me` and no logout endpoint. The front end keeps the user and the token from the sign-in answer; signing out only forgets them on the client.

## 2. Conventions

| Topic | Rule | Example |
|---|---|---|
| Format | Requests and answers are JSON in UTF-8 (`Content-Type: application/json`). The preview upload is the one exception: `multipart/form-data`. | |
| Ids | Readable strings. The rules for new ids are in section 5. | `u-linh`, `c-linh`, `GS-1024`, `pay-1024-1` |
| Dates | `YYYY-MM-DD`, a calendar date in Vietnam. | `2026-10-24` |
| Times | `HH:MM`, 24-hour clock, Vietnam time. Times sent by the client end in `:00` or `:30`. | `09:00` |
| Moments | ISO 8601 with the `+07:00` offset. | `2026-10-20T17:20:00+07:00` |
| Money | Integer number of đồng (VND), no separators. | `1800000` |
| Status values | Vietnamese strings, exactly as in the table below, diacritics included. | `Chờ cọc 30%` |
| Code values | English lowercase words for values the front end turns into its own labels: `role`, `kind`, `skill`, `answer`, `result`. | `deposit` |
| Empty lists | A list with nothing in it is `[]`, never `null` and never left out. | |
| Absent values | A value that does not exist yet is `null` (for example `finalLink` before the Admin adds it). | |
| Extra request fields | A field the contract does not list is ignored. | |
| Past dates | The API never refuses, filters or hides a date because it is before today. The story's shoot date, 24/10/2026, is already past. | |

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
| Test gateway `result` | `success`, `failed` |
| Package `priceUnit` | `người` (per person), `gói` (per package) |

## 3. Errors

Every error, from every endpoint, has this shape:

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
- `fields`: only on 400 answers. One Vietnamese message per invalid request field, keyed by the field's name, all invalid fields at once.

| Status | `code` | When |
|---|---|---|
| 200 OK | | A read, or a change to something that exists, succeeded. |
| 201 Created | | Something new was made: a message, a proposal, a booking, a payment, preview photos, an Admin account. |
| 400 Bad Request | `VALIDATION_ERROR` | The body or the query breaks a limit of the endpoint. |
| 401 Unauthorized | `UNAUTHORIZED` | No `Authorization` header, or a token that names no user. |
| 401 Unauthorized | `INVALID_CREDENTIALS` | Sign-in with an e-mail and password that match no account. |
| 403 Forbidden | `FORBIDDEN` | The caller's role may not call this endpoint at all. |
| 404 Not Found | `NOT_FOUND` | The id in the path does not exist, or belongs to a record the caller may not see. |
| 409 Conflict | `SCHEDULE_CLASH` | The time clashes with a person, a room, the opening hours or the daily break. The message gives the reasons in words. |
| 409 Conflict | `NOT_AGREED` | A booking is created before the customer agreed to a proposed time. |
| 409 Conflict | `ALREADY_EXISTS` | The thing to create exists already (a booking for that conversation, an account with that e-mail). |
| 409 Conflict | `INVALID_STATE` | The request is valid, but the current status does not allow it. |
| 500 Internal Server Error | `SERVER_ERROR` | Something failed on the server. The mock answers it to every request except sign-in when started with `MOCK_MODE=error`. |

Fixed messages, the same on every endpoint:

| `code` | `message` |
|---|---|
| `VALIDATION_ERROR` | `Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.` |
| `UNAUTHORIZED` | `Bạn cần đăng nhập để tiếp tục.` |
| `FORBIDDEN` | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| `SERVER_ERROR` | `Hệ thống đang gặp sự cố, vui lòng thử lại sau.` |

`NOT_FOUND`, `SCHEDULE_CLASH`, `NOT_AGREED`, `ALREADY_EXISTS` and `INVALID_STATE` messages name the record or the reason; each resource file gives them.

The checks run in this order, and the first one that fails decides the answer: 401, then 403, then 404, then 400, then 409. A customer or a staff member who asks for a record that is not theirs (another customer's booking, a job of another staff member) gets 404, as if it did not exist.

## 4. Roles and endpoints

| Role | Demo account | What the role does |
|---|---|---|
| Visitor | none (no token) | Reads the catalogue, signs in. |
| `customer` | `linh` | Own conversation, booking requests, answers to proposals, own bookings, payments, gallery, Nhận ảnh, reminders. |
| `admin` | `thao` | All conversations, replies and proposals, the resource calendar and clash check, bookings (create, change, cancel, final link). |
| `staff` | `mai`, `tuan` | Own jobs, job status, preview photos for bookings they work on. |
| `superadmin` | `superadmin` | Admin accounts and system settings. |

"own" below means the record belongs to the signed-in customer. "assigned" means the staff member has a job in that booking.

| Method | Path | Roles | File | Step |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | visitor (no token) | `01-auth.md` | G2 |
| `GET` | `/api/catalog` | anyone (no token) | `02-catalog.md` | G1, G3, G5 |
| `GET` | `/api/conversations` | customer (own), admin | `03-conversations.md` | G3, G4 |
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
| `POST` | `/api/payments/:id/complete` | customer (own) | `06-payments.md` | G7, G9 |
| `GET` | `/api/jobs` | staff (own) | `07-jobs.md` | G8 |
| `PATCH` | `/api/jobs/:id` | staff (own) | `07-jobs.md` | G8 |
| `GET` | `/api/bookings/:id/photos` | customer (own), staff (assigned), admin | `08-photos.md` | G8, G9 |
| `POST` | `/api/bookings/:id/photos` | staff (assigned) | `08-photos.md` | G8 |
| `PUT` | `/api/bookings/:id/selection` | customer (own) | `08-photos.md` | G9 |
| `GET` | `/api/reminders` | customer (own) | `09-reminders.md` | G7 |
| `GET` | `/api/admins` | superadmin | `10-admin.md` | G11 |
| `POST` | `/api/admins` | superadmin | `10-admin.md` | G11 |
| `GET` | `/api/settings` | superadmin | `10-admin.md` | G11 |
| `PUT` | `/api/settings` | superadmin | `10-admin.md` | G11 |

## 5. Seed data the examples rely on

The mock starts from this data on every start (`mock/data/`), and the examples assume it. It tells the brief's story: on a fresh mock Linh has asked her question and nothing else has happened yet.

### Users

| Id | Name | Role | E-mail | Demo sign-in |
|---|---|---|---|---|
| `u-linh` | Linh | `customer` | `linh@gradstudio.test` | `linh` |
| `u-thao` | Thảo | `admin` | `thao@gradstudio.test` | `thao` |
| `u-quynh` | Quỳnh | `admin` | `quynh@gradstudio.test` | none (second row of the admin list) |
| `u-mai` | Mai | `staff`, skill `makeup` | `mai@gradstudio.test` | `mai` |
| `u-tuan` | Tuấn | `staff`, skill `photographer` | `tuan@gradstudio.test` | `tuan` |
| `u-superadmin` | Quản trị hệ thống | `superadmin` | `superadmin@gradstudio.test` | `superadmin` |

Passwords for the demo sign-ins are in the Demo accounts table of `FRONTEND.md`.

Seed people without a password cannot sign in. An Admin account created with `POST /api/admins` signs in with its e-mail and password. People the data needs who have no demo account are listed below.

| Id | Name | Role | Why they are in the data |
|---|---|---|---|
| `u-ha` | Hà | `staff`, skill `photographer` | Photographer with two jobs in Phòng A on 24/10/2026 |
| `u-minh-chau` | Nguyễn Hoàng Minh Châu | `customer` | Conversation `c-minh-chau` (the long name) |
| `u-quoc-bao` | Phạm Quốc Bảo | `customer` | Conversation `c-quoc-bao` |
| `u-gia-han` | Trần Gia Hân | `customer` | Conversation `c-gia-han` and booking GS-1021 |
| `u-duc-anh` | Võ Đức Anh | `customer` | Conversation `c-duc-anh` |
| `u-khanh` | Khánh | `customer` | Booking GS-1022 |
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
| `c-quoc-bao` | `u-quoc-bao` Phạm Quốc Bảo | Ảnh hồ sơ | Chưa trả lời | none | none |
| `c-gia-han` | `u-gia-han` Trần Gia Hân | Chân dung đôi | Hoàn thành | GS-1021 | `c-gia-han-p1` |
| `c-duc-anh` | `u-duc-anh` Võ Đức Anh | Gia đình | Đang tư vấn | none | none |

Messages:

| Id | Kind | Sender | Sent at | Text |
|---|---|---|---|---|
| `c-linh-m1` | `text` | Linh | 2026-10-20T17:20:00+07:00 | Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không? |
| `c-minh-chau-m1` | `text` | Nguyễn Hoàng Minh Châu | 2026-10-20T15:40:00+07:00 | Studio có chụp chân dung cá nhân phong cách tối giản không ạ? |
| `c-minh-chau-m2` | `proposal` (`c-minh-chau-p1`) | Thảo | 2026-10-20T16:10:00+07:00 | Chào Minh Châu, studio đề xuất chụp 15:00–16:00 ngày 31/10/2026 với Tuấn tại Phòng B, gói Chân dung/CV Cơ bản. |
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

GS-1024 does not exist on a fresh mock: Thảo creates it in G6 (`05-bookings.md`). The three seed bookings belong to other customers, one in each status.

| Id | Customer | Conversation | Package, extras | Date, milestones | Price, deposit, remainder | Status | Payment status | Final link | Note |
|---|---|---|---|---|---|---|---|---|---|
| GS-1021 | `u-gia-han` | `c-gia-han` | `pk-portrait-couple`, `ex-ao-dai` | 2026-10-10, shoot 09:00–10:30, Tuấn, Phòng B | 1490000, 447000, 1043000 | Hoàn thành | Đã thanh toán đủ | `https://files.gradstudio.test/GS-1021` | Hai bạn mặc áo dài đôi màu xanh. |
| GS-1022 | `u-khanh` | none (booked at the studio) | `pk-portrait-cv-basic`, none | 2026-10-24, shoot 16:30–17:30, Tuấn, Phòng A | 690000, 207000, 483000 | Đã đặt lịch | Đã cọc 30% | none | Ảnh CV nền trắng, áo sơ mi. |
| GS-1023 | `u-gia-huy` | none (booked at the studio) | `pk-graduation-group`, `ex-gown` | 2026-10-31, shoot 08:00–11:00, Hà, Phòng A | 3350000, 1005000, 2345000 | Chờ cọc 30% | Chưa thanh toán | none | Nhóm 5 bạn, cần thêm 1 áo cử nhân. |

### Jobs and the 24/10/2026 schedule

A job is one milestone of work for one staff member. The resource calendar and the clash check read jobs: a staff member is busy during their jobs, and a room is busy during the jobs held in it. Jobs from PA#2's 24/10 schedule that came in before the studio used GradStudio have no booking (`bookingId` is `null`).

| Id | Staff | Booking | Kind | Title | Date | Time | Place | Status |
|---|---|---|---|---|---|---|---|---|
| `GS-1021-shoot` | Tuấn | GS-1021 | `shoot` | Chân dung đôi · Trần Gia Hân | 2026-10-10 | 09:00–10:30 | Phòng B | Đã xong |
| `j-12a3-makeup` | Mai | none | `makeup` | Lớp 12A3 · Kỷ yếu lớp | 2026-10-24 | 08:00–09:00 | Khu makeup | Chưa bắt đầu |
| `j-bao-makeup` | Mai | none | `makeup` | Bảo 12A | 2026-10-24 | 09:00–10:00 | Khu makeup | Chưa bắt đầu |
| `j-totnghiep-makeup` | Mai | none | `makeup` | Tốt nghiệp | 2026-10-24 | 10:00–12:00 | Khu makeup | Chưa bắt đầu |
| `j-ngoc-shoot` | Hà | none | `shoot` | Gia đình · Ngọc | 2026-10-24 | 09:00–11:30 | Phòng A | Chưa bắt đầu |
| `j-minh-an-shoot` | Hà | none | `shoot` | Cặp đôi · Minh và An | 2026-10-24 | 14:00–16:00 | Phòng A | Chưa bắt đầu |
| `GS-1022-shoot` | Tuấn | GS-1022 | `shoot` | Chân dung/CV · Khánh | 2026-10-24 | 16:30–17:30 | Phòng A | Chưa bắt đầu |

So on 24/10/2026 Mai is busy 08:00–12:00, Hà and Phòng A are busy 09:00–11:30 and 14:00–16:00, Phòng A also 16:30–17:30, Tuấn 16:30–17:30, and Phòng B is free all day. Linh's 09:00 request clashes only because of Mai.

### Payments, photos, reminders

| Id | Booking | Kind | Amount | Status |
|---|---|---|---|---|
| `pay-1021-1` | GS-1021 | `deposit` | 447000 | Thành công |
| `pay-1021-2` | GS-1021 | `remainder` | 1043000 | Thành công |
| `pay-1022-1` | GS-1022 | `deposit` | 207000 | Thành công |

Photos: GS-1021 has six previews, `GS-1021-P01` to `GS-1021-P06` (file names `gia-han-01.png` to `gia-han-06.png`, shown with the six sample illustrations in catalogue order), and P01–P04 are selected. No other booking has photos.

| Id | Booking | Send at | Channels | E-mail status | Text |
|---|---|---|---|---|---|
| `GS-1021-R1` | GS-1021 | 2026-10-09T09:00:00+07:00 | Email, Trong tài khoản | Đã gửi | Nhắc lịch GS-1021: chụp 09:00–10:30 với Tuấn tại Phòng B, ngày 10/10/2026. |
| `GS-1022-R1` | GS-1022 | 2026-10-23T16:30:00+07:00 | Email, Trong tài khoản | Chờ gửi | Nhắc lịch GS-1022: chụp 16:30–17:30 với Tuấn tại Phòng A, ngày 24/10/2026. |

Linh has no reminder on a fresh mock: hers is created when her deposit succeeds.

### Ids for new records

| Record | New id | First one in the examples |
|---|---|---|
| Message | `<conversation id>-m<n>`, n = number of messages + 1 | `c-linh-m2` |
| Proposal | `<conversation id>-p<n>`, n = number of proposals + 1 | `c-linh-p1` |
| Booking | `GS-` + (highest booking number + 1) | `GS-1024` |
| Payment | `pay-<booking number>-<n>`, n = number of payments of that booking + 1 | `pay-1024-1` |
| Job | `<booking id>-makeup`, `<booking id>-shoot` | `GS-1024-makeup` |
| Reminder | `<booking id>-R<n>` | `GS-1024-R1` |
| Photo | `<booking id>-P<nn>`, two digits, in upload order | `GS-1024-P01` |
| Admin account | `u-` followed by the part of the e-mail before `@` in lower case. If that id is taken, append the first available suffix in the sequence `-2`, `-3`, and so on. | `u-phuong` |

## 6. Example run order

The checker sends every example in `docs/api/`, file by file in the order above and top to bottom, to one freshly started mock. Error examples never change anything. The examples below change state; each row expects the state the rows above it leave.

| # | File | Example | Seed entity | State before | State after |
|---|---|---|---|---|---|
| 1 | `03-conversations.md` | Linh sends her booking request (POST to `/api/conversations/c-linh/messages`) | `c-linh` | Chưa trả lời; message m1 | Chưa trả lời; messages m1–m2 |
| 2 | `03-conversations.md` | Thảo replies "Để mình kiểm tra lịch cho bạn nhé" | `c-linh` | Chưa trả lời; m1–m2 | Đang tư vấn; m1–m3 |
| 3 | `03-conversations.md` | Thảo proposes 24/10 at 14:00 (POST to `/api/conversations/c-linh/proposals`) | `c-linh` | Đang tư vấn; no proposal; Mai 13:00–14:00, Tuấn and Phòng B 14:00–16:00 free | Đang tư vấn; m1–m4; `c-linh-p1` Chờ trả lời |
| 4 | `03-conversations.md` | Linh agrees (POST to `/api/proposals/c-linh-p1/answer`) | `c-linh-p1`, `c-linh` | `c-linh-p1` Chờ trả lời; Đang tư vấn | `c-linh-p1` Đã đồng ý; Đã chốt lịch; `agreedProposalId` `c-linh-p1`; m1–m5 |
| 5 | `05-bookings.md` | Thảo creates the booking (Tạo booking) | `c-linh` | Đã chốt lịch with an agreed proposal and no booking; highest booking GS-1023 | GS-1024 Chờ cọc 30%, Chưa thanh toán; `c-linh` booking GS-1024 |
| 6 | `05-bookings.md` | Thảo moves GS-1022 to 18:00 | GS-1022, `GS-1022-shoot` | Đã đặt lịch, 24/10 16:30–17:30; Tuấn and Phòng A free 18:00–19:00 | 24/10 18:00–19:00; job `GS-1022-shoot` 18:00–19:00 |
| 7 | `05-bookings.md` | Thảo cancels GS-1023 | GS-1023 | Chờ cọc 30% | Đã hủy |
| 8 | `05-bookings.md` | Thảo replaces GS-1021's final link | GS-1021 | Hoàn thành, Đã thanh toán đủ, link `.../GS-1021` | link `.../GS-1021-ban-moi` |
| 9 | `06-payments.md` | Linh starts the deposit | GS-1024 | Chờ cọc 30%; no payment; Mai 13:00–14:00, Tuấn and Phòng B 14:00–16:00 still free | `pay-1024-1` Chờ thanh toán, 540000 |
| 10 | `06-payments.md` | Test gateway answers failed | `pay-1024-1` | Chờ thanh toán | Thất bại; GS-1024 still Chờ cọc 30%, Chưa thanh toán |
| 11 | `06-payments.md` | Linh starts the deposit again | GS-1024 | Chờ cọc 30%; `pay-1024-1` Thất bại | `pay-1024-2` Chờ thanh toán, 540000 |
| 12 | `06-payments.md` | Test gateway answers success | `pay-1024-2`, GS-1024 | Chờ thanh toán; Chờ cọc 30% | Thành công; GS-1024 Đã đặt lịch, Đã cọc 30%; jobs `GS-1024-makeup` and `GS-1024-shoot` Chưa bắt đầu; reminder `GS-1024-R1` Chờ gửi |
| 13 | `06-payments.md` | Linh starts the remainder | GS-1024 | Đã đặt lịch, Đã cọc 30% | `pay-1024-3` Chờ thanh toán, 1260000 |
| 14 | `06-payments.md` | Test gateway answers success | `pay-1024-3`, GS-1024 | Chờ thanh toán; Đã cọc 30% | Thành công; GS-1024 Đã thanh toán đủ |
| 15 | `07-jobs.md` | Tuấn marks the shoot done | `GS-1024-shoot` | Chưa bắt đầu | Đã xong |
| 16 | `08-photos.md` | Tuấn uploads three previews | GS-1024 | Đã đặt lịch; no photos; Tuấn assigned (row 12) | `GS-1024-P01` to `GS-1024-P03`, none selected |
| 17 | `08-photos.md` | Linh chooses P01 and P03 | GS-1024 | three photos, none selected | P01 and P03 selected |
| 18 | `08-photos.md` | Thảo adds GS-1024's final link | GS-1024 | Đã đặt lịch, Đã thanh toán đủ (row 14), no link | link `https://files.gradstudio.test/GS-1024` |
| 19 | `08-photos.md` | Linh presses Nhận ảnh | GS-1024, `c-linh` | Đã đặt lịch with a link; `c-linh` Đã chốt lịch | GS-1024 Hoàn thành; `c-linh` Hoàn thành |
| 20 | `10-admin.md` | Superadmin creates the Admin Phương | `u-phuong` | admins `u-thao`, `u-quynh` | admins `u-thao`, `u-quynh`, `u-phuong` |
| 21 | `10-admin.md` | Superadmin moves the closing time to 21:00 | settings | 08:00–20:00, 24 hours | 08:00–21:00, 24 hours |

Rows 18 and 19 belong to `05-bookings.md` (G10 final link, G9 Nhận ảnh) but run at the end of `08-photos.md`. They need the remainder paid in row 14, and the only customer with a demo account is Linh, so they cannot run earlier on a seed booking. `05-bookings.md` shows the 409 answers for GS-1024 at its own position and points to them.

Reads that depend on the rows above: the Admin's booking list in `05-bookings.md` runs after row 5; the jobs of Mai and Tuấn in `07-jobs.md` run after rows 6 and 12; the empty gallery in `08-photos.md` runs before row 16; Linh's reminder list in `09-reminders.md` runs after row 12.

## 7. Team choices

These are the team's choices where the brief leaves room. They are not product-owner decisions; any product-owner decision the front end relies on is linked in `FRONTEND.md`.

- A cancelled booking has status `Đã hủy` and keeps its `paymentStatus`. Cancelling a booking ends any payment of that booking still in `Chờ thanh toán` as `Thất bại` with the message `Thanh toán chưa thành công, bạn có thể thử lại.` A later completion request for that payment gets `409 INVALID_STATE` with `Giao dịch này đã kết thúc.`
- A booking's payment status is one of `Chưa thanh toán`, `Đã cọc 30%`, `Đã thanh toán đủ`.
- When the gateway returns `failed` for a deposit, the booking stays `Chờ cọc 30%` and the answer carries the message `Thanh toán chưa thành công, bạn có thể thử lại.`
- A conversation becomes `Hoàn thành` when its booking becomes `Hoàn thành`.

The contract also uses these choices:

- Proposal statuses `Chờ trả lời`, `Đã đồng ý`, `Đã từ chối`; payment statuses `Chờ thanh toán`, `Thành công`, `Thất bại`; job statuses `Chưa bắt đầu`, `Đang thực hiện`, `Đã xong`; reminder e-mail statuses `Chờ gửi`, `Đã gửi`.
- Make-up takes the 60 minutes right before the shoot, in the Khu makeup, which is not a bookable room. Times are free only outside `Nghỉ trưa` 12:00–13:00 and inside the opening hours.
- The slot is held only when the deposit succeeds. Before that, a `Chờ cọc 30%` booking holds nothing and makes nobody busy, so a deposit checks the agreed time again when it starts and when it succeeds (`06-payments.md`).
- Starting a new payment ends a payment of the same booking that is still `Chờ thanh toán` as `Thất bại`, so at most one payment of a booking is waiting.
- The remaining 70% can be paid any time after the deposit; the app offers it after the choice of photos. The Admin can add the final link only once the booking is fully paid.
- Each booking gets one reminder, 24 hours (the setting) before its earliest milestone, by e-mail and in the account.
- The payment's `redirectUrl` is the app's test gateway route `/#/test-payment/<payment id>`, and the test gateway returns to `/#/payments/<payment id>`, which reads the payment from the API.

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-02: specified lower case in the new Admin id rule, so the shared id table agrees with the Admin endpoint documentation (no behaviour change; the mock already worked this way).
