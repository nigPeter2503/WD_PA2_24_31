# Resources and the clash check

Step G5: the Admin sees each person's and each room's day, checks a time for the people and the room, reads why it clashes and which time is free, then proposes a time in the chat (`03-conversations.md`). The same rules decide the 409 answers of a proposal (`03-conversations.md`), a change of time (`PATCH /api/bookings/:id`) and a deposit (`06-payments.md`).

## Rules

### From a time to milestones

A schedule is asked for with a date, a time, a package, the people and the room. The time is the start of the shoot.

| Milestone | `kind` | From | To | Who | Where (`place`, `roomId`) |
|---|---|---|---|---|---|
| Make-up, only when a make-up artist is given | `makeup` | time − 60 minutes | time | the make-up artist | `Khu makeup`, `roomId` `null` (not a bookable room) |
| Shoot | `shoot` | time | time + the package's `durationMinutes` | the photographer | the room's name, its `roomId` |

Linh's request for 09:00 with Gói Tốt nghiệp Premium gives make-up 08:00–09:00 with Mai and the shoot 09:00–11:00 with Tuấn in Phòng B.

A day has no times before 00:00 or after 24:00. When a milestone would start on the day before or end on the day after, `from` and `to` show the clock time there: a shoot at 00:00 has its make-up at 23:00–00:00, and a 120-minute shoot at 23:00 ends at 01:00. Such a milestone is always outside the opening hours, so it always clashes and is never stored. No answer shows a time such as `-01:00`, `24:00` or `25:00`.

### Busy times

- A staff member is busy during each of their jobs (`07-jobs.md`); a room is busy during each job held in it.
- Jobs exist for bookings in `Đã đặt lịch` or `Hoàn thành`, and for the seed jobs that have no booking. A booking in `Chờ cọc 30%` or `Đã hủy` holds nothing: the slot is held only when the deposit succeeds. Moving or cancelling a booking frees its old time at once.
- When the time of an existing booking is checked again (a change of time, a deposit), that booking's own jobs do not count.
- Every day has the break `Nghỉ trưa` 12:00–13:00, and only the opening hours from the settings (08:00–20:00 in the seed) can be used.

### Clash and reasons

Two periods overlap when one starts before the other ends; touching ends (14:00 and 14:00) do not overlap. A milestone clashes when it overlaps a busy time of its person or its room, overlaps the break, or is not fully inside the opening hours. List reasons in milestone order. Within each milestone, follow the order of the cause table below. Each reason is a full Vietnamese sentence. When a 409 message includes `<reasons>`, join the sentences with one space.

| Cause | Reason sentence |
|---|---|
| Person busy | `<name> bận <from>–<to>, trùng giờ <makeup or chụp> <milestone from>–<milestone to>.` Busy periods that touch are joined, so Mai's three morning jobs read `Mai bận 08:00–12:00`. |
| Room busy | `<room name> bận <from>–<to>, trùng giờ chụp <milestone from>–<milestone to>.` |
| Break | `<Makeup or Chụp> <from>–<to> trùng giờ nghỉ trưa 12:00–13:00.` |
| Opening hours | `<Makeup or Chụp> <from>–<to> nằm ngoài giờ mở cửa <open>–<close>.` |

### Suggestions

When the time clashes, the answer suggests the first three start times of the same day (whole hours, from the opening time on) at which every milestone is free, with the same people, room and package. Each suggestion has the start `time` and a sentence: `Makeup <from>–<to> với <name>, chụp <from>–<to> với <name> tại <room>.`, or `Chụp <from>–<to> với <name> tại <room>.` without make-up. For Linh's 09:00 the free starts are 14:00 and 18:00.

## Endpoints

### GET /api/resources

Who may call: an Admin.

Path parameters: none. Query parameters:

| Parameter | Required | Limits |
|---|---|---|
| `date` | yes | `YYYY-MM-DD`, a real calendar date, given once. The day to show. |

Success: `200 OK`.

| Field | Type | Meaning |
|---|---|---|
| `date` | string | The day asked for. |
| `openTime`, `closeTime` | string | Opening hours from the settings. |
| `breaks` | list | `from`, `to`, `label`: the daily break. |
| `staff` | list | Staff who can be booked, in this order: Mai, Tuấn, Hà. Each: `id`, `name`, `skill` (`makeup` or `photographer`), `busy`. |
| `rooms` | list | `room-a`, `room-b`. Each: `id`, `name`, `busy`. |
| `staff[].busy`, `rooms[].busy` | list | Each person and each room has its own list of that day's busy times, earliest first: `from`, `to`, `label` (the job's title), `bookingId` (`null` for seed jobs without a booking). |

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `date` missing or not a real date. | `fields.date`: `Ngày không hợp lệ (dạng YYYY-MM-DD).` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

