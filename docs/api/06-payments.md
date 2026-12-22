# Payments

Steps G7 (pay the 30% deposit through the test gateway: success gives `Đã đặt lịch`, failure leaves `Chờ cọc 30%` with a message) and G9 (pay the remaining 70% after the shoot and the choice of photos).

The rules in this file are those of `README.md`, section 7. The gateway steps and the examples below still show the PA#3 test gateway, where the browser itself says `success` or `failed`. That is not a confirmed payment, and none of those examples is evidence that a real payment works. They are to be replaced by the real gateway's signed result.

## How a payment runs

The front end takes the same steps a real gateway needs, so PA#4 only swaps the target:

1. The customer presses the pay button. The front end starts a payment of the booking with its kind. The answer holds the new payment, `Chờ thanh toán`, and a `redirectUrl`.
2. The front end goes to `redirectUrl`: in PA#3 the app's own test gateway route `/#/test-payment/<payment id>`, labelled `Thanh toán thử nghiệm`, which offers a successful and a failed payment.
3. The test gateway completes the payment with `success` or `failed`. The answer holds the finished payment, the booking's new status and a `returnUrl`.
4. The front end goes to `returnUrl`, `/#/payments/<payment id>`. That screen reads the payment from the API and shows its status and message, never a result taken from the URL.

## The payment object

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `pay-<booking number>-<n>`, for example `pay-1024-1`. |
| `bookingId` | string | The booking it pays. |
| `kind` | string | `deposit` (the 30% deposit) or `remainder` (the remaining 70%). |
| `amount` | integer | The booking's `deposit` or `remainder`, in đồng. The client never sends an amount. |
| `status` | string | `Chờ thanh toán`, `Thành công` or `Thất bại`. |
| `message` | string or null | `null` while `Chờ thanh toán`; afterwards the sentence the result screen shows. |

| Payment | `status` | `message` |
|---|---|---|
| deposit, success | `Thành công` | `Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.` |
| remainder, success | `Thành công` | `Thanh toán phần còn lại thành công.` |
| either kind, failed | `Thất bại` | `Thanh toán chưa thành công, bạn có thể thử lại.` |
| deposit, success, but the agreed time was taken meanwhile | `Thành công`: the money was received, but it is not applied to the booking (see below) | `Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.` |

Only `GET /api/payments/:id` and `POST /api/payments/:id/complete` include a short `booking` with its `id`, `status` and `paymentStatus` after the request.

## What a finished payment changes

| Payment | Booking before | Booking after | Also |
|---|---|---|---|
| deposit, success | `Chờ cọc 30%`, `Chưa thanh toán` | `Đã đặt lịch`, `Đã cọc 30%` | The slot is held: one job per milestone (`07-jobs.md`), so the people and the room are busy from now on, and one reminder (`09-reminders.md`). |
| remainder, success, with the shoot done and a choice of photos saved | `Đã đặt lịch`, `Đã cọc 30%` | `Đã đặt lịch`, `Đã thanh toán đủ` | The Admin can now add the final link. |
| success that cannot be applied: the time was taken, the shoot or the choice is no longer there, or the booking is `Đã hủy` | unchanged | unchanged | The receipt is kept and waits for the studio's review. No job and no reminder are made. No further payment of the booking starts until the review is done; a refund is made outside the app. |
| failed or cancelled at the gateway, as a verified result | unchanged | unchanged | The customer can start a new payment if the booking still allows it. |
| no result yet, or a result that is forged or changed | unchanged | unchanged | The payment stays `Chờ thanh toán`. A refused result is not a failed payment. |

For GS-1024 the deposit creates the jobs `GS-1024-makeup` (Mai, 24/10/2026 13:00–14:00, Khu makeup) and `GS-1024-shoot` (Tuấn, 14:00–16:00, Phòng B), both `Chưa bắt đầu`, and the reminder `GS-1024-R1`, `Chờ gửi`, sent at 2026-10-23T13:00:00+07:00 (24 hours before the make-up).

## Endpoints

### POST /api/bookings/:id/payments

Start a payment. Who may call: the booking's customer.

Path parameters: `id`, the booking id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `kind` | string | yes | `deposit` or `remainder`. |

- `deposit`: the booking must be `Chờ cọc 30%` and `Chưa thanh toán`. A `Chờ cọc 30%` booking holds nothing, so the clash check (`04-schedule.md`) runs again for its milestones.
- `remainder`: the booking must be `Đã đặt lịch` and `Đã cọc 30%`, its shoot job (`07-jobs.md`) must be `Đã xong`, and the customer must have saved a choice of at least one photo (`08-photos.md`). The same conditions are checked again when the payment is confirmed, because the job can be corrected and the choice cleared in between.
- Each installment has at most one unfinished attempt. While it is still valid at the gateway, starting the payment again gives the same attempt back. Once it is no longer valid and no verified result has come, its outcome is unknown: it stays `Chờ thanh toán`, and a new attempt is refused until a verified result or the studio settles it. Time passing alone never makes it `Thất bại`.
- Two requests at the same moment never make two attempts.

