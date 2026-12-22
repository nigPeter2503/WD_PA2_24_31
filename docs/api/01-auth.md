# Sign-in

Step G2. Signing in gives the token every other request sends as `Authorization: Bearer <token>`. There is no `/api/auth/me` and no logout endpoint: the front end keeps the `token` and the `user` from this answer, and signing out forgets them on the client.

The first example in this file is the sign-in example the checker uses for `{{token:<name>}}`, also when it sends the examples of another file only. Keep it first.

## The token

- The `token` is a JSON Web Token signed with `JWT_SECRET` and the algorithm `HS256`. It holds the user's id (`sub`), the `role`, the time it was made (`iat`) and the time it expires (`exp`), eight hours later. Both times use the real clock, not `APP_NOW`.
- The server verifies the signature and the expiry on every request and accepts `HS256` only. The caller's role comes from the verified token.
- A missing, malformed, expired, edited, unsigned (`alg` `none`) or wrongly signed token gets `401 UNAUTHORIZED` on every endpoint that needs one, before any other check.
- The examples show the token as `…`, because each sign-in makes a different one.

### POST /api/auth/login

Who may call: anyone. No token.

Path and query parameters: none.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `email` | string | yes | An e-mail address (`name@domain`), at most 254 characters after spaces at the ends are removed. Upper and lower case are the same. |
| `password` | string | yes | 1–64 characters, spaces included; it is never trimmed. |

Success: `200 OK`. An Admin account created with `POST /api/admins` signs in with its e-mail and password.

| Field | Type | Meaning |
|---|---|---|
| `token` | string | The signed token described above. The first field of the answer. |
| `user.id` | string | For example `u-linh`. |
| `user.name` | string | The name the app shows. |
| `user.role` | string | `customer`, `admin`, `staff` or `superadmin`. The front end picks the home screen and the allowed routes from this value only. |

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field is missing or malformed, or the body is not a JSON object (`fields.body`, see Validation in `README.md`). | `fields.email`: `Vui lòng nhập e-mail.` or `E-mail không hợp lệ.`; `fields.password`: `Vui lòng nhập mật khẩu.` or `Mật khẩu tối đa 64 ký tự.` |
| 401 | `INVALID_CREDENTIALS` | No account has this e-mail and password. A wrong password and an unknown e-mail get the same answer. Seed people without a password cannot sign in (see section 5 of `README.md`). | `E-mail hoặc mật khẩu không đúng.` |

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

{"token": "…", "user": {"id": "u-linh", "name": "Linh", "role": "customer"}}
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

{"token": "…", "user": {"id": "u-thao", "name": "Thảo", "role": "admin"}}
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

{"token": "…", "user": {"id": "u-mai", "name": "Mai", "role": "staff"}}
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

{"token": "…", "user": {"id": "u-tuan", "name": "Tuấn", "role": "staff"}}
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

{"token": "…", "user": {"id": "u-superadmin", "name": "Quản trị hệ thống", "role": "superadmin"}}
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

#### Example: 401, an unknown e-mail gets the same answer

```http
POST /api/auth/login
Content-Type: application/json

{"email": "khong-co@gradstudio.test", "password": "sai-mat-khau"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "INVALID_CREDENTIALS", "message": "E-mail hoặc mật khẩu không đúng."}}
```

#### Example: 400, a body that is not valid JSON

```http
POST /api/auth/login
Content-Type: application/json

{"email": "linh@gradstudio.test"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"body": "Nội dung gửi lên phải là một đối tượng JSON hợp lệ."}}}
```

#### Example: 401, a made-up token that only names a user

The value below was a token in PA#3. It has no signature, so it is refused like any other token the server did not sign.

```http
GET /api/conversations
Authorization: Bearer token-u-linh
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: the token is now a signed JSON Web Token that lives eight hours, and the examples show it as `…`, because PA#4 needs tokens nobody can make up; added the examples of an unknown e-mail, a broken body and a made-up token. Setup: none; the file runs on a fresh seed.
