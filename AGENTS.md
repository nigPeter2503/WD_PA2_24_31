# AGENTS.md

Rules for every assistant and team member working on **GradStudio PA#4 (Express back end)**, CSC13008.
This is the one canonical rules file. It states constraints. It never grants permission to act.

## 1. Authority, milestone and ownership

When sources disagree, follow this order:

1. The PA#4 rubric and the lecturer's written clarifications.
2. The GradStudio final project brief.
3. The contract in `docs/api/`, for everything the API answers and the client calls.
4. This file.

- A product-owner decision counts only when `BACKEND.md` (or `FRONTEND.md`) links the post. It cannot waive a rubric rule or a step of G1–G11.
- Deadline: the rubric prints 2026-12-16, 22:00. The project owner reports an extension to **2026-12-23, 22:00 ICT**. Do not assume any other extension.
- Nguyễn Đức Đạt (24120037) is the project owner and does all PA#4 implementation. The team roster stays as listed in `FRONTEND.md` section 1.
- The project owner sends every work order by hand. An assistant never dispatches, starts or messages another session or agent.
- One editing task at a time in a working tree.
- State what is planned, built and verified separately. Never describe planned work as done.

## 2. Repository layout

`server/` and `BACKEND.md` are created by later authorized tasks.

| Path | What it holds |
|---|---|
| `server/package.json`, `server/package-lock.json` | Server manifest and committed lockfile |
| `server/.env.example` | Every variable the server reads, with placeholders only |
| `server/src/` | Modules: configuration, routes, middleware, services, data access |
| `server/db/` | The versioned schema |
| `server/test/`, `server/test/fixtures/` | HTTP tests and their tracked fixtures |
| `server/uploads/` | Runtime uploads, never committed |
| `docs/api/`, `docs/api/fixtures/` | The contract, and tracked files its examples send |
| `client/`, `client/dist/` | The React app and the build the grader serves. Git ignores `dist/`, so rebuild it before zipping |
| `mock/` | The PA#3 mock, kept as history. It is not the PA#4 back end |
| `BACKEND.md` | Team, run steps, accounts, data model, checks, uploads, sign-in, payments, decisions, not done |
| `FRONTEND.md` | Client run steps, demo accounts, routes |
| `brief.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md` | Prompts, task log and self-assessment |
| `PROTOTYPE.md`, `screenshots/`, `checks/`, other `docs/` files | Earlier milestone evidence |

## 3. Approved stack

- **Server:** Node 22 with ES modules, Express 5, PostgreSQL 17 through `pg`, `jsonwebtoken`, `multer`, `nodemailer`. Built-in `crypto.scrypt` for passwords and `process.loadEnvFile()` for the environment file.
- **Tests:** `node:test`, with `supertest` as a dev dependency.
- **Client:** React 18, Vite, JavaScript, `react-router-dom` with `HashRouter` and `base: './'`, plain CSS with the tokens in `client/src/styles/tokens.css`. No form library, UI kit, CSS framework, CDN or other JavaScript framework.
- Approving the stack does not approve an installation. Adding, updating or removing any package needs the owner's permission for that package.
- **Never add a package with an install script**, directly or transitively. The grader installs with `npm ci --ignore-scripts`.
- The server lockfile must be committed with the manifest. Never edit a lockfile by hand.
- One module reads the environment. No other file touches `process.env`. The server finds the database through `DATABASE_URL` and nothing else.

## 4. Never

- Never commit `.env`, `marking.env`, a credential, a token, payment data or an uploaded file.
- Never put a secret in code, including a fallback such as `process.env.JWT_SECRET || '...'`.
- Never use `cors()` with no options, `Access-Control-Allow-Origin: *`, or an echo of the caller's origin.
- Never build a query from strings, whether by template or by `+`.
- Never edit, skip, delete or weaken a test to make it pass.
- Never change the contract, the seed or the mock to hide a failure.
- Never trust a role, price, amount or payment result sent by the browser.
- Never print or log passwords, tokens, secrets, raw gateway parameters or `Authorization` headers.
- Never fabricate a check result, a RED run, a screenshot or a log entry.
- Never run a destructive reset, drop a database, or point tests or the seed at a database that is not disposable.

## 5. Contract first

