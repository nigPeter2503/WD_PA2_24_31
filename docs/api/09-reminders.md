# Reminders

Step G7: `Lịch chụp của tôi` lists the customer's reminders with when they go out, their channels and the e-mail status. The e-mails themselves are sent by a command, not by an endpoint (see "Sending the e-mails").

The examples only read. They run on a fresh seed and need no payment, no other file and no e-mail to have been sent.

## The reminder object

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `<booking id>-R<n>`, for example `GS-1022-R1`. |
| `bookingId` | string | The booking. |
| `sendAt` | string | When it goes out (a moment with `+07:00`). |
| `channels` | list of strings | `Email` and `Trong tài khoản` (shown in the account). |
| `emailStatus` | string | `Đã gửi` once the mail server has accepted the e-mail. `Chờ gửi` in every other case: it is not due yet, it is due and the command has not run, the mail server refused it, or the outcome is not known. |
| `text` | string | The reminder: booking id, each milestone with its time and person, the room, and the date. The e-mail carries the same text. |

## Endpoints

### GET /api/reminders

The signed-in customer's reminders. Who may call: a customer.

Path and query parameters: none.

Success: `200 OK` with the caller's reminders, earliest `sendAt` first. All of them, past moments included. A reminder that was stopped before it was sent, because its booking was cancelled, is not in the list. Nor is one that was not sent before its booking became `Hoàn thành`. `[]` when there is none.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 400, 404 or 409 for this endpoint. Reading the list sends nothing and changes nothing.

#### Example: Khánh's reminders, one sent and one waiting (G7)

At the story's time, 2026-10-23T17:00:00+07:00, the reminder of GS-1022 is due and not sent.

```http
GET /api/reminders
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {
    "id": "GS-1020-R1",
    "bookingId": "GS-1020",
    "sendAt": "2026-10-16T10:00:00+07:00",
    "channels": ["Email", "Trong tài khoản"],
    "emailStatus": "Đã gửi",
    "text": "Nhắc lịch GS-1020: chụp 10:00–11:00 với Hà tại Phòng A, ngày 17/10/2026."
  },
  {
    "id": "GS-1022-R1",
    "bookingId": "GS-1022",
    "sendAt": "2026-10-23T16:30:00+07:00",
    "channels": ["Email", "Trong tài khoản"],
    "emailStatus": "Chờ gửi",
    "text": "Nhắc lịch GS-1022: chụp 16:30–17:30 với Tuấn tại Phòng A, ngày 24/10/2026."
  }
]
```

#### Example: Linh sees only the reminder of GS-1019 (G7)

GS-1018 also belongs to Linh, but it waits for its deposit, so it has no reminder.

```http
GET /api/reminders
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

[
  {
    "id": "GS-1019-R1",
    "bookingId": "GS-1019",
    "sendAt": "2026-10-22T13:00:00+07:00",
    "channels": ["Email", "Trong tài khoản"],
    "emailStatus": "Đã gửi",
    "text": "Nhắc lịch GS-1019: makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B, ngày 23/10/2026."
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

#### Example: 401, a made-up token

```http
GET /api/reminders
Authorization: Bearer token-u-khanh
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

#### Example: 403, staff see their work through their jobs

