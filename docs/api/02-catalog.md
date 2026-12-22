# Catalogue

Step G1 (home and catalogue, no sign-in). The same answer gives G3 the shoot types and extras for the booking request form, and G5 the packages for a proposal.

### GET /api/catalog

Who may call: anyone. No token is needed; a token, if sent, changes nothing.

Path and query parameters: none.

Body: none.

Success: `200 OK` with one object holding four lists.

| Field | Type | Meaning |
|---|---|---|
| `services` | list | The three services, in this order: Kỷ yếu lớp, Tốt nghiệp, Chân dung/CV. |
| `services[].id`, `.name`, `.description` | string | |
| `services[].fromPrice` | integer | The cheapest package price of the service, in đồng. |
| `services[].priceUnit` | string | `người` (price per person) or `gói` (price per package). |
| `services[].packages` | list | The service's packages, cheapest first. |
| `packages[].id`, `.name`, `.description` | string | |
| `packages[].shootType` | string | The shoot type a booking request names, for example `Tốt nghiệp cá nhân`. |
| `packages[].price` | integer | In đồng, per `priceUnit`. |
| `packages[].priceUnit` | string | `người` or `gói`. |
| `packages[].durationMinutes` | integer | Length of the shoot. Make-up, when included, is the 60 minutes before it. |
| `packages[].editedPhotos` | integer | How many photos the customer may choose for editing (the gallery limit). |
| `packages[].includesMakeup` | boolean | Whether make-up with a make-up artist is part of the package and its price. When `true`, a booking of the package cannot also have the extra `ex-makeup` (`05-bookings.md`). |
| `extras` | list | Extras a customer can ask for: `id`, `name`, `price` (in đồng, per booking), `description`. `ex-makeup` is only for packages whose `includesMakeup` is `false`. A booking request may still name it as a wish, because a request names no package and sets no price (`03-conversations.md`). |
| `samples` | list | Sample photos: `id`, `title`, `imageUrl`, `alt`. `imageUrl` is a path the front end serves (`client/public/samples/`), so the API returns no image bytes. |
| `reviews` | list | Customer reviews, newest first: `id`, `customerName`, `serviceId`, `rating` (1–5), `text`, `date`. |

The prices here are the only source of a booking's price: the server computes it, and a price sent by a client is ignored (`05-bookings.md`).

Errors: none besides `500` (see `README.md`). There is no 400, 401, 403, 404 or 409 for this endpoint.

#### Example: a visitor opens the home page