- `docs/api/` is authoritative. The server implements exactly its endpoints. If something is missing or wrong, stop and report it.
- Order: the contract change is reviewed and committed, then its tests, then the code that depends on it.
- Every changed contract file gets a dated line under its own `## Changes` saying what changed and why, and a line stating the setup its examples need.
- **Each contract file and each `BACKEND.md` check works alone on a fresh seed.** When it needs a state the seed lacks, it first creates that state through the API. A step only the gateway can produce may be shown by its refusals, and the file says so.
- The agreement sequence to repeat is: proposal (`docs/api/03-conversations.md:463`), customer agrees (`03-conversations.md:631`), booking created (`05-bookings.md:72`). These are PA#3 line numbers. Recheck them after an edit.
- GS-1024 is not in the seed. It is created by that sequence.

**One error shape** for every error, from one error handler, with no stack trace:

```json
{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"time": "…"}}}
```

- `fields` appears only on 400, with one Vietnamese message per invalid field and all invalid fields at once.
- Checks run in this order: 401, 403, 404, 400, 409. A record the caller may not see answers 404, as the contract states.
- Validate every body, path and query value before use. Broken JSON is 400, a missing path id is 404. Bad input never causes a 500.
- A field the contract does not list is ignored and never stored.

**Planned contract changes, not yet approved or implemented:**

- The PA#3 example at `docs/api/06-payments.md:299` lets the browser report `success` or `failed` without a signature. That is acceptable only for the mock. R8 forbids it. An approved contract change must replace `POST /api/payments/:id/complete` with an endpoint that verifies the gateway's signed result.
- An endpoint that serves a private preview file with access checks must be added.
- The PA#3 text that allows the remainder any time after the deposit must change to match R6.

## 6. Business rules R1–R9

Each rule holds for a request sent straight to the API. Hiding a button enforces nothing.

| Rule | What the server must hold |
|---|---|
| **R1** Clash check | Check by person and by room. A refusal names who or what is busy and when, and offers a free time. `Đã đặt lịch` blocks its people and room. `Chờ cọc 30%` does not. |
| **R2** Agreement first | Creating a booking before the customer agreed to the time is 409. Afterwards it is created once, linked to the conversation, in `Chờ cọc 30%`. |
| **R3** Server pricing | Price comes from the package and allowed extras. The server computes the 30% deposit and the remainder. A price or amount in a request is refused or ignored. |
| **R4** Deposit holds the slot | A confirmed deposit rechecks people and room. If free, the status change, staff jobs and one reminder are written in one transaction. If taken, the booking stays `Chờ cọc 30%` with a reason. A failed payment changes nothing. |
| **R5** Photo choice | Only the booking's customer chooses, only from that booking's previews, without duplicates, up to the package limit (30 for GS-1024). |
| **R6** Steps in order | The remainder needs a completed shoot **and** a saved, nonempty photo choice, checked when payment starts and again when it is confirmed. `Nhận ảnh` needs full payment and the final file link. Any other status jump is 409. |
| **R7** Move and cancel | A move runs R1 at the new time and refuses a clash with its reason. A successful move or a cancellation releases the old people and room and updates or stops the unsent reminder. |
| **R8** Real gateway | See section 8. |
| **R9** Reminder e-mail | One e-mail per reminder to the customer's address, naming the booking, time and place, and listed in the customer's account. Running again sends nothing new. A cancelled booking gets none. |

Occupancy changes (deposit, move, cancel, opening hours) take the shared scheduling lock first, then re-read the state. Do no network call, e-mail or hashing while holding a lock.

## 7. Security S1–S5 and sign-in

| Flaw | What the server must do |
|---|---|
| **S1** Injection | Pass all request data as query parameters. Check sort and filter field names against a fixed list. |
| **S2** Secrets | No secret in any commit on any branch. Without `JWT_SECRET` the server stops with a message. `.env.example` holds placeholders only. |
| **S3** CORS | The Vite proxy makes CORS unnecessary. Do not add CORS middleware without an approved need. Any allowed origin must come from configuration. |
| **S4** Ownership | Check role **and** record ownership or assignment on every read, write, list and private file. A denial changes nothing. |
| **S5** Uploads | Limit bytes, file count and form parts. Check the first bytes, not the name or declared type. Store under a generated name inside `UPLOAD_DIR`, outside `server/src/`. Keep nothing from a refused upload. Serve with an image content type, only to allowed people. |

