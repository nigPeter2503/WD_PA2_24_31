# AGENTS.md

Rules for every assistant and team member working on **GradStudio PA#3 (React front end on a contract and a mock)**.
Stack: **React 18 + Vite in `client/`, React Router (HashRouter), plain CSS, Node mock on `docs/api/`**.

## Purpose and order of authority

- Milestone: PA#3, due 2026-12-02 22:00. The whole main flow G1–G11, for four roles, with every piece of data from an API.
- When sources disagree, follow this order:
  1. The PA#3 rubric (the lecturer's rules win over everything).
  2. The GradStudio final project brief.
  3. The `docs/api/` contract, for anything the front end calls.
  4. This file.
- A product-owner decision counts only when `FRONTEND.md` links the post (section *Product owner decisions*). Product owners cannot remove a step from G1–G11.

## Stack

- React 18 (function components + hooks), Vite, JavaScript. The app lives in `client/`.
- Router: `react-router-dom` with `HashRouter` and `base: './'` — BrowserRouter with a relative base breaks asset paths on nested routes. Use library mode only; never React Router framework mode (`@react-router/dev`, `react-router.config`), which counts as the Remix framework the rubric forbids.
- Styling: plain CSS with the design tokens. No Tailwind, Bootstrap, CSS-in-JS, icon libraries, or UI kits.
- Forms: no form library. Native forms with our own validation, using the limits in the contract.
- No CDN: CSS and fonts are bundled into the build — the grader runs with every address except `localhost` blocked.
- No other JavaScript framework (no Next.js, no Remix).
- Mock: `mock/server.mjs`, Node built-in modules only (`node:http`, `node:fs` …), no `npm install`.
- Approved dependencies (from `package.json`): `react`, `react-dom`, `react-router-dom`. Dev: `vite`, `@vitejs/plugin-react`, `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `@types/react`, `@types/react-dom`.
- No new dependency, in `client/` or `mock/`, without asking first.

## Repository layout

| Path | What it holds |
|---|---|
| `client/` | The React app: `index.html`, `package.json`, `vite.config.js`, `src/` (pages, components, styles, `styles/tokens.css`) |
| `client/dist/` | The build the grader serves; regenerated with `npm run build` after the last change |
| `mock/server.mjs` | The mock API (Node built-ins only) |
| `mock/data/` | The mock's starting data, telling the brief's example story |
| `docs/api/README.md` | Base path, auth header, error shape, status codes, table of every endpoint |
| `docs/api/<resource>.md` | One file per resource (for example `bookings.md`, `chat.md`), each ending in `## Changes` |
| `FRONTEND.md` | Team, how to run, Demo accounts, Routes, Product owner decisions, Libraries, Not done |
| `brief.md` | The prompts the team actually gave the assistant for PA#3 |
| `AI-LOG.md` | One entry per assistant task; PA#2 entries above, PA#3 under `## PA#3` |
| `SELF_ASSESSMENT_REPORT.md` | The team's own marks and evidence |
| `PROTOTYPE.md` | PA#2 notes, kept for the image credits |
| `docs/` (other files) | PA#2 reference files: `PROPOSAL.md`, `design.md`, the PA#2 rubric and brief PDFs |
| `screenshots/`, `checks/` | Real captures and checker results made by team members |

## Scope: G1–G11 and roles

| Step | Role | What must work |
|---|---|---|
| G1 | Visitor | Home and catalogue: services with packages and prices, extras, sample photos, reviews. No sign-in. |
| G2 | Everyone | Sign in with a demo account, land on that role's home, sign out. |
| G3 | Customer | Chat with the studio, or send a booking request (shoot type, preferred date and time, extras); what was sent appears in the conversation. |
| G4 | Admin | Conversation list with statuses `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`; open one and reply. |
| G5 | Admin | Clash check for a time, the people and the room: whether it clashes, why (Mai is busy 08:00–12:00, so 09:00 clashes) and which time is free, in words; propose a time in the chat. |
| G6 | Customer, then Admin | Customer agrees to or declines the proposed time in the chat; until then `Tạo booking` is disabled and the screen says why; after agreement the Admin creates the booking, linked to the conversation, with status `Chờ cọc 30%`. |
| G7 | Customer | `Lịch chụp của tôi`: bookings, package, agreed times, price, 30% deposit, remainder; pay the deposit through the test gateway (success → `Đã đặt lịch`, failure → still `Chờ cọc 30%` with a message); reminders listed with their e-mail status. |
| G8 | Staff | Assigned work (when, where, what); update a job's status; add preview photos to the booking. |
| G9 | Customer | Gallery: choose photos up to the package limit (30); pay the remaining 70%; once the final file link is there, press `Nhận ảnh` and the booking becomes `Hoàn thành`. |
| G10 | Admin | Bookings with payment status; change or cancel with the clash check at the new time; add the final file link. |
| G11 | Superadmin | Admin accounts (list, create) and system settings (opening hours, how long before a shoot reminders go out). |

