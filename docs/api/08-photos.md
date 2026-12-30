# Photos

Steps G8 (staff add preview photos to a booking) and G9 (the customer opens the previews and chooses photos up to the package limit). The final link and Nhận ảnh, the last part of G9 and G10, are in `05-bookings.md`, which shows them on GS-1020 with its own setup.

The examples run in order on a fresh seed. They use Khánh's booking GS-1022, which has no photo yet: Tuấn (`tuan`) works on it, Hà (`staff3`) does not, and Linh (`linh`) is another customer. Linh's GS-1019 has 31 previews in the seed and shows the limit of 30.

## Who may see and change photos

A preview is private. The server checks the caller's token on every request, also on every request for one picture.

| Caller | Read the gallery and open a picture | Add previews | Choose photos |
|---|---|---|---|
| No token, or a refused token | 401 | 401 | 401 |
| The booking's customer | yes | 403 | yes |
| Another customer | 404 | 403 | 404 |
| A staff member with a job in the booking | yes | yes | 403 |
| A staff member without a job in it | 404 | 404 | 403 |
| Admin | yes | 403 | 403 |
| Superadmin | 403 | 403 | 403 |

A 404 for a record the caller may not see has the same status, `code` and sentence as a 404 for an id that does not exist, so nobody learns which bookings or photos exist. Cancelling a booking removes its jobs, so its staff get 404 from then on. Its customer and the Admin can still read the gallery.

## The gallery object

`GET /api/bookings/:id/photos`, `POST /api/bookings/:id/photos` and `PUT /api/bookings/:id/selection` answer with the booking's whole gallery. `GET /api/photos/:id/file` answers with the bytes of one picture.

| Field | Type | Meaning |
|---|---|---|
| `bookingId` | string | The booking. |
| `limit` | integer | How many photos the customer may choose: the package's `editedPhotos` (10 for GS-1022, 30 for GS-1019 and GS-1024). It does not limit how many previews staff add. |
| `selectedCount` | integer | How many are chosen now. |
| `photos` | list | In upload order, and inside one upload in the order the files were sent. `[]` before the first upload. A choice never changes the order. |
| `photos[].id` | string | `<booking id>-P<nn>`, at least two digits, in upload order, for example `GS-1022-P01`. |
| `photos[].fileName` | string | The name to show: the uploaded file's name made safe (see "File names" below). It is a label and never a path. |
| `photos[].url` | string | Where the picture is read: always the relative path `/api/photos/<photo id>/file`. It holds no token and no folder of the server. |
| `photos[].selected` | boolean | Whether the customer chose it. |

There is no public folder of uploads and no other address for a picture. The path in `url` needs the same `Authorization` header as every other request, so an `<img>` whose `src` is this path gets 401. The front end has to fetch the bytes with the header, show them through a blob URL (`URL.createObjectURL`), and release that URL (`URL.revokeObjectURL`) when the picture changes or leaves the screen. `client/src/components/PrivatePreview.jsx` does this.

## Endpoints

### GET /api/bookings/:id/photos

Who may call: the booking's customer, a staff member with a job in the booking, and an Admin.

Path parameters: `id`, the booking id. No query parameters.

Success: `200 OK` with the gallery.

Errors:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, another customer's booking, or a booking the staff member has no job in. | `Không tìm thấy booking <id>.` |

There is no 400 or 409 for this endpoint.

#### Example: Khánh's gallery before any preview (G9)

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookingId": "GS-1022", "limit": 10, "selectedCount": 0, "photos": []}
```

#### Example: Tuấn works on GS-1022 and sees the same empty gallery (G8)

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookingId": "GS-1022", "limit": 10, "selectedCount": 0, "photos": []}
```

#### Example: the Admin sees it too

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookingId": "GS-1022", "limit": 10, "selectedCount": 0, "photos": []}
```

#### Example: 401, no token

```http
GET /api/bookings/GS-1022/photos
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 401, a made-up token

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer token-u-khanh
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Superadmin has no gallery screen

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Linh asks for Khánh's gallery

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1022."}}
```

#### Example: 404, Linh asks for a booking that does not exist

The answer differs from the one before only in the id Linh sent.

```http
GET /api/bookings/GS-9999/photos
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

#### Example: Linh may read her own gallery

GS-1019 has 31 previews in the seed and none is chosen.

