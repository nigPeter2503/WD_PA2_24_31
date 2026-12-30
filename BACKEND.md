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

`server/db/schema.sql` defines the schema. Users have credentials and roles. Settings and daily breaks describe operating hours. Services, packages and extras describe pricing. Conversations contain messages and proposals with milestones. Bookings link agreed proposals to customers, extras and milestones. Jobs assign staff to bookings. Photos belong to bookings and retain selection state. Payments belong to bookings, with results, receipts and applications tracked separately. What an Admin records about a payment that needs review is a row of `payment_settlements`, and the results it covers point to it. Reminders link to bookings.

The schema is version 2 since 29 December 2026. `npm run seed` refuses a database with version 1 and leaves it unchanged, so use a new empty database.

## 5. Rules and checks

Each row names the tests that prove the rule and requests that show it by hand. The requests need a fresh seed and a session from `POST /api/auth/login`. The named files with examples are in `docs/api/`. Run one file with `npm exec -c "node --test test/<file>"` in `server/`.

| Rule | Implementation in `server/src/` | Test file and test name | Requests that show it |
|---|---|---|---|
| R1 | `schedule.js` | `c3-schedule.test.js`: "R1 a clash at 09:00 names Mai and her hours, and both offered times are free and can be proposed" | As `thao`, `POST /api/schedule/check` for 24/10/2026 at 09:00, then at 14:00: the first two check examples of `04-schedule.md`. |
| R2 | `answers.js`, `bookings.js`, `conversation-start.js` | `c4-bookings.test.js`: "R2 a booking is refused until the customer agrees, and is then created exactly once"<br>`c9d-new-conversation.test.js`: "R2 a customer whose booking was cancelled can agree to a new time and get a new booking" | `POST /api/bookings` for `c-linh` before and after `POST /api/proposals/c-linh-p1/answer`: the start of `05-bookings.md`. Its last two examples cancel GS-1024 and open `c-linh-2`. |
| R3 | `pricing.js`, `payments.js` | `c4-bookings.test.js`: "R3 the server prices the booking from the agreed package, whatever amounts and fields the request holds"<br>`c6a-payments.test.js`: "R3 E16 starts the seeded deposit at the server amount and only saves the attempt" | As `linh`, `POST /api/bookings/GS-1018/payments` with an `amount` in the body: the answer keeps 207,000đ (`06-payments.md`). |
| R4 | `payment-confirmation.js`, `payment-settlement.js` | `c6b-deposit-confirm.test.js`: "R4 E18 confirmed GS-1024 deposit records one receipt, holds the slot and creates both jobs and one reminder"<br>`c9c-settlement.test.js`: "R4 an Admin applies a reviewed deposit after moving the booking to a free time" | Pay the deposit of GS-1024 in the sandbox, then read `GET /api/bookings/GS-1024` as `linh`, `GET /api/jobs` as `tuan` and `GET /api/reminders` as `linh`. |
| R5 | `photo-selection.js` | `c7c-selection.test.js`: "R5 Premium accepts exactly 30 photos and refuses 31 without changing the saved choice" | As `linh`, `PUT /api/bookings/GS-1019/selection` with 30 and then 31 ids: `08-photos.md`. |
| R6 | `payments.js`, `booking-delivery.js`, `booking-changes.js` | `c6c-remainder.test.js`: "R6 E16 checks deposit, completed shoot and a nonempty choice"<br>`c9a-moved-shoot.test.js`: "R6 a moved booking needs its new shoot done before the remainder"<br>`c5b-delivery.test.js`: "R6 Khánh receives GS-1020 exactly once, and only after Thảo added its final link" | As `linh`, choose one photo of GS-1019 and start its remainder: 201. On a fresh seed, first move GS-1019 to a later day as `thao` with `PATCH /api/bookings/GS-1019`: the same start is 409. |
| R7 | `booking-changes.js`, `booking-reminders.js` | `c5a-booking-changes.test.js`: "R7 a move into a busy room is refused with its reason, and a free move releases the old time and holds the new one"<br>`c5a-race-verification.test.js`: "R7 concurrent moves for the same photographer allow exactly one booking"<br>`c9a-moved-shoot.test.js`: "R7 moving a finished shoot away and back leaves its work to be done again" | As `thao`, `PATCH /api/bookings/GS-1022` to a busy and to a free time (`05-bookings.md`), then `GET /api/resources?date=2026-10-24`. |
| R8 | `payments.js`, `payment-confirmation.js`, `payment-settlement.js` | `c6b-deposit-confirm.test.js`: "R8 E18 concurrent copies of a signed result apply the deposit once"<br>`c9b-seen-schedule.test.js`: "R8 a deposit started for a time that has changed is refused and creates no attempt"<br>`c9c-settlement.test.js`: "R8 an Admin closes an expired attempt as not received, then the customer starts a new deposit" | As `linh`, `POST /api/bookings/GS-1018/payments` twice gives the same payment, and with an outdated `date` and `time` gives 409. A success without a signature on `POST /api/payments/confirm` is 400 (`06-payments.md`). |
| R9 | `reminders.js` | `c8b-reminders.test.js`: "R9 one invocation delivers multiple due reminders"<br>`c8b-reminders.test.js`: "R9 two overlapping workers send once without blocking booking reads"<br>`c9e-finished-reminder.test.js`: "R9 a finished booking gets no reminder and the due one of another booking still goes out" | With Mailpit, run `npm run reminders` twice, then `GET /api/reminders` as `customer2`. See the Mailpit acceptance below. |
| S1 | Every query in `server/src/` takes its values as parameters | `c1-auth.test.js`: "S1 SQL in a sign-in field never signs in, breaks the server or changes data"<br>`c3-schedule.test.js`: "S1 quotes and wildcards in the date, the ids and the text are only data" | `POST /api/auth/login` for `linh@gradstudio.test` with the password `' OR '1'='1`: 401. |
| S2 | `config.js`, `auth.js`, `payment-view.js` | `c1-auth.test.js`: "S2 sign-in uses the configured JWT_SECRET and the app refuses to be built without one"<br>`c6a-payments.test.js`: "S2 E17 and booking reads show payment state without gateway fields or a redirect" | Send a made-up token: 401 (`01-auth.md`, last example). `server/.env.example` has no value for a secret. |
| S3 | `app.js` | `c1-auth.test.js`: "S3 a sign-in from another origin succeeds without allowing that origin" | `POST /api/auth/login` with the header `Origin: https://example.org`: the answer has no `Access-Control-Allow-Origin`. |
| S4 | `auth.js` and the reads of each module | `c7b-photos.test.js`: "S4 E21 shows a gallery only to its customer, its staff and the Admins"<br>`c9c-settlement.test.js`: "S4 only an Admin settles a payment and a refusal changes nothing"<br>`c9d-new-conversation.test.js`: "S4 only a customer opens a conversation and only for themself" | As `linh`, `GET /api/bookings/GS-1022/photos`: 404. As `linh`, `POST /api/payments/pay-1018-1/settle`: 403. |
| S5 | `photo-upload.js` | `c7b-photos.test.js`: "S5 refuses a file whose first bytes are not those of its declared PNG or JPEG type" | As `tuan`, `POST /api/bookings/GS-1022/photos` with an HTML file declared as JPEG: 400 (`08-photos.md`). |