- Passwords are stored as salted scrypt hashes. A wrong password and an unknown e-mail give the same answer.
- Verify the JWT signature with an explicit allowed algorithm. Never rely on `jwt.decode`. Tokens expire after **eight hours**, within the rubric's 24-hour limit.
- A missing, expired, edited, `alg: none` or wrongly signed token is 401.
- The role comes from the verified token, never from a body, URL or form.
- The client keeps the session in `localStorage`. Signing out clears it. A 401 for the current session clears it and sends the user to sign-in **with a message explaining why**. A late 401 from an older session must not end a new one. A 500 never signs anyone out.

## 8. Payments and reminders

**Gateway (R8).** VNPay sandbox is the chosen gateway, conditional on working sandbox access. Neither access nor a live payment has been verified. A simulated payment never counts as R8 evidence.

- The server sends an amount derived from the booking. It confirms a payment by verifying the signature on the result the gateway returns through the browser. The lecturer confirmed this is sufficient. QueryDR is optional, and a public IPN is not needed for grading.
- Compare merchant, reference, amount and owner with the stored attempt. Refuse a changed amount or a missing or altered signature.
- The same result sent twice is applied once. The second answer is a success or 409, never 500, and changes nothing.
- A cancelled or failed payment changes no status, job, reminder or occupancy.
- Keep one active attempt per installment. **An unknown result stays unknown.** Expiry alone never turns it into a failure or permits a second charge. Keep it for review.
- Record verified money separately from holding the slot. If money arrives but the slot is gone, keep the receipt, block further payment and flag the booking for review. Refunds are handled outside the app.
- Both the 30% and the 70% payment need a real sandbox check.

**Reminders (R9).** `npm run reminders` sends what is due. If a send may already have reached the SMTP server, set it aside for review. Never resend it automatically.

## 9. Environment variables

Names and purposes only. Never write a real value in the repository, a prompt or a log.

| Name | Purpose |
|---|---|
| `PORT` | Port the server listens on, on every interface |
| `DATABASE_URL` | The only way to find the database |
| `JWT_SECRET` | Signs and verifies tokens. No default |
| `APP_NOW` | The story's current time, for business dates and due reminders. Token expiry and gateway dates use the real clock |
| `UPLOAD_DIR` | Private folder for uploaded files |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Mail server connection |
| `MAIL_FROM` | Sender address of reminders |
| `VNP_TMN_CODE` | VNPay merchant code (conditional) |
| `VNP_HASH_SECRET` | VNPay signing secret (conditional) |
| `VNP_PAY_URL` | VNPay sandbox payment page (conditional) |
| `VNP_RETURN_URL` | Where the gateway returns the browser (conditional) |

- The proposed return address is `http://localhost:4173/payment-return.html`. It is a future integration requirement and does not exist yet. The page only hands the signed result to the server.
- Values already set in the environment win over the file.
- Real sandbox credentials go in `marking.env`, outside Git and beside the submitted zip. An assistant never opens or creates `.env` or `marking.env`.

## 10. Product story and exact literals

- Linh wants a Tốt nghiệp cá nhân shoot with make-up on 24/10/2026 at 09:00. Make-up artist Mai is busy 08:00–12:00, so it clashes. The studio proposes make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B.
- Thảo creates **GS-1024**: Gói Tốt nghiệp Premium, 1.800.000đ, deposit 540.000đ, remainder 1.260.000đ.
- Conversation statuses: `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`.
- Booking statuses: `Chờ cọc 30%`, `Đã đặt lịch`, `Hoàn thành`, `Đã hủy`. Never `Đã xác nhận`.
- All other status values and messages are exactly those in `docs/api/README.md`, diacritics included.
- Never say the studio holds a slot before the deposit succeeds.
- Demo account names: `linh`, `customer2`, `thao`, `mai`, `tuan`, `staff3`, `superadmin`. The seed, `FRONTEND.md` and `BACKEND.md` must agree.
- Code, comments and documentation are in English. Product text stays in Vietnamese.

| Step | Role | What must work |
|---|---|---|
| G1 | Visitor | Home and catalogue without signing in |
| G2 | Everyone | Sign in, land on the role's home, sign out |
| G3 | Customer | Chat or send a booking request |
| G4 | Admin | Conversation list with statuses, open one and reply |
| G5 | Admin | Clash check with reasons and a free time, propose a time |
| G6 | Customer, Admin | Agree or decline. `Tạo booking` stays disabled, with the reason, until agreement |
| G7 | Customer | Bookings, deposit through the gateway, reminders |
| G8 | Staff | Assigned jobs, job status, preview uploads |
| G9 | Customer | Choose photos, pay the remainder, `Nhận ảnh` |
| G10 | Admin | Payment status, move or cancel, final file link |
| G11 | Superadmin | Admin accounts and system settings |

