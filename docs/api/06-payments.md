# Payments

Steps G7 (pay the 30% deposit) and G9 (pay the remaining 70% after the shoot and the choice of photos), through the VNPay sandbox.

**State of this file.** It describes what the server and the front end must do. Neither is built yet. VNPay is the team's conditional choice: the team has not yet confirmed that it has working sandbox credentials, that the sandbox accepts the return address below, or that a live payment works. No example here is evidence of a real payment.

The examples run in order on a fresh seed and need no payment. They use three bookings of the seed: GS-1018 (Linh, waiting for its deposit), GS-1019 (Linh, shoot done, no photo chosen) and GS-1022 (Khánh, shoot not done). A signed result can come only from the gateway, so the examples show how `POST /api/payments/confirm` refuses everything else. What a real signed result does is in "Checks that need the gateway".

## How a payment runs

1. The customer presses the pay button. The front end calls `POST /api/bookings/:id/payments` with the `kind` and the date and time that the screen shows. The server checks that the booking still has that schedule, works out the amount, saves an attempt and answers with the payment and a `redirectUrl` on the gateway.
2. The browser leaves the app for `redirectUrl` as a full page. The customer pays, or cancels, on the gateway's page.
3. The gateway sends the browser back to the app with a signed result in the address.
4. The front end sends that signed text, unchanged, to `POST /api/payments/confirm`. The server verifies it and decides. The browser never says whether a payment succeeded.
5. The front end opens `/#/payments/<payment id>`, which reads the payment with `GET /api/payments/:id`. That screen shows what the server has stored, never something taken from an address.

The lecturer confirmed that verifying the signed result returned through the browser is enough. The API has no endpoint that the gateway calls and none that asks the gateway for a payment's state.

## The payment object

The same object, with the same fields, is in every answer that holds a payment: the three endpoints below, and `payments` of a booking (`05-bookings.md`).

| Field | Type | Null | Meaning |
|---|---|---|---|
| `id` | string | never | `pay-<booking number>-<n>`, for example `pay-1018-1`. The number to give the studio when asking about a payment. It is not the reference the gateway knows. |
| `bookingId` | string | never | The booking it pays. |
| `kind` | string | never | `deposit` (30%) or `remainder` (70%). |
| `amount` | integer | never | The booking's `deposit` or `remainder` when the attempt was made, in đồng. |
| `status` | string | never | `Chờ thanh toán`, `Thành công` or `Thất bại`. `Thành công` means that the money was received. It does not say that the booking is confirmed: `outcome` does. |
| `outcome` | string | never | A code value, see the next table. |
| `needsReview` | boolean | never | `true` when the studio has to look at this payment. While it is `true`, the booking cannot start or continue any payment. |
| `canRetry` | boolean | never | `true` when no payment and no booking status stands in the way of pressing the pay button for this `kind` again. See below. |
| `expiresAt` | string | yes | The moment, on the real clock, after which this attempt's `redirectUrl` is no longer given out. It stays after the payment has ended. `null` for the made-up payments of the seed. |
| `message` | string | yes | The Vietnamese sentence the screen shows. `null` only for `waiting` when nothing stands in the way. |

| `outcome` | `status` | `needsReview` | Meaning |
|---|---|---|---|
| `waiting` | `Chờ thanh toán` | `false` | No result yet, and `expiresAt` has not passed. |
| `unknown` | `Chờ thanh toán` | `true` | No result, and `expiresAt` has passed. The customer may or may not have been charged. |
| `applied` | `Thành công` | `false`, or `true` after a second receipt | The money was received and the booking changed. |
| `review` | `Thành công` | `true` | The money was received, but the booking did not change. |
| `failed` | `Thất bại` | `false` | The gateway's verified result says that the payment failed or was cancelled, or an Admin closed the attempt because the studio received no money for it. |
| `refunded` | `Thành công` | `false` | The money was received, was never applied to the booking, and an Admin has recorded that it was given back. |

- `outcome`, `needsReview`, `canRetry` and `message` are worked out when the answer is made, so a payment turns from `waiting` to `unknown` without any request. A stored warning of a possible debit makes `needsReview` `true` on the attempt it belongs to, regardless of the outcome shown in the table. A warning is independent of expiry and of a receipt.
- `canRetry` is about the installment as it is now, not about how this one payment ended, so an old payment changes with its booking. It is `false` when at least one of these is true, whatever the `outcome`: the booking is `Đã hủy` or `Hoàn thành`; this installment is paid; any payment of the booking has `needsReview` `true`; the open attempt belongs to an earlier schedule. Only when none of them is true it is `true`.
- `canRetry` `true` means one of two things. With an open attempt, starting again continues that same attempt (200) and is not another charge. Without one, every earlier attempt of the installment has ended without paying for it (`failed` or `refunded`), and starting makes a new attempt (201).
- For the first attempt of an installment, there is no `canRetry` value for that kind. Use the current booking and the prerequisites for that installment, including any booking-wide review hold. For example, an applied deposit with `canRetry` `false` does not by itself block a first remainder payment. If the requested installment already has a payment, offer a continuation or retry only when its current `canRetry` is `true`. Never invite a retry when it is `false`. Every start still checks the current booking, schedule, shoot and selection as applicable, so the server may return 409 even when `canRetry` is `true`.
- `redirectUrl` is not a field of the payment. Only `POST /api/bookings/:id/payments` gives it, to the booking's customer. No other answer, and no Admin, gets it. It is the signed address of the gateway's page, so it carries what the gateway needs there: the merchant code, the merchant reference and the signature. The front end only opens it. It does not take it apart, show it, store it or log it, and the server does not log it either.
- Apart from that one address, the merchant reference is in no answer and in no log. No payment object, read or error has a field for it. No answer at all holds the signing secret, the text the gateway returned, the gateway's transaction number or the schedule version.

### Messages

| Payment | `message` |
|---|---|
| `waiting`, and `canRetry` is `true` | `null` |
| `waiting`, and the schedule changed after it was started | `Lịch chụp đã thay đổi nên không thể tiếp tục giao dịch này. Nếu bạn đã thanh toán, vui lòng liên hệ studio.` |
| `waiting`, and the booking was cancelled | `Booking đã hủy nên không thể tiếp tục giao dịch này. Nếu bạn đã thanh toán, vui lòng liên hệ studio.` |
| `waiting`, and another payment of the booking has `needsReview` `true` | `Booking đang có khoản thanh toán chờ studio đối soát. Vui lòng không tiếp tục giao dịch này.` |
| `unknown` | `Chưa có kết quả từ cổng thanh toán. Vui lòng không thanh toán lại, studio sẽ đối soát.` |
| `applied`, deposit | `Thanh toán cọc thành công. Studio đã giữ lịch cho bạn.` |
| `applied`, remainder | `Thanh toán phần còn lại thành công.` |
| `failed`, and `canRetry` is `true` | `Thanh toán chưa thành công, bạn có thể thử lại.` |
| `failed`, and `canRetry` is `false` | `Thanh toán chưa thành công. Hiện không thể bắt đầu thanh toán mới cho khoản này.` |
| `review` | One of the sentences in "Money that cannot be applied". |
| `refunded`, and `canRetry` is `true` | `Studio đã hoàn lại khoản tiền này. Bạn có thể thanh toán lại.` |
| `refunded`, and `canRetry` is `false` | `Studio đã hoàn lại khoản tiền này.` |