## 6. Uploads

Staff upload preview photos to assigned bookings. Files are stored under generated names in `UPLOAD_DIR`. See `docs/api/08-photos.md` for accepted formats, limits and access rules.

## 7. Sign-in

The client keeps the session in local storage so it survives reloads. Signing out clears the session. The server issues an eight-hour JWT.

## 8. Payments and reminders

VNPay sandbox is the configured gateway. The browser returns the signed result to the API for verification. Provide sandbox settings privately through the environment. Run `npm run reminders` in `server/` to process due reminders using SMTP. Uncertain deliveries require review.

### Payments that need review

A payment needs review when money may have been taken but the booking could not take it, for example because the schedule changed or the attempt expired without an answer. It blocks new payments of the booking until an Admin records one of three outcomes with `POST /api/payments/:id/settle` (`docs/api/06-payments.md`): no money arrived, apply the confirmed money to the present schedule, or the money was given back. The server checks the slot again before it applies a deposit, and the shoot and the choice of photos before it applies a remainder. The app never moves money: the studio gives it back outside the app and then records it.

### Manual VNPay sandbox evidence

On 28 December 2026 Minh verified the success path on one booking, `GS-1024`, using the built client and the Express API. The screenshots supplied by the team show both installments and the final delivery state.

| Check | Observed result |
|---|---|
| G7 deposit | `pay-1024-1` succeeded for 540,000 VND. The booking showed `Đã đặt lịch` and `Đã cọc 30%` after the deposit. |
| G9 remainder | After photo selection, `pay-1024-2` succeeded for 1,260,000 VND. The booking showed `Đã thanh toán đủ`. |
| G9 delivery | The customer confirmed receipt. The booking showed `Hoàn thành`, confirmed receipt and displayed the final photo link. |