## 11. Client rules

**API and routing**

- Call relative `/api` paths only, and only endpoints in the contract. Vite forwards `/api` to `http://localhost:3001` in `server.proxy` and `preview.proxy`.
- Main-flow data comes from the API, never from components. Show the server's own reason for a refusal.
- Keep `HashRouter` and the role guards. Signed out: go to sign-in, then return to the asked-for route. Wrong role: a no-access message. Unknown path: not found.
- `FRONTEND.md` lists real paths that open directly and after a reload. A route that needs earlier steps says so and shows a message when opened early.
- Navigate with links. The Back button works. No `href="#"` and no missing route.
- Show the dates the API returns, even past ones.

**Data states**

- Every data screen has loading, empty and error states, including nested lists.
- **One `Thử lại` per screen reloads every read of that screen once.** It never repeats a write, a booking or a payment, and never reloads the page.
- No polling and no duplicate requests. Cancel outdated requests in the effect's cleanup. After a write, update the screen from the API's answer.

**Forms and accessibility**

- Every input has a visible label. Errors sit next to the field, tied with `aria-describedby`. Fields from a 400 go to their inputs. Typed text survives an error. Submit cannot fire twice.
- The sign-in screen has exactly one e-mail or text input and one password input.
- Use landmarks, one `<h1>`, no skipped heading level, `alt` on every image, visible focus. `<button>` acts, `<a href>` navigates.

**Layout and style**

- Check 360, 768 and 1280 px. No horizontal page scroll and no `overflow-x: hidden` to hide it. Wide tables and calendars scroll in their own wrapper.
- At 360 px standalone controls are at least 44 px tall. Body text is at least 16 px, with 4.5:1 contrast.
- Spacing and radius come from the tokens. No `!important`. Never convey a clash by colour alone.
- No photos of real people, no demo controls, no lorem ipsum.

**React code**

- Function components, one per file, named after the file. Complete effect dependencies with cleanup. Stable unique keys. Never mutate state.
- One auth context, and no other global state without permission. No `dangerouslySetInnerHTML`, direct DOM manipulation or leftover `console.log`.
- 2-space indent, single quotes, semicolons, `handleXxx` handlers, `isXxx`/`hasXxx` booleans.

## 12. Permission boundaries

- An assistant edits only the paths the current work order names. If another file is needed, stop and report it.
- These need the owner's explicit permission in the current order: installing packages, running the server or tests, reaching a database or network service, creating or moving folders, and editing `docs/api/`, `mock/`, `server/test/`, `AGENTS.md`, `.gitignore`, `brief.md`, `AI-LOG.md` or `SELF_ASSESSMENT_REPORT.md`.
- **Every Git write needs its own explicit permission:** stage, commit, push, fetch, pull, branch, switch, merge or pull request. Permission to commit is not permission to push.
- Nobody may amend, rebase, reset, force-push or otherwise rewrite history, or change the Git identity.
- Commit messages and pull requests carry no AI attribution.
- Finishing a task, passing tests or a good review grants no permission. Leave changes unstaged for review.
- Never open `.env` files, `node_modules/` or `.git/` contents. Read-only Git commands are fine.

## 13. Workflow for every rule or resource

1. **Contract.** Confirm the reviewed contract commit the task depends on, by SHA.
2. **Tests only.** Write HTTP tests against the app, each name starting with its id, for example `R3 deposit amount comes from the package`. Include in the **same test** a request that must succeed, so a missing endpoint cannot pass as a refusal.
3. **RED.** Run them and confirm they fail for the intended reason. Save the failure output. After review, the owner authorizes the test commit.
4. **Code only.** A separate order starts from that verified test commit. Do not touch tests, contract or seed. If one looks wrong, stop and report the conflict.
5. **GREEN.** Run the new tests, the original version of each test file, and the full suite. Then propose a separate commit.

No `.skip`, `.only` or `todo`. A test changes only when the rule itself changed, shown in `## Changes` and `AI-LOG.md`.

**Before and after each request** check branch and HEAD, status with untracked files, `git diff` and `git diff --cached`, both of those for `server/test`, and `git diff -- docs/api mock`. If HEAD moved, review the range. Reject an unrequested change to a test or the contract first.