```http
GET /api/bookings/GS-1019/photos
Authorization: Bearer {{token:linh}}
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
    {"id": "GS-1019-P03", "fileName": "linh-03.png", "url": "/api/photos/GS-1019-P03/file", "selected": false},
    {"id": "GS-1019-P04", "fileName": "linh-04.png", "url": "/api/photos/GS-1019-P04/file", "selected": false},
    {"id": "GS-1019-P05", "fileName": "linh-05.png", "url": "/api/photos/GS-1019-P05/file", "selected": false},
    {"id": "GS-1019-P06", "fileName": "linh-06.png", "url": "/api/photos/GS-1019-P06/file", "selected": false},
    {"id": "GS-1019-P07", "fileName": "linh-07.png", "url": "/api/photos/GS-1019-P07/file", "selected": false},
    {"id": "GS-1019-P08", "fileName": "linh-08.png", "url": "/api/photos/GS-1019-P08/file", "selected": false},
    {"id": "GS-1019-P09", "fileName": "linh-09.png", "url": "/api/photos/GS-1019-P09/file", "selected": false},
    {"id": "GS-1019-P10", "fileName": "linh-10.png", "url": "/api/photos/GS-1019-P10/file", "selected": false},
    {"id": "GS-1019-P11", "fileName": "linh-11.png", "url": "/api/photos/GS-1019-P11/file", "selected": false},
    {"id": "GS-1019-P12", "fileName": "linh-12.png", "url": "/api/photos/GS-1019-P12/file", "selected": false},
    {"id": "GS-1019-P13", "fileName": "linh-13.png", "url": "/api/photos/GS-1019-P13/file", "selected": false},
    {"id": "GS-1019-P14", "fileName": "linh-14.png", "url": "/api/photos/GS-1019-P14/file", "selected": false},
    {"id": "GS-1019-P15", "fileName": "linh-15.png", "url": "/api/photos/GS-1019-P15/file", "selected": false},
    {"id": "GS-1019-P16", "fileName": "linh-16.png", "url": "/api/photos/GS-1019-P16/file", "selected": false},
    {"id": "GS-1019-P17", "fileName": "linh-17.png", "url": "/api/photos/GS-1019-P17/file", "selected": false},
    {"id": "GS-1019-P18", "fileName": "linh-18.png", "url": "/api/photos/GS-1019-P18/file", "selected": false},
    {"id": "GS-1019-P19", "fileName": "linh-19.png", "url": "/api/photos/GS-1019-P19/file", "selected": false},
    {"id": "GS-1019-P20", "fileName": "linh-20.png", "url": "/api/photos/GS-1019-P20/file", "selected": false},
    {"id": "GS-1019-P21", "fileName": "linh-21.png", "url": "/api/photos/GS-1019-P21/file", "selected": false},
    {"id": "GS-1019-P22", "fileName": "linh-22.png", "url": "/api/photos/GS-1019-P22/file", "selected": false},
    {"id": "GS-1019-P23", "fileName": "linh-23.png", "url": "/api/photos/GS-1019-P23/file", "selected": false},
    {"id": "GS-1019-P24", "fileName": "linh-24.png", "url": "/api/photos/GS-1019-P24/file", "selected": false},
    {"id": "GS-1019-P25", "fileName": "linh-25.png", "url": "/api/photos/GS-1019-P25/file", "selected": false},
    {"id": "GS-1019-P26", "fileName": "linh-26.png", "url": "/api/photos/GS-1019-P26/file", "selected": false},
    {"id": "GS-1019-P27", "fileName": "linh-27.png", "url": "/api/photos/GS-1019-P27/file", "selected": false},
    {"id": "GS-1019-P28", "fileName": "linh-28.png", "url": "/api/photos/GS-1019-P28/file", "selected": false},
    {"id": "GS-1019-P29", "fileName": "linh-29.png", "url": "/api/photos/GS-1019-P29/file", "selected": false},
    {"id": "GS-1019-P30", "fileName": "linh-30.png", "url": "/api/photos/GS-1019-P30/file", "selected": false},
    {"id": "GS-1019-P31", "fileName": "linh-31.png", "url": "/api/photos/GS-1019-P31/file", "selected": false}
  ]
}
```

#### Example: 404, Hà has no job in GS-1022

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1022."}}
```

#### Example: 404, Hà asks for a booking that does not exist

```http
GET /api/bookings/GS-9999/photos
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

#### Example: Hà may read the gallery of GS-1020, where Hà did the shoot

```http
GET /api/bookings/GS-1020/photos
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1020",
  "limit": 10,
  "selectedCount": 3,
  "photos": [
    {"id": "GS-1020-P01", "fileName": "khanh-01.png", "url": "/api/photos/GS-1020-P01/file", "selected": true},
    {"id": "GS-1020-P02", "fileName": "khanh-02.png", "url": "/api/photos/GS-1020-P02/file", "selected": true},
    {"id": "GS-1020-P03", "fileName": "khanh-03.png", "url": "/api/photos/GS-1020-P03/file", "selected": true},
    {"id": "GS-1020-P04", "fileName": "khanh-04.png", "url": "/api/photos/GS-1020-P04/file", "selected": false}
  ]
}
```

### POST /api/bookings/:id/photos

Add preview photos. Who may call: a staff member with a job in the booking.

Path parameters: `id`, the booking id. No query parameters.

Body: `multipart/form-data`, not JSON.

| Field | Type | Required | Limits, in the order they are checked |
|---|---|---|---|
| `photos` | file, repeated | yes | 1–10 files in one request. Each one is a PNG or a JPEG: its declared type is `image/png` or `image/jpeg`, and its first bytes are the signature of that same type (`89 50 4E 47 0D 0A 1A 0A` for PNG, `FF D8 FF` for JPEG). Each one is at most 5 MB, which here means 5 242 880 bytes; a file of exactly 5 242 880 bytes is accepted. |