An applied payment keeps its original success message when a second receipt or a possible-debit warning puts it under review. A payment with outcome `review` shows the reason saved with its latest receipt. For an attempt marked by a possible-debit warning, `waiting`, `unknown` and `failed` show `Kết quả thanh toán đang chờ studio đối soát. Vui lòng không thanh toán lại.`. For `waiting`, a cancelled booking comes first, then that attempt's warning, then a booking under review, then a changed schedule.

### Which answer holds what

| Answer | Who gets it | `payment` | `booking` | `redirectUrl` |
|---|---|---|---|---|
| `POST /api/bookings/:id/payments`, 201 and 200 | the booking's customer | yes | no | yes |
| `GET /api/payments/:id`, 200 | the booking's customer, an Admin | yes | `id`, `status`, `paymentStatus` | no |
| `POST /api/payments/:id/settle`, 200 | an Admin | yes | `id`, `status`, `paymentStatus` | no |
| `POST /api/payments/confirm`, 200 | the booking's customer | yes | `id`, `status`, `paymentStatus` | no |
| `GET /api/bookings` and `GET /api/bookings/:id`, 200 (`05-bookings.md`) | the booking's customer, an Admin | in the list `payments`, oldest first | the whole booking | no |

The customer and the Admin find a payment again, also after a reload or on another device, through `payments` of the booking. Nobody has to remember an id or an address.

## The attempt the server keeps

Each payment is one attempt. When it is made, the server saves these values and never changes them afterwards:

| Saved value | Rule |
|---|---|
| Merchant reference | Random, new for each attempt, never used again, also not after the seed was run again. It is not the payment id: the seed always starts at the same ids, and the gateway must never see one reference twice. |
| Merchant, booking, customer, `kind` | From the server's configuration, the path, the token and the checked body. |
| Amount and currency | The booking's `deposit` or `remainder`, a whole number of đồng, and `VND`. Never from the request. |
| Schedule version | The number of the booking's schedule at that moment. Every accepted move of the booking, also a move back to an earlier time, gives it a new number that was never used before. |
| Expiry | 15 minutes after the attempt was made, on the real clock. This is a provisional limit of the team, to be compared with the gateway's own limits before the server is written. |

The outgoing request uses `vnp_Version=2.1.0`, `vnp_Command=pay`, `vnp_CurrCode=VND`, `vnp_Locale=vn` and `vnp_OrderType=other`. It omits `vnp_BankCode` so the customer chooses at the gateway. Set `vnp_OrderInfo` to the ASCII text `GradStudio payment <payment id>`, replacing the placeholder with the payment's public id.

For the same-machine sandbox walkthrough only, use `127.0.0.1` for `vnp_IpAddr`. This is a proposed local configuration whose acceptance must be checked with the assigned sandbox. Do not take this value from a forwarded header or use this loopback policy for remote customers. The outgoing request uses the original attempt's creation time, expiry, amount, reference and saved request settings. Keep the redirect inputs stable across valid repeats, so a later request cannot change the URL. A change of settings must not regenerate an existing URL with other values.

### Amounts sent to the gateway

The gateway's amount is the number of đồng multiplied by 100. The server multiplies whole numbers and compares the returned amount as a string of decimal digits: no sign, no separator, no decimal point, no leading zero.

| Payment | đồng | Gateway amount |
|---|---|---|
| GS-1024, deposit (30% of 1800000) | 540000 | `54000000` |
| GS-1024, remainder | 1260000 | `126000000` |
| GS-1018, deposit (30% of 690000) | 207000 | `20700000` |
| GS-1019, remainder | 1260000 | `126000000` |

### What is known about the gateway