**Commits.** One finished step at a time, committed when it is finished, on the machine and under the identity of the member who did it. Create a checkpoint before each request to an assistant, so each change is its own diff. One concern per commit, with a message that says what changed.

### R7 booking changes and C5a

- Use [the booking PATCH contract](docs/api/05-bookings.md#patch-apibookingsid) together with the [schedule](docs/api/04-schedule.md), [payment](docs/api/06-payments.md#when-the-schedule-changes) and [reminder](docs/api/09-reminders.md#when-the-booking-changes) rules. An accepted move rechecks clashes without the booking's own jobs and advances its schedule version, including a move back to an earlier time. A move or cancellation preserves existing payment records. Apply the documented reminder transitions, including a definite SMTP refusal after a move and a delivery that may already have reached SMTP.
- Preserve the first C5a test and fixture from commit `551d7dc0225fac038c5f136e741940e4040bf7c6` and the five-file candidate recorded in `AI-LOG.md`. If a work order depends on their replay, verify their provenance from the preserved checkout or handoff. Keep them intact and report any mismatch before editing.
- C5a-F1 records a failed assertion at line 633 when GS-1019 wins a competing move. That move changes the date and keeps its milestone times, people and room. The date is stored on the booking, so the logical rows in `booking_milestones` can stay identical. Preserve the original result and report the conflict if it recurs. Do not change the test, seed, contract or stored data just to satisfy that assertion.
- In a separately authorized verification, cover both legal winner outcomes and a control that changes the shoot time. For each winner, verify one 200 and one 409, the winning schedule version and persisted state, the losing booking's unchanged state, the old and new calendars, and the applicable reminder and payment state. Cover clashes by person and by room. Independent evidence adds coverage alongside the original replay. Report GREEN only after the required original replay and full suite pass.

## 14. Prompts and log

- `brief.md` holds the exact prompts sent for PA#4, in order, including reviews and corrections. It replaces the PA#3 text, which stays in the Git history. Never reconstruct missing wording.
- `AI-LOG.md` keeps its earlier sections. PA#4 entries go under `## PA#4`, one per task, written right after it.

```md
### <YYYY-MM-DD> — <what was being worked on>

Tool: <tool name and model, or none>

Asked for: <purpose of the prompt> (full prompt in brief.md, Prompt <n>)

Kept: <what was taken as it came>

Changed: <what was rewritten, and why>

Rejected: <what was thrown away, and why>
```

- `Changed` and `Rejected` name what was wrong, which test or request caught it and what the assistant was told. If nothing went wrong, name the checks. Never invent a problem.
- Keep assistant checks and team checks separate. The assistant supplies inputs. The team confirms the entry.
- No secrets, tokens, real personal data or classmates' work in prompts or logs.

## 15. Marking checklist

These are future checks. Run each only when a work order authorizes it.

**Environment:** `node:22-slim`, one CPU, 1 GB memory, 256 processes, `postgres:17`, Mailpit, and no outside network except the gateway's sandbox hosts.

- [ ] `npm ci --ignore-scripts` succeeds in `server/` from the committed lockfile.
- [ ] `npm test` passes offline on an empty database within 300 s, with at least one test per R1–R9 and S1–S5.
- [ ] On a new empty database `npm run seed` gives the same state when run twice, and `npm start` answers within 30 s.
- [ ] The server is restarted and reseeded before each contract file and each `BACKEND.md` check. Combined endpoint coverage is checked separately.
- [ ] `client/dist/` is rebuilt, and G1–G11 work from it on the real API at the three widths.
- [ ] The 30% and 70% payments both succeed in the live sandbox. Forged, repeated, cancelled and failed results change nothing.
- [ ] Data survives a restart without reseeding. A new `JWT_SECRET` sends the user to sign-in with a message.
- [ ] Mailpit shows one reminder, none on a second run and none for a cancelled booking.
- [ ] A secret scan covers every commit on every branch.
- [ ] Each test file, as first committed, fails before its implementation and passes on the final code.

**Hand-in:** zip the project folder itself, with hidden `.git`, `server/` (including `.env.example`, lockfile and tests), `docs/api/` with fixtures, `client/` with the rebuilt `client/dist/`, `AGENTS.md`, `BACKEND.md`, `FRONTEND.md`, `brief.md`, `AI-LOG.md` and `SELF_ASSESSMENT_REPORT.md`. Leave out every `node_modules/`, local credentials and runtime uploads. Attach `marking.env` beside the zip.