- A text value under `photos` is not a file. A part with another name is ignored and never stored. A body without a readable `photos` file, also one that is not `multipart/form-data`, gets the message for no file.
- `fields.photos` gives one message: the first broken limit in the order of the table. A server that stops reading at the size or count limit may answer with that limit without looking at the rest.
- The signature decides what a file is. Its name and its extension never do. The server does not decode the picture.
- **All or nothing.** One bad file refuses the whole request. A refused request leaves no file, no temporary file and no photo record behind, and uses up no id. The same holds when saving fails halfway: the caller gets an error and the gallery is as it was.
- **Storage.** The server makes up the name it stores a file under, inside its private upload folder. Nothing the client sends becomes part of a path.
- **File names.** `fileName` is the last part of the sent name, after the last `/` or `\`, read as UTF-8, without control characters and without spaces at the ends, cut after 255 characters. When nothing is left, or only `.` or `..`, it is `anh-xem-truoc.png` or `anh-xem-truoc.jpg`, by the type. Two photos may have the same `fileName`; their ids differ.
- **Order of checks.** The token, the role and the booking (401, 403, 404) are checked before the server keeps anything from the body, then the files (400), then the booking's status (409).
- **At the same time as other changes.** Reading the files takes time, so the job and the booking's status are checked again at the moment the photos are saved, one after the other with every other change of that booking. If the booking was cancelled meanwhile, its jobs are gone and the answer is 404. If the customer pressed Nhận ảnh meanwhile, it is 409. Nothing is kept in either case. Two uploads at once both succeed, with ids that do not overlap.

The booking must be `Đã đặt lịch`. New photos come after the ones already there and are not chosen.

Success: `201 Created` with the gallery.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | No file, too many files, a file of another type, or a file too big. | `fields.photos`: `Vui lòng chọn ít nhất một ảnh.`, `Mỗi lần tải tối đa 10 ảnh.`, `Chỉ nhận ảnh PNG hoặc JPEG.` or `Mỗi ảnh tối đa 5 MB.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Customer, Admin or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or the staff member has no job in it. A booking that waits for its deposit or is cancelled has no jobs, so its staff get this answer too. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is not `Đã đặt lịch`. | `Chỉ thêm ảnh xem trước khi booking ở trạng thái Đã đặt lịch.` |

The files the examples send are in `docs/api/fixtures/`. The paths are relative to the root of the repository. `disguised.jpg` is plain HTML text with a picture's name. The one file that is not in the repository is `big.png`: the checker makes it, one byte over the limit.

| File | What it is | Bytes | SHA-256 |
|---|---|---|---|
| `valid.jpg` | JPEG, 320 × 240 | 4132 | `501d1fef04ae89c8beef721ae4fc55948a8304ec11242a6efa606f9e8cca24b5` |
| `valid.png` | PNG, 240 × 320 | 1708 | `686435778abbd8c6980c2b360d05d4c69bc5081b9bd76f6e552df671a491aaf1` |
| `disguised.jpg` | HTML text, no picture | 240 | `6cec20fca81afec7fb09520ae4f63648967bc6688bad799bd88ffdc5c0853723` |

#### Example: 401, no token

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg"
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the booking's customer cannot add previews

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:customer2}}" \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 403, the Admin does not add previews

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:thao}}" \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg"
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Hà has no job in GS-1022

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:staff3}}" \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg"
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1022."}}
```

#### Example: 404, a booking that does not exist

```sh
curl -X POST http://localhost:3001/api/bookings/GS-9999/photos \
  -H "Authorization: Bearer {{token:staff3}}" \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg"
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

#### Example: 400, a form without a photo

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "note=Quên chọn ảnh"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Vui lòng chọn ít nhất một ảnh."}}}
```

#### Example: 400, eleven photos in one request

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Mỗi lần tải tối đa 10 ảnh."}}}
```

#### Example: 400, a declared type that is not a picture

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/valid.png;type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Chỉ nhận ảnh PNG hoặc JPEG."}}}
```

#### Example: 400, PNG bytes declared as JPEG

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Chỉ nhận ảnh PNG hoặc JPEG."}}}
```

#### Example: 400, an HTML file named and declared as JPEG

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/disguised.jpg;type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Chỉ nhận ảnh PNG hoặc JPEG."}}}
```

#### Example: 400, a photo one byte over the limit

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@{{file:big.png:5242881B}};type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Mỗi ảnh tối đa 5 MB."}}}
```

#### Example: 409, GS-1021 is already finished

Tuấn has a job in GS-1021, so the booking is found, but it is `Hoàn thành`.

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1021/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Chỉ thêm ảnh xem trước khi booking ở trạng thái Đã đặt lịch."}}
```

#### Example: the refused uploads left nothing behind

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"bookingId": "GS-1022", "limit": 10, "selectedCount": 0, "photos": []}
```

#### Example: Tuấn adds two previews to GS-1022 (G8)

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg" \
  -F "photos=@docs/api/fixtures/valid.png;type=image/png"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "bookingId": "GS-1022",
  "limit": 10,
  "selectedCount": 0,
  "photos": [
    {"id": "GS-1022-P01", "fileName": "valid.jpg", "url": "/api/photos/GS-1022-P01/file", "selected": false},
    {"id": "GS-1022-P02", "fileName": "valid.png", "url": "/api/photos/GS-1022-P02/file", "selected": false}
  ]
}
```

#### Example: 400, one bad file refuses the good one next to it

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg" \
  -F "photos=@docs/api/fixtures/disguised.jpg;type=image/jpeg"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photos": "Chỉ nhận ảnh PNG hoặc JPEG."}}}
```

