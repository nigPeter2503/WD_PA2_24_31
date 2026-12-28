# GradStudio back end (PA#4)

## 1. Team

| Name | Student ID |
|---|---|
| Nguyễn Đức Đạt | 24120037 |
| Ngô Gia Minh | 24120095 |
| Tô Lãng Nghị | 24120101 |

## 2. Run locally

Use Node 22 and PostgreSQL 17. From `server/`, run `npm ci --ignore-scripts`, copy `.env.example` to `.env`, and set the local database URL and a random JWT secret. Use a disposable database for tests and seeding. Run `npm run seed`, `npm start`, or `npm test` as needed. The API listens on `PORT`.

| Variable | Purpose |
|---|---|
| PORT | HTTP listener port |
| DATABASE_URL | PostgreSQL connection URL |
| JWT_SECRET | Token signing secret |
| APP_NOW | Story clock for business dates |
| UPLOAD_DIR | Private preview storage directory |
| SMTP_HOST | Mail server host |
| SMTP_PORT | Mail server port |
| SMTP_USER | SMTP account |
| SMTP_PASS | SMTP password |
| MAIL_FROM | Reminder sender |
| VNP_TMN_CODE | Sandbox merchant code |
| VNP_HASH_SECRET | Sandbox signing key |
| VNP_PAY_URL | Sandbox payment page |
| VNP_RETURN_URL | Browser return URL |

## 3. Demo accounts

These accounts and passwords are invented for the course demo and open nothing else. The first column is the name the contract examples use in `{{token:<name>}}`. The five accounts that `FRONTEND.md` also lists have the same values there.

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| `linh` | customer | `linh@gradstudio.test` | `linh-demo` |
| `customer2` | customer | `khanh@gradstudio.test` | `demo-ribbon-cobalt-764` |
| `thao` | admin | `thao@gradstudio.test` | `thao-demo` |
| `mai` | staff | `mai@gradstudio.test` | `mai-demo` |
| `tuan` | staff | `tuan@gradstudio.test` | `tuan-demo` |
| `staff3` | staff | `ha@gradstudio.test` | `demo-copper-saffron-536` |
| `superadmin` | superadmin | `superadmin@gradstudio.test` | `superadmin-demo` |

`customer2` is Khánh, a customer with bookings and a conversation separate from Linh's. `staff3` is Hà, a photographer who is not assigned to GS-1024.

## 4. Data model

`server/db/schema.sql` defines the schema. Users have credentials and roles. Settings and daily breaks describe operating hours. Services, packages and extras describe pricing. Conversations contain messages and proposals with milestones. Bookings link agreed proposals to customers, extras and milestones. Jobs assign staff to bookings. Photos belong to bookings and retain selection state. Payments belong to bookings, with results, receipts and applications tracked separately. Reminders link to bookings.

## 5. Rules and checks

The following are starting points for the HTTP tests. Independent manual checks still need a fresh seed and the setup described in `docs/api/`.

| Rule | Implementation | Test file |
|---|---|---|
| R1 | `schedule.js` | `c3-schedule.test.js` |
| R2 | `answers.js`, `bookings.js` | `c4-bookings.test.js` |
| R3 | `pricing.js`, `payments.js` | `c6a-payments.test.js` |
| R4 | `payment-confirmation.js` | `c6b-deposit-confirm.test.js` |
| R5 | `photo-selection.js` | `c7c-selection.test.js` |
| R6 | `payments.js`, `booking-delivery.js` | `c6c-remainder.test.js` |
| R7 | `booking-changes.js`, `booking-reminders.js` | `c5a-booking-changes.test.js`, `c5a-race-verification.test.js` |
| R8 | `payment-confirmation.js` | `c6b-deposit-confirm.test.js`, `c6c-remainder.test.js`; manual sandbox evidence below |
| R9 | `reminders.js` | `c8b-reminders.test.js`; Mailpit acceptance below |
| S1 | Data access modules | `c3-schedule.test.js` |
| S2 | `config.js`, `auth.js` | `c1-auth.test.js` |
| S3 | `app.js` | `c1-auth.test.js` |
| S4 | Route ownership checks | `c7b-photos.test.js` |
| S5 | `photo-upload.js` | `c7b-photos.test.js` |

## 6. Uploads

Staff upload preview photos to assigned bookings. Files are stored under generated names in `UPLOAD_DIR`. See `docs/api/08-photos.md` for accepted formats, limits and access rules.

## 7. Sign-in

The client keeps the session in local storage so it survives reloads. Signing out clears the session. The server issues an eight-hour JWT.

## 8. Payments and reminders

VNPay sandbox is the configured gateway. The browser returns the signed result to the API for verification. Provide sandbox settings privately through the environment. Run `npm run reminders` in `server/` to process due reminders using SMTP. Uncertain deliveries require review.

### Manual VNPay sandbox evidence

A team member verified the success path on one booking, `GS-1024`, using the built client and the Express API. The screenshots supplied by the team show both installments and the final delivery state.