Success: `201 Created`.

| Field | Type | Meaning |
|---|---|---|
| `payment` | object | The new payment, `Chờ thanh toán`, `message` `null`. |
| `redirectUrl` | string | Where the front end goes next: `/#/test-payment/<payment id>` in PA#3; the gateway's own page in PA#4. |

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `kind` is missing or another value. | `fields.kind`: `Vui lòng chọn loại thanh toán: deposit hoặc remainder.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or another customer's booking. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | In this order: the booking is `Đã hủy`; the installment is paid already; a remainder before the deposit; a payment of the booking waits for the studio's review or its outcome is unknown; a remainder before the shoot is done; a remainder without a saved choice of photos. | `Booking <id> đã hủy.`; `Booking <id> đã thanh toán cọc.` or `Booking <id> đã thanh toán đủ.`; `Cần thanh toán cọc 30% trước khi thanh toán phần còn lại.`; `Booking <id> có khoản thanh toán đang chờ studio đối soát.`; `Cần hoàn thành buổi chụp trước khi thanh toán phần còn lại.`; `Cần chọn ảnh trước khi thanh toán phần còn lại.` |
| 409 | `SCHEDULE_CLASH` | A deposit, and the agreed time is no longer free. | `Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.` |

#### Example: Linh starts the 30% deposit of GS-1024 (G7)

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "payment": {"id": "pay-1024-1", "bookingId": "GS-1024", "kind": "deposit", "amount": 540000, "status": "Chờ thanh toán", "message": null},
  "redirectUrl": "/#/test-payment/pay-1024-1"
}
```

#### Example: 409, the remainder before the deposit

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "remainder"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Cần thanh toán cọc 30% trước khi thanh toán phần còn lại."}}
```

#### Example: 400, an unknown kind

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "full"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"kind": "Vui lòng chọn loại thanh toán: deposit hoặc remainder."}}}
```

#### Example: 401, no token

```http
POST /api/bookings/GS-1024/payments
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Admin cannot pay for the customer

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, another customer's booking

```http
POST /api/bookings/GS-1022/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "remainder"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1022."}}
```

### GET /api/payments/:id

Read one payment: the result screen at `returnUrl`. Who may call: the payment's customer, and an Admin.

Path parameters: `id`, the payment id. No query parameters.

Success: `200 OK`.

| Field | Type | Meaning |
|---|---|---|
| `payment` | object | The payment. |
| `booking` | object | `id`, `status` and `paymentStatus` of its booking now. |

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No payment with this id, or another customer's payment. | `Không tìm thấy giao dịch <id>.` |

There is no 400 or 409 for this endpoint.

#### Example: the payment is waiting for the test gateway

```http
GET /api/payments/pay-1024-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1024-1", "bookingId": "GS-1024", "kind": "deposit", "amount": 540000, "status": "Chờ thanh toán", "message": null},
  "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paymentStatus": "Chưa thanh toán"}
}
```

#### Example: 401, no token

```http
GET /api/payments/pay-1024-1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot read payments

```http
GET /api/payments/pay-1024-1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, another customer's payment

```http
GET /api/payments/pay-1022-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy giao dịch pay-1022-1."}}
```

### POST /api/payments/:id/complete

The PA#3 test gateway's answer. Who may call: the payment's customer, from the test gateway route. The `result` is an unsigned word from the browser, so a server that takes real payments must not accept it as a confirmation. An endpoint that checks the gateway's signed result is to take its place.

Path parameters: `id`, the payment id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `result` | string | yes | `success` or `failed`. |

The payment must be `Chờ thanh toán`. Cancelling a booking does not change its payments: one still in `Chờ thanh toán` keeps that status and its reference, because the customer may already have paid at the gateway. A verified failure that comes later makes it `Thất bại`. A verified success that comes later is kept as a receipt for the studio's review, and the booking stays `Đã hủy`. What each result changes is in "What a finished payment changes" above. A successful deposit runs the clash check once more; if the agreed time was taken meanwhile, the booking does not change, the payment carries its own message, and the receipt is kept for the studio's review. A successful remainder checks the shoot job and the choice of photos once more in the same way.

Success: `200 OK`.

| Field | Type | Meaning |
|---|---|---|
| `payment` | object | The finished payment, `Thành công` or `Thất bại`, with its `message`. |
| `booking` | object | `id`, `status` and `paymentStatus` of the booking after the payment. |
| `returnUrl` | string | Where the test gateway sends the customer: `/#/payments/<payment id>`. |

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `result` is missing or another value. | `fields.result`: `Vui lòng chọn kết quả: success hoặc failed.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No payment with this id, or another customer's payment. | `Không tìm thấy giao dịch <id>.` |
| 409 | `INVALID_STATE` | The payment is already `Thành công` or `Thất bại`. | `Giao dịch này đã kết thúc.` |

#### Example: the test gateway answers failed (G7)

```http
POST /api/payments/pay-1024-1/complete
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "failed"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1024-1", "bookingId": "GS-1024", "kind": "deposit", "amount": 540000, "status": "Thất bại", "message": "Thanh toán chưa thành công, bạn có thể thử lại."},
  "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paymentStatus": "Chưa thanh toán"},
  "returnUrl": "/#/payments/pay-1024-1"
}
```

#### Example: 409, the payment has already ended

```http
POST /api/payments/pay-1024-1/complete
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Giao dịch này đã kết thúc."}}
```

#### Example: 400, an unknown result

```http
POST /api/payments/pay-1024-1/complete
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "ok"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"result": "Vui lòng chọn kết quả: success hoặc failed."}}}
```

#### Example: 401, no token

```http
POST /api/payments/pay-1024-1/complete
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Admin cannot answer for the gateway