#### Example: a real JPEG sent with a path as its name

The picture is good, so it is accepted. Only `outside.jpg` is left of the sent name, and only as a label. The file is stored under a name the server makes up, inside the upload folder. The new photo is P03: the refused request before it used up no id.

```sh
curl -X POST http://localhost:3001/api/bookings/GS-1022/photos \
  -H "Authorization: Bearer {{token:tuan}}" \
  -F "photos=@docs/api/fixtures/valid.jpg;type=image/jpeg;filename=../../outside.jpg"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "bookingId": "GS-1022",
  "limit": 10,
  "selectedCount": 0,
  "photos": [
    {"id": "GS-1022-P01", "fileName": "valid.jpg", "url": "/api/photos/GS-1022-P01/file", "selected": false},
    {"id": "GS-1022-P02", "fileName": "valid.png", "url": "/api/photos/GS-1022-P02/file", "selected": false},
    {"id": "GS-1022-P03", "fileName": "outside.jpg", "url": "/api/photos/GS-1022-P03/file", "selected": false}
  ]
}
```

#### Example: Khánh sees the three previews (G9)

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1022",
  "limit": 10,
  "selectedCount": 0,
  "photos": [
    {"id": "GS-1022-P01", "fileName": "valid.jpg", "url": "/api/photos/GS-1022-P01/file", "selected": false},
    {"id": "GS-1022-P02", "fileName": "valid.png", "url": "/api/photos/GS-1022-P02/file", "selected": false},
    {"id": "GS-1022-P03", "fileName": "outside.jpg", "url": "/api/photos/GS-1022-P03/file", "selected": false}
  ]
}
```

### GET /api/photos/:id/file

Open one preview. Who may call: the customer of the photo's booking, a staff member with a job in that booking, and an Admin.

Path parameters: `id`, the photo id. No query parameters.

Success: `200 OK` with exactly the bytes that were uploaded, always the whole file. The answer is not JSON.

| Header | Value |
|---|---|
| `Content-Type` | `image/jpeg` or `image/png`: the type the server verified when the file was uploaded, never one taken from the name or the request. |
| `X-Content-Type-Options` | `nosniff` |
| `Cache-Control` | `private, no-store` |

Errors have the JSON shape of `README.md`, section 3, with `Content-Type: application/json`:

| Status | `code` | When | `message` |
|---|---|---|---|
| 401 | `UNAUTHORIZED` | No token, or an unknown token. A token in the address is not read. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Superadmin, also for an id that does not exist. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No photo with this id, a photo of another customer's booking, or a photo of a booking the staff member has no job in. | `Không tìm thấy ảnh <id>.` |

There is no 400 or 409 for this endpoint.

The successful examples show the status and the headers, and no body, because the body is a picture. The checker compares only the status there. The bytes and the headers need their own check (see "Checks outside the examples").

#### Example: Khánh opens a preview of GS-1022 (G9)

```http
GET /api/photos/GS-1022-P01/file
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
X-Content-Type-Options: nosniff
Cache-Control: private, no-store
```

#### Example: Tuấn opens the uploaded PNG (G8)

```http
GET /api/photos/GS-1022-P02/file
Authorization: Bearer {{token:tuan}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
X-Content-Type-Options: nosniff
Cache-Control: private, no-store
```

#### Example: the Admin opens the photo that was sent with a path as its name

```http
GET /api/photos/GS-1022-P03/file
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
X-Content-Type-Options: nosniff
Cache-Control: private, no-store
```

#### Example: 401, no token

```http
GET /api/photos/GS-1022-P01/file
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 401, no token and no such photo

```http
GET /api/photos/GS-1022-P99/file
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 401, a made-up token

```http
GET /api/photos/GS-1022-P01/file
Authorization: Bearer token-u-khanh
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, the Superadmin cannot open previews

```http
GET /api/photos/GS-1022-P01/file
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Linh asks for a photo of Khánh's booking

```http
GET /api/photos/GS-1022-P01/file
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy ảnh GS-1022-P01."}}
```

#### Example: 404, Linh asks for a photo that does not exist

```http
GET /api/photos/GS-1022-P99/file
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy ảnh GS-1022-P99."}}
```

#### Example: Linh may open a preview of her own booking

```http
GET /api/photos/GS-1019-P01/file
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
X-Content-Type-Options: nosniff
Cache-Control: private, no-store
```

#### Example: 404, Khánh asks for the same photo of Linh's booking

```http
GET /api/photos/GS-1019-P01/file
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy ảnh GS-1019-P01."}}
```

#### Example: 404, Hà has no job in GS-1022

```http
GET /api/photos/GS-1022-P01/file
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy ảnh GS-1022-P01."}}
```

#### Example: 404, Hà asks for a photo that does not exist

```http
GET /api/photos/GS-1022-P99/file
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy ảnh GS-1022-P99."}}
```

#### Example: Hà may open a preview of GS-1020

```http
GET /api/photos/GS-1020-P01/file
Authorization: Bearer {{token:staff3}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
X-Content-Type-Options: nosniff
Cache-Control: private, no-store
```

### PUT /api/bookings/:id/selection

Choose the photos to edit. Who may call: the booking's customer.

Path parameters: `id`, the booking id. No query parameters.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `photoIds` | list of strings | yes | At most `limit` ids (10 for GS-1022, 30 for GS-1019 and GS-1024), each an id of this booking's photos, no id twice. `[]` clears the choice. |

The list replaces the whole choice. The order of the ids does not matter. The booking must be `Đã đặt lịch`. When the list breaks more than one rule, `fields.photoIds` gives the first one, in the order of the messages in the table below. A refused request leaves the saved choice as it was.

The saved choice is one of the two conditions of the remaining 70% (`README.md`, section 7); the other is a finished shoot. Replacing the choice with another one of at least one photo keeps the condition. Clearing it with `[]` takes the condition away until a new choice is saved. Once the remainder is confirmed, a later change of the choice takes nothing back: the payment and `Đã thanh toán đủ` stay.

Success: `200 OK` with the gallery.

Errors:

| Status | `code` | When | `message` and `fields` |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | `photoIds` is missing, not a list, or has an item that is not a string; more ids than `limit`; an id that is not a photo of this booking; an id twice. | `fields.photoIds`: `Vui lòng gửi danh sách ảnh đã chọn.`, `Gói của bạn cho chọn tối đa <limit> ảnh.`, `Ảnh <id> không thuộc booking này.` or `Mỗi ảnh chỉ được chọn một lần.` |
| 401 | `UNAUTHORIZED` | No token, or an unknown token. | `Bạn cần đăng nhập để tiếp tục.` |
| 403 | `FORBIDDEN` | Admin, staff or Superadmin. | `Tài khoản của bạn không có quyền thực hiện thao tác này.` |
| 404 | `NOT_FOUND` | No booking with this id, or another customer's booking. | `Không tìm thấy booking <id>.` |
| 409 | `INVALID_STATE` | The booking is `Chờ cọc 30%`, `Hoàn thành` or `Đã hủy`. | `Booking <id> chưa đặt cọc, chưa thể chọn ảnh.`, `Booking <id> đã hoàn thành, không thể đổi ảnh đã chọn.` or `Booking <id> đã hủy.` |

`Ảnh <id> không thuộc booking này.` is the same for a photo of another booking and for an id that does not exist. It names the first such id in the list.

#### Example: Khánh chooses P01 and P03 (G9)

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": ["GS-1022-P01", "GS-1022-P03"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1022",
  "limit": 10,
  "selectedCount": 2,
  "photos": [
    {"id": "GS-1022-P01", "fileName": "valid.jpg", "url": "/api/photos/GS-1022-P01/file", "selected": true},
    {"id": "GS-1022-P02", "fileName": "valid.png", "url": "/api/photos/GS-1022-P02/file", "selected": false},
    {"id": "GS-1022-P03", "fileName": "outside.jpg", "url": "/api/photos/GS-1022-P03/file", "selected": true}
  ]
}
```

#### Example: Khánh replaces the choice with P02

P01 and P03 are no longer chosen: the new list replaces the old one.

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": ["GS-1022-P02"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1022",
  "limit": 10,
  "selectedCount": 1,
  "photos": [
    {"id": "GS-1022-P01", "fileName": "valid.jpg", "url": "/api/photos/GS-1022-P01/file", "selected": false},
    {"id": "GS-1022-P02", "fileName": "valid.png", "url": "/api/photos/GS-1022-P02/file", "selected": true},
    {"id": "GS-1022-P03", "fileName": "outside.jpg", "url": "/api/photos/GS-1022-P03/file", "selected": false}
  ]
}
```

#### Example: 400, no list

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Vui lòng gửi danh sách ảnh đã chọn."}}}
```

#### Example: 400, a string instead of a list

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": "GS-1022-P01"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Vui lòng gửi danh sách ảnh đã chọn."}}}
```

#### Example: 400, a number in the list

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": ["GS-1022-P01", 3]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Vui lòng gửi danh sách ảnh đã chọn."}}}
```

