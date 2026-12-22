# Admin accounts and settings

Step G11: the Superadmin lists and creates Admin accounts and changes the system settings (opening hours, how long before a shoot reminders go out).

## The admin object

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `u-` followed by the part of the e-mail before `@` in lower case, for example `u-phuong`. If that id is taken, append the first available suffix in the sequence `-2`, `-3`, and so on. |
| `name` | string | The name the app shows. |
| `email` | string | The sign-in e-mail. |

The password is never in an answer.

## The settings object

| Field | Type | Meaning |
|---|---|---|
| `openTime` | string | Opening time, `HH:MM`. Nothing is scheduled before it. |
| `closeTime` | string | Closing time, `HH:MM`. Every milestone ends by then. |
| `reminderHoursBefore` | integer | How many hours before the earliest milestone a reminder goes out. |

The daily break, `Nghỉ trưa` 12:00–13:00, is fixed and is not a setting.

## Endpoints

### GET /api/admins

Who may call: the Superadmin.

Path and query parameters: none.

Success: `200 OK` with every Admin account, oldest first.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Any other role. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 400, 404 or 409 for this endpoint.

#### Example: the Superadmin lists the Admin accounts (G11)

```http
GET /api/admins
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {"id": "u-thao", "name": "Thảo", "email": "thao@gradstudio.test"},
  {"id": "u-quynh", "name": "Quỳnh", "email": "quynh@gradstudio.test"}
]
```

#### Example: 401, no token

```http
GET /api/admins
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, an Admin cannot manage Admin accounts

```http
GET /api/admins
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### POST /api/admins

Create an Admin account. Who may call: the Superadmin.

Path and query parameters: none.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `name` | string | yes | 1–100 characters after spaces at the ends are removed. |
| `email` | string | yes | An e-mail address (`name@domain`), at most 254 characters after spaces at the ends are removed, not used by any account. Upper and lower case are the same. |
| `password` | string | yes | 8–64 characters, spaces included; it is never trimmed. |

Success: `201 Created` with the new Admin. The account can sign in at once (`01-auth.md`). Its role is always `admin`: a `role` in the body is ignored.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit. | `fields.name`: `Vui lòng nhập họ tên.` or `Họ tên tối đa 100 ký tự.`; `fields.email`: `Vui lòng nhập e-mail.` or `E-mail không hợp lệ.`; `fields.password`: `Mật khẩu từ 8 đến 64 ký tự.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Any other role. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 409 | `ALREADY_EXISTS` | An account, of any role, has this e-mail. | `E-mail này đã được dùng cho một tài khoản khác.` |

#### Example: the Superadmin creates the Admin Phương (G11)

```http
POST /api/admins
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"name": "Phương", "email": "phuong@gradstudio.test", "password": "phuong-2026"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"id": "u-phuong", "name": "Phương", "email": "phuong@gradstudio.test"}
```

#### Example: Phương signs in with the new account

```http
POST /api/auth/login
Content-Type: application/json

{"email": "phuong@gradstudio.test", "password": "phuong-2026"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "…", "user": {"id": "u-phuong", "name": "Phương", "role": "admin"}}
```

#### Example: 409, the e-mail belongs to another account

```http
POST /api/admins
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"name": "Thảo", "email": "thao@gradstudio.test", "password": "thao-2026-moi"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "ALREADY_EXISTS", "message": "E-mail này đã được dùng cho một tài khoản khác."}}
```

#### Example: 400, no name, a malformed e-mail and a short password

```http
POST /api/admins
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"name": "", "email": "phuong.gradstudio.test", "password": "123"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"name": "Vui lòng nhập họ tên.", "email": "E-mail không hợp lệ.", "password": "Mật khẩu từ 8 đến 64 ký tự."}}}
```

#### Example: 401, no token

```http
POST /api/admins
Content-Type: application/json

{"name": "Phương", "email": "phuong@gradstudio.test", "password": "phuong-2026"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, an Admin cannot create Admin accounts

```http
POST /api/admins
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"name": "Phương", "email": "phuong@gradstudio.test", "password": "phuong-2026"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### GET /api/settings

Who may call: the Superadmin.

Path and query parameters: none.

Success: `200 OK` with the settings.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Any other role. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 400, 404 or 409 for this endpoint.

#### Example: the Superadmin opens the settings (G11)

```http
GET /api/settings
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"openTime": "08:00", "closeTime": "20:00", "reminderHoursBefore": 24}
```

#### Example: 401, no token

```http
GET /api/settings
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, an Admin cannot open the settings

```http
GET /api/settings
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### PUT /api/settings

Replace the settings. Who may call: the Superadmin.

Path and query parameters: none.

Body: all three fields. `closeTime` is compared with `openTime` only when both are valid times.

| Field | Type | Required | Limits |
|---|---|---|---|
| `openTime` | string | yes | `HH:MM`, minutes `00` or `30`. |
| `closeTime` | string | yes | `HH:MM`, minutes `00` or `30`, after `openTime`. |
| `reminderHoursBefore` | integer | yes | 1–72. |

The new opening hours apply to every clash check and suggestion from now on; bookings already made keep their times. The new `reminderHoursBefore` applies to reminders created from now on.

Success: `200 OK` with the new settings.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field is missing or breaks a limit. | `fields.openTime` or `fields.closeTime`: `Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).`; `fields.closeTime`: `Giờ đóng cửa phải sau giờ mở cửa.`; `fields.reminderHoursBefore`: `Số giờ nhắc trước phải là số nguyên từ 1 đến 72.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Any other role. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 404 or 409 for this endpoint.

#### Example: the Superadmin moves the closing time to 21:00 (G11)

```http
PUT /api/settings
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"openTime": "08:00", "closeTime": "21:00", "reminderHoursBefore": 24}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"openTime": "08:00", "closeTime": "21:00", "reminderHoursBefore": 24}
```

#### Example: 400, closing before opening and no reminder time

```http
PUT /api/settings
Authorization: Bearer {{token:superadmin}}
Content-Type: application/json

{"openTime": "21:00", "closeTime": "08:00", "reminderHoursBefore": 0}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"closeTime": "Giờ đóng cửa phải sau giờ mở cửa.", "reminderHoursBefore": "Số giờ nhắc trước phải là số nguyên từ 1 đến 72."}}}
```

#### Example: 401, no token

```http
PUT /api/settings
Content-Type: application/json

{"openTime": "08:00", "closeTime": "21:00", "reminderHoursBefore": 24}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, an Admin cannot change the settings

```http
PUT /api/settings
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"openTime": "08:00", "closeTime": "21:00", "reminderHoursBefore": 24}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-02: specified lower case for the e-mail part of new Admin ids, so the id format is clear for mixed-case e-mail addresses (no behaviour change; the mock already worked this way).
- 2026-12-22: the sign-in example shows the signed token as `…`; said that a sent `role` is ignored and where the length limits count spaces, so that the server and the form agree. Setup: none; the file runs on a fresh seed and creates the Admin Phương before Phương signs in.