```http
POST /api/payments/pay-1024-1/complete
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, another customer's payment

```http
POST /api/payments/pay-1021-1/complete
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy giao dịch pay-1021-1."}}
```

## The rest of G7 and G9, in run order

These examples follow the failed deposit above (README, Example run order, rows 11–14).

#### Example: the result screen after the failed deposit

```http
GET /api/payments/pay-1024-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1024-1", "bookingId": "GS-1024", "kind": "deposit", "amount": 540000, "status": "Thất bại", "message": "Thanh toán chưa thành công, bạn có thể thử lại."},
  "booking": {"id": "GS-1024", "status": "Chờ cọc 30%", "paymentStatus": "Chưa thanh toán"}
}
```

#### Example: Linh starts the deposit again

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "payment": {"id": "pay-1024-2", "bookingId": "GS-1024", "kind": "deposit", "amount": 540000, "status": "Chờ thanh toán", "message": null},
  "redirectUrl": "/#/test-payment/pay-1024-2"
}
```

#### Example: the test gateway answers success: GS-1024 becomes Đã đặt lịch (G7)

```http
POST /api/payments/pay-1024-2/complete
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1024-2", "bookingId": "GS-1024", "kind": "deposit", "amount": 540000, "status": "Thành công", "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."},
  "booking": {"id": "GS-1024", "status": "Đã đặt lịch", "paymentStatus": "Đã cọc 30%"},
  "returnUrl": "/#/payments/pay-1024-2"
}
```

#### Example: the result screen after the successful deposit

```http
GET /api/payments/pay-1024-2
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1024-2", "bookingId": "GS-1024", "kind": "deposit", "amount": 540000, "status": "Thành công", "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."},
  "booking": {"id": "GS-1024", "status": "Đã đặt lịch", "paymentStatus": "Đã cọc 30%"}
}
```

#### Example: 409, the deposit is paid already

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1024 đã thanh toán cọc."}}
```

#### Example: Linh starts the remaining 70% (G9)

```http
POST /api/bookings/GS-1024/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "remainder"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "payment": {"id": "pay-1024-3", "bookingId": "GS-1024", "kind": "remainder", "amount": 1260000, "status": "Chờ thanh toán", "message": null},
  "redirectUrl": "/#/test-payment/pay-1024-3"
}
```

#### Example: the test gateway answers success: GS-1024 is fully paid (G9)

```http
POST /api/payments/pay-1024-3/complete
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1024-3", "bookingId": "GS-1024", "kind": "remainder", "amount": 1260000, "status": "Thành công", "message": "Thanh toán phần còn lại thành công."},
  "booking": {"id": "GS-1024", "status": "Đã đặt lịch", "paymentStatus": "Đã thanh toán đủ"},
  "returnUrl": "/#/payments/pay-1024-3"
}
```

#### Example: Thảo reads the remainder payment

```http
GET /api/payments/pay-1024-3
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1024-3", "bookingId": "GS-1024", "kind": "remainder", "amount": 1260000, "status": "Thành công", "message": "Thanh toán phần còn lại thành công."},
  "booking": {"id": "GS-1024", "status": "Đã đặt lịch", "paymentStatus": "Đã thanh toán đủ"}
}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: changed the shared payment rules only: the remainder needs a finished shoot and a saved choice of photos, when it starts and when it is confirmed, because the studio collects it after both; cancelling a booking, starting again or time passing no longer turns an unknown payment into a failed one, and money that arrives too late is kept for review, so that nobody is charged twice or loses a receipt. Setup: the examples have not been changed and do not work alone yet. They need GS-1024 from `05-bookings.md` and the PA#3 test gateway, and those that start or complete the remainder of GS-1024 straight after the deposit do not follow the new rule. The gateway's own change of this file replaces them and gives it its own setup.