#### Example: 400, a photo of another booking

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": ["GS-1022-P01", "GS-1019-P01"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Ảnh GS-1019-P01 không thuộc booking này."}}}
```

#### Example: 400, a photo that does not exist

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": ["GS-1022-P99"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Ảnh GS-1022-P99 không thuộc booking này."}}}
```

#### Example: 400, the same photo twice

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": ["GS-1022-P01", "GS-1022-P01"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Mỗi ảnh chỉ được chọn một lần."}}}
```

#### Example: 401, no token

```http
PUT /api/bookings/GS-1022/selection
Content-Type: application/json

{"photoIds": ["GS-1022-P01"]}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHORIZED", "message": "Bạn cần đăng nhập để tiếp tục."}}
```

#### Example: 403, staff cannot choose for the customer

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:tuan}}
Content-Type: application/json

{"photoIds": ["GS-1022-P01"]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 403, the Admin cannot choose either

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"photoIds": ["GS-1022-P01"]}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Tài khoản của bạn không có quyền thực hiện thao tác này."}}
```

#### Example: 404, Linh tries to choose Khánh's photos

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1022-P01"]}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-1022."}}
```

#### Example: 404, a booking that does not exist

```http
PUT /api/bookings/GS-9999/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-9999-P01"]}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Không tìm thấy booking GS-9999."}}
```

#### Example: the refusals changed nothing

P02 is still Khánh's choice.

```http
GET /api/bookings/GS-1022/photos
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1022",
  "limit": 10,
  "selectedCount": 1,
  "photos": [
    {"id": "GS-1022-P01", "fileName": "valid.jpg", "url": "/api/photos/GS-1022-P01/file", "selected": false},
    {"id": "GS-1022-P02", "fileName": "valid.png", "url": "/api/photos/GS-1022-P02/file", "selected": true},
    {"id": "GS-1022-P03", "fileName": "outside.jpg", "url": "/api/photos/GS-1022-P03/file", "selected": false}
  ]
}
```

#### Example: Khánh clears the choice

```http
PUT /api/bookings/GS-1022/selection
Authorization: Bearer {{token:customer2}}
Content-Type: application/json

