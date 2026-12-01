# Sign-in

Step G2. Signing in gives the token every other request sends as `Authorization: Bearer <token>`. There is no `/api/auth/me` and no logout endpoint: the front end keeps the `token` and the `user` from this answer, and signing out forgets them on the client.

The first example in this file is the sign-in example the checker uses for `{{token:<name>}}`. Keep it first.

### POST /api/auth/login

Who may call: anyone. No token.

Path and query parameters: none.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `email` | string | yes | An e-mail address (`name@domain`), at most 254 characters. Upper and lower case are the same. |
| `password` | string | yes | 1–64 characters. |

Success: `200 OK`. An Admin account created with `POST /api/admins` signs in with its e-mail and password.

| Field | Type | Meaning |
|---|---|---|
| `token` | string | `token-<user id>` in PA#3. The first field of the answer. |
| `user.id` | string | For example `u-linh`. |
| `user.name` | string | The name the app shows. |
| `user.role` | string | `customer`, `admin`, `staff` or `superadmin`. The front end picks the home screen and the allowed routes from this value only. |

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field is missing or malformed. | `fields.email`: `Vui lòng nhập e-mail.` or `E-mail không hợp lệ.`; `fields.password`: `Vui lòng nhập mật khẩu.` or `Mật khẩu tối đa 64 ký tự.` |
| 401 | `INVALID_CREDENTIALS` | No account has this e-mail and password. Seed people without a password cannot sign in (see section 5 of `README.md`). | `E-mail hoặc mật khẩu không đúng.` |

There is no 403, 404 or 409 for this endpoint.

#### Example: Linh signs in (customer)

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh@gradstudio.test", "password": "linh-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "token-u-linh", "user": {"id": "u-linh", "name": "Linh", "role": "customer"}}
```

#### Example: Thảo signs in (admin)

```http
POST /api/auth/login
Content-Type: application/json

{"email": "thao@gradstudio.test", "password": "thao-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "token-u-thao", "user": {"id": "u-thao", "name": "Thảo", "role": "admin"}}
```

#### Example: Mai signs in (staff)

```http
POST /api/auth/login
Content-Type: application/json

{"email": "mai@gradstudio.test", "password": "mai-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "token-u-mai", "user": {"id": "u-mai", "name": "Mai", "role": "staff"}}
```

#### Example: Tuấn signs in (staff)

```http
POST /api/auth/login
Content-Type: application/json

{"email": "tuan@gradstudio.test", "password": "tuan-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "token-u-tuan", "user": {"id": "u-tuan", "name": "Tuấn", "role": "staff"}}
```

#### Example: the Superadmin signs in

```http
POST /api/auth/login
Content-Type: application/json

{"email": "superadmin@gradstudio.test", "password": "superadmin-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "token-u-superadmin", "user": {"id": "u-superadmin", "name": "Quản trị hệ thống", "role": "superadmin"}}
```

#### Example: 400, malformed e-mail and empty password

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh.gradstudio.test", "password": ""}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"email": "E-mail không hợp lệ.", "password": "Vui lòng nhập mật khẩu."}}}
```

#### Example: 401, wrong password

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh@gradstudio.test", "password": "sai-mat-khau"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "INVALID_CREDENTIALS", "message": "E-mail hoặc mật khẩu không đúng."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