There is no 404 or 409 for this endpoint.

#### Example: Thảo opens the resource calendar for 24/10/2026 (G5)

```http
GET /api/resources?date=2026-10-24
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "date": "2026-10-24",
  "openTime": "08:00",
  "closeTime": "20:00",
  "breaks": [{"from": "12:00", "to": "13:00", "label": "Nghỉ trưa"}],
  "staff": [
    {"id": "u-mai", "name": "Mai", "skill": "makeup", "busy": [
      {"from": "08:00", "to": "09:00", "label": "Lớp 12A3 · Kỷ yếu lớp", "bookingId": null},
      {"from": "09:00", "to": "10:00", "label": "Bảo 12A", "bookingId": null},
      {"from": "10:00", "to": "12:00", "label": "Tốt nghiệp", "bookingId": null}
    ]},
    {"id": "u-tuan", "name": "Tuấn", "skill": "photographer", "busy": [
      {"from": "16:30", "to": "17:30", "label": "Chân dung/CV · Khánh", "bookingId": "GS-1022"}
    ]},
    {"id": "u-ha", "name": "Hà", "skill": "photographer", "busy": [
      {"from": "09:00", "to": "11:30", "label": "Gia đình · Ngọc", "bookingId": null},
      {"from": "14:00", "to": "16:00", "label": "Cặp đôi · Minh và An", "bookingId": null}
    ]}
  ],
  "rooms": [
    {"id": "room-a", "name": "Phòng A", "busy": [
      {"from": "09:00", "to": "11:30", "label": "Gia đình · Ngọc", "bookingId": null},
      {"from": "14:00", "to": "16:00", "label": "Cặp đôi · Minh và An", "bookingId": null},
      {"from": "16:30", "to": "17:30", "label": "Chân dung/CV · Khánh", "bookingId": "GS-1022"}
    ]},
    {"id": "room-b", "name": "Phòng B", "busy": []}
  ]
}
```

#### Example: 400, the date written the Vietnamese way

```http
GET /api/resources?date=24-10-2026
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"date": "Ngày không hợp lệ (dạng YYYY-MM-DD)."}}}
```

#### Example: 401, no token

```http
GET /api/resources?date=2026-10-24
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, a customer cannot see the studio's calendar

```http
GET /api/resources?date=2026-10-24
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

### POST /api/schedule/check

Who may call: an Admin. The check changes nothing.

Path and query parameters: none.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `date` | string | yes | `YYYY-MM-DD`, a real calendar date. |
| `time` | string | yes | `HH:MM`, minutes `00` or `30`. The start of the shoot. |
| `packageId` | string | yes | A package of the catalogue. |
| `makeupArtistId` | string or null | yes when the package includes make-up; otherwise optional | A staff member with skill `makeup`. |
| `photographerId` | string | yes | A staff member with skill `photographer`. |
| `roomId` | string | yes | `room-a` or `room-b`. |

Success: `200 OK`, whether or not the time clashes.