```http
GET /api/catalog
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "services": [
    {
      "id": "yearbook",
      "name": "Kỷ yếu lớp",
      "description": "Lưu lại khoảnh khắc đáng nhớ cùng lớp qua bộ ảnh tập thể nhiều sắc màu.",
      "fromPrice": 350000,
      "priceUnit": "người",
      "packages": [
        {"id": "pk-yearbook-basic", "name": "Gói Kỷ yếu Cơ bản", "shootType": "Kỷ yếu lớp", "price": 350000, "priceUnit": "người", "durationMinutes": 180, "editedPhotos": 40, "includesMakeup": false, "description": "Chụp tập thể và nhóm nhỏ, 40 ảnh chỉnh sửa cho cả lớp."},
        {"id": "pk-yearbook-full", "name": "Gói Kỷ yếu Trọn gói", "shootType": "Kỷ yếu lớp", "price": 450000, "priceUnit": "người", "durationMinutes": 240, "editedPhotos": 60, "includesMakeup": true, "description": "Thêm makeup nhẹ cho cả lớp, 60 ảnh chỉnh sửa."}
      ]
    },
    {
      "id": "graduation",
      "name": "Tốt nghiệp",
      "description": "Bộ ảnh ngày ra trường riêng, có thể trao đổi thêm về makeup.",
      "fromPrice": 1800000,
      "priceUnit": "gói",
      "packages": [
        {"id": "pk-graduation-premium", "name": "Gói Tốt nghiệp Premium", "shootType": "Tốt nghiệp cá nhân", "price": 1800000, "priceUnit": "gói", "durationMinutes": 120, "editedPhotos": 30, "includesMakeup": true, "description": "Makeup trước giờ chụp, 2 giờ chụp tại phòng, 30 ảnh chỉnh sửa."},
        {"id": "pk-graduation-group", "name": "Gói Tốt nghiệp Nhóm", "shootType": "Tốt nghiệp nhóm", "price": 3200000, "priceUnit": "gói", "durationMinutes": 180, "editedPhotos": 50, "includesMakeup": false, "description": "Cho nhóm đến 5 bạn, 3 giờ chụp tại phòng, 50 ảnh chỉnh sửa."}
      ]
    },
    {
      "id": "portrait-cv",
      "name": "Chân dung/CV",
      "description": "Ảnh chân dung chỉn chu cho hồ sơ, portfolio và những bước tiếp theo trong hành trình nghề nghiệp.",
      "fromPrice": 690000,
      "priceUnit": "gói",
      "packages": [
        {"id": "pk-portrait-cv-basic", "name": "Gói Chân dung/CV Cơ bản", "shootType": "Chân dung/CV", "price": 690000, "priceUnit": "gói", "durationMinutes": 60, "editedPhotos": 10, "includesMakeup": false, "description": "1 giờ chụp cho ảnh hồ sơ, CV và portfolio, 10 ảnh chỉnh sửa."},
        {"id": "pk-portrait-couple", "name": "Gói Chân dung đôi", "shootType": "Chân dung đôi", "price": 1290000, "priceUnit": "gói", "durationMinutes": 90, "editedPhotos": 20, "includesMakeup": false, "description": "Ảnh đôi cho bạn bè hoặc người thân, 90 phút chụp, 20 ảnh chỉnh sửa."}
      ]
    }
  ],
  "extras": [
    {"id": "ex-makeup", "name": "Trang điểm (makeup)", "price": 300000, "description": "Makeup trong 60 phút trước giờ chụp, cho gói chưa có makeup."},
    {"id": "ex-gown", "name": "Thuê áo cử nhân", "price": 150000, "description": "Áo, mũ cử nhân và dây tua theo màu khoa."},
    {"id": "ex-ao-dai", "name": "Thuê áo dài", "price": 200000, "description": "Chọn mẫu áo dài tại studio trước giờ chụp."}
  ],
  "samples": [
    {"id": "warm-paper", "title": "Nắng trên trang giấy", "imageUrl": "/samples/sample-warm-paper.svg", "alt": "Minh họa quyển sổ màu kem dưới vệt nắng vàng"},
    {"id": "blue-frame", "title": "Khung trời tháng mười", "imageUrl": "/samples/sample-blue-frame.svg", "alt": "Minh họa khung cửa xanh mở ra bầu trời sáng"},
    {"id": "flower-study", "title": "Một nhành hoa nhỏ", "imageUrl": "/samples/sample-flower-study.svg", "alt": "Minh họa bình hoa đỏ bên chồng sách"},
    {"id": "paper-rosette", "title": "Dải ruy băng", "imageUrl": "/samples/sample-paper-rosette.svg", "alt": "Minh họa dải ruy băng tốt nghiệp trên nền giấy"},
    {"id": "terracotta-arch", "title": "Sắc gạch ấm", "imageUrl": "/samples/sample-terracotta-arch.svg", "alt": "Minh họa mái vòm màu đất nung với họa tiết hình học"},
    {"id": "ink-notes", "title": "Ghi chú ngày vui", "imageUrl": "/samples/sample-ink-notes.svg", "alt": "Minh họa những tấm thiệp và nét mực xanh"}
  ],
  "reviews": [
    {"id": "rv-1", "customerName": "Trần Gia Hân", "serviceId": "portrait-cv", "rating": 5, "text": "Ảnh đôi rất tự nhiên, studio hướng dẫn tạo dáng kỹ và giao ảnh đúng hẹn.", "date": "2026-10-19"},
    {"id": "rv-2", "customerName": "Phạm Ngọc Anh", "serviceId": "graduation", "rating": 4, "text": "Makeup nhẹ nhàng, bộ ảnh tốt nghiệp đẹp. Mong studio có thêm vài góc chụp ngoài trời.", "date": "2026-07-02"},
    {"id": "rv-3", "customerName": "Đại diện lớp 12A1", "serviceId": "yearbook", "rating": 5, "text": "Cả lớp được chụp nhanh gọn, ảnh tập thể rất có hồn.", "date": "2026-06-15"}
  ]
}
```

## Changes

- 2026-12-02: first version, written before any front-end code calls these endpoints.
- 2026-12-22: said when the make-up extra can be bought, so that a package that includes make-up is never charged for it twice (the answer itself does not change). Setup: none; the file runs on a fresh seed.