The plan is the VNPay payment API 2.1.0. The team's notes come from the provider's [payment guide](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html), read on 2026-12-15, and its [signing guide](https://sandbox.vnpayment.vn/apis/docs/chuyen-doi-thuat-toan/changeTypeHash.html). They were not read again for this change. Everything marked "to check" must be read in the provider's guide before the server is written, and nothing here may be used instead of that guide.

| Topic | What the plan uses | Source | To check before the server is written |
|---|---|---|---|
| Signature | HMAC-SHA512 over the sorted, URL-encoded parameters, made and verified on the server only | team's notes | Which returned parameters are included, how a space and an empty value are encoded, and the letter case of the signature |
| Amount | `vnp_Amount`, đồng × 100 | team's notes for the unit | That the returned amount has the same unit and form |
| Merchant | `vnp_TmnCode` | team's notes | That it is always returned |
| Reference | `vnp_TxnRef`: letters and digits, at most 100, not repeated within a day | team's notes | Nothing more |
| Expiry | `vnp_ExpireDate`, required, GMT+7, real clock | team's notes | The shortest and the longest time allowed; that a payment cannot be finished after it |
| Success | `vnp_ResponseCode` and `vnp_TransactionStatus` are both `00` | team's notes | Nothing more |
| Failure and cancellation | The pairs defined under Checking a returned result | provisional project policy | Confirm the actual pairs for the assigned sandbox, including cancellation |
| Transaction number | `vnp_TransactionNo`, a nonzero decimal identifier for a receipt | provisional project policy | Confirm its form for success and which value appears after a cancellation |
| Currency | Stored as `VND`; compared only when the result names a currency | assumed | Whether the result names one |
| Length of the returned text | At most 4096 characters, a provisional limit of the team | assumed | The longest text the gateway can return |
| Return address | `http://localhost:4173/payment-return.html` | the course's rule for the host and port | That the sandbox account accepts it |

## Back from the gateway

This part is work the front end still has to do. Today the client opens `redirectUrl` as a route inside the app and has a screen that lets the browser choose the result. Both must go.

Two addresses must not be confused:

| Address | What it is |
|---|---|
| `http://localhost:4173/payment-return.html` | A small static page of the front end. The gateway sends the browser here with `GET`. It has no rights and decides nothing. |
| `POST /api/payments/confirm` | The endpoint. It needs the customer's token. The gateway never calls it. |

Going out:

- The front end checks that `redirectUrl` is an absolute `https` address on the sandbox host it expects, then leaves with a full page load in the same tab. It never treats it as a route of the app.
- Before leaving it keeps the payment id in the tab's `sessionStorage`. This is only a hint for finding the payment again.

Coming back:

1. `payment-return.html` reads the text after `?` once, exactly as it came. It does not decode, sort or split it.
2. It keeps that text in the tab's `sessionStorage`, with the time, and replaces its own address in the history at once, so that the query is no longer in the address bar or behind the Back button.
3. It goes to `/#/payments/return` without the query. It loads nothing from another host, sends no referrer (`no-referrer`) and logs nothing.
4. `/#/payments/return` is a screen for customers. It sends the kept text to `POST /api/payments/confirm`. After 200 it replaces itself with `/#/payments/<payment id>`.

| Situation | What the front end does |
|---|---|
| The session has expired, or the answer is 401 | Keeps the text, goes to sign-in with a message and comes back to `/#/payments/return`. The same customer signs in, and the text is sent then. |
| Another customer signs in | The server finds no such payment in this account: 404, and nothing changes. The screen says only that, and names no payment, booking or person. The text stays, so that the right customer can still sign in. |
| An Admin, a staff member or the Superadmin signs in | The screen is for customers, so the front end shows its no-access message and sends nothing. The same request sent straight to the API gets 403, before the text is read. The text stays. |
| No answer, or 500 | Keeps the text and offers `Thử lại`. Sending the same result again is safe. |
| 200, 400 or 409 | The result has been dealt with. Deletes the text and the hint. After 400 or 409 it links to the payment (when the hint is there) and to the booking. |
| Reload or Back before an answer | Sends the kept text again. |
| Reload or Back after an answer, or the screen opened directly | There is no text. Sends nothing and links to `Lịch chụp của tôi`. |
| The gateway sent no query, or the customer closed its page | Nothing is sent. The payment stays as it is, and the booking shows it. |

The kept text is deleted 30 minutes after it arrived in any case, and is gone when the tab closes. Signing in again does not extend that time. It is never put in `localStorage`, an address, a message or a log. No address ever holds a token. The server must not log the body of `POST /api/payments/confirm`, and the static server that serves the page should not log queries.

## What a result changes

### Checking a returned result

The server checks in this order and stops at the first failure:

1. The caller: a token (401) and the role `customer` (403).
2. The form of `gatewayResult` (400, `VALIDATION_ERROR`).
3. The signature, over the original values as the gateway defines it, with a comparison that takes the same time for every wrong value; then the merchant (400, `PAYMENT_NOT_VERIFIED`). Until this step has passed, nothing in the text is believed or looked up.
4. The reference: an attempt that belongs to the caller (404).
5. The amount, and the currency when the result names one, against the saved attempt (400, `PAYMENT_NOT_VERIFIED`).
6. An exact repetition of a result that was recorded for this attempt: 200 with the payment and the booking as they are now. Nothing else is checked and nothing changes.
7. Classify the two result codes and transaction number as described below. A verified possible debit records or preserves the warning and returns 200. Missing or invalid result codes without a debit signal return 400 `PAYMENT_NOT_VERIFIED`. Other inconclusive results return 409 `PAYMENT_PENDING` with the stored state unchanged.
8. A final failure: it closes an attempt that has no result yet (200). For an attempt that has `failed` already it changes nothing (200). For an attempt that is `Thành công` it is a contradiction and is refused (409 `INVALID_STATE`).
9. A success: when its transaction is already recorded for this attempt, it is the same receipt (200, nothing changes). Otherwise it is a new receipt. It is recorded and answered with 200, and is applied only when "Money that cannot be applied" gives no reason against it.

A recorded result is one that changed the payment: the failure that closed it, a success that became a receipt, or a verified possible-debit warning that was stored. The server remembers each of them for good. An exact repetition is a verified text with the same signed values as one of them, so a recorded failure that is sent again is still a repetition after a later success, not a new contradiction. Steps 6 to 9 read and write the payment while no other request can change the same booking.

The status of the booking is not a step of this list. `Đã hủy` and `Hoàn thành` refuse a new start of a payment. They never refuse the result of an attempt that was made before: at most they are the reason why its money is not applied.

| Verified result | Read as |
|---|---|
| `vnp_ResponseCode` and `vnp_TransactionStatus` are both `00`, with a usable transaction number belonging to this attempt or still unrecorded | Success. A usable number contains decimal digits and is not all zero. Compare its numeric identity without leading zeroes when looking for an existing receipt. |
| Response `07`, either code is `00` without a usable success, or a usable transaction number is already bound to another attempt | Possible debit. Never count it as a final failure or create a receipt for it. |
| Either required result code is missing or is not exactly two decimal digits, and there is no possible-debit signal above | 400 `PAYMENT_NOT_VERIFIED`. Nothing changes. |
| The response is one of `09`, `10`, `11`, `12`, `13`, `24`, `51`, `65`, `75`, `79` and transaction status is `02`, without a possible-debit signal above | Final failure. The transaction number may be absent or all zero. This list and pairing are a provisional sandbox policy, pending verification with the assigned account. |
| Both codes are present and well formed, and no row above applies | 409 `PAYMENT_PENDING`. No result, warning or receipt is recorded. The attempt and booking stay as they are. |

A possible-debit signal is considered only after the signature, merchant, reference, customer and amount checks pass, including currency when present. It still counts when one result code or the transaction number is missing or unusable. Store the warning durably on the attempt and block starts and continuations for the entire booking, including after a previous verified failure. This is a review record. It creates no receipt and changes neither the payment's money status nor the booking, jobs, occupancy, reminder or choice of photos. Exact repeats do not make another warning. Reads and a reload show `needsReview` `true` on that attempt and `canRetry` `false` for all the booking's payments. A later result can be recorded without clearing the hold or applying money. The server serializes this decision with starts and other confirmations for the same booking.

### Every case

"Occupancy" means busy people and rooms. Where the table says "nothing", the payment, the booking, its jobs, its reminder, its occupancy and the choice of photos are all as before.

| Event | Payment | Booking and the rest | Answer |
|---|---|---|---|
| Payment started | new, `waiting` | nothing; no occupancy | 201 |
| Started again, still valid, same schedule | the same one | nothing | 200, the same `payment.id` and `redirectUrl` |
| Two starts at the same moment | one attempt | nothing | one 201, one 200 |
| Deposit succeeds, same schedule, time still free | `applied` | `Đã đặt lịch`, `Đã cọc 30%`, one job per milestone, occupancy and one reminder, all together or not at all | 200 |
| Remainder succeeds, shoot `Đã xong`, at least one photo chosen | `applied` | `Đã thanh toán đủ`; the status stays `Đã đặt lịch` | 200 |
| Success that cannot be applied, also when the booking is `Đã hủy` | `review`, one receipt | nothing | 200, with `needsReview` `true`, `canRetry` `false` and the reason |
| Final failure or cancellation at the gateway | `failed` | nothing | 200 |
| An exact repetition of a recorded result, once or many times, also at the same moment, also when the booking is `Hoàn thành` or `Đã hủy` by now | as stored | nothing | 200, the payment and the booking as they are now |
| A failure, then a success for the same attempt, then the same failure again | stays `review`, one receipt | nothing | 200, with `needsReview` `true` and `canRetry` `false` |
| A different failure for a payment that has `failed` | as stored | nothing | 200, the stored payment |
| A new failure, not a repetition, for a payment that is `Thành công` | as stored | nothing | 409 `INVALID_STATE` |
| A second, different transaction for an attempt that is `Thành công` | `outcome` as stored (`applied` stays `applied`), with a second receipt, `needsReview` `true` and `canRetry` `false` | nothing | 200, with the reason |
| A success for a payment that had `failed` | `review`, one receipt | nothing | 200, with `needsReview` `true`, `canRetry` `false` and the reason |
| Verified possible debit | a durable warning, `needsReview` `true`, no receipt and no change to money status | nothing, except the block on starting or continuing payments | 200 |
| Other inconclusive result, whatever the state of the payment | as stored | nothing | 409 `PAYMENT_PENDING` |
| Forged, changed, unsigned or for another merchant or amount | nothing | nothing | 400 `PAYMENT_NOT_VERIFIED` |
| The customer never comes back | `waiting`, then `unknown` | nothing | |
| Success after `expiresAt`, everything else still holds | `applied` | as for a success in time | 200 |

- For GS-1024 an applied deposit makes the jobs `GS-1024-makeup` (Mai, 24/10/2026 13:00–14:00, Khu makeup) and `GS-1024-shoot` (Tuấn, 14:00–16:00, Phòng B), both `Chưa bắt đầu`, and the reminder `GS-1024-R1`, `Chờ gửi`, with `sendAt` 2026-10-23T13:00:00+07:00.
- Results and starts for one booking are handled one after the other. Each reads the state the one before it left. The deposit also waits for changes of the calendar, such as another deposit, a move or new opening hours, so that two bookings never get the same person or room.
- A receipt is one transaction of the gateway. It is stored once, whatever is sent again. At most one receipt is applied to each installment of a booking.
- The receipt and the decision about it are stored together before the answer is sent. When the answer is lost, sending the same result again gives the stored one.
- A repeated result is verified like the first one. A changed copy of a result that was applied is refused with 400.

### Money that cannot be applied

A verified success is always kept, because the customer has paid. It is not applied when one of these is true. The first one that applies gives the `message`:

| # | Reason | `message` |
|---|---|---|
| 1 | The booking is `Đã hủy`. | `Đã nhận tiền nhưng booking đã hủy. Studio sẽ đối soát và liên hệ với bạn.` |
| 2 | The installment is paid already. | `Đã nhận thêm một khoản tiền cho phần đã thanh toán. Studio sẽ đối soát và liên hệ với bạn.` |
| 3 | The booking is `Hoàn thành`, this attempt was already failed or under review, or the booking already has a possible-debit warning or another payment under review. | `Đã nhận tiền nhưng cần kiểm tra lại các giao dịch của booking. Studio sẽ đối soát và liên hệ với bạn.` |
| 4 | The booking has another schedule version than the attempt. | `Đã nhận tiền nhưng lịch chụp đã thay đổi sau khi bắt đầu thanh toán. Studio sẽ đối soát và liên hệ với bạn.` |
| 5 | Deposit: a person or the room is no longer free. | `Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.` |
| 6 | Remainder: the shoot job is not `Đã xong`, or no photo is chosen. | `Đã nhận tiền nhưng buổi chụp chưa hoàn thành hoặc chưa có ảnh được chọn. Studio sẽ đối soát và liên hệ với bạn.` |

- The payment gets `outcome` `review`, `needsReview` `true` and `canRetry` `false`. The booking keeps its `status` and `paymentStatus`: `Chờ cọc 30%` stays `Chờ cọc 30%`, and `Đã hủy` stays `Đã hủy`. No job, occupancy or reminder is made, and existing ones stay, as does the choice of photos. Nothing is applied later by itself, also not when the time becomes free again.
- No further payment of the booking starts until an Admin has settled this one ("What the studio settles").
- A second receipt for an attempt that is already `applied` is the one exception to `review`: what was applied stays, `outcome` stays `applied`, its success message stays, and `needsReview` becomes `true`. A new transaction for an attempt already in `review` is stored once as another receipt under review, even if the original reason no longer holds. For each new receipt use the first applicable reason above. Reasons 1 and 2 still come first, and reason 3 covers an attempt already under review.
- The answer is 200, not an error, because the request did something: it recorded money. A 4xx answer always means that nothing changed.

### When the schedule changes

An attempt pays for the schedule the customer saw. The front end therefore sends the date and time on its screen when it starts a payment. When the booking has another schedule by then, the server refuses with 409 and makes no attempt, so nobody pays for a time they have not seen. After a move, an attempt that was already made belongs to an earlier version for good.

| What happened after the payment started | Starting again | A verified success |
|---|---|---|
| Nothing | gives the same attempt back | is applied when the other conditions hold |
| The booking was moved | 409 `PAYMENT_PENDING`; the old `redirectUrl` is never given out again | `review`, reason 4 |
| It was moved and moved back | the same as moved: the version is new | `review`, reason 4 |
| It was moved, then the gateway returned a verified failure for the attempt | gives a new attempt for the new schedule, when nothing else stands in the way | a success of the new attempt is applied when the other conditions hold |
| It was cancelled | 409 `INVALID_STATE` | `review`, reason 1 |
| It was cancelled, then the gateway returned a verified failure for the attempt | 409 `INVALID_STATE`; the payment is `failed` with `canRetry` `false` | `review`, reason 1 |

A move and a cancellation are never refused because of an open payment. They do not change the payment.

### What the studio settles

The server never sends money back and never asks the gateway about a payment. The studio looks the attempt up in the gateway's own records, agrees a new time or gives the money back outside the app, and an Admin then records what was found with `POST /api/payments/:id/settle`. Until that request the payment stays as it is. Time passing, a move or a cancellation settles nothing.

| `action` | What the Admin says | Possible when | Effect |
|---|---|---|---|
| `not_received` | The studio holds no money from this attempt. | The attempt is `unknown`, or a possible-debit warning is open. No received money waits. | An attempt without a result becomes `Thất bại`. An open warning is closed. The booking does not change. |
| `apply` | The received money pays for the booking as it is now. | Received money waits for review, the installment is unpaid, and everything a verified success needs holds now: for a deposit the people and the room are free at the booking's current time, for a remainder the shoot is `Đã xong` and a photo is chosen. | The same as a success that is applied at once: for a deposit `Đã đặt lịch`, `Đã cọc 30%`, the jobs and one reminder, all together or not at all; for a remainder `Đã thanh toán đủ`. |
| `refunded` | The studio has given the waiting money back. | Received money waits for review. | Every receipt of the payment that waits, and an open warning, is closed. The booking does not change. |

- **An Admin never says that money was received.** `apply` needs a receipt that came from the gateway's verified result. Without one it is refused, so a booking still moves only on the gateway's word (R8).
- **An attempt that can still be paid cannot be closed.** Until `expiresAt` the gateway's page may take the money, so `not_received` is refused, also after a move or a cancellation.
- **A wrong or early `not_received` loses no money.** A verified success that arrives later is recorded, is not applied by itself and waits for review, like every success for a `failed` payment. The Admin settles it with `apply` or `refunded`.
- `apply` uses the oldest receipt that waits. When the payment has another one, or an open warning, `outcome` becomes `applied` and `needsReview` stays `true` until that is settled too.
- An exact repetition of a gateway result that was settled changes nothing and does not open the review again. A different receipt or warning does.
- The server keeps who settled a payment, what was chosen and when. The gateway's results and receipts are never deleted or changed into something else.
- Settling waits for starts, results and changes of the calendar, like a confirmation. Of two requests for one payment, the first one counts and the other gets 409.

`APP_NOW` decides business dates and when a reminder is due. `expiresAt`, the gateway's times and the life of a token use the real clock.

## Endpoints

### POST /api/bookings/:id/payments

Start a payment, or continue the open one. Who may call: the booking's customer.

Path parameters: `id`, the booking id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `kind` | string | yes | `deposit` or `remainder`. |
| `date` | string | no, but needed with `time` | `YYYY-MM-DD`, a real calendar date. The booking's `date` as the customer's screen shows it. |
| `time` | string | no, but needed with `date` | `HH:MM`, minutes `00` or `30`. The start (`from`) of the booking's `shoot` milestone as the customer's screen shows it. |

`date` and `time` only say which schedule the customer has seen. They never change the booking. Without both of them the payment starts for the current schedule, as before; the screens of the app always send them.

An `amount`, a `price`, a currency or any other field is ignored and never stored.

- `deposit`: the booking must be `Chờ cọc 30%` and `Chưa thanh toán`. Such a booking holds nothing, so the clash check (`04-schedule.md`) runs again for its milestones.
- `remainder`: the booking must be `Đã đặt lịch` and `Đã cọc 30%`, its shoot job (`07-jobs.md`) must be `Đã xong`, and a choice of at least one photo must be saved (`08-photos.md`).
- These conditions are checked every time, also before the open attempt is given back, and once more when the result is confirmed.
- The server builds and signs `redirectUrl` itself. Starting a payment makes no request to the gateway.

Success: `201 Created` with a new attempt, or `200 OK` with the attempt that is still open: made for the same installment and the same schedule, no result yet, `expiresAt` not passed. Both answers have the same fields.

| Field | Type | Meaning |
|---|---|---|
| `payment` | object | The payment, `waiting`. |
| `redirectUrl` | string | The gateway's page for this attempt: an absolute `https` address on the sandbox host, never a route of the app. Signed, for this customer only, and never logged. |

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `kind` is missing or another value. | `fields.kind`: `Vui lòng chọn loại thanh toán: deposit hoặc remainder.` |
| 400 | `VALIDATION_ERROR` | A sent `date` or `time` breaks its limit, or only one of the two is sent: then the missing one gets its message. | `fields.date`: `Ngày không hợp lệ (dạng YYYY-MM-DD).`; `fields.time`: `Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or another customer's booking. | `Không tìm thấy booking <id>.` |
| 409 | see the next table | The booking cannot take this payment now. | see the next table |
| 500 | `SERVER_ERROR` | The gateway's settings are missing on the server. Checked last, after the 409 answers. No attempt is made. | `Hệ thống đang gặp sự cố, vui lòng thử lại sau.` |

The 409 answers, in the order they are checked:

| # | `code` | When | `message` |
|---|---|---|---|
| 1 | `INVALID_STATE` | The booking is `Đã hủy` or `Hoàn thành`. | `Booking <id> đã hủy.` or `Booking <id> đã hoàn thành.` |
| 2 | `INVALID_STATE` | The installment is paid. | `Booking <id> đã thanh toán cọc.` or `Booking <id> đã thanh toán đủ.` |
| 3 | `INVALID_STATE` | A remainder before the deposit. | `Cần thanh toán cọc 30% trước khi thanh toán phần còn lại.` |
| 4 | `PAYMENT_IN_REVIEW` | Received money or a possible-debit warning waits for the studio's review, including on a different attempt. | `Booking <id> có khoản thanh toán đang chờ studio đối soát.` |
| 5 | `PAYMENT_PENDING` | An earlier attempt has expired without a result. | `Giao dịch <payment id> chưa có kết quả từ cổng thanh toán. Vui lòng không thanh toán lại, studio sẽ đối soát.` |
| 6 | `PAYMENT_PENDING` | An earlier attempt has not expired and has no result, but the booking was moved after it was started. | `Lịch chụp đã thay đổi khi giao dịch <payment id> chưa có kết quả. Chưa thể bắt đầu thanh toán mới, vui lòng liên hệ studio.` |
| 7 | `INVALID_STATE` | The sent `date` and `time` are not the booking's current ones. | `Lịch chụp đã đổi sang <HH:MM> ngày <DD/MM/YYYY>. Vui lòng xem lại lịch mới trước khi thanh toán.` |
| 8 | `INVALID_STATE` | A remainder before the shoot is done. | `Cần hoàn thành buổi chụp trước khi thanh toán phần còn lại.` |
| 9 | `INVALID_STATE` | A remainder without a saved choice of photos. | `Cần chọn ảnh trước khi thanh toán phần còn lại.` |
| 10 | `SCHEDULE_CLASH` | A deposit, and the agreed time is no longer free. | `Giờ đã chốt không còn trống, vui lòng liên hệ studio để chọn giờ khác.` |

#### Example: 401, no token

```http
POST /api/bookings/GS-1018/payments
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
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Khánh tries to pay Linh's deposit

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1018."}}
```

#### Example: 404, unknown booking

```http
POST /api/bookings/GS-9999/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

#### Example: 400, an unknown kind

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "full"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"kind": "Vui lòng chọn loại thanh toán: deposit hoặc remainder."}}}
```

#### Example: 400, an amount instead of a kind

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"amount": 1000}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"kind": "Vui lòng chọn loại thanh toán: deposit hoặc remainder."}}}
```