| Check | Observed result |
|---|---|
| G7 deposit | `pay-1024-1` succeeded for 540,000 VND. The booking showed `Đã đặt lịch` and `Đã cọc 30%` after the deposit. |
| G9 remainder | After photo selection, `pay-1024-2` succeeded for 1,260,000 VND. The booking showed `Đã thanh toán đủ`. |
| G9 delivery | The customer confirmed receipt. The booking showed `Hoàn thành`, confirmed receipt and displayed the final photo link. |

### Integration checks

The R7/R9 integration source at `9dafd39` passed 244 of 244 tests with the corrected C5a expectation. The separate replay of the original C5a test at `551d7dc` passed 15 of 16 and reproduced the date-only assertion failure at line 633. The lecturer's contract checker passed 232 of 232 examples in its default mode on `9dafd39`, with a fresh seed before each contract file.

### Mailpit acceptance

Verified R9 on `resume/integration` at `b4b456b` with Node 22.24.0, disposable PostgreSQL 17.12, Mailpit 1.35.1 and `APP_NOW=2026-10-23T17:00:00+07:00`. Each scenario started from a fresh seed and an empty mailbox. Counts were checked through the Mailpit API.

| Check | Observed result |
|---|---|
| Due reminder | The first `npm run reminders` sent one message. Mailpit went from 0 to 1. The message reached the booking customer's demo address and included GS-1022, 24/10/2026, 16:30–17:30 and Phòng A. The customer's `GS-1022-R1` changed from `Chờ gửi` to `Đã gửi`. |
| Second run | The worker reported zero sent. Mailpit still held exactly one message with the same message ID. |
| Cancellation before sending | Thảo cancelled GS-1022 through `PATCH /api/bookings/GS-1022` and received HTTP 200. The unsent reminder disappeared from the customer's list. The worker reported zero sent, and Mailpit remained empty. |

### Browser, persistence and history checks

These checks ran from `resume/integration` at `d844072`.

| Check | Observed result |
|---|---|
| Browser at 360, 768 and 1280 px | Served the existing `client/dist` through a loopback proxy to Express and PostgreSQL 17. At each width, Edge loaded the public catalogue, customer chat and booking gallery, admin conversation and booking controls, staff jobs, and Superadmin accounts and settings. Tested pages had no horizontal page overflow. The three-width run checked screens and navigation. The sandbox payments were verified in the separate manual walkthrough. |
| Persistence after restart | Before restarting Express, saved a customer chat message, moved GS-1022 to 18:00, and uploaded a private PNG preview. After restart with the same PostgreSQL database and upload storage, the browser showed the message and moved time and retrieved the preview bytes. The startup log showed no new seed during restart. |
| History secret scan | Checked reachable history in the integration and preserved C5a checkouts, covering the seven GitHub branch tips. One GitHub-only tip was checked using its changed blob and its already-scanned parent. No committed secret-bearing environment filename or credible match was found for the configured token, key and credential URL patterns. One historical PostgreSQL URL match in `server/.env.example` used placeholders. The content scan covered text blobs and did not inspect binary contents or perform live credential validation. |

## 9. Product owner decisions

No independently linked decision is included here.

## 10. Not done

A replay of every browser write and sandbox payment at each of the three viewport widths remains outstanding. The manual VNPay evidence covers both successful installments on GS-1024 and the final delivery state.

## Manual business checks

Run each sequence on a fresh disposable seed. These are instructions for a reviewer and have not been executed as part of this documentation update. Obtain a session through `POST /api/auth/login` using the demo account table. The `{{token:...}}` notation follows the API contract.

### Catalogue and scheduling

1. Send `GET /api/catalog` and compare the package prices with the catalogue contract.
2. Sign in as `thao` and follow the examples in `docs/api/04-schedule.md` for 24 October. Check the busy make-up artist and the suggested free time.
3. Follow the proposal and answer examples in `docs/api/03-conversations.md` and `docs/api/04-schedule.md` as the respective demo users. Create the booking using `POST /api/bookings` as `thao` after agreement.
4. Read the new booking with `GET /api/bookings/:id`. For the standard GS-1024 example, compare the price 1,800,000đ, deposit 540,000đ and remainder 1,260,000đ.

### Photos and delivery

1. On a fresh seed, follow `docs/api/08-photos.md` for GS-1019 to read the gallery as `linh`.
2. Save a selection with `PUT /api/bookings/GS-1019/selection` using photo IDs from that response. Read the gallery again and compare the selected count with the package limit.
3. Follow the final-link and receipt examples in `docs/api/05-bookings.md` on a suitable fully paid booking. Record any unavailable prerequisite instead of changing the seed.

### Reminders

1. Read `GET /api/reminders` as `customer2` on a fresh seed and compare the order and text with `docs/api/09-reminders.md`.
2. With a local mail catcher configured, run `npm run reminders` twice. Compare message counts after each run. Record the actual result and any failure.