```http
GET /api/reminders
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

## The life of a reminder

### When it is made

- A booking gets its one reminder when a deposit is successfully applied to it: the booking becomes `Đã đặt lịch`, and the jobs, the busy times and the reminder are saved together or not at all (`06-payments.md`). Nothing else makes a reminder: not a new booking, not a failed or unknown payment, not money that was received but could not be applied to the booking.
- `sendAt` is the start of the booking's earliest milestone (the make-up, when there is one) minus the hours in the setting `reminderHoursBefore` (`10-admin.md`), 24 in the seed.
- The reminder keeps the number of hours it was made with. A later change of the setting applies only to reminders made after it.
- `sendAt` may already be past when the reminder is made, for example when the deposit is paid less than 24 hours before. The reminder is then due at once.

### When the booking changes

| Booking change | Reminder not sent yet | Reminder already sent |
|---|---|---|
| Moved | Moves too: a new `sendAt`, with the same number of hours before the new earliest milestone, and a new `text`. The `id` stays. It may be due at once. | Stays as it is, with the `sendAt` and `text` that were sent. No second e-mail goes out. |
| Cancelled | Stopped. It is never sent and is no longer listed. | Stays in the list as `Đã gửi`. |
| Finished (`Hoàn thành`, by Nhận ảnh) | Never sent and no longer listed: the customer has the photos, so there is nothing left to be reminded of. | Stays in the list as `Đã gửi`. |

**To be confirmed by the project owner:** keeping a sent reminder as the record of what was sent, and sending no second e-mail after a later move, is the team's reading of "one reminder per booking". Its cost is that the customer gets no e-mail about the new time. The booking itself, in `Lịch chụp của tôi`, always shows the new time.

A sent reminder is never deleted and never goes back to `Chờ gửi`. A reminder whose outcome is not known (see "States inside the server") counts as possibly sent: a move neither changes it nor sends it again, and a cancellation takes it out of the list while the server keeps its record for the studio.

## Sending the e-mails

Reminders go out when someone runs this command in `server/`. There is no endpoint that sends, and no scheduler.

```text
npm run reminders
```

One run sends every reminder that is due and not sent, then ends. It leaves out the reminders of bookings that are `Đã hủy` or `Hoàn thành`. A reminder is due when its `sendAt` is not after `APP_NOW`, however long ago that was. Running it again sends nothing that was sent before, also after a restart, and also when two runs happen at once. The run prints how many reminders it sent, how many were refused and which bookings need a look by the studio. It prints no e-mail address, password or mail text.

The e-mail goes to the address of the booking's customer. It names the booking id, the date, and each milestone's time and place.

### States inside the server

The customer sees only `Chờ gửi` and `Đã gửi`. The server keeps finer states, which are never in an answer:

| Inside the server | Meaning | What a later run does | `emailStatus` |
|---|---|---|---|
| waiting | Not sent. | Takes it when it is due. | `Chờ gửi` |
| claimed | One run has reserved it for a short time and has not contacted the mail server for it. | Leaves it alone until the reservation has expired, then may take it: it is known not to have been sent. | `Chờ gửi` |
| sending | The run is about to hand it to the mail server, or is doing so. This is saved before the first contact. | Never takes it. When the run that sent it is gone, the reminder needs review. | `Chờ gửi` |
| sent | The mail server accepted it. | Nothing. | `Đã gửi` |
| refused | The mail server certainly did not take it: no connection, or a clear refusal. | Tries it again, once in each run. | `Chờ gửi` |
| needs review | The e-mail may have been handed over, but no answer came: a timeout, a lost connection or a crash in the middle. | Never sends it again by itself. Names its booking again in what it prints. | `Chờ gửi` |

- The reservation is measured on the real clock, because `APP_NOW` can stand still.
- **Checked again just before sending.** The run reads the booking again and goes on only when the booking is neither `Đã hủy` nor `Hoàn thành` and the reminder is still the version it reserved. A move or a cancellation makes every earlier reservation invalid.
- No connection to the mail server is made while a booking or a schedule is locked.

### What this cannot promise

- Between the last check and the mail server's answer the booking can still be moved or cancelled. That change succeeds at once, but an e-mail already on its way cannot be called back. If the mail server accepts it, the reminder is recorded as sent, with the text that went out. If the mail server refuses it, the change is applied to the reminder as if it had been waiting. If no answer comes, it needs review.
- SMTP gives no way to ask whether a message arrived after a lost answer. The server prefers a missing e-mail that the studio looks into over a second one to the customer. Until the studio has done so, the list shows `Chờ gửi` although the e-mail may have arrived.
- `Đã gửi` means that the mail server accepted the e-mail, not that the customer has read it.

## Checks outside the examples

The command is not an HTTP request, so the examples cannot show it. Each row below is a check of its own: seed again, start the server with `APP_NOW` `2026-10-23T17:00:00+07:00`, use a mail catcher (Mailpit) and never a real mail server, and count the new e-mails in it. `BACKEND.md` says which of them have been run.

| Check | Steps | Expected new e-mails | Expected in `GET /api/reminders` |
|---|---|---|---|
| Due, and a second run | Run the command twice. | One after the first run, to Khánh's address, with GS-1022, 24/10/2026, 16:30–17:30 and Phòng A. None after the second. | Khánh: `GS-1022-R1` becomes `Đã gửi`. Linh's list does not change. |
| Cancelled before sending | Thảo cancels GS-1022, then run the command. | None. | Khánh: only `GS-1020-R1`. |
| Moved before sending | Thảo moves GS-1022 to 24/10/2026 18:00, then run the command. | None: it is due at 18:00 on 23/10/2026. | `GS-1022-R1` has `sendAt` `2026-10-23T18:00:00+07:00`, the new times in `text`, `Chờ gửi`. |
| Moved after sending | Run the command, move GS-1022 to 18:00, run it again. | One in all. | `GS-1022-R1` keeps `sendAt` 16:30 and its old `text`, `Đã gửi`. |
| Changed setting | The Superadmin sets 48 hours, then Thảo moves GS-1022 to 18:00. | None. | `GS-1022-R1` has `sendAt` `2026-10-23T18:00:00+07:00`: still 24 hours. A reminder made after the change, by a deposit applied in a server test, uses 48. |
| Restart | Run the command, restart the server without a new seed, run it again. | One in all. | `GS-1022-R1` is still `Đã gửi`. |
| Two runs at once | Start the command twice at the same moment. | One in all. | `GS-1022-R1` is `Đã gửi`. |
| Stopped before contact | A run ends after its reservation and before any contact. Run again before and after the reservation expires. | None before, one after. | `Đã gửi` at the end. |
| Refused | The mail server is unreachable, then reachable again. | None, then one. | `Chờ gửi`, then `Đã gửi`. |
| Outcome not known | A test mail server takes the message and closes without an answer. Run again with the mail catcher. | None in the second run. | `Chờ gửi`; the run names GS-1022 for review. |

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: the examples read Khánh's and Linh's reminders from the seed instead of the one a paid GS-1024 would have, so that the file can be checked alone. Wrote down how a reminder is made, moved, stopped and sent, because PA#4 sends real e-mails: one per booking, by the command `npm run reminders`, never twice, and set aside for the studio when nobody can tell whether it arrived. A cancelled booking stops only a reminder that was not sent; a sent one stays in the list. Setup: none; the file runs on a fresh seed, changes nothing, and needs no deposit and no run of the command.
- 2026-12-29: said that a booking which became `Hoàn thành` before its reminder went out gets no reminder, because a run after a long pause told a customer who already had the photos to come to the shoot. No endpoint, field or example changed. Setup: as before; the case needs a due reminder of GS-1020 and is a check in the server's own tests.
- 2026-12-30: removed the statements that the command is not built and that no check has been run, because both are out of date. No endpoint, field or example changed. Setup: unchanged.