On 30 December 2026 some of the payment flows of 29 December ran on `sandbox.vnpaytest.vn`, with a fresh seed and the code of `8d89cfb` in a local Docker setup. The commits after it, up to `dcc03e4`, change documents only. Đạt did the first three rows by hand. An assistant did the last one at Đạt's request, with the NCB test card that VNPay publishes. Times are ICT.

| Check on 30 December 2026 | Who | Observed result |
|---|---|---|
| Schedule changed while the customer's page is open | Đạt | GS-1018 moved from 10:00 to 11:00. The payment button on the old page answered "Lịch chụp đã đổi sang 11:00 ngày 30/10/2026" and did not open the gateway. |
| Payment started and left | Đạt | `pay-1018-1`, 207,000 VND, started at 13:15:40. The gateway showed the right amount. Nothing was paid, and no result came back before it ended at 13:30:40. |
| Failed payment | Đạt | `pay-1019-2`, 1,260,000 VND, came back as failed at 13:18:35. GS-1019 stayed `Đã cọc 30%` and the app offered another attempt. Whether it was cancelled or refused on the gateway's page was not recorded. |
| Payment after a failure | Assistant | `pay-1019-3`, 1,260,000 VND, succeeded at 13:22:41. GS-1019 became `Đã thanh toán đủ`. |

Not run in the sandbox: the settlement of a payment without a result, the same returned text sent again, a changed amount, a changed or missing signature, and a result sent by another customer or the Admin. The server's tests cover them with results that they sign themselves.

### Integration checks

The R7/R9 integration source at `9dafd39` passed 244 of 244 tests with the corrected C5a expectation. The separate replay of the original C5a test at `551d7dc`, a commit of an earlier checkout that is not in this repository, passed 15 of 16 and reproduced the date-only assertion failure at line 633. The lecturer's contract checker passed 232 of 232 examples in its default mode on `9dafd39`, with a fresh seed before each contract file.

The fixes of 29 December 2026 ran on Node 22 and PostgreSQL 17 with disposable databases. Each new test file failed from a clean copy of its own commit and passed with the code after it.