| Role | Demo account (name in examples) | Sees |
|---|---|---|
| Visitor | none | Public home and catalogue (G1), sign-in |
| Customer | `linh` | Customer home and screens (G3, G6, G7, G9) |
| Admin | `thao` | Admin home and screens (G4, G5, G6, G10) |
| Staff | `mai`, `tuan` | Staff home and screens (G8) |
| Superadmin | `superadmin` | Superadmin home and screens (G11) |

- Every step is reachable from the app's own links and buttons, in the order of the flow.
- Each role lands on its own home and sees only its own screens.
- Out of scope (PA#4): Express server, database, real authentication, real payment gateway, real e-mail.

## One story and exact status names

- Linh wants a Tốt nghiệp cá nhân shoot with make-up on Saturday 24/10/2026 at 09:00. Make-up artist Mai is busy 08:00–12:00, so 09:00 clashes. The studio proposes make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with photographer Tuấn in Phòng B. Linh agrees in chat.
- Admin Thảo creates booking **GS-1024**: Gói Tốt nghiệp Premium (2 hours, 30 edited photos), 1.800.000đ, deposit 30% = 540.000đ, remainder 1.260.000đ.
- Conversation statuses, exactly: `Chưa trả lời`, `Đang tư vấn`, `Đã chốt lịch`, `Hoàn thành`.
- Booking statuses, exactly: `Chờ cọc 30%` (the review screen may show `Đã thống nhất lịch · Chờ cọc 30%`), `Đã đặt lịch`, `Hoàn thành`.
- Data is realistic Vietnamese sample data, never lorem ipsum, with at least one long name or title.
- The slot is held only after the deposit succeeds. Never write that the studio "giữ lịch" at the Chốt lịch step.

## Contract-first workflow

- Order: the contract in `docs/api/` is committed first, then the mock, then the front-end code that calls them — the lecturer checks this order with `git log`.
- `docs/api/` is the thing to follow. A front-end task calls only endpoints listed there. If a screen needs one that is missing, stop and name it — an invented endpoint returns 404 from the mock and breaks the contract.
- A front-end task never edits `docs/api/` or `mock/`. They change only in a task that explicitly asks for it.
- Once front-end code calls an endpoint, every later change to it, or to the mock code or data behind it, gets a line in the `## Changes` section of the `docs/api/` file that describes it: the date, what changed, and why.
- Never "fix" a mismatch by changing the contract or the mock to match the code; report it instead.
- After every assistant task, review `git diff -- docs/api mock`. A change there that nobody asked for is rejected first.

## Mock facts the front end relies on

- `node mock/server.mjs` listens on `PORT`, 3001 by default.
- `MOCK_MODE` values: `normal` (answers after about 150 ms), `slow` (after 2 s), `error` (500 with the contract's error shape for every request except sign-in), `empty` (every list is `[]`, including lists inside objects; a single object still answers).
- The token stays valid after a restart (for example `token-<user id>`) — the grader restarts the mock to change modes, then presses Retry.
- State lives in memory and starts over from `mock/data/` on every restart.
- The mock prints one line per request: method, path, status.
- The front end calls relative paths only (`/api/bookings`, never `http://localhost:3001/...`). `client/vite.config.js` forwards `/api` to `http://localhost:3001` in both `server.proxy` and `preview.proxy`.

## Data and state

- No main-flow data written into components: packages, conversations, bookings, staff, photos and statuses come from the API. UI labels and headings may stay in the code.
- The PA#2 story files in `client/src/data/` are not a data source; no main-flow screen imports them.
- Every screen that loads data shows a loading state, an error with a `Thử lại` (Retry) button, and an empty state — including lists nested inside an object (`empty` mode empties those too).
- Retry reloads the data without reloading the page.
- One request per thing loaded: no polling, no repeated requests while waiting. Cancel an outdated request in the effect's cleanup.
- After a mutation (send a message, create a booking, pay), update the screen from the API's answer, without a page reload.
- Show the dates the API returns. Never filter or hide them by today's real date — the story's shoot date, 24/10/2026, is already past.

## Auth and routing

- The signed-in user and the token live in one React context, read through one hook (for example `useAuth`).
- Every request after sign-in sends `Authorization: Bearer <token>`.
- Persist the token so a reload keeps the session. Only a 401 or signing out clears it — in `error` mode a 500 shows the error and Retry, never the sign-in screen.
- The role comes from the signed-in user returned by the API, never from the URL, a query string or a checkbox.
- A protected route sends a signed-out user to sign-in, and back to that route afterwards.
- A signed-in user opening another role's route is turned away with a message.
- An unknown path shows a not-found screen.
- Every route in `FRONTEND.md` opens directly and after a reload, on a freshly started mock. Use ids the mock starts with; a route that exists only after a step (for example `after G7`) says so in its row and shows a message, not a blank screen, when opened early.
- Moving between screens uses `<Link>` (renders `<a href>`) or a form's submit button, never a `<button onClick>` that navigates. The browser's Back button works.
- No link or button on the main flow leads to `#` or a missing route.
- The sign-in screen has exactly one e-mail or text input and one password input — the grader's script fills exactly those and presses submit.

## Forms

- Every input has a visible `<label>`; a placeholder alone is not a label.
- Validate before sending, using the limits in the contract.
- After the first submit attempt, show one message per field next to it, tied with `aria-describedby`, so Tab reaches the message with the field.
- A 400 from the API shows its field messages on the matching fields.
- What the user typed stays after an error.
- The submit button cannot send twice while a request is out.
- The preview upload (G8) rejects a wrong file type or an oversized file before sending, using the contract's limits.

## Payments and reminders

- The test gateway is a route inside the app, labelled plainly as a test payment (`Thanh toán thử nghiệm`), offering a successful and a failed payment.
- Keep the redirect and the result handling a real gateway needs: the app follows the URL the API returns, and the result screen reads the payment's status from the API instead of trusting the URL — so PA#4 only swaps the target.
- Reminders show when they go out, their channels, and the e-mail status the API reports (for example `Đã gửi`).
- No real gateway and no real e-mail in PA#3.

## Fix these (PA#3 reading)

1. No photos of real people. Use illustrations, initials, or licensed images with the source named in `PROTOTYPE.md`.
2. No demo controls: no `Màn 1/2/3`, `Đặt lại demo`, `Mô phỏng phản hồi của Linh`, `Mô phỏng thanh toán`. Changing role is signing out and signing in as someone else, not a link.
3. Every main-flow action works. A disabled button is allowed only where the flow itself disables it (`Tạo booking` before the customer agrees), with the reason on screen.
4. No fixed "one state per page": each screen shows the current state from the API, and every route opened directly after sign-in shows it.
5. The chat box never covers the page at 360 px; it stays in normal page flow.
6. The chat and the whole `Booking mới` form are readable by scrolling the page at every width. No inner scroll column hiding the form.
7. Every resource-calendar booking label is fully readable at every width (no truncated "Linh · yê…"). A clash is never shown by colour or hatching alone; add text or an icon.
8. No early promise to hold the slot: it is held only after the deposit succeeds.
9. Status names exactly as listed above (never `Đã xác nhận`).
10. Nothing leads nowhere: no `href="#"`, no missing route. A link outside the main flow that has no page yet (Xem đường đi, footer links) is removed or shown plainly as "chưa có".
11. One story on every screen: names, times, package, prices and booking code follow the example.

## Responsive, semantic and design system

- `<meta name="viewport" content="width=device-width, initial-scale=1">` stays in `client/index.html`.
- Mobile first: base CSS for 360 px, then `@media (min-width: 768px)` and `@media (min-width: 1280px)`. Layout changes between widths.
- No horizontal scroll at any width. No fixed `width`; use `max-width`, `%`, `rem`, `minmax`, `flex-wrap`.
- `img, svg { max-width: 100%; height: auto; }`. Long text wraps (`overflow-wrap: anywhere`).
- Wide tables and calendars scroll inside their own `overflow-x: auto` wrapper only.
- **Never** use `overflow-x: hidden` on `html`, `body`, or a wrapper to hide overflow.
- At 360 px, standalone buttons and links are at least 44 px tall. Body text at least 16 px. Text and buttons pass 4.5:1 contrast.
- Landmarks: `<header>`, `<nav>`, `<main>`, `<footer>`. One `<h1>` per screen, no skipped heading levels.
- Action = `<button>`; going to another screen = `<a href>`. No `<div>` or `<span>` as a button. Every `<img>` has `alt`.
- Spacing: only `var(--space-1)` through `var(--space-8)` from `client/src/styles/tokens.css`. No raw px for margin, padding or gap, and no new spacing variables. If a layout seems to need an off-scale value, use the nearest step and say so.
- Radius: only `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-full`. `tokens.css` is the single source of truth for values.
- **No `!important`.** No decorative gradients or shadows; the home hero may use a dark overlay gradient on its image for text contrast.
- The PA#2 home chat keeps its design: in normal page flow, in the right column of the hero row from 1280 px, expanded by default, minimisable in place to a round icon button.
- Each screen has one clearly most important element.
- Console checks at 360, 768 and 1280 px: `document.documentElement.scrollWidth > document.documentElement.clientWidth` prints `false`, and `document.documentElement.clientWidth` equals the set width.
- W3C check: copy the rendered `<html>` from DevTools and check that — `client/dist/index.html` shows 0 errors even when a screen is broken. Target: 0 errors on every main screen.

## React code rules

- Function components only; one per file; filename = component name (PascalCase). Destructure props.
- Hooks only at top level; complete `useEffect` dependency arrays with cleanup.
- Never mutate state. Lists need a stable unique `key` (not the array index).
- One context plus a custom hook for auth. No other global state (more contexts, Redux, state libraries) without asking.
- No `useMemo`, `useCallback` or `React.memo` unless a brief requires it.
- Naming: handlers `handleXxx`, handler props `onXxx`, booleans `isXxx`/`hasXxx`. 2-space indent, single quotes, semicolons, `const` by default.

## Permissions

### Allowed (no need to ask)

- Create and edit files in `client/src/` (pages, components, styles, hooks, API helpers, `App.jsx`).
- Edit `client/index.html` only for `<title>` and meta; edit `client/src/main.jsx` only to mount the router and the auth provider.
- In `client/vite.config.js`: `base: './'` and the `/api` → `http://localhost:3001` proxy in `server.proxy` and `preview.proxy`.
- Run `npm run dev`, `npm run build`, `npx vite preview`, `npm run lint` in `client/`; `node mock/server.mjs` with any `MOCK_MODE`; the contract checker; read-only git (`status`, `diff`, `log`).
- Draft entries at the end of `AI-LOG.md` for the team to confirm.

### Ask first

- Installing or removing any package; editing `package.json`.
- Any other edit to `vite.config.js` or the ESLint config.
- Renaming, moving or deleting files; adding top-level folders — unless the task is exactly that move.
- Changing the design tokens (spacing scale, breakpoints, colours, radius).
- Adding global state beyond the auth context.
- Editing `FRONTEND.md` sections the task does not name, `AGENTS.md`, `README.md` or `PROTOTYPE.md`.

### Forbidden

- Editing `docs/api/` or `mock/` outside a task that explicitly asks for it.
- Calling or adding an endpoint the contract does not list.
- Writing main-flow data into components.
- Committing, amending, pushing or opening a pull request without an explicit request in the current task; adding AI attribution to any commit or pull request.
- Editing `brief.md`, `SELF_ASSESSMENT_REPORT.md`, `screenshots/` or `checks/`.
- Fabricating a check result, a W3C result or a screenshot.
- Editing `package-lock.json` by hand, `.gitignore`, `.git/`, `node_modules/`; hand-editing `client/dist/` (regenerate with `npm run build` only).
- Reading, creating or editing `.env*` or any secrets.
- `git push --force`, `git commit --amend`, `git rebase`, `git reset --hard`, changing `git config user.name/email`.
- Destructive commands (`rm -rf`), network requests to outside APIs, CDN links.
- `dangerouslySetInnerHTML`, direct DOM manipulation, `console.log` left in code.

### File access summary

| Path | Access |
|---|---|
| `client/src/**` | Read / Write |
| `client/index.html`, `client/src/main.jsx`, `client/vite.config.js` | Read; limited edits as above |
| `client/dist/` | Read; regenerate via build only |
| `client/package.json`, `client/package-lock.json`, `client/eslint.config.js` | Read only (ask first) |
| `docs/api/**`, `mock/**` | Read only, except in a task that explicitly asks to change them (then a `## Changes` line) |
| `FRONTEND.md` | Read; edit only the sections the task names |
| `AI-LOG.md` | Read; append draft entries only |
| `AGENTS.md`, `README.md`, `PROTOTYPE.md`, `docs/` PA#2 files | Read only (ask first) |
| `brief.md`, `SELF_ASSESSMENT_REPORT.md`, `screenshots/`, `checks/` | Read only |
| `.env*`, `node_modules/`, `.git/` | No access |

## Git (graded: 5 points)

- Only team members commit, each under their own git identity. Never change it.
- An assistant never commits, amends, pushes or opens a pull request unless that exact action is asked for in the current task, and never adds AI attribution (`Co-authored-by`, "Generated with", "Authorized by" or similar) to a commit message or pull request.
- Order: the move into `client/` in its own commit; then the contract; then the mock; then the front end, at least one commit per step or group of steps.
- Commit before each request to an assistant, so each of its changes is its own diff.
- One concern per commit; the message says what changed (for example `Add docs/api/bookings.md with create and pay examples`). Never `update`.
- Never rewrite history: no amend, rebase, force push or reset. A history rebuilt after the work does not count.

## Logging (graded: 10 points)

- PA#2 entries stay as they are. PA#3 entries go under `## PA#3`, each as a `###` heading, using the course template:

```md
### <YYYY-MM-DD> — <what was being worked on>

Tool: <tool name and model, or none>

Asked for: <the purpose of the prompt> (full prompt in brief.md, Prompt <n>)

Kept: <what was taken as it came>

Changed: <what was rewritten, and why>

Rejected: <what was thrown away, and why>
```

- One entry per task given to an assistant, written right after the task, never in bulk afterwards.
- `Asked for` states what the prompt asked the assistant to do, in one or two sentences, and names the brief.md prompt that holds the full text as given. Each field is its own paragraph, with a blank line between fields.
- `Changed` and `Rejected` are read first: name what the assistant got wrong, which check caught it (a mock mode, the mock's request log, a route opened directly, `git diff -- docs/api mock`, a width) and what the team told it.
- When nothing went wrong, name the checks that were run. Never invent problems.
- The assistant may draft an entry; a team member reads, corrects and confirms it. The team owns the code and the log.
- Never put secrets, real user data or classmates' work in prompts or logs.

## brief.md

- The team owns `brief.md` and pastes the real PA#3 prompts into it, in order. An assistant never edits it. The PA#2 version stays in the git history.
- The PA#3 brief must:
  - hand over the steps and point the assistant at `docs/api/` as the thing to follow;
  - say: call only the endpoints in the contract, and stop and say so when one is missing;
  - say: do not edit `docs/api/` or `mock/`;
  - say: relative `/api` paths only;
  - say: no data written into components;
  - say: loading, error and empty states on every data screen;
  - state the router (HashRouter), form (native, no library) and CSS (plain CSS, tokens) choices, and no new dependency without asking;
  - restate the semantic and responsive rules from PA#2;
  - say how done is checked: the steps, the four mock modes, routes opened directly, three widths.

## Workflow

1. Read the brief, the contract and the existing code before changing anything. If a requirement is unclear, ask one short question.
2. One concern per task: one step, one screen or one fix.
3. After each change, state which files changed and why.
4. Explain a bug's cause before giving the fix.

## Done checklist (PA#3)

- [ ] In `client/`: `npm run build`, then `npx vite preview`.
- [ ] The mock started in each of the four modes (`normal`, `slow`, `error`, `empty`); each data screen shows its data, loading state, error with Retry, and empty state; Retry works after switching back to `normal`.
- [ ] On a freshly started mock: `node <path-to>/contract-check.mjs --repo . --base http://localhost:3001` from the repository root, where `<path-to>` is wherever you keep the course tool. Restart the mock before every run.
- [ ] Signed in as each demo account, every route in `FRONTEND.md` opened directly and after a reload at 360, 768 and 1280 px, with the network off; the two Console checks pass.
- [ ] The walk G1–G11 through the app's own links and buttons; a payment succeeds and one fails.
- [ ] The mock's request log compared with the contract: every request is listed in `docs/api/`, no repeated requests.
- [ ] `git diff -- docs/api mock` shows no unrequested change; every requested change has its `## Changes` line.
- [ ] One `<h1>`, no skipped levels, landmarks present, every input labelled, every image has `alt`; DevTools → Elements → Accessibility checked; rendered HTML of each main screen has 0 W3C errors (a team member saves the result in `checks/`).
- [ ] No `#` links, no demo controls, no real-people photos, no `!important`, no `overflow-x: hidden`.
- [ ] `client/dist/` rebuilt after the last change. Zip the working folder itself with `.git` and `client/dist/`, without any `node_modules/`.