#### Example: 400, a date that does not exist and no time

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit", "date": "2026-02-30"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"date": "Ngày không hợp lệ (dạng YYYY-MM-DD).", "time": "Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30)."}}}
```

#### Example: 409, the screen shows another time than the booking has

GS-1018 is at 10:00 on 30/10/2026. A screen that was opened before a move can still show another time.

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit", "date": "2026-10-29", "time": "10:00"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Lịch chụp đã đổi sang 10:00 ngày 30/10/2026. Vui lòng xem lại lịch mới trước khi thanh toán."}}
```

#### Example: 409, the remainder before the deposit

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "remainder"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Cần thanh toán cọc 30% trước khi thanh toán phần còn lại."}}
```

#### Example: Linh starts the deposit of GS-1018 (G7)

The refusals above used up no number, so this is `pay-1018-1`. The address and the time are different on every run, so they are shown as `…`.

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit", "date": "2026-10-30", "time": "10:00"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "payment": {"id": "pay-1018-1", "bookingId": "GS-1018", "kind": "deposit", "amount": 207000, "status": "Chờ thanh toán", "outcome": "waiting", "needsReview": false, "canRetry": true, "expiresAt": "…", "message": null},
  "redirectUrl": "…"
}
```

#### Example: Linh presses the button again, with an amount of her own