| Check on 29 December 2026 | Observed result |
|---|---|
| Full suite | 267 of 267 passed. Before the fixes, `fb8d0ab` passed 244 of 244. |
| New tests before their code | `c9a` 0 of 2, `c9b` 0 of 3, `c9c` 0 of 11, `c9d` 0 of 5, `c9e` 0 of 2. |
| First committed version of each test file | At `9b75e9e` every file but one was unchanged since its first commit. The first `c5a-booking-changes.test.js` (`30c334c`) gives 15 of 16 on the final code when GS-1019 wins its race test, and 16 of 16 when GS-1022 wins. The next section explains why. |
| Lecturer's contract checker | 246 of 246 examples as written, both with all files on one seed and with a fresh seed for each file. The tool also prints a note where a value differs: five for the image files, whose content the contract does not show, and one for a topic in `03-conversations.md` that `1f8c477` had changed by mistake. `8cf312e` puts the topic back. |
| Browser | The new customer, Admin and staff screens ran against the built client, Express and PostgreSQL. The gateway results were signed by a local script with a test key, not by VNPay. Nine pages had no horizontal overflow at 360 px. The nine pages are not listed by name. On 30 December an assistant therefore opened 17 pages of the four roles at 360, 768 and 1280 px on the code of `8d89cfb`: the home page of each role, both chats, the Admin's conversation list, the booking lists, GS-1018 and GS-1019 as customer and as Admin, a payment result, the photo page of the staff, the Admin accounts and the settings. None had a horizontal overflow. Apart from signing in, no form was sent. |

### The C5a expectation that changed

`454b09d` (2026-12-27) changed one expectation of `c5a-booking-changes.test.js`. In its race test two bookings ask for the same photographer at once. When GS-1019 wins, it goes to another day at the same time. The first version expected `booking_milestones`, `bookings` and `jobs` to change. The current one expects `bookings` and `jobs`.

- **The old list was wrong.** The date is `bookings.shoot_date`. `booking_milestones` holds the times, people and room, and this move leaves them as they are.
- **The rule did not change.** R7, the contract and the schema stayed the same, so the edit went against the team's own rule of `7f3981f`: a test changes only when the rule itself changed. Minh proposed the change, because the wrong list blocked C5a.
- **The test did not become weaker.** It still compares the list exactly. The table shows runs in which GS-1019 was made to win, with deliberate faults in temporary copies of the code at `9b75e9e`.

| Fault | Current version | First version |
|---|---|---|
| None | 16 of 16 | 15 of 16, refuses correct code |
| Milestone times stored one second late | 15 of 16, the list catches it | 16 of 16, the fault is accepted |
| The version of a sent reminder raised | 14 of 16, caught | 14 of 16, caught |

The current version catches the first fault only when GS-1019 wins the race.

### Tests and the code they guard

Every test file ran at its own first commit, and the same version again at the commit with its code. No file passed a single test at its first commit, and none failed because of the environment. Node 22.24.0, PostgreSQL 17.12, a new database for each run, 29 December 2026.

| Test file | Tests | Red at | Green at | Why it was red |
|---|---:|---|---|---|
| `c1-auth` | 12 | `b7de1bb` | `5af6b5e` | no endpoint |
| `c2a-conversations` | 23 | `c3d68f6` | `5e4fd8c` | no endpoint |
| `c2b-answers` | 10 | `f0a85c5` | `840609d` | no endpoint |
| `c3-schedule` | 23 | `107a8fc` | `f7b7557` | no endpoint |
| `c4-bookings` | 19 | `4cfbb4c` | `4e3ee16` | no endpoint |
| `c5a-booking-changes` | 16 | `30c334c` | `9dafd39` | no endpoint. Green only when GS-1022 wins the race, see above |
| `c5a-race-verification` | 4 | `8fbe561` | `9dafd39` | no endpoint |
| `c5b-delivery` | 14 | `7bcc7de` | `d78e304` | no endpoint |
| `c6a-payments` | 11 | `0f077aa` | `7a051c2` | no endpoint |
| `c6b-deposit-confirm` | 18 | `765e6b7` | `9a9f9f2` | no endpoint |
| `c6c-remainder` | 11 | `b948c55` | `30105f3` | the payment route did not know the remainder |
| `c7a-jobs` | 15 | `d91fd84` | `1fdac5a` | no endpoint |
| `c7b-photos` | 22 | `3a73045` | `6ec9901` | no endpoint |
| `c7c-selection` | 12 | `b75d334` | `fe6f4fd` | no endpoint |
| `c8a-admin-settings` | 19 | `997a68b` | `309e1d9` | no endpoint |
| `c8b-move-delivery` | 1 | `9c2143c` | `9dafd39` | no endpoint, so this red says nothing about the reminder |
| `c8b-reminders` | 14 | `b8762ba` | `d8c30cd` | no endpoint |
| `c9a-moved-shoot` | 2 | `85c4940` | `a379340` | wrong rule: moved jobs stayed `Đã xong` |
| `c9b-seen-schedule` | 3 | `a5f3bc9` | `a2eefaf` | wrong rule: the seen schedule was ignored |
| `c9c-settlement` | 11 | `552b072` | `460d07e` | no endpoint |
| `c9d-new-conversation` | 5 | `54c75c5` | `a8295ec` | no endpoint |
| `c9e-finished-reminder` | 2 | `b455b53` | `d9fe8e3` | wrong rule: finished bookings got a reminder |

