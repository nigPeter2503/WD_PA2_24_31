# Reminders

Step G7: `Lịch chụp của tôi` lists the customer's reminders with when they go out, their channels and the e-mail status.

## The reminder object

A booking gets one reminder when its deposit succeeds (`06-payments.md`). It goes out the setting's number of hours (24 on a fresh mock, `10-admin.md`) before the booking's earliest milestone. When the Admin changes the booking's time, the reminder moves with it; when the booking is cancelled, the reminder is removed. A change of the setting applies only to reminders created after it.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `<booking id>-R<n>`, for example `GS-1024-R1`. |
| `bookingId` | string | The booking. |
| `sendAt` | string | When it goes out (a moment with `+07:00`). |
| `channels` | list of strings | `Email` and `Trong tài khoản` (shown in the account). |
| `emailStatus` | string | `Chờ gửi` or `Đã gửi`. PA#3 sends no e-mail, so the mock never changes it: a new reminder stays `Chờ gửi`. |
| `text` | string | The reminder: booking id, each milestone with its time, person and room, and the date. |

## Endpoints

### GET /api/reminders

The signed-in customer's reminders. Who may call: a customer.

Path and query parameters: none.

Success: `200 OK` with the caller's reminders, earliest `sendAt` first. All of them, past moments included.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 400, 404 or 409 for this endpoint.

#### Example: Linh's reminder for GS-1024, created by the successful deposit (G7)

```http
GET /api/reminders
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {
    "id": "GS-1024-R1",
    "bookingId": "GS-1024",
    "sendAt": "2026-10-23T13:00:00+07:00",
    "channels": ["Email", "Trong tài khoản"],
    "emailStatus": "Chờ gửi",
    "text": "Nhắc lịch GS-1024: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 24/10/2026."
  }
]
```

#### Example: 401, no token

```http
GET /api/reminders
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Admin has no reminder list

```http
GET /api/reminders
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