The attempt is still open, so the same payment comes back. The sent amount, price and currency are ignored.

```http
POST /api/bookings/GS-1018/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit", "amount": 1000, "price": 1000, "currency": "USD"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1018-1", "bookingId": "GS-1018", "kind": "deposit", "amount": 207000, "status": "Chờ thanh toán", "outcome": "waiting", "needsReview": false, "canRetry": true, "expiresAt": "…", "message": null},
  "redirectUrl": "…"
}
```

#### Example: 409, the deposit of GS-1019 is paid already

```http
POST /api/bookings/GS-1019/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "deposit"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1019 đã thanh toán cọc."}}
```

#### Example: 409, the shoot of GS-1022 is not done

```http
POST /api/bookings/GS-1022/payments
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"kind": "remainder"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Cần hoàn thành buổi chụp trước khi thanh toán phần còn lại."}}
```

#### Example: 409, the shoot of GS-1019 is done, but no photo is chosen

```http
POST /api/bookings/GS-1019/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "remainder"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Cần chọn ảnh trước khi thanh toán phần còn lại."}}
```

#### Example: setup, Linh chooses one photo of GS-1019

This request belongs to `08-photos.md`. The answer lists all 31 previews of the seed; the first two are shown.

```http
PUT /api/bookings/GS-1019/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1019-P01"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1019",
  "limit": 30,
  "selectedCount": 1,
  "photos": [
    {"id": "GS-1019-P01", "fileName": "linh-01.png", "url": "/api/photos/GS-1019-P01/file", "selected": true},
    {"id": "GS-1019-P02", "fileName": "linh-02.png", "url": "/api/photos/GS-1019-P02/file", "selected": false},
    …
  ]
}
```