A red commit shows that the test can fail. It does not show that no draft of the code existed yet: `AI-LOG.md` names drafts for C5a, `c9c` and `c9d`.

### Mailpit acceptance

Verified R9 on `resume/integration` at `b4b456b` with Node 22.24.0, disposable PostgreSQL 17.12, Mailpit 1.35.1 and `APP_NOW=2026-10-23T17:00:00+07:00`. Each scenario started from a fresh seed and an empty mailbox. Counts were checked through the Mailpit API.

| Check | Observed result |
|---|---|
| Due reminder | The first `npm run reminders` sent one message. Mailpit went from 0 to 1. The message reached the booking customer's demo address and included GS-1022, 24/10/2026, 16:30–17:30 and Phòng A. The customer's `GS-1022-R1` changed from `Chờ gửi` to `Đã gửi`. |
| Second run | The worker reported zero sent. Mailpit still held exactly one message with the same message ID. |
| Cancellation before sending | Thảo cancelled GS-1022 through `PATCH /api/bookings/GS-1022` and received HTTP 200. The unsent reminder disappeared from the customer's list. The worker reported zero sent, and Mailpit remained empty. |
| Finished before sending (29 December 2026, at `d9fe8e3`) | With the reminder of GS-1020 set back to unsent in the database, Thảo added the final link and Khánh pressed Nhận ảnh. The next run sent one message, for GS-1022 only, and a second run sent none. |

The checks were repeated on 30 December 2026 on `main` at `9b75e9e`, with the same versions and the same clock. `8d89cfb` has the same `server/` folder.

| Check on 30 December 2026 | Observed result |
|---|---|
| Due reminder | Mailpit went from 0 to 1. The message reached Khánh's demo address with GS-1022, 24/10/2026, 16:30–17:30 and Phòng A. |
| Second run, and a run after a server restart | Both reported zero sent. Mailpit held the same single message with the same message ID. |
| Cancellation before sending | Thảo cancelled GS-1022 through the API. Two runs sent nothing, and the reminder left the customer's list. |
| Finished before sending | With the reminder of GS-1020 set back to unsent in the database and the booking then finished through the API, a run sent one message, for GS-1022 only. Without finishing GS-1020, the same setup sent two. |
| Move before sending | Moved to 18:00: nothing at 17:00, one message with the clock at 18:00. Moved to 13:00: one message at once. Each message had the text of the customer's list. |
| Move after sending | No second message. The list kept the text that was sent. |

The due reminder, the second run and the run after a restart gave the same result at `20fe913` on `pa5/quality-gates`, where the server code is reformatted. Two runs at once, a mail server that refuses and an unknown outcome were not run with Mailpit. `c8b-reminders.test.js` tests them with a mail server of its own. A changed setting and a run that stops before contact were not run with Mailpit either.

### Browser, persistence and history checks

These checks ran from `resume/integration` at `d844072`.