| Field | Type | Meaning |
|---|---|---|
| `date`, `time` | string | What was checked. |
| `clash` | boolean | `true` when at least one milestone clashes. |
| `milestones` | list | The milestones for this time (same fields as in a proposal). |
| `reasons` | list of strings | Why it clashes, in words; `[]` when it does not. |
| `suggestions` | list | Up to three free start times: `time` and `text`; `[]` when the time is free. |

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | A field breaks a limit. | `fields.date`: `Ngày không hợp lệ (dạng YYYY-MM-DD).`; `fields.time`: `Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).`; `fields.packageId`: `Vui lòng chọn gói chụp.` or `Gói chụp không có trong danh mục.`; `fields.makeupArtistId`: `Gói này có makeup, vui lòng chọn chuyên viên makeup.` or `Người này không phải chuyên viên makeup.`; `fields.photographerId`: `Vui lòng chọn nhiếp ảnh gia.` or `Người này không phải nhiếp ảnh gia.`; `fields.roomId`: `Vui lòng chọn phòng chụp.` or `Phòng chụp không tồn tại.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |

When `packageId` is itself invalid, whether make-up is needed is not known, so a missing `makeupArtistId` is not reported.

There is no 404 or 409: a clash is a normal answer of the check.

#### Example: Linh's 09:00 clashes because Mai is busy 08:00–12:00 (G5)

```http
POST /api/schedule/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "09:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "date": "2026-10-24",
  "time": "09:00",
  "clash": true,
  "milestones": [
    {"kind": "makeup", "from": "08:00", "to": "09:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
    {"kind": "shoot", "from": "09:00", "to": "11:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
  ],
  "reasons": ["Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00."],
  "suggestions": [
    {"time": "14:00", "text": "Makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B."},
    {"time": "18:00", "text": "Makeup 17:00–18:00 với Mai, chụp 18:00–20:00 với Tuấn tại Phòng B."}
  ]
}
```

#### Example: 14:00 is free (G5)

```http
POST /api/schedule/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "14:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "date": "2026-10-24",
  "time": "14:00",
  "clash": false,
  "milestones": [
    {"kind": "makeup", "from": "13:00", "to": "14:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
    {"kind": "shoot", "from": "14:00", "to": "16:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
  ],
  "reasons": [],
  "suggestions": []
}
```

#### Example: Tuấn and Phòng A are both busy with a booking that is Đã đặt lịch

GS-1022 has its deposit, so it holds Tuấn and Phòng A 16:30–17:30.

```http
POST /api/schedule/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "17:00", "packageId": "pk-portrait-cv-basic", "photographerId": "u-tuan", "roomId": "room-a"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "date": "2026-10-24",
  "time": "17:00",
  "clash": true,
  "milestones": [
    {"kind": "shoot", "from": "17:00", "to": "18:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-a", "place": "Phòng A"}
  ],
  "reasons": [
    "Tuấn bận 16:30–17:30, trùng giờ chụp 17:00–18:00.",
    "Phòng A bận 16:30–17:30, trùng giờ chụp 17:00–18:00."
  ],
  "suggestions": [
    {"time": "08:00", "text": "Chụp 08:00–09:00 với Tuấn tại Phòng A."},
    {"time": "13:00", "text": "Chụp 13:00–14:00 với Tuấn tại Phòng A."},
    {"time": "18:00", "text": "Chụp 18:00–19:00 với Tuấn tại Phòng A."}
  ]
}
```

#### Example: a booking in Chờ cọc 30% makes nobody busy

GS-1023 is planned for this time with Hà in Phòng A, but its deposit is not paid.

```http
POST /api/schedule/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-31", "time": "08:00", "packageId": "pk-graduation-group", "photographerId": "u-ha", "roomId": "room-a"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "date": "2026-10-31",
  "time": "08:00",
  "clash": false,
  "milestones": [
    {"kind": "shoot", "from": "08:00", "to": "11:00", "staffId": "u-ha", "staffName": "Hà", "roomId": "room-a", "place": "Phòng A"}
  ],
  "reasons": [],
  "suggestions": []
}
```

#### Example: a shoot at midnight is outside the opening hours

```http
POST /api/schedule/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "00:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "date": "2026-10-24",
  "time": "00:00",
  "clash": true,
  "milestones": [
    {"kind": "makeup", "from": "23:00", "to": "00:00", "staffId": "u-mai", "staffName": "Mai", "roomId": null, "place": "Khu makeup"},
    {"kind": "shoot", "from": "00:00", "to": "02:00", "staffId": "u-tuan", "staffName": "Tuấn", "roomId": "room-b", "place": "Phòng B"}
  ],
  "reasons": [
    "Makeup 23:00–00:00 nằm ngoài giờ mở cửa 08:00–20:00.",
    "Chụp 00:00–02:00 nằm ngoài giờ mở cửa 08:00–20:00."
  ],
  "suggestions": [
    {"time": "14:00", "text": "Makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B."},
    {"time": "18:00", "text": "Makeup 17:00–18:00 với Mai, chụp 18:00–20:00 với Tuấn tại Phòng B."}
  ]
}
```

#### Example: 400, a time not on the half hour and no make-up artist

```http
POST /api/schedule/check
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"date": "2026-10-24", "time": "9h", "packageId": "pk-graduation-premium", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"time": "Giờ không hợp lệ (dạng HH:MM, phút là 00 hoặc 30).", "makeupArtistId": "Gói này có makeup, vui lòng chọn chuyên viên makeup."}}}
```

#### Example: 401, no token

```http
POST /api/schedule/check
Content-Type: application/json

{"date": "2026-10-24", "time": "14:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, a customer cannot run the clash check

```http
POST /api/schedule/check
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"date": "2026-10-24", "time": "09:00", "packageId": "pk-graduation-premium", "makeupArtistId": "u-mai", "photographerId": "u-tuan", "roomId": "room-b"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-02: clarified where busy lists appear, so the resource calendar reads each person's and room's own list (no behaviour change; the mock already worked this way).
- 2026-12-22: said how times around midnight are shown, because the first version allowed answers such as `-00:30`; added the examples of a booked person and room, a booking that waits for its deposit, and midnight, to show what blocks a time and what does not. Setup: none; the file runs on a fresh seed.