#### Example: Linh starts the remaining 70% of GS-1019 (G9)

`pay-1019-1` is the deposit in the seed, so this is `pay-1019-2`. The sent amount is ignored here too, when the attempt is new.

```http
POST /api/bookings/GS-1019/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "remainder", "amount": 1000}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "payment": {"id": "pay-1019-2", "bookingId": "GS-1019", "kind": "remainder", "amount": 1260000, "status": "Chờ thanh toán", "outcome": "waiting", "needsReview": false, "canRetry": true, "expiresAt": "…", "message": null},
  "redirectUrl": "…"
}
```

#### Example: Linh clears her choice again

This request belongs to `08-photos.md`. It puts the choice back as the seed has it. The open payment stays.

```http
PUT /api/bookings/GS-1019/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": []}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1019",
  "limit": 30,
  "selectedCount": 0,
  "photos": [
    {"id": "GS-1019-P01", "fileName": "linh-01.png", "url": "/api/photos/GS-1019-P01/file", "selected": false},
    {"id": "GS-1019-P02", "fileName": "linh-02.png", "url": "/api/photos/GS-1019-P02/file", "selected": false},
    …
  ]
}
```

#### Example: 409, without a choice the open payment is not given back

```http
POST /api/bookings/GS-1019/payments
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"kind": "remainder"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Cần chọn ảnh trước khi thanh toán phần còn lại."}}
```

### GET /api/payments/:id

Read one payment. Who may call: the payment's customer, and an Admin. This is the result screen, and the way to look at a payment again later. Reading changes nothing.

Path parameters: `id`, the payment id. No query parameters. Anything after `?` is ignored: a result in the address is never read here.

Success: `200 OK`.

| Field | Type | Meaning |
|---|---|---|
| `payment` | object | The payment as it is now. |
| `booking` | object | `id`, `status` and `paymentStatus` of its booking now. |

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No payment with this id, or another customer's payment. | `Không tìm thấy giao dịch <id>.` |

There is no 400 or 409 for this endpoint.

#### Example: Linh reads the payment she started

```http
GET /api/payments/pay-1018-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1018-1", "bookingId": "GS-1018", "kind": "deposit", "amount": 207000, "status": "Chờ thanh toán", "outcome": "waiting", "needsReview": false, "canRetry": true, "expiresAt": "…", "message": null},
  "booking": {"id": "GS-1018", "status": "Chờ cọc 30%", "paymentStatus": "Chưa thanh toán"}
}
```

#### Example: Thảo reads the same payment (G10)

```http
GET /api/payments/pay-1018-1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1018-1", "bookingId": "GS-1018", "kind": "deposit", "amount": 207000, "status": "Chờ thanh toán", "outcome": "waiting", "needsReview": false, "canRetry": true, "expiresAt": "…", "message": null},
  "booking": {"id": "GS-1018", "status": "Chờ cọc 30%", "paymentStatus": "Chưa thanh toán"}
}
```

#### Example: Thảo finds the payment through its booking (G10)

This request belongs to `05-bookings.md`. `payments` gives the Admin and the customer the id of every payment of the booking.

```http
GET /api/bookings/GS-1018
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1018",
  "status": "Chờ cọc 30%",
  "paymentStatus": "Chưa thanh toán",
  "customerId": "u-linh",
  "customerName": "Linh",
  "conversationId": null,
  "packageId": "pk-portrait-cv-basic",
  "packageName": "Gói Chân dung/CV Cơ bản",
  "shootType": "Chân dung/CV",
  "durationMinutes": 60,
  "editedPhotos": 10,
  "groupSize": null,
  "extras": [],
  "date": "2026-10-30",
  "milestones": [
    {"kind": "shoot", "from": "10:00", "to": "11:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
  ],
  "price": 690000,
  "deposit": 207000,
  "remainder": 483000,
  "note": "Ảnh thẻ và ảnh CV nền xanh nhạt.",
  "finalLink": null,
  "payments": [
    {"id": "pay-1018-1", "bookingId": "GS-1018", "kind": "deposit", "amount": 207000, "status": "Chờ thanh toán", "outcome": "waiting", "needsReview": false, "canRetry": true, "expiresAt": "…", "message": null}
  ]
}
```

#### Example: Linh reads the paid deposit of GS-1019

A made-up payment of the seed, so it has no `expiresAt`.

```http
GET /api/payments/pay-1019-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1019-1", "bookingId": "GS-1019", "kind": "deposit", "amount": 540000, "status": "Thành công", "outcome": "applied", "needsReview": false, "canRetry": false, "expiresAt": null, "message": "Thanh toán cọc thành công. Studio đã giữ lịch cho bạn."},
  "booking": {"id": "GS-1019", "status": "Đã đặt lịch", "paymentStatus": "Đã cọc 30%"}
}
```

#### Example: 401, no token

```http
GET /api/payments/pay-1018-1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot read payments

```http
GET /api/payments/pay-1018-1
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Khánh asks for Linh's payment

```http
GET /api/payments/pay-1018-1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy giao dịch pay-1018-1."}}
```

#### Example: 404, unknown payment

```http
GET /api/payments/pay-9999-1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy giao dịch pay-9999-1."}}
```

### POST /api/payments/:id/settle

Record what the studio found out about a payment that needs review. Who may call: an Admin.

Path parameters: `id`, the payment id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `action` | string | yes | `not_received`, `apply` or `refunded`. See "What the studio settles". |

An `amount`, a `status` or any other field is ignored and never stored.

Success: `200 OK` with `payment` and `booking`, the fields of `GET /api/payments/:id`, as they are after the request.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `action` is missing or another value. | `fields.action`: `Vui lòng chọn cách xử lý: not_received, apply hoặc refunded.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No payment with this id. | `Không tìm thấy giao dịch <id>.` |
| 409 | see the next table | The payment or its booking does not allow this action now. | see the next table |

The 409 answers, in the order they are checked. A refused request changes nothing.

| # | `code` | When | `message` |
|---|---|---|---|
| 1 | `INVALID_STATE` | The attempt has no result and `expiresAt` has not passed. | `Giao dịch <id> còn hạn thanh toán, chưa thể đối soát.` |
| 2 | `INVALID_STATE` | `needsReview` is `false`. | `Giao dịch <id> không cần đối soát.` |
| 3 | `INVALID_STATE` | `not_received`, and received money waits. | `Giao dịch <id> đã nhận tiền. Hãy áp dụng hoặc ghi nhận đã hoàn tiền.` |
| 4 | `INVALID_STATE` | `apply` or `refunded`, and no received money waits. | `Giao dịch <id> chưa có khoản tiền nào cần xử lý.` |
| 5 | `INVALID_STATE` | `apply`, and the booking is `Đã hủy` or `Hoàn thành`. | `Booking <id> đã hủy.` or `Booking <id> đã hoàn thành.` |
| 6 | `INVALID_STATE` | `apply`, and the installment is paid. | `Booking <id> đã thanh toán cọc.` or `Booking <id> đã thanh toán đủ.` |
| 7 | `INVALID_STATE` | `apply` of a remainder before the shoot is done or without a saved choice of photos. | `Cần hoàn thành buổi chụp trước khi thanh toán phần còn lại.` or `Cần chọn ảnh trước khi thanh toán phần còn lại.` |
| 8 | `SCHEDULE_CLASH` | `apply` of a deposit, and the booking's current time is not free. | `Giờ đã chốt không còn trống, hãy đổi giờ booking trước khi áp dụng khoản tiền.` |

A payment needs review only after 15 minutes without a result or after a signed result of the gateway, so the examples show this endpoint through its refusals. "Checks that need the gateway" lists the settlements that the server's own tests make.

#### Example: 401, no token

```http
POST /api/payments/pay-1018-1/settle
Content-Type: application/json