| Check | Observed result |
|---|---|
| Browser at 360, 768 and 1280 px | Served the existing `client/dist` through a loopback proxy to Express and PostgreSQL 17. At each width, Edge loaded the public catalogue, customer chat and booking gallery, admin conversation and booking controls, staff jobs, and Superadmin accounts and settings. Tested pages had no horizontal page overflow. The three-width run checked screens and navigation. The sandbox payments were verified in the separate manual walkthrough. |
| Persistence after restart | Before restarting Express, saved a customer chat message, moved GS-1022 to 18:00, and uploaded a private PNG preview. After restart with the same PostgreSQL database and upload storage, the browser showed the message and moved time and retrieved the preview bytes. The startup log showed no new seed during restart. |
| History secret scan | Checked reachable history in the integration and preserved C5a checkouts, covering the seven GitHub branch tips. One GitHub-only tip was checked using its changed blob and its already-scanned parent. No committed secret-bearing environment filename or credible match was found for the configured token, key and credential URL patterns. One historical PostgreSQL URL match in `server/.env.example` used placeholders. The content scan covered text blobs and did not inspect binary contents or perform live credential validation. |

Persistence and history were repeated on 30 December 2026 on `main` at `9b75e9e`, through the API and without a browser.

| Check on 30 December 2026 | Observed result |
|---|---|
| Server restart | A customer message, the move of GS-1022 to 18:00, two private previews (JPEG and PNG), a photo choice and a new conversation were the same after a restart without a new seed. The images came back with the same SHA-256. |
| PostgreSQL restart | With the data kept and the server still running, every answer, the rows of all 28 tables and the uploaded files were the same. |
| Sign-in after a restart | A token from before the restart still worked with the same `JWT_SECRET`. With another `JWT_SECRET` it got 401. |
| History secret scan | 208 commits of the 11 GitHub branches and the pull requests, with 835 file versions: no key or password of a real service. The matches were demo accounts, test values and placeholders. The contents of 28 binary files and the text of pull request 3, which GitHub answered with 404 at that time, were not read. A second scan the same day covered 225 commits and looked for 32 capital letters in a row, a form that a signing key can have, because the first patterns could miss a key without digits. It found nothing. A third scan on 30 December at 18:13 covered the text changes of 301 commits, on `main` and the six PA#5 branches up to `4f5a07e`. It looked for private key blocks, tokens of known providers, 32 capital letters or digits in a row, values next to the names of our secret variables, and database URLs. It found no key or password of a real service. No environment file was ever added except `server/.env.example`. |

Both restarts were clean stops. A crash or a power cut was not tried.

## 9. Product owner decisions

No independently linked decision is included here.

## 10. Not done

A replay of every browser write and sandbox payment at each of the three viewport widths remains outstanding. The sandbox evidence in section 8 does not say at which width it ran.

The changes of 29 December 2026 leave these points open:

- The product owner has not confirmed the settlement of payments, the new conversation after a booking has ended, or that a customer can have one open conversation only.
- A sent reminder is not sent again after a move. The customer's screen says that the schedule has changed, but no second e-mail goes out.
- The server still accepts a make-up extra without a make-up artist in the agreed schedule. The Admin's screen only warns about it.
- Two people who change the same booking or the settings at once are not warned: the later save wins.
- An Admin cannot withdraw a waiting proposal, and a customer can still agree to a time that was taken since. The deposit then refuses it.
- After a change of the opening hours the settings screen reminds the Superadmin of existing bookings, but it does not list them. A customer whose waiting booking is now outside the hours is told that the time is no longer free.
- The settlement of a payment has not run against the VNPay sandbox.
- No test covers a booking that is cancelled while its previews are being uploaded. The contract asks for 404 and no stored file (`08-photos.md`).
- One failed payment came back from the VNPay sandbox. Cancelling and a refusal by the bank were not tried apart from each other there.
- `npm run seed` and `npm test` empty any unchanged version 2 database of this app, without a question. The demo needs a database of its own.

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