{"photoIds": []}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1022",
  "limit": 10,
  "selectedCount": 0,
  "photos": [
    {"id": "GS-1022-P01", "fileName": "valid.jpg", "url": "/api/photos/GS-1022-P01/file", "selected": false},
    {"id": "GS-1022-P02", "fileName": "valid.png", "url": "/api/photos/GS-1022-P02/file", "selected": false},
    {"id": "GS-1022-P03", "fileName": "outside.jpg", "url": "/api/photos/GS-1022-P03/file", "selected": false}
  ]
}
```

#### Example: Linh chooses exactly 30 of the 31 previews of GS-1019 (G9)

```http
PUT /api/bookings/GS-1019/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1019-P01", "GS-1019-P02", "GS-1019-P03", "GS-1019-P04", "GS-1019-P05", "GS-1019-P06", "GS-1019-P07", "GS-1019-P08", "GS-1019-P09", "GS-1019-P10", "GS-1019-P11", "GS-1019-P12", "GS-1019-P13", "GS-1019-P14", "GS-1019-P15", "GS-1019-P16", "GS-1019-P17", "GS-1019-P18", "GS-1019-P19", "GS-1019-P20", "GS-1019-P21", "GS-1019-P22", "GS-1019-P23", "GS-1019-P24", "GS-1019-P25", "GS-1019-P26", "GS-1019-P27", "GS-1019-P28", "GS-1019-P29", "GS-1019-P30"]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1019",
  "limit": 30,
  "selectedCount": 30,
  "photos": [
    {"id": "GS-1019-P01", "fileName": "linh-01.png", "url": "/api/photos/GS-1019-P01/file", "selected": true},
    {"id": "GS-1019-P02", "fileName": "linh-02.png", "url": "/api/photos/GS-1019-P02/file", "selected": true},
    {"id": "GS-1019-P03", "fileName": "linh-03.png", "url": "/api/photos/GS-1019-P03/file", "selected": true},
    {"id": "GS-1019-P04", "fileName": "linh-04.png", "url": "/api/photos/GS-1019-P04/file", "selected": true},
    {"id": "GS-1019-P05", "fileName": "linh-05.png", "url": "/api/photos/GS-1019-P05/file", "selected": true},
    {"id": "GS-1019-P06", "fileName": "linh-06.png", "url": "/api/photos/GS-1019-P06/file", "selected": true},
    {"id": "GS-1019-P07", "fileName": "linh-07.png", "url": "/api/photos/GS-1019-P07/file", "selected": true},
    {"id": "GS-1019-P08", "fileName": "linh-08.png", "url": "/api/photos/GS-1019-P08/file", "selected": true},
    {"id": "GS-1019-P09", "fileName": "linh-09.png", "url": "/api/photos/GS-1019-P09/file", "selected": true},
    {"id": "GS-1019-P10", "fileName": "linh-10.png", "url": "/api/photos/GS-1019-P10/file", "selected": true},
    {"id": "GS-1019-P11", "fileName": "linh-11.png", "url": "/api/photos/GS-1019-P11/file", "selected": true},
    {"id": "GS-1019-P12", "fileName": "linh-12.png", "url": "/api/photos/GS-1019-P12/file", "selected": true},
    {"id": "GS-1019-P13", "fileName": "linh-13.png", "url": "/api/photos/GS-1019-P13/file", "selected": true},
    {"id": "GS-1019-P14", "fileName": "linh-14.png", "url": "/api/photos/GS-1019-P14/file", "selected": true},
    {"id": "GS-1019-P15", "fileName": "linh-15.png", "url": "/api/photos/GS-1019-P15/file", "selected": true},
    {"id": "GS-1019-P16", "fileName": "linh-16.png", "url": "/api/photos/GS-1019-P16/file", "selected": true},
    {"id": "GS-1019-P17", "fileName": "linh-17.png", "url": "/api/photos/GS-1019-P17/file", "selected": true},
    {"id": "GS-1019-P18", "fileName": "linh-18.png", "url": "/api/photos/GS-1019-P18/file", "selected": true},
    {"id": "GS-1019-P19", "fileName": "linh-19.png", "url": "/api/photos/GS-1019-P19/file", "selected": true},
    {"id": "GS-1019-P20", "fileName": "linh-20.png", "url": "/api/photos/GS-1019-P20/file", "selected": true},
    {"id": "GS-1019-P21", "fileName": "linh-21.png", "url": "/api/photos/GS-1019-P21/file", "selected": true},
    {"id": "GS-1019-P22", "fileName": "linh-22.png", "url": "/api/photos/GS-1019-P22/file", "selected": true},
    {"id": "GS-1019-P23", "fileName": "linh-23.png", "url": "/api/photos/GS-1019-P23/file", "selected": true},
    {"id": "GS-1019-P24", "fileName": "linh-24.png", "url": "/api/photos/GS-1019-P24/file", "selected": true},
    {"id": "GS-1019-P25", "fileName": "linh-25.png", "url": "/api/photos/GS-1019-P25/file", "selected": true},
    {"id": "GS-1019-P26", "fileName": "linh-26.png", "url": "/api/photos/GS-1019-P26/file", "selected": true},
    {"id": "GS-1019-P27", "fileName": "linh-27.png", "url": "/api/photos/GS-1019-P27/file", "selected": true},
    {"id": "GS-1019-P28", "fileName": "linh-28.png", "url": "/api/photos/GS-1019-P28/file", "selected": true},
    {"id": "GS-1019-P29", "fileName": "linh-29.png", "url": "/api/photos/GS-1019-P29/file", "selected": true},
    {"id": "GS-1019-P30", "fileName": "linh-30.png", "url": "/api/photos/GS-1019-P30/file", "selected": true},
    {"id": "GS-1019-P31", "fileName": "linh-31.png", "url": "/api/photos/GS-1019-P31/file", "selected": false}
  ]
}
```

#### Example: 400, 31 photos are more than the package allows

All 31 are different photos of this booking, so only the number is wrong.

```http
PUT /api/bookings/GS-1019/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": ["GS-1019-P01", "GS-1019-P02", "GS-1019-P03", "GS-1019-P04", "GS-1019-P05", "GS-1019-P06", "GS-1019-P07", "GS-1019-P08", "GS-1019-P09", "GS-1019-P10", "GS-1019-P11", "GS-1019-P12", "GS-1019-P13", "GS-1019-P14", "GS-1019-P15", "GS-1019-P16", "GS-1019-P17", "GS-1019-P18", "GS-1019-P19", "GS-1019-P20", "GS-1019-P21", "GS-1019-P22", "GS-1019-P23", "GS-1019-P24", "GS-1019-P25", "GS-1019-P26", "GS-1019-P27", "GS-1019-P28", "GS-1019-P29", "GS-1019-P30", "GS-1019-P31"]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại các trường được đánh dấu.", "fields": {"photoIds": "Gói của bạn cho chọn tối đa 30 ảnh."}}}
```

#### Example: Linh's 30 photos are still chosen

```http
GET /api/bookings/GS-1019/photos
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "bookingId": "GS-1019",
  "limit": 30,
  "selectedCount": 30,
  "photos": [
    {"id": "GS-1019-P01", "fileName": "linh-01.png", "url": "/api/photos/GS-1019-P01/file", "selected": true},
    {"id": "GS-1019-P02", "fileName": "linh-02.png", "url": "/api/photos/GS-1019-P02/file", "selected": true},
    {"id": "GS-1019-P03", "fileName": "linh-03.png", "url": "/api/photos/GS-1019-P03/file", "selected": true},
    {"id": "GS-1019-P04", "fileName": "linh-04.png", "url": "/api/photos/GS-1019-P04/file", "selected": true},
    {"id": "GS-1019-P05", "fileName": "linh-05.png", "url": "/api/photos/GS-1019-P05/file", "selected": true},
    {"id": "GS-1019-P06", "fileName": "linh-06.png", "url": "/api/photos/GS-1019-P06/file", "selected": true},
    {"id": "GS-1019-P07", "fileName": "linh-07.png", "url": "/api/photos/GS-1019-P07/file", "selected": true},
    {"id": "GS-1019-P08", "fileName": "linh-08.png", "url": "/api/photos/GS-1019-P08/file", "selected": true},
    {"id": "GS-1019-P09", "fileName": "linh-09.png", "url": "/api/photos/GS-1019-P09/file", "selected": true},
    {"id": "GS-1019-P10", "fileName": "linh-10.png", "url": "/api/photos/GS-1019-P10/file", "selected": true},
    {"id": "GS-1019-P11", "fileName": "linh-11.png", "url": "/api/photos/GS-1019-P11/file", "selected": true},
    {"id": "GS-1019-P12", "fileName": "linh-12.png", "url": "/api/photos/GS-1019-P12/file", "selected": true},
    {"id": "GS-1019-P13", "fileName": "linh-13.png", "url": "/api/photos/GS-1019-P13/file", "selected": true},
    {"id": "GS-1019-P14", "fileName": "linh-14.png", "url": "/api/photos/GS-1019-P14/file", "selected": true},
    {"id": "GS-1019-P15", "fileName": "linh-15.png", "url": "/api/photos/GS-1019-P15/file", "selected": true},
    {"id": "GS-1019-P16", "fileName": "linh-16.png", "url": "/api/photos/GS-1019-P16/file", "selected": true},
    {"id": "GS-1019-P17", "fileName": "linh-17.png", "url": "/api/photos/GS-1019-P17/file", "selected": true},
    {"id": "GS-1019-P18", "fileName": "linh-18.png", "url": "/api/photos/GS-1019-P18/file", "selected": true},
    {"id": "GS-1019-P19", "fileName": "linh-19.png", "url": "/api/photos/GS-1019-P19/file", "selected": true},
    {"id": "GS-1019-P20", "fileName": "linh-20.png", "url": "/api/photos/GS-1019-P20/file", "selected": true},
    {"id": "GS-1019-P21", "fileName": "linh-21.png", "url": "/api/photos/GS-1019-P21/file", "selected": true},
    {"id": "GS-1019-P22", "fileName": "linh-22.png", "url": "/api/photos/GS-1019-P22/file", "selected": true},
    {"id": "GS-1019-P23", "fileName": "linh-23.png", "url": "/api/photos/GS-1019-P23/file", "selected": true},
    {"id": "GS-1019-P24", "fileName": "linh-24.png", "url": "/api/photos/GS-1019-P24/file", "selected": true},
    {"id": "GS-1019-P25", "fileName": "linh-25.png", "url": "/api/photos/GS-1019-P25/file", "selected": true},
    {"id": "GS-1019-P26", "fileName": "linh-26.png", "url": "/api/photos/GS-1019-P26/file", "selected": true},
    {"id": "GS-1019-P27", "fileName": "linh-27.png", "url": "/api/photos/GS-1019-P27/file", "selected": true},
    {"id": "GS-1019-P28", "fileName": "linh-28.png", "url": "/api/photos/GS-1019-P28/file", "selected": true},
    {"id": "GS-1019-P29", "fileName": "linh-29.png", "url": "/api/photos/GS-1019-P29/file", "selected": true},
    {"id": "GS-1019-P30", "fileName": "linh-30.png", "url": "/api/photos/GS-1019-P30/file", "selected": true},
    {"id": "GS-1019-P31", "fileName": "linh-31.png", "url": "/api/photos/GS-1019-P31/file", "selected": false}
  ]
}
```

#### Example: 409, GS-1018 waits for its deposit

An empty list is a valid list, so the status decides.

```http
PUT /api/bookings/GS-1018/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": []}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1018 chưa đặt cọc, chưa thể chọn ảnh."}}
```

#### Example: setup, Thảo cancels GS-1018

This request belongs to `05-bookings.md`. It makes the cancelled booking the next example needs.

```http
PATCH /api/bookings/GS-1018
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"status": "Đã hủy"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": "GS-1018",
  "status": "Đã hủy",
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
  "finalLink": null
}
```

#### Example: 409, a cancelled booking takes no choice of photos

```http
PUT /api/bookings/GS-1018/selection
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{"photoIds": []}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "INVALID_STATE", "message": "Booking GS-1018 đã hủy."}}
```

The third refusal, for a booking in `Hoàn thành`, has no example here: on a fresh seed no finished booking belongs to a customer who can sign in, and finishing one is the subject of `05-bookings.md`. It has to be tested after the GS-1020 steps of that file.

## Checks outside the examples

The checker compares the status and, for JSON, the names of the fields. These points need tests of their own, each on a fresh seed. `server/test/c7b-photos.test.js` tests them, with two exceptions. For the restart, `c7b-photos.test.js` and `c7c-selection.test.js` only make the app again on the same data, and a real restart was checked separately (`BACKEND.md`). A cancellation during an upload has no test yet.

| Point | What the test compares |
|---|---|
| Same bytes | The SHA-256 of the body of `GET /api/photos/:id/file` equals that of the uploaded file, for both types and for `GS-1022-P03`. |
| Headers | `Content-Type`, `X-Content-Type-Options` and `Cache-Control` as in the table above; the errors are JSON. |
| Exact limit | A real picture of 5 242 880 bytes, made by the test, is accepted and comes back with the same bytes. The same picture with one byte more is refused, also when it really travels over HTTP. |
| Nothing left | After each refusal the upload folder, the temporary files, the photo records and the next id are as before. |
| Hostile name | After the `../../outside.jpg` upload no file named `outside.jpg` exists in or outside the upload folder. |
| Restart | After a restart without a new seed the uploaded pictures open and the choice is still saved. |
| Cancelled during an upload | The booking is cancelled while the files are being read: 404, and nothing is kept. |
| Two uploads at once | Both succeed, with different ids and no gap. |

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: made previews private and made the file work alone. Added `GET /api/photos/:id/file`, and `photos[].url` is now that path instead of a sample illustration, because a preview may be opened only by its customer, its staff and the Admin. The upload rules now say that the bytes must match the declared type, what happens to names, storage and refused files, and that exactly 5 242 880 bytes is allowed; the examples send real files from `fixtures/`. The examples use GS-1022 and GS-1019 from the seed instead of GS-1024, and show 30 photos accepted and 31 refused. The final link and Nhận ảnh are left to `05-bookings.md`, which shows them on GS-1020. Setup: a fresh seed; the file uploads its own previews to GS-1022 before it reads and chooses them, and cancels GS-1018 before the last refusal. Run real `curl` commands from the root of the repository, so that `docs/api/fixtures/` is found. It leaves three previews and no choice on GS-1022, 30 photos chosen on GS-1019, and GS-1018 cancelled.
- 2026-12-30: the section on checks outside the examples names the tests that now exist and the one case without a test, because it still said that nothing had been run. The note that the front end still puts `url` into `src` is gone, because `PrivatePreview.jsx` replaced that. No endpoint, field or example changed. Setup: unchanged.