{"action": "not_received"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, Linh cannot settle her own payment

```http
POST /api/payments/pay-1018-1/settle
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"action": "not_received"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, unknown payment

```http
POST /api/payments/pay-9999-1/settle
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"action": "not_received"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy giao dịch pay-9999-1."}}
```

#### Example: 400, a status instead of an action

```http
POST /api/payments/pay-1018-1/settle
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Thành công"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"action": "Vui lòng chọn cách xử lý: not_received, apply hoặc refunded."}}}
```

#### Example: 409, Linh can still pay on the gateway's page

```http
POST /api/payments/pay-1018-1/settle
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"action": "not_received"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Giao dịch pay-1018-1 còn hạn thanh toán, chưa thể đối soát."}}
```

#### Example: 409, the paid deposit of GS-1019 needs no review

```http
POST /api/payments/pay-1019-1/settle
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"action": "refunded"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Giao dịch pay-1019-1 không cần đối soát."}}
```

### POST /api/payments/confirm

Send the gateway's signed result. Who may call: the customer who started the payment.

Path and query parameters: none. The payment is found through the signed reference, so the request does not name it.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `gatewayResult` | string | yes | The whole query the gateway put in the return address, without the leading `?`, exactly as it came: same order, same encoding. 1–4096 characters, printable ASCII without spaces. `name=value` pairs joined with `&`, every `%` followed by two hexadecimal digits, no empty name, and no name twice after decoding. |

The server never trims, sorts or repairs the text. A name that appears twice is refused instead of using one of the values. Any other field, such as `result`, `status` or `amount`, is ignored: there is no way to confirm a payment without the signed text.

Success: `200 OK`. The result was verified, and its effect is stored, now or earlier. An exact repetition gets 200 too, also when the booking is `Hoàn thành` or `Đã hủy`. This includes a failed payment, money that needs review and a stored possible-debit warning, so the front end shows `payment` and does not take 200 for a confirmed booking.

| Field | Type | Meaning |
|---|---|---|
| `payment` | object | The payment after the result. |
| `booking` | object | `id`, `status` and `paymentStatus` of the booking after the result. |

Errors. None of them changes anything:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `gatewayResult` is missing, of another type, too long or malformed. | `fields.gatewayResult`: `Thiếu kết quả từ cổng thanh toán.`, `Giá trị không đúng kiểu dữ liệu.`, `Kết quả từ cổng thanh toán quá dài.` or `Kết quả từ cổng thanh toán không đúng định dạng.` |
| 400 | `PAYMENT_NOT_VERIFIED` | The text is well formed, but its signature is missing or wrong, a field the check needs is missing, or the merchant, the amount or the currency does not fit. Missing or invalid result codes are also refused here unless the verified possible-debit rule applies. | `Không xác minh được kết quả thanh toán.`; `fields.gatewayResult`: `Kết quả không có chữ ký hợp lệ hoặc không khớp với giao dịch.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | The signature is valid, but the reference belongs to no payment or to another customer's payment. | `Không tìm thấy giao dịch này trong tài khoản của bạn.` |
| 409 | `INVALID_STATE` | A verified failure for a payment that is `Thành công`, unless it repeats a recorded result exactly. The status of the booking is never the reason. | `Giao dịch này đã kết thúc.` |
| 409 | `PAYMENT_PENDING` | A verified result with well-formed codes that is neither a success, a final failure nor a possible-debit signal. The payment keeps the state it has. | `Cổng thanh toán chưa trả kết quả cuối cùng cho giao dịch này. Vui lòng không thanh toán lại, studio sẽ đối soát.` |
| 500 | `SERVER_ERROR` | The gateway's settings are missing on the server, so no signature can be checked. | `Hệ thống đang gặp sự cố, vui lòng thử lại sau.` |

- **400 comes before 404 here.** The reference is inside the text, so it can be looked up only when the signature is proven. A wrong signature therefore always gives the same 400, whether or not the reference exists, and nobody learns about another customer's payment.
- One sentence covers every reason of `PAYMENT_NOT_VERIFIED`, so the answer does not say which part to change.
- A text without a signature, or with a signature that is not 128 hexadecimal digits, is refused before the gateway's settings are needed.

The examples below send made-up texts that cannot belong to a payment. They show that unsigned and malformed input is refused. They do not prove that a changed copy of a genuine result is refused: that needs a genuine result (see "Checks that need the gateway").

#### Example: 401, no token

```http
POST /api/payments/confirm
Content-Type: application/json

{"gatewayResult": "vnp_TxnRef=khong-co-that"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Admin cannot confirm a payment

```http
POST /api/payments/confirm
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"gatewayResult": "vnp_TxnRef=khong-co-that"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 400, the browser's own word is not a result

```http
POST /api/payments/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"result": "success", "paymentId": "pay-1018-1"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"gatewayResult": "Thiếu kết quả từ cổng thanh toán."}}}
```

#### Example: 400, an object instead of the text

```http
POST /api/payments/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"gatewayResult": {"vnp_ResponseCode": "00"}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"gatewayResult": "Giá trị không đúng kiểu dữ liệu."}}}
```

#### Example: 400, a broken encoding

```http
POST /api/payments/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"gatewayResult": "vnp_TxnRef=khong-co-that&vnp_ResponseCode=%ZZ"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"gatewayResult": "Kết quả từ cổng thanh toán không đúng định dạng."}}}
```

#### Example: 400, the same name twice

```http
POST /api/payments/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"gatewayResult": "vnp_TxnRef=khong-co-that&vnp_ResponseCode=01&vnp_ResponseCode=00"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"gatewayResult": "Kết quả từ cổng thanh toán không đúng định dạng."}}}
```

#### Example: 400, a success without a signature

```http
POST /api/payments/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"gatewayResult": "vnp_TxnRef=khong-co-that&vnp_Amount=20700000&vnp_ResponseCode=00&vnp_TransactionStatus=00"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "PAYMENT_NOT_VERIFIED", "message": "Không xác minh được kết quả thanh toán.", "fields": {"gatewayResult": "Kết quả không có chữ ký hợp lệ hoặc không khớp với giao dịch."}}}
```

#### Example: 400, a success with a word instead of a signature

```http
POST /api/payments/confirm
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"gatewayResult": "vnp_TxnRef=khong-co-that&vnp_Amount=20700000&vnp_ResponseCode=00&vnp_TransactionStatus=00&vnp_SecureHash=khong-phai-chu-ky"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "PAYMENT_NOT_VERIFIED", "message": "Không xác minh được kết quả thanh toán.", "fields": {"gatewayResult": "Kết quả không có chữ ký hợp lệ hoặc không khớp với giao dịch."}}}
```

#### Example: the refused results changed nothing

```http
GET /api/payments/pay-1018-1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "payment": {"id": "pay-1018-1", "bookingId": "GS-1018", "kind": "deposit", "amount": 207000, "status": "Chờ thanh toán", "outcome": "waiting", "needsReview": false, "canRetry": true, "expiresAt": "…", "message": null},
  "booking": {"id": "GS-1018", "status": "Chờ cọc 30%", "paymentStatus": "Chưa thanh toán"}
}
```

## Checks that need the gateway

An example cannot take a reference or a signature out of an earlier answer, so none of these is written as a request above. `BACKEND.md` says which of them have been run.

**In the sandbox**, by a person, for the deposit and for the remainder separately:

| Check | Expected |
|---|---|
| Pay GS-1024's deposit, then its remainder | `applied` each time; amounts 540000 and 1260000; the effects in "Every case" |
| Send the same returned text again | 200, and the same bookings, payments, receipts, jobs and reminders as before |
| Change the amount, change the signature, remove the signature in a returned text | 400 `PAYMENT_NOT_VERIFIED`, and nothing changes |
| Cancel on the gateway's page, and pay with a card that is refused | `failed`, and only the payment changes; `canRetry` is `true` and the customer can pay again, unless the booking was cancelled or a payment is under review |
| Sign in again on the way back; send the result as another customer, and as the Admin | the same customer's result is applied; the other customer gets 404; the Admin gets 403 |

**In the server's own tests**, over HTTP and without the network, with results that the test signs with a key made for that test. The server itself holds no signer for results and no way around the check:

| Group | Cases, each comparing the counts of payments, receipts, jobs, reminders and busy times before and after |
|---|---|
| Not genuine | changed, missing and wrongly keyed signature; changed amount; a validly signed wrong amount, reference or merchant; another customer; one code `00` and the other not; duplicate names |
| Repeated | the same result one after the other and at the same moment; a second transaction; a new failure after a success; a success after a failure, then the first failure again; a result that is not final for a payment that is open, applied, under review or failed; a repetition after a restart, after `Hoàn thành` and after a cancellation |
| Review holds | verified response 07, mixed success codes and an unusable success transaction number; warning before expiry and after a previous failure; a missing ordinary result code versus a verified debit signal with an incomplete code; a final-failure pair versus a transaction already bound to another attempt; reads after reload, concurrent starts, and another distinct receipt after the original review reason stops applying |
| Late or missing | no result until `expiresAt`, then a refused start; a success after `expiresAt`; a verified failure after `expiresAt`, then an allowed start |
| Retry | `canRetry` and `message` of an old failure after its replacement was paid, after a cancellation and while another payment is under review |
| Settled by the studio | an expired attempt closed as not received, then an allowed start; the same before expiry; money that arrives after that; reviewed money applied after a move to a free time, and refused while the time is taken; a reviewed remainder before and after its conditions hold; reviewed money given back, then an allowed start; late money of a cancelled booking; a closed warning; every other role; two settlements at once |
| Changed meanwhile | time taken; moved; moved and moved back; cancelled; cancelled, then a success, its repetition and a refused start; cancelled, then a failure; shoot put back; choice cleared; choice replaced by another photo, which is still applied |
| Competing | two starts at once; two bookings that want the same person or the same room; a result against a move, a cancellation and new opening hours |

Passing these offline tests does not replace the sandbox checks of both amounts.

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: changed the shared payment rules only: the remainder needs a finished shoot and a saved choice of photos, when it starts and when it is confirmed, because the studio collects it after both; cancelling a booking, starting again or time passing no longer turns an unknown payment into a failed one, and money that arrives too late is kept for review, so that nobody is charged twice or loses a receipt. Setup: the examples have not been changed and do not work alone yet. They need GS-1024 from `05-bookings.md` and the PA#3 test gateway, and those that start or complete the remainder of GS-1024 straight after the deposit do not follow the new rule. The gateway's own change of this file replaces them and gives it its own setup.
- 2026-12-22: replaced `POST /api/payments/:id/complete`, where the browser itself said `success` or `failed`, by `POST /api/payments/confirm`, which accepts only the gateway's signed result, because an unsigned word from the browser must never confirm a payment. A payment now also says its `outcome`, `needsReview`, `canRetry` and `expiresAt`, so that the customer and the Admin see an unknown or unusable payment after a reload; starting again gives the open attempt back with 200; `redirectUrl` is the gateway's own page; an attempt belongs to the schedule it was started for. Setup: a fresh seed. The file starts the deposit of GS-1018 itself, and chooses one photo of GS-1019 before it starts that remainder and clears the choice afterwards, so `pay-1018-1` and `pay-1019-2` stay `Chờ thanh toán`. The server needs the gateway's settings to start a payment. Only the gateway can produce a signed result, so the file shows `POST /api/payments/confirm` through its refusals; the successful, failed, cancelled and repeated results are listed in "Checks that need the gateway".
- 2026-12-22: made the rules for late, repeated and refused payments agree with each other, because some cases had two answers. A cancelled or finished booking refuses new payments but never the result of an earlier attempt; an exact repetition is recognised before a contradiction; a result that is not final never changes a payment; `canRetry` decides for old payments too, and a failed payment that cannot be repeated has its own message; settling a payment outside the app does not open the booking for a new one; the signed `redirectUrl` is the only place where the merchant reference leaves the server; another customer gets 404 and another role 403. No endpoint, field or example changed. Setup: as before, a fresh seed and the gateway's settings; only the gateway can produce a signed result, so these cases are listed in "Checks that need the gateway".
- 2026-12-22: said that `canRetry` speaks only about an installment that already has a payment, because the earlier sentence could hide the button for a first deposit, or for a first remainder after a paid deposit. The first payment of a kind follows the booking and the conditions of that installment. No endpoint, field, message or example changed. Setup: unchanged, a fresh seed and the gateway's settings; only the gateway can produce a signed result, so those cases stay in "Checks that need the gateway".
- 2026-12-23: clarified sandbox request defaults and result classification, retained a booking-wide hold for a verified possible debit to prevent a second charge, and clarified terminal bookings and additional receipts. Setup: unchanged, a fresh seed and the gateway settings. The existing examples still show refusal of unsigned or malformed results. Signed-result acceptance and the local return setup still need a sandbox check.
- 2026-12-29: `POST /api/bookings/:id/payments` takes the optional `date` and `time` that the customer's screen shows and refuses a schedule that has changed, because a customer whose page was open during a move could pay for a time they had never seen. A request without the two fields works as before. Added two refusals to the examples and the two fields to the first start. Setup: unchanged, a fresh seed and the gateway settings; no example needs a move.
- 2026-12-29: added `POST /api/payments/:id/settle` and the outcome `refunded`, because a customer who closed the gateway's page, or whose money arrived too late, could never pay again and nobody in the app could help. An Admin can close an expired attempt as not received, apply money that the gateway has confirmed after the slot was checked again, or record that it was given back. No Admin can turn a payment without a verified result into money received. Setup: unchanged, a fresh seed and the gateway settings. The new examples use `pay-1018-1`, which this file starts, and `pay-1019-1` of the seed; a payment that needs review takes 15 minutes or a signed result, so the file shows the refusals and the server's own tests make the settlements.
- 2026-12-30: removed the statement that no check with the gateway has been run, because it is out of date. No endpoint, field or example changed. Setup: unchanged.
