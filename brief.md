## PA#3 — Prompt 1: rules file

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) working in the GradStudio repository at D:\Do_AN\WEB\PA#\GradStudio. The team is starting milestone PA#3. This session is documentation only: rewrite the project rules file AGENTS.md for PA#3 and add the first PA#3 entry to AI-LOG.md. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
AGENTS.md is the file every assistant reads before touching this repository. It still describes PA#2, a static three-screen prototype, and several of its rules now contradict PA#3: it forbids sign-in and extra screens, requires disabled buttons for actions with no next page, forbids React Context, keeps static story data in src/data/, and allows the assistant to commit. Left as it is, it will steer every later task the wrong way (moving the app into client/, writing the API contract, building the mock, connecting the screens). The rules file is also graded directly: the lecturer reads it to check that it records the stack and a never list for the whole team, updated for React and the contract.
</why_this_matters>

<sources>
Read these fully before writing. Do not describe a file you have not opened.
1. AGENTS.md: the current PA#2 rules. Keep what is still true; rewrite what PA#3 changes.
2. AI-LOG.md: the PA#2 entries. You will append below them.
3. D:\Do_AN\WEB\PA#\PA#3\PA3-rubric-react-front-end.pdf: the PA#3 rubric. The lecturer's rules win over every other source.
4. D:\Do_AN\WEB\PA#\PA#3\GradStudio-final-project-brief.pdf: the business flow, the example story and the "Fix these" list.
5. D:\Do_AN\WEB\PA#\PA#3\contract-check-README.md: how the contract examples are sent to the mock and compared.
6. package.json, vite.config.js, src/App.jsx, src/styles/tokens.css: the stack as it is today.

On this machine the Read tool may fail on PDFs. If it does, run `pdftotext -enc UTF-8 -raw "<pdf>" "<out.txt>"` with the output in a temporary folder outside the repository, and delete that folder when you finish. If a source still cannot be read, name it in your report and rely on <rubric_excerpts>, which are verbatim quotes from the rubric.
</sources>

<rubric_excerpts>
What you build: "A React app made with Vite, in client/ . One CSS framework, or plain CSS, bundled into the build. A router for the screens -- React Router, with BrowserRouter or HashRouter . No other JavaScript framework (no Next.js, no Remix framework mode). If PA#2 was React at the repository root, move it into client/ in one commit of its own."
"Sign-in for the four roles, with demo accounts. Each role lands on its own home and sees only its own screens; signed out, a protected screen sends you to sign-in and back."
"Every piece of data comes from the API. Packages, conversations, bookings, staff, photos: nothing the user sees on a main-flow screen is written into a component. Every screen that loads data shows a loading state, an error with a way to retry, and an empty state."

Main flow (names: Linh, Admin Thảo, make-up artist Mai, photographer Tuấn, Phòng B, booking GS-1024, Gói Tốt nghiệp Premium, 1.800.000đ, deposit 540.000đ, remainder 1.260.000đ):
G1 Visitor: home and catalogue with packages and prices, extras, sample photos and reviews; no sign-in.
G2 Everyone: sign in with a demo account, land on the home of that role, sign out.
G3 Customer: chat with the studio, or send a booking request (shoot type, preferred date and time, extras); what was sent appears in the conversation.
G4 Admin: conversation list with statuses (Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành); open one and reply.
G5 Admin: clash check for a time, the people and the room: whether there is a clash, why (Mai is busy 08:00–12:00, so 09:00 clashes) and which time is free, in words, not by colour alone; propose a time in the chat.
G6 Customer, then Admin: the customer agrees to or declines the proposed time in the chat; until then Tạo booking is disabled and the screen says why; after agreement the Admin creates the booking, linked to the conversation, with status Chờ cọc 30%.
G7 Customer: Lịch chụp của tôi (bookings, package, agreed times, price, 30% deposit, remainder); pay the deposit through the test gateway: success → Đã đặt lịch, failure → still Chờ cọc 30% with a message; reminders listed with their e-mail status.
G8 Staff: assigned work (when, where, what); update a job's status; add preview photos.
G9 Customer: gallery; choose photos up to the package limit (30); pay the remaining 70%; once the final file link is there, press Nhận ảnh and the booking becomes Hoàn thành.
G10 Admin: bookings with payment status; change or cancel with the clash check at the new time; add the final file link.
G11 Superadmin: Admin accounts (list, create) and system settings (opening hours, how long before a shoot reminders go out).

Test gateway: "a route inside your app, labelled plainly as a test payment -- that offers a successful and a failed payment. Keep the redirect and the result handling as a real gateway would need them, so PA#4 only swaps the target."

Fix these in PA#3: "Demo controls: still none. Changing role is signing out and signing in as someone else, not a link. Actions with no next page: in PA#3 every main-flow action works. A disabled button is fine only where the flow itself disables it (Tạo booking before the customer agrees), with the reason on screen. One state per page: replaced. A screen shows the current state from the API, and every route opened directly after sign-in shows it." Everything else on the brief's list still applies as written: no photos of real people; the chat box must not cover the page at 360 px; the form and calendar labels must not be cut off; no early promise to hold the slot (it is held only after the deposit succeeds); the exact status names; nothing that leads nowhere; one story on every screen.

Contract: "Write it before the assistant writes the code that calls it, and give it to the assistant as the thing to follow." "A ## Changes section at the end of each file. Once front-end code calls an endpoint, every later change to it gets a line here: the date, what changed, and why." Criterion 5 also requires: "Every later change to docs/api/ or mock/ has its line in ## Changes."
Mock: "node mock/server.mjs starts it on the port in PORT , 3001 by default. It uses only Node's built-in modules." "MOCK_MODE sets how it answers: normal (after about 150 ms), slow (after 2 s), error ( 500 with your error shape, for every request except sign-in), empty (every list in an answer is [] , including a list inside an object; a single object ... still answers)." The token "must still work after the mock restarts (for example token-<user id> )." "It prints one line per request: method, path, status."
"The front end calls only relative paths ( /api/bookings , never http://localhost:3001/... ). In client/vite.config.js , forward /api to http://localhost:3001 in both server.proxy and preview.proxy."

Criterion 7 (brief and rules file), top band: "The brief hands over the steps and points the assistant at docs/api/ as the thing to follow, and states the constraints an assistant breaks when nobody says them: call only the endpoints in the contract and stop and say so when one is missing; do not edit docs/api/ or mock/ ; relative /api paths only; no data written into components; loading, error and empty states on every data screen; the router, form and CSS choices and no new dependency without asking; the semantic and responsive rules from PA#2. It says how done is checked: the steps, the four mock modes, routes opened directly, three widths. The rules file records the stack and a never list for the whole team, updated for React and the contract."
Criterion 8: "One entry per task you gave the assistant, under ## PA#3 ." Hand-in: "AI-LOG.md -- add a ## PA#3 heading and log under it; keep the PA#2 entries above." "brief.md -- what you actually gave the assistant for PA#3. It replaces the PA#2 one, which stays in the history."
Criterion 9: "The contract, then the mock, each committed before the front-end code that uses them; then at least one commit per step or group of steps, each message saying what changed; a commit before each request to the assistant, so each of its changes is its own diff." "Commit under the name of whoever did the work."
</rubric_excerpts>

<team_decisions>
- Router: keep react-router-dom with HashRouter and `base: './'`. BrowserRouter with a relative base breaks asset paths on nested routes.
- CSS: plain CSS with the existing design tokens. No CSS framework.
- Forms: no form library. Native forms with our own validation, following the contract's limits.
- Demo account names used in contract examples: linh (customer), thao (admin), mai and tuan (staff), superadmin.
- Language: UI text stays Vietnamese; every project document (AGENTS.md, AI-LOG.md, docs/api/, FRONTEND.md) is written in English.
- Git: only team members commit, each under their own identity. An assistant never commits, amends, pushes or opens a pull request unless that exact action is asked for in the current task, and it never adds AI attribution (Co-authored-by, "Generated with", "Authorized by" or similar) to commit messages or pull requests.
</team_decisions>

<task>
1. Read every source in <sources>.
2. Rewrite AGENTS.md in place so that it meets every requirement in <agents_md_requirements>. Edit the file directly; do not stop at suggestions.
3. Append a "## PA#3" heading and one entry to the end of AI-LOG.md, as described in <ai_log_requirements>.
4. Run every check in <verification> and fix whatever it catches.
5. Reply using <report_format>.
</task>

<agents_md_requirements>
AGENTS.md must cover all of R1–R20. Use short imperative bullets, and add the reason after a dash wherever it is not obvious. Use tables for the repository layout, the roles and steps, and the file access summary. Keep it under 300 lines. Write it in English, but copy Vietnamese UI strings and status names exactly, with diacritics.

R1 Purpose and order of authority: milestone PA#3. The PA#3 rubric wins, then the final project brief, then the docs/api/ contract for anything the front end calls, then this file. A product-owner decision counts only when FRONTEND.md links the post.
R2 Stack: React 18 + Vite in client/, react-router-dom with HashRouter, plain CSS and fonts bundled into the build (no CDN), no form library, the mock in Node built-ins only. List the approved dependencies from package.json. No new dependency without asking.
R3 Repository layout table: client/ (source, client/dist/ build), mock/server.mjs, mock/data/, docs/api/README.md plus one file per resource, FRONTEND.md, brief.md, AI-LOG.md, SELF_ASSESSMENT_REPORT.md, PROTOTYPE.md (PA#2, kept for the image credits), docs/ (PA#2 reference files). Add one line saying that moving the app into client/ is its own commit and that, until it lands, the app files are at the repository root.
R4 Scope: a G1–G11 table (step, role, one-line behaviour); the four roles plus the visitor and their demo account names. Each role lands on its own home and sees only its own screens. Out of scope (PA#4): Express server, database, real authentication, real payment gateway, real e-mail.
R5 One story and exact status names: the example story values; conversation statuses Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành; booking statuses Chờ cọc 30% (the review screen may show "Đã thống nhất lịch · Chờ cọc 30%"), Đã đặt lịch, Hoàn thành. Realistic Vietnamese data, never lorem ipsum, at least one long name or title. The slot is held only after the deposit succeeds.
R6 Contract-first workflow: the contract is committed first, then the mock, then front-end code that calls them. A front-end task calls only endpoints listed in docs/api/; if one it needs is missing, it stops and names it. A front-end task never edits docs/api/ or mock/; those change only in a task that explicitly asks for it, and every such later change gets a ## Changes line (date, what, why). Review `git diff -- docs/api mock` after every assistant task.
R7 Mock facts the front end relies on: PORT 3001; the four MOCK_MODE values and their behaviour; the token stays valid across restarts; in-memory state that resets on restart; one log line per request. The front end uses relative /api paths only, through server.proxy and preview.proxy in client/vite.config.js.
R8 Data and state: no main-flow data written into components; loading, error with Retry, and empty states on every data screen, including lists nested inside objects; one request per thing loaded, with no polling and no repeated requests; after a mutation the screen updates from the API's answer without a reload; show the dates the API returns and never filter them by today's real date.
R9 Auth and routing: the signed-in user and token live in one React context read through a hook (for example useAuth). Every request after sign-in sends `Authorization: Bearer <token>`. The token is persisted so a reload keeps the session. Only a 401 or signing out clears it: in error mode a 500 must show the error and Retry, not the sign-in screen. The role comes from the signed-in user, never from the URL. A protected route sends a signed-out user to sign-in and back afterwards; a wrong role is turned away with a message; unknown paths show a not-found screen. Every route in FRONTEND.md opens directly and after a reload; a route that exists only after a step (for example "after G7") shows a message when opened early. Moving between screens uses `<Link>` or a form's submit button, never a `<button onClick>` that navigates, and the browser's Back button works. The sign-in screen has exactly one e-mail or text input and one password input, because the grader's script fills exactly those.
R10 Forms: a visible `<label>` on every input; validation before sending, using the contract's limits; after the first try, one message per field next to it, tied with aria-describedby; API 400 field messages shown on the matching fields; typed values kept after an error; the submit button cannot send twice while a request is out; the preview upload rejects a wrong type or an oversized file before sending, using the contract's limits.
R11 Payments and reminders: the test gateway is a route inside the app, labelled plainly as a test payment (Thanh toán thử nghiệm), offering success and failure. Keep the redirect and the result handling; the result screen reads the payment's status from the API instead of trusting the URL. Reminders show when they go out, their channels and the e-mail status the API reports. No real gateway or e-mail.
R12 Fix these, as PA#3 reads them: every item from <rubric_excerpts>, including the three changed items.
R13 Responsive, semantic and design system: keep the PA#2 rules (mobile-first base at 360 px, then min-width 768px and 1280px; no horizontal scroll; no overflow-x: hidden to hide overflow; 44 px tap targets at 360 px; body text at least 16 px; 4.5:1 contrast; landmarks; one h1 per screen; no skipped heading levels; spacing and radius tokens only; no !important). Point the token path to client/src/styles/tokens.css. Add the two Console checks (scrollWidth > clientWidth prints false; clientWidth equals the set width) and the W3C check on the rendered HTML copied from DevTools.
R14 React code rules: keep the PA#2 rules that still hold. Allow one context plus a custom hook for auth, and no other global state without asking. Remove "Static data lives in src/data/".
R15 Permissions: rewrite Allowed, Ask first, Forbidden and the File access summary for the new layout. Forbidden must include: editing docs/api/ or mock/ outside a task that asks for it; adding endpoints the contract does not list; writing main-flow data into components; committing, pushing or opening a pull request without an explicit request; editing brief.md, SELF_ASSESSMENT_REPORT.md, screenshots/ or checks/; fabricating a check result or screenshot; plus the PA#2 items that still apply (.env*, .gitignore, package-lock.json by hand, dist/ by hand, git push --force, amend, rebase, reset --hard, git config changes, destructive commands, CDN links, dangerouslySetInnerHTML, console.log left in code).
R16 Git: as in <team_decisions>, plus the rubric's order (contract, then mock, then front end; the move into client/ in its own commit), a commit before each request to an assistant, one concern per commit, messages that say what changed, and never rewriting history.
R17 Logging: the AI-LOG template (Tool, Asked for, Kept, Changed, Rejected). PA#2 entries stay; PA#3 entries go under "## PA#3" as "###" headings. Write each entry right after its task. "Asked for" is the prompt actually given. Changed and Rejected name what the assistant got wrong, which check caught it (a mock mode, the mock's request log, a route opened directly, `git diff -- docs/api mock`, a width) and what the team told it; when nothing went wrong, name the checks that were run. The assistant may draft an entry; a team member confirms it. Never invent problems.
R18 brief.md: the team owns it and pastes the real PA#3 prompts in order; an assistant never edits it. List what the PA#3 brief must state (the constraint list from criterion 7 in <rubric_excerpts>).
R19 Workflow: read before changing anything; ask one short question when a requirement is unclear; one concern per task; after each change, state which files changed and why; explain a bug's cause before the fix.
R20 Done checklist for PA#3: npm run build in client/; the mock in each of the four modes; contract-check on a freshly started mock (`node <path>/contract-check.mjs --repo . --base http://localhost:3001`, restarting the mock before every run); every route opened directly as each demo account at 360, 768 and 1280 px with the network off; the walk G1–G11; the mock log compared with the contract; `git diff -- docs/api mock` clean of unrequested changes; client/dist/ rebuilt after the last change; zip with .git and without node_modules.

Style example (shows tone and density only; do not copy it):
<example>
- Call only endpoints listed in `docs/api/`. If a screen needs one that is missing, stop and name it — an invented endpoint returns 404 from the mock and breaks the contract the lecturer checks.
</example>
</agents_md_requirements>

<ai_log_requirements>
Append to the end of AI-LOG.md without changing any existing line: a blank line, the heading "## PA#3", then one entry in this exact shape:
<example>
### 2026-12-02 — Rewriting AGENTS.md for PA#3 (draft for team review)
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt, verbatim>" (the team keeps the full prompt in brief.md)
Kept: <PA#2 rules carried over unchanged, in one or two sentences>
Changed: Pending team review. Checks run by the assistant: <the checks from <verification> and their results>
Rejected: Pending team review.
</example>
Fill the "Kept" line from what you actually carried over. Do not claim results you did not see.
</ai_log_requirements>

<scope_and_safety>
- Modify only AGENTS.md and AI-LOG.md. Create no other file in the repository.
- Do not install packages, build, start the mock or run the contract checker; this task does not need them.
- Do not commit, stage, push, or switch or reset branches.
- Keep the change focused: no new sections beyond R1–R20 unless a source requires one, and no rewording of PA#2 rules that are still correct beyond updating paths.
</scope_and_safety>

<verification>
Run these after writing and fix anything they catch:
V1 `git status --short` lists only AGENTS.md and AI-LOG.md, with no untracked files.
V2 `git diff --numstat -- AI-LOG.md` shows 0 deleted lines.
V3 AGENTS.md no longer contains any of: "Scope: three screens only", "Do not add screens, sign-in", "Extra pages earn nothing", "disabled buttons with a short visible note", "Team exception", "Static data lives in", "One state per page", "Draft `PROTOTYPE.md`", or a rule allowing an assistant to run `git commit` on its own.
V4 For each of R1–R20, note the AGENTS.md heading that covers it. Any requirement without a heading is a failure to fix.
V5 AGENTS.md is under 300 lines and contains no TODO, TBD or placeholder text.
V6 Every status name and story value in AGENTS.md matches <rubric_excerpts> character for character.
</verification>

<when_to_stop>
Finish both files in this session. Stop and ask one short question only if a team decision contradicts a rubric quote, or a requirement here contradicts a source in a way you cannot resolve. In that case, also say what you would do by default. Length and wording doubts are not reasons to stop.
</when_to_stop>

<report_format>
Reply in Vietnamese, in this order:
## Kết quả
Files changed, each with one line on why.
## Đối chiếu R1–R20
| # | Heading in AGENTS.md | Status (Đạt / Thiếu) |
## Kiểm tra đã chạy
V1–V6, each with its actual result.
## Cần nhóm quyết định
Only real open points, or "Không có".
## Nguồn không đọc được
Only if any, or "Không có".
</report_format>
````

## PA#3 — Prompt 2: move into client/

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA#\GradStudio. Your task in this session: move the existing React app from the repository root into client/ with git mv, without changing the content of any file, and prove the app still builds from its new place. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
The PA#3 rubric says: "If PA#2 was React at the repository root, move it into client/ in one commit of its own." The lecturer reads the git history: if this commit also changes file content, or if other work lands in it, it no longer counts as a move of its own, and every later diff becomes harder to check. So the move must be pure renames that git detects at 100% similarity. Later tasks (the API contract in docs/api/, the mock in mock/, the front end) depend on the app living in client/.
</why_this_matters>

<sources>
Read before acting:
1. AGENTS.md: the project rules. Its "Repository layout" table describes the target layout. Its Permissions section lets an assistant move files when the task is exactly that move.
2. The current repository root (`git ls-files`, `ls -A`) and `git status`. HEAD should be 4a63a88 with a clean working tree. If the tree is not clean, stop and report what is uncommitted.
3. index.html, vite.config.js, eslint.config.js, package.json and .gitignore, to confirm that they use only paths relative to their own folder.
</sources>

<move_list>
Move these into client/, keeping their names: index.html, package.json, package-lock.json, vite.config.js, eslint.config.js, public/, src/.
Leave these at the root, untouched: AGENTS.md, AI-LOG.md, brief.md, PROTOTYPE.md, SELF_ASSESSMENT_REPORT.md, README.md, docs/, screenshots/, checks/, .gitignore.
</move_list>

<task>
1. Read the sources and confirm the tree is clean.
2. Create client/ and move each item in <move_list> with `git mv`, one command per item, so that git records renames.
3. In client/, run `npm ci`, then `npm run lint`, then `npm run build`. `npm ci` may use the network to install exactly what package-lock.json lists; that is allowed for this task.
4. Start `npx vite preview` in client/ in the background. If you have a browser tool, open /#/, /#/advice and /#/review and confirm that each renders its page with no console errors. If you have no browser tool, request the index page and every asset it references with curl, confirm that each returns 200, and say in your report that the in-browser check was not done. Stop the preview server afterwards.
5. Run every check in <verification>.
6. Reply using <report_format>.
</task>

<scope_and_safety>
- Change no file's content. That includes AGENTS.md, PROTOTYPE.md, SELF_ASSESSMENT_REPORT.md and docs/, even where they mention old src/ paths: report those paths instead of fixing them.
- Do not edit AI-LOG.md or brief.md. Your AI-LOG entry goes in your report as a draft, and the team adds it in a later commit, so that this commit holds only the move.
- Do not edit .gitignore. Its patterns `node_modules` and `dist` already match client/node_modules and client/dist.
- `git mv` stages the renames; that is expected. Do not run `git add`, `git commit`, `git stash`, `git reset`, `git checkout` or any branch or push command.
- Install nothing beyond `npm ci` from the existing lockfile, and add no dependency.
- Do not delete files. If the build or a step fails, do not change code to make it pass: stop and report the exact error and the command that produced it.
- Delete any temporary file you create outside client/node_modules and client/dist.
</scope_and_safety>

<verification>
V1 `git status --short` shows only staged renames (lines starting with R), and no modified, added, deleted or untracked entries.
V2 `git diff --cached -M --summary` lists every moved file as "rename … (100%)".
V3 `git diff --cached -M --numstat` shows 0 added and 0 deleted lines for every file.
V4 The repository root no longer contains index.html, package.json, package-lock.json, vite.config.js, eslint.config.js, public/ or src/, and client/ contains all of them.
V5 `git status --short --ignored` shows client/node_modules/ and client/dist/ as ignored (!!), not untracked.
V6 `npm run lint` and `npm run build` in client/ both exit with code 0, and client/dist/index.html exists.
V7 The preview check from task step 4 passed, with the method you used named.
</verification>

<when_to_stop>
Do the whole task in one go. Stop early and report only if: the working tree is not clean at the start; a git mv fails; or lint, build or preview fails after the move. When you stop, leave the repository exactly as the failing step left it and say what you would do next. Do not stop to ask about wording or layout.
</when_to_stop>

<report_format>
Reply in Vietnamese, in this order:
## Kết quả
The moved items, and the final `git status --short` output in a code block.
## Kiểm tra đã chạy
V1–V7, each with the command and its actual result. Do not claim a result you did not see.
## Đường dẫn cũ còn nhắc tới src/
File and line for each mention outside client/ (for example PROTOTYPE.md, SELF_ASSESSMENT_REPORT.md, docs/design.md, AGENTS.md). Report only; change nothing.
## Bản nháp entry AI-LOG
In English, in a code block, in this exact shape:
### 2026-12-02 — Moving the React app into client/
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt, verbatim>" (the team keeps the full prompt in brief.md)
Kept: <what was moved unchanged>
Changed: Pending team review. Checks run by the assistant: <V1–V7 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit the team should make for this move only, and anything you could not verify.
</report_format>
````

## PA#3 — Prompt 3: API contract

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: write the PA#3 API contract in docs/api/ and create FRONTEND.md with its Team and Demo accounts sections. Write documentation only: no mock, no front-end code. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
The contract is the specification for everything that follows. Task 4 builds mock/server.mjs to answer every example exactly as written, and the front-end tasks may call only the endpoints listed here. The lecturer scores it directly (criterion 5, 15 points). The checks are: every endpoint has its fields, limits, error answers and at least one example; every request the app makes is in the contract; every example gets the answer it shows from a freshly started mock; and the contract is committed before any code that uses it. The lecturer's tool, contract-check.mjs, sends every example in order and compares status codes and field names, so a contract that is vague, out of order or inconsistent costs marks in PA#3 and again in PA#4, when a real Express server must pass the same examples.
</why_this_matters>

<sources>
Read these fully before writing. Do not describe a file you have not opened.
1. AGENTS.md: project rules (sections "Contract-first workflow", "Mock facts the front end relies on", "Auth and routing", "Forms", "Payments and reminders", "One story and exact status names").
2. D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf: pages 1–5 (main flow G1–G11, "The contract", "The mock", "What FRONTEND.md must contain") and page 7 (criterion 5). If the Read tool fails on the PDF, extract it with `pdftotext -enc UTF-8 -raw` into a temporary folder outside the repository and delete that folder afterwards.
3. D:\Do_AN\WEB\PA\PA3\contract-check-README.md and D:\Do_AN\WEB\PA\PA3\contract-check.mjs: how examples are parsed, ordered, signed in and compared. Where the README and the code differ, the code decides what is checked.
4. D:\Do_AN\WEB\PA\PA3\GradStudio-final-project-brief.pdf: sections 2–3 (users and main flow).
5. client/src/data/gradStudio.js and client/src/data/adviceWorkspace.js: the PA#2 story data (services, prices, people, the 24/10/2026 schedule, the other conversations). Reuse these values in the seed data you describe, so the story stays the same.
</sources>

<checker_facts>
These come from contract-check.mjs and decide whether the contract passes. Follow every one:
- Order: docs/api/README.md runs first, then the other docs/api/*.md files in alphabetical order, each from top to bottom, all against one freshly started mock. State carries over between examples.
- An example is a ```http request block immediately followed by a ```http answer block ("HTTP/1.1 <status> <text>"). A request with no answer after it, or an answer with no request before it, is a FAIL. Other fenced languages (json, text) are not sent; use them for explanations. README.md is sent too, so it must contain no ```http blocks at all.
- The endpoint table: every Markdown table row that has a cell that is exactly an HTTP method and a cell that is a path starting with "/" counts as an endpoint. Paths must include the /api prefix exactly as the examples use it (write /api/bookings/:id, not /bookings/:id). Every endpoint in the table needs at least one example, and every example's method and path must be in the table. Only the endpoint table may contain a cell that is exactly GET, POST, PUT, PATCH or DELETE.
- Tokens: `Authorization: Bearer {{token:<name>}}`, where <name> is taken from the Demo accounts table in FRONTEND.md. The checker finds that table under a heading containing the English words "Demo accounts", with columns whose headers contain "Name in examples", "E-mail" and "Password". It signs in through the first example that is a POST to a path ending in /login, replacing body keys containing "pass" with the password and keys containing "mail", "user", "login", "account" or "name" with the e-mail. It then takes the first string under a key containing "token", searching the top level first. So the login answer must have "token" as the first token-like key, and no key such as "tokenType" anywhere before it.
- Comparison: the status code must match exactly. JSON field names are compared at every depth: a field in the answer that the example does not show is a FAIL, and so is a field the example shows that the answer lacks, unless the object or list ends with ", …". Values are only notes. In a list, each answer item is compared with the example item at the same index, or with the last item shown.
- "…" may appear in answer blocks only: as a value ("token": "…"), an object ({…}), a list ([…]) or a trailing ", …". A request body containing … is a FAIL and is not sent. Request bodies must be valid JSON you could send.
- Uploads: a ```sh block with one curl command (-H, -F, -X), for example `-F "file=@{{file:preview-01.png:200KB}};type=image/png"`. Generated stand-in files get a real header only for .png and .pdf, so use .png for valid images, and use a .pdf stand-in or an oversized .png to show the 400 answers.
</checker_facts>

<team_decisions>
These are approved by the team. Write the contract to match them.
1. Seed data when the mock starts (describe it in README.md; Task 4 builds it):
   - Users: u-linh (customer), u-thao (admin), u-mai and u-tuan (staff), u-superadmin, plus a second admin so the admin list is not a single row.
   - Catalogue: three services (Kỷ yếu lớp, from 350.000đ per person; Tốt nghiệp, from 1.800.000đ; Chân dung/CV, from 690.000đ), each with its packages. Gói Tốt nghiệp Premium costs 1.800.000đ, lasts 2 hours, includes 30 edited photos and includes make-up. Also extras (for example costume rental), sample photos using the six existing illustration files, and a few customer reviews.
   - Conversations: Linh's conversation already exists with her question "Gói tốt nghiệp có makeup còn lịch 24/10 lúc 09:00 không?" and status Chưa trả lời. In G3 she adds a message or a booking request to it. There are four other conversations from the PA#2 data, including the long name Nguyễn Hoàng Minh Châu.
   - The 24/10/2026 schedule from the PA#2 data: Mai busy 08:00–12:00; photographer Hà and Phòng A with their own bookings.
   - Bookings GS-1021, GS-1022 and GS-1023 for other customers, in different states, so that admin and staff screens show data on a fresh mock. GS-1024 does not exist until G6 creates it.
   - Linh's reminders are created only when her deposit succeeds.
   - Settings: opening hours 08:00–20:00; reminders 24 hours before the earliest milestone.
2. Files and endpoints (you may add an endpoint only if a step G1–G11 cannot work without it; say so in your report):
   01-auth.md: POST /api/auth/login
   02-catalog.md: GET /api/catalog (services with packages, extras, sample photos and reviews in one answer)
   03-conversations.md: GET /api/conversations, GET /api/conversations/:id, POST /api/conversations/:id/messages (a chat message or a booking request with shoot type, preferred date and time, and extras), POST /api/conversations/:id/proposals, POST /api/proposals/:id/answer (agree or decline)
   04-schedule.md: GET /api/resources (staff and rooms), POST /api/schedule/check (answers clash, reasons in words, and suggested free times)
   05-bookings.md: POST /api/bookings (409 until the customer has agreed), GET /api/bookings, GET /api/bookings/:id, PATCH /api/bookings/:id (change the time, with the clash check, or cancel), PUT /api/bookings/:id/final-link, POST /api/bookings/:id/receive (Nhận ảnh)
   06-payments.md: POST /api/bookings/:id/payments (kind deposit or remainder; answers the payment and a redirectUrl to the in-app test payment route), GET /api/payments/:id, POST /api/payments/:id/complete (the test gateway's result: success or failed)
   07-jobs.md: GET /api/jobs, PATCH /api/jobs/:id
   08-photos.md: GET /api/bookings/:id/photos, POST /api/bookings/:id/photos (multipart, PNG or JPEG, at most 5 MB), PUT /api/bookings/:id/selection (400 above the package limit of 30)
   09-reminders.md: GET /api/reminders
   10-admin.md: GET /api/admins, POST /api/admins, GET /api/settings, PUT /api/settings
   No /api/auth/me and no logout endpoint: the front end keeps the user and token from the login answer.
3. One error shape for the whole API: {"error": {"code": "<UPPER_SNAKE_CASE>", "message": "<Vietnamese sentence for the user>", "fields": {"<field>": "<Vietnamese message>"}}}. "fields" appears only on 400 answers. Status codes used: 200, 201, 400, 401, 403, 404, 409, 500.
4. Demo accounts: linh / customer / linh@gradstudio.test / linh-demo; thao / admin / thao@gradstudio.test / thao-demo; mai / staff / mai@gradstudio.test / mai-demo; tuan / staff / tuan@gradstudio.test / tuan-demo; superadmin / superadmin / superadmin@gradstudio.test / superadmin-demo. Tokens have the form token-<user id> (for example token-u-linh) and stay valid after a mock restart. The login answer is {"token": "…", "user": {"id", "name", "role"}}, with roles customer, admin, staff, superadmin.
5. Team choices where the brief leaves room (record them in README.md as team choices, not as product-owner decisions): a cancelled booking has status "Đã hủy"; payment status is one of "Chưa thanh toán", "Đã cọc 30%", "Đã thanh toán đủ"; after a failed deposit the booking stays "Chờ cọc 30%" and the answer carries the message "Thanh toán chưa thành công, bạn có thể thử lại."; a conversation becomes "Hoàn thành" when its booking becomes "Hoàn thành". Every other status name is exactly as in AGENTS.md.
</team_decisions>

<task>
1. Read the sources.
2. Write docs/api/README.md with these sections, in this order:
   - Base path /api, and how a request says who is calling (Authorization: Bearer <token>; token format; which endpoints need no token).
   - Conventions: JSON only; ids ("u-linh", "GS-1024", …); dates "2026-10-24"; times "09:00"; money as integers in VND (1800000); status strings in Vietnamese, exactly as listed.
   - The error shape, shown in a ```json block, and a table of the status codes used and when.
   - Roles and the endpoint table: Method | Path | Roles | File | Step (G1–G11).
   - Seed data the examples rely on: every id and starting state the examples use.
   - Example run order: a table listing, file by file, each example that changes state, the seed entity it uses, the state it expects before it runs, and the state it leaves. Check every row against the rows above it.
   - Team choices (decision 5).
   - ## Changes
3. Write the ten resource files. For each endpoint, under a "### METHOD /api/path" heading: who may call it; path and query parameters; the body as a table (field, type, required, limits); the success answer; every error answer that can happen (400 with a message per field, 401, 403, 404, 409 where they apply); then the examples. Give each endpoint at least one success example, and also show its important errors as examples: 401 without a token, 403 for a wrong role, 400 for invalid fields, 404 for an unknown id, 409 for a clash or a disallowed state. Use the example story's values throughout (Linh, 24/10/2026, 09:00 clashing because Mai is busy 08:00–12:00, make-up 13:00–14:00 with Mai, shoot 14:00–16:00 with Tuấn in Phòng B, GS-1024, 1800000, 540000, 1260000). End each file with "## Changes" and the line "- 2026-12-02: first version, written before any front-end code calls these endpoints."
4. Plan state changes so the examples pass in run order on one fresh mock. When a step needs a state that a later file would create (for example Nhận ảnh needs a paid remainder and a file link), run that example on a seed booking that already has the state, and list it in the Example run order table. Error examples must not change state.
5. Create FRONTEND.md with only these sections: "## 1. Team" (Tô Lãng Nghị 24120101, Ngô Gia Minh 24120095, Nguyễn Đức Đạt 24120037, as a table) and "## 3. Demo accounts" (a table with the columns Name in examples | Role | E-mail | Password, one row per account in decision 4). Later tasks add the other sections, so leave no placeholder text for them.
6. Run every check in <verification> and fix what it finds.
7. Reply using <report_format>.
</task>

<scope_and_safety>
- Create only docs/api/README.md, the ten files named in decision 2, and FRONTEND.md. Change no other file. In particular, do not touch client/, AGENTS.md, brief.md or AI-LOG.md; your AI-LOG entry goes in your report as a draft.
- Do not create mock/ or any server, and install nothing.
- Do not commit, stage, push, or switch or reset branches.
- Write every document in English. Keep Vietnamese user-facing strings (status names, messages, names) exactly, with diacritics.
- Keep the contract to what G1–G11 need: no extra resources, no pagination or filtering beyond what a step uses.
- Delete any temporary file or script you create outside the repository when you finish.
</scope_and_safety>

<verification>
V1 `git status --short` shows only the new docs/api/ files and FRONTEND.md as untracked, and nothing else.
V2 Run the lecturer's checker against a port where nothing listens, so it parses everything without a server: `node D:\Do_AN\WEB\PA\PA3\contract-check.mjs --repo . --base http://localhost:3999`. Every FAIL must be only "no answer" or a sign-in failure caused by the missing server. There must be no line containing "not in the endpoint table", "no example:", "a request block with no", "an answer block with no request", "has … in it", or "no Demo accounts". The coverage line must read "(n/n)".
V3 With a temporary Node script outside the repository: every request body parses with JSON.parse, and every answer body parses once each … is replaced with null and each trailing ", …" is removed.
V4 A G1–G11 coverage table in your report: each step, the endpoints it uses, and the example lines that show it.
V5 Every status name and story value matches AGENTS.md character for character.
V6 Read the Example run order table top to bottom and confirm that every state-changing example's expected starting state holds after the examples before it. Name any example you could not reconcile.
</verification>

<when_to_stop>
Finish the whole contract in this session. Stop and ask one short question only if a team decision makes a step G1–G11 impossible to express, or two decisions contradict each other; say what you would do by default. Length and wording doubts are not reasons to stop.
</when_to_stop>

<report_format>
Reply in Vietnamese, in this order:
## Kết quả
Files created, each with its endpoints.
## Kiểm tra đã chạy
V1–V6, each with the command or method and its actual result. Do not claim a result you did not see.
## Bảng phủ G1–G11
The table from V4.
## Điểm cần nhóm quyết định
Only real open points (including any endpoint you added and why), or "Không có".
## Bản nháp entry AI-LOG
In English, in a code block:
### 2026-12-02 — Writing the PA#3 API contract
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt, verbatim>" (the team keeps the full prompt in brief.md)
Kept: <one or two sentences>
Changed: Pending team review. Checks run by the assistant: <V1–V6 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit the team should make (docs/api/ and FRONTEND.md only), and what to read most carefully before committing.
</report_format>
````

## PA#3 — Prompt 4: independent review of the API contract

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
<context>
You are reviewing an API contract for a university web project, GradStudio PA#3, before the team commits it. The deadline is today, 2026-12-02 22:00, so the team needs a short, accurate list of what must change and what can wait — not a rewrite.

The repository is D:\Do_AN\WEB\PA\GradStudio. Another assistant session wrote the contract in the last task. It is uncommitted: `git status` shows only FRONTEND.md and docs/api/ (README.md plus 01-auth.md … 10-admin.md, 28 endpoints, 151 examples). No mock exists yet; the next task will write mock/server.mjs from this contract, and the React front end in client/ will be written against it after that. Because the lecturer checks with `git log` that the contract came before the mock and the front end, a mistake found now is cheap and a mistake found later costs a "## Changes" line and rework.

The course material is in D:\Do_AN\WEB\PA\PA3:
- PA3-rubric-react-front-end.pdf (grading rules; read it with `pdftotext -enc UTF-8 -raw <file> -`, layout mode breaks the tables)
- GradStudio-final-project-brief.pdf (the product brief and the example story)
- contract-check.mjs and contract-check-README.md (the lecturer's checker: how examples are parsed, how {{token:<name>}} is resolved from the Demo accounts table of FRONTEND.md, what is compared)

AGENTS.md in the repository holds the team's rules, the one example story (Linh, Thảo, Mai, Tuấn, booking GS-1024, 1.800.000đ, deposit 540.000đ, remainder 1.260.000đ) and the exact status names.
</context>

<rules>
- This is a read-only review. Do not create, edit, move or delete any file, do not stage anything, and do not commit, amend, push or open a pull request. Write your findings in your reply only.
- Never speculate about a file you have not opened. Every finding cites file:line and quotes the exact text it is about. If you cannot find a supporting quote for a claim, drop the claim.
- If something cannot be decided from the files (for example, it depends on how the mock will be written), say "cannot tell from the files" and name what would settle it. Do not guess.
- You may run the checker for its structural checks only: start nothing on port 3999, then run `node D:/Do_AN/WEB/PA/PA3/contract-check.mjs --repo . --base http://localhost:3999` from the repository root. With no server, every example FAILs on the connection; that is expected. Report only the structural lines (parse errors, the endpoint-table PASS/FAIL, sign-in example detection).
- Judge against the rubric, the brief, the checker's documented behaviour and AGENTS.md, in that order of authority. A finding that only reflects your own style preference is at most "nit".
</rules>

<checks>
Run every check below and report each one, even when it passes.

1. Checker structure: the result of the run above, and whether every endpoint in the README table has at least one example.
2. Run-order simulation: the checker sends every example, file by file in README order and top to bottom, to one freshly started mock. Start from the seed in docs/api/README.md section 5, walk every state-changing example in order, and confirm that each example's expected answer (status, ids, statuses, amounts, counts, message ids like c-linh-m3) is exactly what that state produces. Also confirm that no error example changes state and that no example depends on state created later. List each mismatch with the example's heading and line.
3. Same shape everywhere: the checker compares field names at every depth. For each object type (conversation, message, proposal, booking, payment, job, gallery/photo, reminder, admin, settings, error), check that every example of it shows the same field names, unless the example deliberately uses "…" as the checker allows. A mock can only answer one shape.
4. Checker syntax: no "…" inside any request body; every http request block is followed by an http answer block; uploads follow the checker's curl rules; {{token:<name>}} names only rows of the Demo accounts table in FRONTEND.md.
5. Story and status names: every value that appears in the story matches AGENTS.md and the brief exactly (names, times, rooms, package, prices, GS-1024), and every status string is one of the exact values in README section 2 and AGENTS.md. Note any place that says the slot is held before the deposit succeeds.
6. Coverage of G1–G11: for each step in the rubric's table, name the endpoint(s) and at least one example that serve it, or say that it is missing.
7. Implementability: places where the contract is ambiguous enough that two reasonable mock authors would answer differently (for example clash-check messages, sort orders, how "empty" mode treats nested lists, the rule for new ids).
8. The open question below.
</checks>

<open_question>
G6 says the customer agrees to or declines the proposed time in the chat. The contract has a sent example of "agree" (03-conversations.md, "Linh agrees in the chat (G6)") but describes a successful "decline" only in a json block near the end of 03-conversations.md, which the checker does not send. That block also uses the labels `newMessage` and `proposalStatus`, which it says are not real fields.

Decide whether the team should, before committing, add a checked, successful decline example (which would need a pending proposal and a demo account able to answer it, for example the seeded c-minh-chau-p1 and a new demo account for Nguyễn Hoàng Minh Châu), or leave it as it is. Base the decision on: what the checker actually compares, what the rubric requires of the contract and of the G6 walk, what the existing error examples of that endpoint already send, and what a sixth demo account would cost the team (the grader signs in as every demo account and opens every route). Give one recommendation and the evidence for it. Separately, say whether the json block should be rewritten in the real answer shape.
</open_question>

<output_format>
Reply in English, in this order and nothing else:

## Verdict
One line: "Commit as is", "Commit after the must-fix items", or "Do not commit yet", then one sentence why.

## Findings
A table with columns: # | Severity | File:line | Quote | Problem | Suggested fix.
Severity is one of: must-fix (the checker or the run order will fail, or a rubric rule is broken), should-fix (a later task will likely go wrong because of it), nit.
Sort by severity. If there are no findings at a severity, leave it out. If there are none at all, write "No findings" and list the checks that were run.

## Checks run
One line per check 1–7: the check, pass or fail, and the evidence (a count, a file:line, or the checker line).

## Open question: decline example
Recommendation (add it / leave it), then at most five bullets of evidence, each with a file:line or a quoted rule. Then one line on the json block.
</output_format>

Start by reading docs/api/README.md, FRONTEND.md and AGENTS.md, then the course material, then the ten resource files in order. Before the final reply, give a one-line progress note after each check you finish.
````

## PA#3 — Prompt 5: fixes to the API contract after the review

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
<context>
An independent review of the contract you wrote (docs/api/ and FRONTEND.md in D:\Do_AN\WEB\PA\GradStudio, still uncommitted) found places where the prose rules contradict the checked examples or leave a reachable error without a documented answer. The next task writes mock/server.mjs from this contract, and the mock's author will follow the prose literally: a rule that contradicts an example makes the mock fail that example, and an error with no documented message makes the mock invent one. The team has reviewed the findings and decided which to fix. Fix exactly those, nothing else, so the team can commit the contract within the hour.

The review report, for reference: D:\Do_AN\WEB\PA\GradStudio_PA3_API_Contract_Review_2026-12-02.md. Line numbers below are from the current files; read each spot before editing.
</context>

<fixes>
1. docs/api/06-payments.md:32 says "Answers that return a payment also give a short `booking`". The three payment-start examples (POST /api/bookings/:id/payments, at lines 80, 423, 498) answer only `payment` and `redirectUrl`, which is correct. Reword line 32 so the short `booking` belongs only to GET /api/payments/:id and POST /api/payments/:id/complete.

2. docs/api/01-auth.md:34 says "People without a demo account cannot sign in." This contradicts 10-admin.md (line 102, "The account can sign in at once", and the example "Phương signs in with the new account", line 130, which expects 200). Reword: the seed people without a password (README section 5, "People the data needs who have no demo account") cannot sign in; an Admin account created with POST /api/admins signs in with its e-mail and password. Keep README line 167 consistent with this.

3. docs/api/08-photos.md, PUT /api/bookings/:id/selection: line 248 requires `Đã đặt lịch`, but the 409 row at line 260 lists only `Hoàn thành` and `Đã hủy`. Add `Chờ cọc 30%` to that 409 INVALID_STATE row with the message `Booking <id> chưa đặt cọc, chưa thể chọn ảnh.`

4. `extraIds` forbids the same id twice but has no message for it. In 03-conversations.md (POST /api/conversations/:id/messages, line 251) and 05-bookings.md (POST /api/bookings, line 62), add `Mỗi dịch vụ thêm chỉ được chọn một lần.` to the `fields.extraIds` messages. Then search all of docs/api/ for every other field whose limits say "no id twice" or similar, and make sure each one has its message.

5. Cancelling a booking with a payment still waiting: in 05-bookings.md (the status table at lines 33–37 and the cancel rule of PATCH /api/bookings/:id) and 06-payments.md (the rules near lines 277 and 295), state that cancelling ends a payment of that booking that is still `Chờ thanh toán` as `Thất bại` with the failed message `Thanh toán chưa thành công, bạn có thể thử lại.`, so completing it afterwards gets the existing 409 for a payment that is no longer waiting. Check that no example contradicts this (GS-1023, cancelled in the run, has no payments).

6. New Admin ids: 10-admin.md:9 and README section 5 ("Ids for new records") make the id `u-` + the part of the e-mail before `@`. Add: if that id is already taken, append `-2`, `-3`, … (the first free one). `u-phuong` in the example stays as it is.

7. 04-schedule.md:27–34: when one milestone clashes for more than one reason, the order of reasons in the 409 message is unspecified. State: reasons follow the milestones in order, and within a milestone the order of the cause table; each reason is a full sentence; sentences are joined with one space. Check that every existing clash example (04-schedule.md, 03-conversations.md around line 444, 05-bookings.md) already follows that rule; if one does not, report it instead of changing the example.

8. 03-conversations.md:742–753, the explanatory decline block: rewrite it in the real answer shape of POST /api/proposals/:id/answer (the whole conversation, as in the agree example at line 629). Show the proposal message and the appended `answer` message under `messages`, each with `proposal.status` `Đã từ chối`, the conversation `status` `Đang tư vấn` and `agreedProposalId` `null`. Remove the invented keys `newMessage` and `proposalStatus` and the sentence explaining them. Keep it a ```json block (not sent by the checker); "…" is allowed inside it to shorten unchanged parts.
</fixes>

<not_to_do>
- Do not fix review findings 5 (moving the remainder examples after photo selection) or 8 (tying the paid make-up extra to a make-up milestone). The team rejected both.
- Do not add a demo account or a decline example; FRONTEND.md stays as it is.
- Do not add, remove or edit any ```http or ```sh example block. The example count must stay 151 and the run order in README section 6 must stay valid.
- Do not add lines to any `## Changes` section: no front-end code calls these endpoints yet, so this is still the first version.
- Edit only files in docs/api/. Do not touch AGENTS.md, brief.md, AI-LOG.md, client/, or anything else in the repository.
- Do not stage, commit, amend, push or open a pull request.
</not_to_do>

<done_when>
- Each of the 8 fixes is made, and the same rule reads the same wherever the contract states it (README section 7 included).
- From the repository root, with nothing listening on port 3999, `node D:/Do_AN/WEB/PA/PA3/contract-check.mjs --repo . --base http://localhost:3999` reports 151 examples in 11 files, the sign-in example at 01-auth.md:40 (or its new line), `every endpoint in the table has an example (28/28)`, and no structural error. Every FAIL is a connection failure.
- `git status --short` shows only `?? FRONTEND.md` and `?? docs/api/`.
</done_when>

<output_format>
Write the report in English and save it as D:\Do_AN\WEB\PA\GradStudio_PA3_API_Contract_Fix_2026-12-02.md (outside the repository), then give the same content in your reply:

## Fixes
A table: # | File:line (after the edit) | Before (exact quote) | After (exact quote).
One row per edit; a fix that touched several places has several rows.

## Searches and checks
- Fix 4: every "no id twice" field found, and whether it already had a message.
- Fix 7: each clash example checked, and whether it follows the rule.
- The checker's structural lines, copied exactly.
- The output of `git status --short`.

## Anything not done
Each fix you could not make as described, and why. Write "None" if all were made.
</output_format>
````

## PA#3 — Prompt 6: mock API

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: write the mock API, mock/server.mjs and its starting data in mock/data/, so that it answers every example in docs/api/ exactly as written. Write no front-end code. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
The contract in docs/api/ is committed (3afb896) and is the specification. The lecturer scores the contract and the mock together (criterion 5, 15 points): they start the mock with `node mock/server.mjs`, send every example in docs/api/ to it with contract-check.mjs, and compare status codes and field names. They also run the React app against this mock for criteria 1–6: they sign in through the app, walk steps G1–G11, and restart the mock in slow, error and empty modes to check loading, error-with-Retry and empty states. After this task, the front-end tasks may only call this mock, so a mock that drifts from the contract breaks every later task. The order in git (contract, then mock, then front end) is also graded, so this task must not touch docs/api/ or client/.
</why_this_matters>

<read_first>
Read these completely before writing any code, and use only what they say; do not rely on general knowledge of how such APIs usually behave:
1. AGENTS.md (the team's rules; the "Mock facts the front end relies on" section applies directly).
2. docs/api/README.md: base path, token, conventions, error shape and fixed messages, the order of checks (401, 403, 404, 400, 409), the endpoint table, the seed data (section 5), the example run order (section 6) and the team choices (section 7).
3. Every file docs/api/01-auth.md to docs/api/10-admin.md, top to bottom: each endpoint's rules, limits, error tables and examples.
4. FRONTEND.md, the Demo accounts table (the e-mails and passwords the mock must accept).
5. D:\Do_AN\WEB\PA\PA3\contract-check-README.md and D:\Do_AN\WEB\PA\PA3\contract-check.mjs: how examples are sent (including how the sh/curl upload blocks are turned into multipart requests and how generated PNG files look), and what is compared.
6. The mock section of the rubric: run `pdftotext -enc UTF-8 -raw D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf -` and read "The mock — mock/server.mjs" and criterion 5.
</read_first>

<requirements>
- Files: mock/server.mjs, plus JSON files in mock/data/ holding exactly the seed of README section 5 and the catalogue answer of 02-catalog.md. You may split the server into a few more .mjs files inside mock/ if that keeps it readable. Do not add package.json, node_modules or any dependency: Node built-in modules only (node:http, node:fs, node:path, node:url, node:crypto …). Node on this machine is v24.
- Start: `node mock/server.mjs` from the repository root listens on process.env.PORT or 3001. It must also work when started from inside mock/ (resolve mock/data/ from the server file's own location, not from the working directory).
- State: load mock/data/ at start into memory; every change stays in memory; a restart starts over from mock/data/. Never write to mock/data/ or any other file at runtime.
- Behaviour: implement the rules the contract states (status changes, ids for new records, the clash check from jobs, opening hours and the break, the deposit re-check, payments, reminders, the gallery limit, Nhận ảnh, Admin accounts and settings), not a table of canned answers per example. The front end will send requests the examples do not show (other times, a decline, a second proposal), and the mock must answer those by the same rules. Where the contract gives an exact message, use it character for character (Vietnamese diacritics, en dashes, NFC).
- Auth: sign-in accepts the five demo accounts of FRONTEND.md and the Admin accounts created through POST /api/admins with their passwords. The token is `token-<user id>`, so it stays valid after a restart for every seed user. Every other endpoint, except GET /api/catalog, answers 401 with the contract's error when the header is missing or the token names no user, and applies the check order of README section 3.
- Unknown paths and methods under /api answer 404 with the contract's error shape.
- Upload: parse multipart/form-data yourself with built-ins; apply the limits of 08-photos.md (count, type by both the part's Content-Type and the first bytes, 5 MB per file). The file contents may be discarded after the checks.
- MOCK_MODE, read once at start: `normal` (default; answer after about 150 ms), `slow` (after 2 s), `error` (500 with the contract's SERVER_ERROR shape and message for every request except POST /api/auth/login), `empty` (every list anywhere in an answer body is `[]`, including lists inside objects; single objects still answer; sign-in still works). An unknown MOCK_MODE value prints a warning and runs as normal.
- Log: one line per request on stdout: method, path, status (for example `POST /api/bookings 201`). Print one line at start with the port and the mode.
- No CORS handling is needed: the front end reaches the mock through the Vite proxy.
</requirements>

<boundaries>
- Edit only files inside mock/. Do not edit docs/api/, FRONTEND.md, AGENTS.md, brief.md, AI-LOG.md, client/ or anything else.
- If an example cannot pass without changing docs/api/ (the example contradicts itself, another example, or a rule), do not change the contract and do not special-case the mock to fake it. Stop working on that example, keep going with the rest, and report it under "Cần nhóm quyết định" with the file:line and the exact conflict. The team decides whether the contract changes, with a `## Changes` line.
- Do not stage, commit, amend, push or open a pull request. The team commits.
- Stop every server you started before you finish, and leave port 3001 free.
</boundaries>

<checks>
Run these and report each result exactly as the tools printed it. Never report a check you did not run.
V1. From the repository root, on a freshly started mock (normal mode, port 3001): `node D:/Do_AN/WEB/PA/PA3/contract-check.mjs --repo . --base http://localhost:3001`. Target: 151/151 examples answered as written, exit code 0. Restart the mock before every run.
V2. The same on a fresh mock with `--strict-values` added. Target: 0 FAIL. If some values still differ, list each one with the reason; fix the mock where the mock is wrong, and report the rest under "Cần nhóm quyết định".
V3. Run V1 a second time on a fresh restart and confirm the same result (no dependence on leftovers).
V4. Modes, each on a fresh start, with requests you send yourself (Node fetch or curl):
  - slow: GET /api/catalog takes at least 2 s;
  - error: POST /api/auth/login as linh answers 200 with a token, and GET /api/bookings with that token answers 500 with the SERVER_ERROR shape;
  - empty: GET /api/bookings as thao answers 200 with `[]`, GET /api/conversations/c-linh as linh answers the conversation with `messages: []`, and GET /api/catalog answers with every list empty;
  - restart: a token from before a restart still works after it (GET /api/bookings as linh, 200).
V5. Behaviour beyond the examples, each on a fresh normal-mode start, each a short request sequence you send yourself:
  - Linh declines a proposal: after Linh's request and Thảo's proposal, POST /api/proposals/c-linh-p1/answer with decline answers 200, the proposal is `Đã từ chối`, the conversation `Đang tư vấn`, `agreedProposalId` null; then Thảo can propose again and Linh can agree.
  - POST /api/schedule/check at a free time and at a clashing time on 24/10/2026 gives the answers the rules in 04-schedule.md describe.
  - The mock's log printed one line per request with method, path and status.
V6. `node --check` on every .mjs file in mock/, and `git status --short` shows only new files under mock/.
</checks>

<working_style>
Work in this order: read everything in read_first; write mock/data/ from README section 5 and 02-catalog.md; write the server; run V1 and fix failures file by file in run order (the first failure often causes the later ones, so fix the earliest first); then V2–V6. Give a one-line progress note after each stage and after each checker run (the PASS count). Keep the code plain and readable: a small router, one handler per endpoint, shared helpers for errors, auth and validation. Do not add features the contract does not describe.
</working_style>

<report_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Mock_Report_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:
## Kết quả
The files created under mock/, one line each with what it holds.
## Kiểm tra đã chạy
V1–V6, each with the command and the tool's actual result lines (for the checker: the summary line and every FAIL, if any).
## Cần nhóm quyết định
Each conflict in the contract or each remaining difference, with file:line and the exact text; or "Không có".
## Bản nháp entry AI-LOG
A draft in the course template, in English:
### 2026-12-02 — Writing the mock API (mock/server.mjs and mock/data/)
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt>" (the team keeps the full prompt in brief.md, Prompt 6)
Kept: <what was built>
Changed: Pending team review. Checks run by the assistant: <V1–V6 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit the team should make (mock/ only, with a suggested message), and what to read most carefully before committing.
</report_format>
````

## PA#3 — Prompt 7: independent review of the mock

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
<context>
You are reviewing the mock API of a university web project, GradStudio PA#3, before the team commits it. The deadline is today, 2026-12-02 22:00, so the team needs a short, accurate list of what must change before the commit and what can wait.

The repository is D:\Do_AN\WEB\PA\GradStudio. The API contract in docs/api/ is committed (3afb896) and is the specification. Another assistant session wrote the mock in the last task; it is uncommitted and lives entirely in mock/: server.mjs, handlers.mjs, schedule.mjs, store.mjs, util.mjs and eleven JSON files in mock/data/. That session reports 151/151 examples passing with contract-check.mjs, also with --strict-values, and the team re-ran both and got the same result. So passing the examples is settled; what is not yet checked is everything the examples do not cover.

That matters because the lecturer grades in two ways (rubric, D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf): contract-check sends every example to a fresh mock (criterion 5), and a script plus a marker walk the React app through steps G1–G11 against this mock, restarting it in slow, error and empty modes (criteria 1–6). The React front end has not been written yet; it will be built against this mock in the next tasks and may only call endpoints in docs/api/. A mock that answers the examples but breaks a rule of the contract on other inputs will make the front end look broken in the walk, or push a front-end agent to "fix" the mismatch in the wrong place.

Course material in D:\Do_AN\WEB\PA\PA3: the rubric PDF, GradStudio-final-project-brief.pdf (read PDFs with `pdftotext -enc UTF-8 -raw <file> -`), contract-check.mjs and contract-check-README.md. AGENTS.md in the repository holds the team's rules, including "Mock facts the front end relies on".
</context>

<rules>
- Read-only review. Do not create, edit, move or delete any file inside the repository, do not stage anything, and do not commit, amend, push or open a pull request. Scratch scripts go in your scratchpad or another folder outside the repository.
- You may start the mock as often as you need, always with PORT=3002 (for example `PORT=3002 MOCK_MODE=normal node mock/server.mjs` from the repository root), and send it requests. Stop every server you started before you finish.
- Never speculate about code you have not opened. Every finding cites file:line in mock/ and the contract text it breaks (file:line and an exact quote), plus the request sequence that shows it and the answer you got. If you did not reproduce it with a request, say so and mark it "not reproduced".
- If something cannot be decided from the contract (the contract is silent or ambiguous), say "contract is silent" and do not count it as a mock bug.
- Judge against the rubric, the brief, the contract and AGENTS.md, in that order. A style preference is at most "nit".
</rules>

<checks>
Run every check and report each one, even when it passes.

1. Baseline: on a fresh mock at port 3002, `node D:/Do_AN/WEB/PA/PA3/contract-check.mjs --repo . --base http://localhost:3002`, then again on a fresh restart with `--strict-values`. Copy the summary lines.
2. Seed: compare mock/data/*.json with docs/api/README.md section 5 and the catalogue answer in 02-catalog.md, field by field for users, conversations, messages, proposals, bookings, jobs, payments, photos, reminders, settings and rooms.
3. Rules beyond the examples. For each rule below, read the contract text, read the mock code that implements it, and send at least one request sequence the examples do not contain:
   a. check order 401, 403, 404, 400, 409 (README section 3) on endpoints with several possible errors;
   b. conversation and proposal statuses through request, reply, propose, decline, propose again, agree, and a second proposal while one is waiting;
   c. POST /api/schedule/check and proposals at several times on 24/10/2026 and another day: free times, each clash cause (person, room, break, opening hours), the reason sentences and their order, and the three suggestions;
   d. bookings: create before agreement (409), change time with the clash check, cancel (including a cancel while a payment is waiting), final link only after full payment, Nhận ảnh;
   e. payments: deposit fail then retry, deposit success creating jobs and a reminder, the deposit re-check when the agreed time was taken meanwhile, remainder, a new payment ending a waiting one;
   f. staff jobs: only own jobs, allowed status changes;
   g. photos: upload limits (count, type, 5 MB, first bytes), assigned staff only, selection limit 30, selection when the booking is Chờ cọc 30%;
   h. Admin accounts: create, sign in with the new account, a second e-mail with the same part before "@", duplicate e-mail; settings: change hours and lead time, and whether the new hours affect later clash checks;
   i. tokens: unknown token, a token of a seed user without a password, a token after a restart.
4. Modes: on separate fresh starts, MOCK_MODE slow (about 2 s), error (500 with the contract's SERVER_ERROR shape on every request except POST /api/auth/login, including GET /api/catalog and unknown paths), empty (every list at every depth is [], single objects still answer, also in answers to POST/PUT/PATCH), and an unknown value. Note anything a front end would trip over (for example a nested list emptied in a write answer).
5. Robustness: malformed JSON body, missing Content-Type, very large body, multipart with a quoted boundary or no file, a path with a trailing slash or a query string, OPTIONS or HEAD. The mock must answer with the contract's error shape or a sensible status and must not crash; check that the process is still alive after each.
6. Log and start-up: one line per request with method, path and status; starting from inside mock/ works; no file is written at runtime; only node: modules are imported; no package.json.
7. The open questions below.
</checks>

<open_questions>
The mock's author raised two points for the team to decide. Give one recommendation for each, with the evidence.

Q1. docs/api/04-schedule.md:61, in the answer table of GET /api/resources, has a row "`busy` | list | That day's busy times, earliest first: `from`, `to`, `label` (the job's title), `bookingId` …" that reads like a top-level field, while the example (lines 84–111) has busy lists only inside `staff[]` and `rooms[]`. The mock follows the example. Should the team reword the contract (with a `## Changes` line) before the front end is written, leave it, or change something else? Consider how a front-end agent that reads the table would build the resource calendar.

Q2. Choices the mock made where its author says the contract is silent. For each one, say whether the contract really is silent (quote the relevant text if it is not), whether the choice is sensible for the G1–G11 walk, and whether the team should write it into the contract:
  - only a person's touching busy periods are joined, not a room's (04-schedule.md:31–32);
  - a preferred time is valid when opening time ≤ time < closing time (03-conversations.md:240);
  - an upload is accepted when the declared type is image/png or image/jpeg and the first bytes are a PNG or JPEG signature, without requiring the two to match (08-photos.md:105);
  - a new Admin id uses the part of the e-mail before "@" in lower case (10-admin.md:9);
  - an unknown path answers 404 with the message `Không tìm thấy địa chỉ <METHOD> <path>.`;
  - a message sent without text has `text: null`.
</open_questions>

<output_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Mock_Review_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:

## Kết luận
One line: "Commit như hiện tại", "Commit sau khi sửa các mục must-fix" or "Chưa commit", then one sentence why.

## Phát hiện
A table: # | Mức độ | mock file:line | Contract file:line và trích dẫn | Request đã gửi và câu trả lời nhận được | Đề xuất sửa.
Mức độ is one of: must-fix (breaks a contract rule the G1–G11 walk or a mode check will hit, or crashes the mock), should-fix (breaks a contract rule on an input the walk is unlikely to send), nit.
Sort by severity. If there are no findings, write "Không có" and go on.

## Các kiểm tra đã chạy
One line per check 1–6: the check, đạt or không đạt, and the evidence (a count, a request and its status, or the checker's summary line).

## Câu hỏi mở
Q1: recommendation and at most four bullets of evidence.
Q2: a table: choice | contract really silent? (quote if not) | sensible for the walk? | write into the contract? (yes/no).
</output_format>

Start by reading AGENTS.md, docs/api/README.md and the ten resource files, then the mock's code, then the rubric's mock section. Give a one-line progress note after each check you finish.
````

## PA#3 — Prompt 8: contract clarifications after the mock review

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
<context>
An independent review of your mock agreed with the point you raised about docs/api/04-schedule.md:61, and the team has decided to clarify three places in the contract before any front-end code is written. The mock already behaves as these clarifications say, so the mock does not change. The front-end tasks start next and will read the contract tables literally: a front-end agent that reads `busy` as a top-level field of GET /api/resources would draw every person and room as free, and a G3 form that does not know whether 20:00 is a valid start would disagree with the mock.

Repository: D:\Do_AN\WEB\PA\GradStudio. The contract (docs/api/) is committed; your mock in mock/ is still uncommitted and must stay exactly as it is.
</context>

<fixes>
1. docs/api/04-schedule.md:61, in the answer table of GET /api/resources: the row named `busy` describes the items of the `busy` lists inside `staff[]` and `rooms[]` (lines 59–60), but reads like a top-level field. Rename that row's field to `staff[].busy`, `rooms[].busy` and say in its meaning that each person and each room has its own list; keep the rest of the description (earliest first, `from`, `to`, `label`, `bookingId`). Do not change the answer's structure or the example.

2. docs/api/03-conversations.md:240, the `time` limit of a booking request: "inside the opening hours" does not say whether the closing time itself is allowed. State the rule the mock applies: the opening time or later, and earlier than the closing time (with the seed settings, 08:00 to 19:30; 20:00 is refused). Make the error message in the 400 row of that endpoint agree with it if it names the hours. Search the rest of docs/api/ for any other limit that says "inside the opening hours" for a start time, and make it equally precise only if it describes the same rule the mock applies; report any you leave.

3. docs/api/10-admin.md:9 and docs/api/README.md section 5 ("Ids for new records"): the new Admin id is `u-` followed by the part of the e-mail before `@`. Add that this part is written in lower case, as the mock does.

For each file you edit, add one line at the end of its `## Changes` section, below the existing line, in the same style:
- 2026-12-02: <what changed>, <why> (no behaviour change; the mock already worked this way).
</fixes>

<boundaries>
- Edit only these files in docs/api/: 04-schedule.md, 03-conversations.md, 10-admin.md, README.md, and any other docs/api/ file only if fix 2's search finds the same rule there.
- Do not add, remove or edit any ```http or ```sh example block; the example count must stay 151.
- Do not touch mock/, client/, FRONTEND.md, AGENTS.md, brief.md or AI-LOG.md.
- Do not stage, commit, amend, push or open a pull request.
- If a fix cannot be made as described (for example the mock does not in fact behave as stated), stop that fix and report it; do not change the mock to match.
</boundaries>

<done_when>
- The three fixes and their `## Changes` lines are in place.
- From the repository root, on a freshly started mock (`node mock/server.mjs`, port 3001), `node D:/Do_AN/WEB/PA/PA3/contract-check.mjs --repo . --base http://localhost:3001` reports 151/151 examples answered as written and exit code 0. Stop the mock afterwards and leave port 3001 free.
- `git diff --stat` lists only the docs/api/ files you edited, and `git status --short` otherwise shows only `?? mock/`.
</done_when>

<output_format>
Write the report in Vietnamese (code, paths and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Contract_Clarify_2026-12-02.md (outside the repository) and give the same content in your reply:
## Thay đổi
A table: # | File:line (after the edit) | Trước (exact quote) | Sau (exact quote). Include the `## Changes` lines.
## Kiểm tra
The checker's summary line and exit code, the output of `git diff --stat` and `git status --short`, and the result of the search in fix 2.
## Chưa làm
Each fix not made as described, and why; or "Không có".
</output_format>
````

## PA#3 — Prompt 9: front-end foundation

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: build the front-end foundation in client/ (the /api proxy, one API client, the auth context and hook, sign-in, role-based routing, a not-found screen, and shared loading, error and empty states), so that every later task only adds screens on top of it. Do not build the G1–G11 screens yet. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
The lecturer runs the built app (client/dist/, served with /api forwarded to the mock) with a script: it signs in as each demo account through the sign-in screen (it fills the one e-mail or text input and the password input, then presses submit), opens every route directly and after a reload, restarts the mock in slow, error and empty modes, and compares the mock's request log with the contract. Criterion 2 (routing, sign-in and shared state, 10 points) and criterion 3 (loading, errors, empty lists, 10 points) are earned almost entirely by this foundation, and every later screen inherits its mistakes. The contract (docs/api/) and the mock (mock/) are committed before any front-end code, and the lecturer checks that order in git, so this task must not touch them.
</why_this_matters>

<read_first>
Read these before changing anything, and rely on them rather than on general habits:
1. AGENTS.md: especially Stack, Contract-first workflow, Mock facts, Data and state, Auth and routing, Forms, Responsive/semantic/design system, React code rules, Permissions.
2. docs/api/README.md (sections 1–4: base path, token, error shape, status codes, roles) and docs/api/01-auth.md (the sign-in endpoint, its limits and messages).
3. The rubric's criteria 2, 3 and 4: `pdftotext -enc UTF-8 -raw D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf -`.
4. The current app: client/vite.config.js, client/src/main.jsx, client/src/App.jsx, client/src/components/Layout.jsx, client/src/styles/tokens.css, client/src/index.css, and FRONTEND.md.
</read_first>

<rules>
- docs/api/ is the specification. Call only endpoints it lists, with relative paths (`/api/...`, never `http://localhost:3001`). If you need an endpoint that is not there, stop and name it; do not invent one. Do not edit docs/api/ or mock/.
- No main-flow data written into components. The PA#2 files in client/src/data/ are not a data source for any new code.
- Stack: React 18 function components and hooks, react-router-dom in library mode with HashRouter (never framework mode), native forms with your own validation, plain CSS using only the tokens in client/src/styles/tokens.css (spacing var(--space-1)…var(--space-8), the four radius tokens; no raw px for margin/padding/gap, no !important, no overflow-x: hidden). No new dependency; do not edit package.json or package-lock.json.
- Semantic and responsive rules from PA#2 still apply: landmarks (header, nav, main, footer), one h1 per screen with no skipped levels, a visible <label> for every input, <button> for actions and <Link> (an <a href>) for moving between screens, never a <button onClick> that navigates; mobile first at 360 px, then 768 and 1280; no horizontal scroll; standalone buttons and links at least 44 px tall at 360 px; text at least 16 px.
- Code rules: one component per file, PascalCase filename; complete useEffect dependency arrays with cleanup; no useMemo, useCallback or React.memo; one context for auth and no other global state; handlers handleXxx, booleans isXxx/hasXxx; 2 spaces, single quotes, semicolons; no console.log left in code, no dangerouslySetInnerHTML.
- Do not stage, commit, amend, push or open a pull request. The team commits.
</rules>

<build>
1. client/vite.config.js: keep `base: './'` and the React plugin; add `/api` → `http://localhost:3001` in both `server.proxy` and `preview.proxy`. No other change.

2. API client, one module (for example client/src/api/client.js): a function that takes a path under /api, a method, an optional JSON body or FormData, an optional AbortSignal and the token, and
   - sends `Authorization: Bearer <token>` when there is a token, and `Content-Type: application/json` only for JSON bodies;
   - returns the parsed JSON on 2xx;
   - on any other status throws one error type carrying `status`, `code`, `message` and `fields` from the contract's error shape (README section 3); a network failure becomes the same error type with a Vietnamese message;
   - lets the auth layer clear the session on a 401 from any request except sign-in.

3. Auth: one context and one hook (for example AuthProvider and useAuth in client/src/auth/).
   - State: the signed-in `user` (id, name, role, from the sign-in answer) and the `token`. Persist both in localStorage so a reload keeps the session; on start, read them back.
   - signIn(email, password) calls POST /api/auth/login; signOut forgets both. There is no /api/auth/me and no logout endpoint.
   - Only a 401 (outside sign-in) or signing out clears the session. A 500 in error mode must show the error and Retry, never the sign-in screen.
   - The role comes only from the user in the sign-in answer, never from the URL or any control.
   - Mount the provider in client/src/main.jsx (the only edit allowed there besides the router).

4. Data loading hook (for example useApiData(path)) used by every later screen: one request per path, an AbortController aborted in the effect's cleanup, state { data, isLoading, error }, and a retry function that reloads without reloading the page. Requests must not repeat while waiting (no polling). In development, React StrictMode runs effects twice; the abort in cleanup is what keeps the built app at one request.

5. Shared state components: LoadingState (visible text such as `Đang tải…`, with role="status"), ErrorState (the API's message and a `Thử lại` button that calls retry), EmptyState (a short message passed in by the screen). Style them with tokens.

6. Routes. Use this route map for the whole app; later tasks add the remaining screens at these paths, so do not create links to paths that do not exist yet:
   | Path (as the browser shows it) | Who | Built in this task |
   |---|---|---|
   | /#/ | everyone | keep the current home page as it is for now (a later task rebuilds it on GET /api/catalog) |
   | /#/sign-in | signed-out users | yes |
   | /#/customer | customer | yes, as the role home |
   | /#/admin | admin | yes, as the role home |
   | /#/staff | staff | yes, as the role home |
   | /#/superadmin | superadmin | yes, as the role home |
   | any unknown path | everyone | yes, the not-found screen |
   Later tasks will add, for example, /#/customer/chat, /#/customer/bookings/:id, /#/admin/conversations/:id, /#/admin/bookings/:id, /#/staff/jobs, /#/superadmin/admins, /#/test-payment/:paymentId and /#/payments/:paymentId.
   - A protected route, opened signed out, goes to /#/sign-in and, after a successful sign-in, back to the route that was asked for (keep it in the router's location state, not in the URL).
   - A signed-in user opening another role's route stays on that path and sees a screen with an h1, a message that the account has no access to this page, and a link to their own role home.
   - Signing in with no route asked for lands on the user's role home.
   - A signed-in user opening /#/sign-in is sent to their role home.
   - Each role home for now: an h1 with the role's screen name, the signed-in user's name, and nothing that leads to a screen not yet built. No data written into it.
   - Remove the PA#2 routes /advice and /review from App.jsx and their links from Layout.jsx; keep the files themselves (later tasks reuse parts of them). Do not delete any file.

7. Sign-in screen (/#/sign-in): exactly one e-mail input and one password input, each with a visible label, and one submit button. Validate before sending with the limits and Vietnamese messages of 01-auth.md (`Vui lòng nhập e-mail.`, `E-mail không hợp lệ.`, `Vui lòng nhập mật khẩu.`, `Mật khẩu tối đa 64 ký tự.`). After the first submit attempt, show one message per field next to it, tied with aria-describedby and aria-invalid. A 400 shows the API's `fields` messages on the matching fields; a 401 shows the API's message (`E-mail hoặc mật khẩu không đúng.`) in a role="alert" area. The typed values stay after an error. The button is disabled while the request is out, so it cannot send twice.

8. Header (Layout.jsx): signed out, links to the home page and to sign-in; signed in, a link to the user's role home, the user's name, and a `Đăng xuất` button. The button only signs out; the route guard then does the rest (a protected page shows sign-in, a public page stays). Keep the existing footer and the image credit.

9. FRONTEND.md: add only these sections, keeping sections 1 and 3 unchanged and the numbering of the rubric:
   - `## 2. How to run`: `node mock/server.mjs` from the repository root (MOCK_MODE normal, slow, error, empty; PORT default 3001); then in client/: `npm ci`, `npm run dev`; and the build preview: `npm run build`, `npx vite preview`.
   - `## 4. Routes`: a table with columns Path, Role, Steps, Endpoints, with one row per route built in this task (/#/sign-in calls POST /api/auth/login; the role homes and the not-found screen call nothing yet; /#/ is "G1, rebuilt in a later task").
   - `## 6. Libraries`: one line each for react-router-dom (HashRouter, library mode, why HashRouter), no form library (native forms with our own validation), no CSS framework (plain CSS with tokens).
</build>

<checks>
Run each and report the actual result. Never report a check you did not run; if a check needs a browser and you have no browser tool, write "not run (no browser)" and list it for the team.
C1. In client/: `npm run lint` and `npm run build` both exit 0.
C2. Start the mock (`node mock/server.mjs` from the repository root) and `npx vite preview` in client/. Through the preview's port (not 3001), POST /api/auth/login as linh returns 200: this proves preview.proxy works. Do the same through `npm run dev`'s port for server.proxy.
C3. With a browser, against the preview and a fresh mock: sign in as each of linh, thao, mai, tuan and superadmin and land on the right role home; sign out; open /#/admin signed out → sign-in → after signing in as thao, back on /#/admin; signed in as linh open /#/admin → the no-access screen; open /#/no-such-page → not-found; reload /#/customer while signed in → still signed in; wrong password → the API's message, typed e-mail kept; empty fields → field messages next to the fields.
C4. The mock's log during C3: every request is POST /api/auth/login (no other endpoint is called yet), none repeated.
C5. `git status --short` shows changes only under client/ (not client/dist/, which is ignored) and in FRONTEND.md; `git diff -- docs/api mock` is empty.
Stop every server you started before you finish.
</checks>

<report_format>
Write the report in Vietnamese (code, paths and messages stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_T5_Report_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:
## Kết quả
Each file created or changed, one line each with what it holds or what changed.
## Kiểm tra đã chạy
C1–C5, each with the command or steps and the actual result.
## Cần nhóm quyết định
Real open points only (for example a missing endpoint, or a rule you could not follow and why); or "Không có".
## Bản nháp entry AI-LOG
In English, in the course template:
### 2026-12-02 — Front-end foundation: proxy, API client, auth, routing and shared states
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt>" (the team keeps the full prompt in brief.md, Prompt 9)
Kept: <what was built>
Changed: Pending team review. Checks run by the assistant: <C1–C5 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit the team should make (client/ and FRONTEND.md, with a suggested message), and what to check by hand before committing.
</report_format>

Give a one-line progress note after each numbered build step and after each check.
````

## PA#3 — Prompt 10: stage 1 screens (G1 and G3)

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: stage 1 of 4 of the React screens for the main flow, G1 (home and catalogue) and G3 (the customer chat and booking request), built in client/ on top of the existing foundation and the earlier stages, then stop so the team can review and commit it. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
This is the graded core of PA#3. The lecturer builds nothing: they serve client/dist/ with /api forwarded to the mock (mock/server.mjs, started fresh), and a script signs in as each demo account, opens every route listed in FRONTEND.md directly and after a reload at 360, 768 and 1280 px, restarts the mock in slow, error and empty modes, then walks G1–G11 pressing the buttons the brief names (Tạo booking, Nhận ảnh …), and compares the mock's request log with the contract. Criterion 1 (the whole flow, 25 points) needs every step to work through the app's own links and buttons with the brief's example data; criteria 2–4 and 6 (30 points) are lost screen by screen. The work is split into four stages, each in its own session, and the team commits after each one because the history is graded (one commit per step or group of steps, each assistant change reviewable on its own). So this session does this stage only, and stops.
</why_this_matters>

<read_first>
Before writing code, read these completely and rely on them, not on habits:
1. AGENTS.md (all of it; "One story and exact status names", "Data and state", "Auth and routing", "Forms", "Payments and reminders", "Fix these", "Responsive, semantic and design system" and "React code rules" apply to every screen).
2. docs/api/README.md and every file docs/api/01-auth.md … 10-admin.md: the endpoints, fields, limits, Vietnamese messages, status values and the seed (README section 5). This is the specification for every request you send.
3. The foundation, committed as ac475c0: client/src/api/client.js (apiRequest, ApiError), client/src/auth/ (AuthProvider, useAuth, roles.js), client/src/hooks/useApiData.js, client/src/components/LoadingState.jsx, ErrorState.jsx, EmptyState.jsx, RequireRole.jsx, Layout.jsx, client/src/App.jsx, client/src/styles/tokens.css and foundation.css, FRONTEND.md.
4. The PA#2 screens you may reuse for their look: client/src/pages/ServicesPage.jsx, AdvicePage.jsx, ReviewPage.jsx and the components they use (ServiceChat, AdviceConversation, AdviceBookingForm, ResourceSchedule, ConversationInbox, ReviewBookingCard, AppointmentTimeline, SuggestedSlots, WeekCalendar) and their CSS. They read data from client/src/data/ and contain demo controls; reuse markup and CSS, never their data or their demo logic.
5. The rubric's flow table, "Fix these in PA#3" and criteria 1–4 and 6: `pdftotext -enc UTF-8 -raw D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf -`.
</read_first>

<rules>
- docs/api/ is the specification. Call only the endpoints it lists, with relative /api paths, through apiRequest and useApiData. If a screen needs an endpoint or a field the contract does not have, stop that part, name it in the report and continue with the rest. Never edit docs/api/ or mock/, and never work around a mismatch in the mock; report it.
- No main-flow data in components: packages, prices, conversations, bookings, staff, rooms, photos, statuses, reminders and settings come from the API. UI labels, headings and button names may stay in the code. No new code imports client/src/data/.
- Every screen that loads data shows LoadingState while loading, ErrorState with Thử lại on an error (Retry reloads without a page reload), and EmptyState for every empty list, including lists inside an object (in empty mode the mock empties those too, also in the answers to POST/PUT/PATCH). Never a blank area.
- One request per thing loaded; no polling; after an action (send, propose, agree, create, pay, upload, choose, save), update the screen from the API's answer (setData or a retry of that screen's data), never with a page reload.
- Show the dates the API returns; never filter or hide by today's real date (24/10/2026 is in the past).
- Forms (all main-flow forms): a visible <label> for every input; validate before sending with the contract's limits and its Vietnamese messages; after the first submit attempt, one message per field next to it, tied with aria-describedby and aria-invalid; a 400 shows the API's `fields` on the matching fields and its `message` in a role="alert" area; a 409 shows its message (it names the reason); typed values stay after an error; the submit button is disabled while its request is out. The preview upload refuses a wrong type or a file over 5 MB before sending.
- Navigation is a <Link> (an <a href>) or a form's submit button; never a <button onClick> that navigates, never href="#", never a link to a route that does not exist yet. The one exception the contract describes: after starting a payment, the app goes to the redirectUrl the API returns, and the test gateway goes to the returnUrl; use the router's navigate for those two hash routes.
- Exact names: conversation statuses Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành; booking statuses Chờ cọc 30% (the review screen may show Đã thống nhất lịch · Chờ cọc 30%), Đã đặt lịch, Hoàn thành, Đã hủy; payment statuses Chưa thanh toán, Đã cọc 30%, Đã thanh toán đủ; never Đã xác nhận. Buttons the grader's script looks for keep these words: Tạo booking, Nhận ảnh, Thử lại; the test gateway page is titled Thanh toán thử nghiệm. Never say the studio holds the slot (giữ lịch) before the deposit succeeds.
- Fix these: no photos of real people; no demo controls (no Màn 1/2/3, Đặt lại demo, Mô phỏng …; changing role is signing out); every main-flow action works, and the only disabled main-flow button is Tạo booking before the customer agrees, with the reason on screen; the chat never covers the page at 360 px and stays in normal page flow; the chat and the whole booking form are readable by scrolling the page, with no inner scroll column; every resource-calendar label is fully readable at every width and a clash is shown with text, not colour or hatching alone; nothing leads nowhere.
- Stack and style: React 18 function components; HashRouter routes added inside the existing RequireRole groups in App.jsx; plain CSS with the tokens only (no raw px for margin/padding/gap, no !important, no overflow-x: hidden, no fixed width); mobile first 360 → 768 → 1280; no horizontal scroll; wide tables and calendars scroll inside their own overflow-x: auto wrapper; standalone buttons and links at least 44 px tall at 360 px; landmarks, one h1 per screen, no skipped heading levels; each screen sets document.title. One component per file; complete useEffect dependency arrays with cleanup; no useMemo, useCallback, React.memo, extra contexts, console.log or dangerouslySetInnerHTML. No new dependency.
- Keep what earlier stages built working; change their files only where this stage needs it, and say so in the report.
- Do not delete, rename or move any file; ask first.
- Do not stage, commit, amend, push or open a pull request. The team commits after this stage.
</rules>

<route_map>
The whole app uses these paths (as the browser shows them). Ids in FRONTEND.md rows must be ones a freshly started mock has; a route that needs data created by a step says so in its row (for example "after G6") and, opened early, shows a message from the API's 404, not a blank screen.
| Path | Role | Steps | Stage |
|---|---|---|---|
| /#/ | everyone | G1 | 1 |
| /#/customer | customer | G2 home, links to the customer's screens | 1, extended in 3 |
| /#/customer/chat | customer | G3, G6 (agree or decline) | 1, extended in 2 |
| /#/admin | admin | G2 home, links to the admin's screens | 2, extended in 4 |
| /#/admin/conversations | admin | G4 | 2 |
| /#/admin/conversations/:id (seed: c-linh) | admin | G4, G5, G6 (Tạo booking) | 2 |
| /#/customer/bookings | customer | G7 (Lịch chụp của tôi, reminders) | 3 |
| /#/customer/bookings/:id (GS-1024, after G6) | customer | G7, G9 | 3 |
| /#/test-payment/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/payments/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/staff | staff | G8 (assigned jobs) | 4 |
| /#/staff/bookings/:id/photos (seed: GS-1021 for tuan) | staff | G8 (preview upload) | 4 |
| /#/admin/bookings | admin | G10 | 4 |
| /#/admin/bookings/:id (seed: GS-1022) | admin | G10 | 4 |
| /#/superadmin/admins | superadmin | G11 | 4 |
| /#/superadmin/settings | superadmin | G11 | 4 |
If the contract makes one of this stage's paths awkward, choose a better path, keep it under the role's prefix, and say why in the report. Do not create the paths of later stages.
</route_map>

<stage>
Stage 1 — G1 and G3. Earlier work: the foundation only (sign-in, role homes, guards, not-found, shared states). The home page is still the PA#2 page reading client/src/data/.
- Home (/#/): rebuild it on GET /api/catalog: services with their packages and prices, extras, sample photos (served by the front end at /samples/sample-<id>.svg: copy the six PA#2 illustrations client/src/assets/sample-*.svg to client/public/samples/ with those names; copying is allowed), reviews. Keep the PA#2 look and the home chat's design (normal page flow, right column of the hero from 1280 px, expanded by default, minimisable in place to a round icon button). The home chat holds no demo conversation: signed out it invites the visitor to sign in (a link to /#/sign-in); signed in as a customer it links to /#/customer/chat; for other roles it says the chat is for customers. Remove the link to the removed /advice route (client/src/components/ServiceChat.jsx). Fix document.title so the home title no longer stays on other screens.
- Customer home (/#/customer): a link to /#/customer/chat.
- Customer chat (/#/customer/chat): the customer's own conversation (GET /api/conversations, then GET /api/conversations/:id), its messages with sender and time, a message form, and a booking request form (shoot type from the catalogue, preferred date, preferred time on :00/:30 from the opening time and before the closing time as 03-conversations.md states, extras from the catalogue, optional note). What was sent appears in the conversation from the API's answer. Proposal messages show their milestones in words (who, what, where, from–to). Agree and decline come in stage 2; do not add them now.
</stage>

<checks>
- Add each new route to FRONTEND.md section 4 (Path, Role, Steps, Endpoints), with the "after G…" note where it applies.
- Run and report, with actual results only (write "not run" and why when you could not):
  S1. `npm run lint` and `npm run build` in client/ exit 0.
  S2. On `npx vite preview` with a freshly started mock (normal): walk this stage's steps in a browser through the app's own links and buttons, as the right demo accounts, with the brief's example data. As a visitor, read the catalogue on the home page; sign in as linh; send a chat message and a booking request (Tốt nghiệp cá nhân, 24/10/2026, 09:00, make-up) and see both in the conversation.
  S3. Each new route opened directly and after a reload; signed out → sign-in → back.
  S4. The mock restarted in slow, error and empty modes: each new data screen shows loading, the error with Thử lại (and Retry works after restarting in normal), and empty messages.
  S5. At 360, 768 and 1280 px on each new screen: `document.documentElement.scrollWidth > document.documentElement.clientWidth` is false; one h1; labels on every input.
  S6. The mock's log for S2: every request is in the contract; no repeated requests while waiting.
  S7. `git status --short` shows changes only in client/ (and FRONTEND.md); `git diff -- docs/api mock` is empty.
- Stop every server you started, then write the report and stop. Do not start work that belongs to another stage.
</checks>

<report_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Stage1_Report_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:
## Kết quả chặng 1
Each file created, changed or deleted, one line each.
## Kiểm tra đã chạy
S1–S7, each with the steps and the actual result.
## Cần nhóm quyết định
Missing endpoints or fields, contract mismatches, rules you could not follow and why; or "Không có".
## Bản nháp entry AI-LOG
In English, in the course template:
### 2026-12-02 — Stage 1: G1 and G3 screens
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt>" (the team keeps the full prompt in brief.md, Prompt 10)
Kept: <what was built>
Changed: Pending team review. Checks run by the assistant: <S1–S7 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit for this stage (paths and a suggested message) and what to check by hand before committing.
</report_format>

Give a one-line progress note after each screen you finish and after each check.
````

## PA#3 — Prompt 11: stage 2 screens (G4, G5 and G6)

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: stage 2 of 4 of the React screens for the main flow, G4 (the Admin conversation list and reply), G5 (resource calendar, clash check and proposal) and G6 (the customer agrees or declines, then Tạo booking), built in client/ on top of the existing foundation and the earlier stages, then stop so the team can review and commit it. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
This is the graded core of PA#3. The lecturer builds nothing: they serve client/dist/ with /api forwarded to the mock (mock/server.mjs, started fresh), and a script signs in as each demo account, opens every route listed in FRONTEND.md directly and after a reload at 360, 768 and 1280 px, restarts the mock in slow, error and empty modes, then walks G1–G11 pressing the buttons the brief names (Tạo booking, Nhận ảnh …), and compares the mock's request log with the contract. Criterion 1 (the whole flow, 25 points) needs every step to work through the app's own links and buttons with the brief's example data; criteria 2–4 and 6 (30 points) are lost screen by screen. The work is split into four stages, each in its own session, and the team commits after each one because the history is graded (one commit per step or group of steps, each assistant change reviewable on its own). So this session does this stage only, and stops.
</why_this_matters>

<read_first>
Before writing code, read these completely and rely on them, not on habits:
1. AGENTS.md (all of it; "One story and exact status names", "Data and state", "Auth and routing", "Forms", "Payments and reminders", "Fix these", "Responsive, semantic and design system" and "React code rules" apply to every screen).
2. docs/api/README.md and every file docs/api/01-auth.md … 10-admin.md: the endpoints, fields, limits, Vietnamese messages, status values and the seed (README section 5). This is the specification for every request you send.
3. The foundation, committed as ac475c0: client/src/api/client.js (apiRequest, ApiError), client/src/auth/ (AuthProvider, useAuth, roles.js), client/src/hooks/useApiData.js, client/src/components/LoadingState.jsx, ErrorState.jsx, EmptyState.jsx, RequireRole.jsx, Layout.jsx, client/src/App.jsx, client/src/styles/tokens.css and foundation.css, FRONTEND.md.
4. The PA#2 screens you may reuse for their look: client/src/pages/ServicesPage.jsx, AdvicePage.jsx, ReviewPage.jsx and the components they use (ServiceChat, AdviceConversation, AdviceBookingForm, ResourceSchedule, ConversationInbox, ReviewBookingCard, AppointmentTimeline, SuggestedSlots, WeekCalendar) and their CSS. They read data from client/src/data/ and contain demo controls; reuse markup and CSS, never their data or their demo logic.
5. The rubric's flow table, "Fix these in PA#3" and criteria 1–4 and 6: `pdftotext -enc UTF-8 -raw D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf -`.
6. The report of stage 1: D:\Do_AN\WEB\PA\GradStudio_PA3_Stage1_Report_2026-12-02.md, and the code it lists (committed). Read what that stage built before changing anything near it.
</read_first>

<rules>
- docs/api/ is the specification. Call only the endpoints it lists, with relative /api paths, through apiRequest and useApiData. If a screen needs an endpoint or a field the contract does not have, stop that part, name it in the report and continue with the rest. Never edit docs/api/ or mock/, and never work around a mismatch in the mock; report it.
- No main-flow data in components: packages, prices, conversations, bookings, staff, rooms, photos, statuses, reminders and settings come from the API. UI labels, headings and button names may stay in the code. No new code imports client/src/data/.
- Every screen that loads data shows LoadingState while loading, ErrorState with Thử lại on an error (Retry reloads without a page reload), and EmptyState for every empty list, including lists inside an object (in empty mode the mock empties those too, also in the answers to POST/PUT/PATCH). Never a blank area.
- One request per thing loaded; no polling; after an action (send, propose, agree, create, pay, upload, choose, save), update the screen from the API's answer (setData or a retry of that screen's data), never with a page reload.
- Show the dates the API returns; never filter or hide by today's real date (24/10/2026 is in the past).
- Forms (all main-flow forms): a visible <label> for every input; validate before sending with the contract's limits and its Vietnamese messages; after the first submit attempt, one message per field next to it, tied with aria-describedby and aria-invalid; a 400 shows the API's `fields` on the matching fields and its `message` in a role="alert" area; a 409 shows its message (it names the reason); typed values stay after an error; the submit button is disabled while its request is out. The preview upload refuses a wrong type or a file over 5 MB before sending.
- Navigation is a <Link> (an <a href>) or a form's submit button; never a <button onClick> that navigates, never href="#", never a link to a route that does not exist yet. The one exception the contract describes: after starting a payment, the app goes to the redirectUrl the API returns, and the test gateway goes to the returnUrl; use the router's navigate for those two hash routes.
- Exact names: conversation statuses Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành; booking statuses Chờ cọc 30% (the review screen may show Đã thống nhất lịch · Chờ cọc 30%), Đã đặt lịch, Hoàn thành, Đã hủy; payment statuses Chưa thanh toán, Đã cọc 30%, Đã thanh toán đủ; never Đã xác nhận. Buttons the grader's script looks for keep these words: Tạo booking, Nhận ảnh, Thử lại; the test gateway page is titled Thanh toán thử nghiệm. Never say the studio holds the slot (giữ lịch) before the deposit succeeds.
- Fix these: no photos of real people; no demo controls (no Màn 1/2/3, Đặt lại demo, Mô phỏng …; changing role is signing out); every main-flow action works, and the only disabled main-flow button is Tạo booking before the customer agrees, with the reason on screen; the chat never covers the page at 360 px and stays in normal page flow; the chat and the whole booking form are readable by scrolling the page, with no inner scroll column; every resource-calendar label is fully readable at every width and a clash is shown with text, not colour or hatching alone; nothing leads nowhere.
- Stack and style: React 18 function components; HashRouter routes added inside the existing RequireRole groups in App.jsx; plain CSS with the tokens only (no raw px for margin/padding/gap, no !important, no overflow-x: hidden, no fixed width); mobile first 360 → 768 → 1280; no horizontal scroll; wide tables and calendars scroll inside their own overflow-x: auto wrapper; standalone buttons and links at least 44 px tall at 360 px; landmarks, one h1 per screen, no skipped heading levels; each screen sets document.title. One component per file; complete useEffect dependency arrays with cleanup; no useMemo, useCallback, React.memo, extra contexts, console.log or dangerouslySetInnerHTML. No new dependency.
- Keep what earlier stages built working; change their files only where this stage needs it, and say so in the report.
- Do not delete, rename or move any file; ask first.
- Do not stage, commit, amend, push or open a pull request. The team commits after this stage.
</rules>

<route_map>
The whole app uses these paths (as the browser shows them). Ids in FRONTEND.md rows must be ones a freshly started mock has; a route that needs data created by a step says so in its row (for example "after G6") and, opened early, shows a message from the API's 404, not a blank screen.
| Path | Role | Steps | Stage |
|---|---|---|---|
| /#/ | everyone | G1 | 1 |
| /#/customer | customer | G2 home, links to the customer's screens | 1, extended in 3 |
| /#/customer/chat | customer | G3, G6 (agree or decline) | 1, extended in 2 |
| /#/admin | admin | G2 home, links to the admin's screens | 2, extended in 4 |
| /#/admin/conversations | admin | G4 | 2 |
| /#/admin/conversations/:id (seed: c-linh) | admin | G4, G5, G6 (Tạo booking) | 2 |
| /#/customer/bookings | customer | G7 (Lịch chụp của tôi, reminders) | 3 |
| /#/customer/bookings/:id (GS-1024, after G6) | customer | G7, G9 | 3 |
| /#/test-payment/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/payments/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/staff | staff | G8 (assigned jobs) | 4 |
| /#/staff/bookings/:id/photos (seed: GS-1021 for tuan) | staff | G8 (preview upload) | 4 |
| /#/admin/bookings | admin | G10 | 4 |
| /#/admin/bookings/:id (seed: GS-1022) | admin | G10 | 4 |
| /#/superadmin/admins | superadmin | G11 | 4 |
| /#/superadmin/settings | superadmin | G11 | 4 |
If the contract makes one of this stage's paths awkward, choose a better path, keep it under the role's prefix, and say why in the report. Do not create the paths of later stages.
</route_map>

<stage>
Stage 2 — G4, G5 and G6. Earlier work: the foundation, then stage 1 (home on GET /api/catalog, /#/customer, /#/customer/chat with messages and booking requests).
- Admin home (/#/admin): a link to the conversation list.
- Conversation list (/#/admin/conversations): every conversation with its customer, topic, last message and status in words (Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành), each opening its conversation.
- Admin conversation (/#/admin/conversations/:id): the messages (requests and proposals in words) and a reply form.
- On the same screen, for the requested day: the resource calendar (GET /api/resources?date=…, each person's and each room's own busy list, staff[].busy and rooms[].busy), every label fully readable at every width, busy times written as text; the clash check (POST /api/schedule/check) for a date, a start time, a package, the people and the room, showing whether it clashes, every reason sentence and the suggested free times, in words; and a proposal form (POST /api/conversations/:id/proposals) that shows the 409 clash message when the time clashes. A suggested time may fill the proposal form.
- Customer chat (/#/customer/chat): Đồng ý and Từ chối on a waiting proposal (POST /api/proposals/:id/answer, with an optional text); the new state shows from the API's answer.
- Booking form on the admin conversation: package from the agreed proposal, extras, the other fields the contract asks for; Tạo booking stays disabled, with the reason written next to it, until the conversation has an agreed proposal; then POST /api/bookings creates the booking (Chờ cọc 30%) and the screen shows it linked to the conversation (its id and status). The booking detail screens come in stages 3 and 4; do not link to them yet.
</stage>

<checks>
- Add each new route to FRONTEND.md section 4 (Path, Role, Steps, Endpoints), with the "after G…" note where it applies.
- Run and report, with actual results only (write "not run" and why when you could not):
  S1. `npm run lint` and `npm run build` in client/ exit 0.
  S2. On `npx vite preview` with a freshly started mock (normal): walk this stage's steps in a browser through the app's own links and buttons, as the right demo accounts, with the brief's example data. From a fresh mock, first replay the earlier steps the way the grader would: Linh sends a booking request for 24/10/2026 09:00 with make-up; Thảo checks 09:00 and sees that Mai is busy 08:00–12:00; Thảo proposes make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B; Linh agrees; Thảo presses Tạo booking and GS-1024 appears with Chờ cọc 30%. Also try a decline on a fresh mock: Linh declines, Thảo proposes again, Linh agrees.
  S3. Each new route opened directly and after a reload; signed out → sign-in → back.
  S4. The mock restarted in slow, error and empty modes: each new data screen shows loading, the error with Thử lại (and Retry works after restarting in normal), and empty messages.
  S5. At 360, 768 and 1280 px on each new screen: `document.documentElement.scrollWidth > document.documentElement.clientWidth` is false; one h1; labels on every input.
  S6. The mock's log for S2: every request is in the contract; no repeated requests while waiting.
  S7. `git status --short` shows changes only in client/ (and FRONTEND.md); `git diff -- docs/api mock` is empty.
- Stop every server you started, then write the report and stop. Do not start work that belongs to another stage.
</checks>

<report_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Stage2_Report_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:
## Kết quả chặng 2
Each file created, changed or deleted, one line each.
## Kiểm tra đã chạy
S1–S7, each with the steps and the actual result.
## Cần nhóm quyết định
Missing endpoints or fields, contract mismatches, rules you could not follow and why; or "Không có".
## Bản nháp entry AI-LOG
In English, in the course template:
### 2026-12-02 — Stage 2: G4, G5 and G6 screens
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt>" (the team keeps the full prompt in brief.md, Prompt 11)
Kept: <what was built>
Changed: Pending team review. Checks run by the assistant: <S1–S7 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit for this stage (paths and a suggested message) and what to check by hand before committing.
</report_format>

Give a one-line progress note after each screen you finish and after each check.
````

## PA#3 — Prompt 12: stage 3 screens (G7 and G9)

Given to Codex (Codex-6.2-sol) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: stage 3 of 4 of the React screens for the main flow, G7 (Lịch chụp của tôi, the deposit through the test gateway, reminders) and G9 (gallery choice, the remaining 70%, Nhận ảnh), built in client/ on top of the existing foundation and the earlier stages, then stop so the team can review and commit it. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
This is the graded core of PA#3. The lecturer builds nothing: they serve client/dist/ with /api forwarded to the mock (mock/server.mjs, started fresh), and a script signs in as each demo account, opens every route listed in FRONTEND.md directly and after a reload at 360, 768 and 1280 px, restarts the mock in slow, error and empty modes, then walks G1–G11 pressing the buttons the brief names (Tạo booking, Nhận ảnh …), and compares the mock's request log with the contract. Criterion 1 (the whole flow, 25 points) needs every step to work through the app's own links and buttons with the brief's example data; criteria 2–4 and 6 (30 points) are lost screen by screen. The work is split into four stages, each in its own session, and the team commits after each one because the history is graded (one commit per step or group of steps, each assistant change reviewable on its own). So this session does this stage only, and stops.
</why_this_matters>

<read_first>
Before writing code, read these completely and rely on them, not on habits:
1. AGENTS.md (all of it; "One story and exact status names", "Data and state", "Auth and routing", "Forms", "Payments and reminders", "Fix these", "Responsive, semantic and design system" and "React code rules" apply to every screen).
2. docs/api/README.md and every file docs/api/01-auth.md … 10-admin.md: the endpoints, fields, limits, Vietnamese messages, status values and the seed (README section 5). This is the specification for every request you send.
3. The foundation, committed as ac475c0: client/src/api/client.js (apiRequest, ApiError), client/src/auth/ (AuthProvider, useAuth, roles.js), client/src/hooks/useApiData.js, client/src/components/LoadingState.jsx, ErrorState.jsx, EmptyState.jsx, RequireRole.jsx, Layout.jsx, client/src/App.jsx, client/src/styles/tokens.css and foundation.css, FRONTEND.md.
4. The PA#2 screens you may reuse for their look: client/src/pages/ServicesPage.jsx, AdvicePage.jsx, ReviewPage.jsx and the components they use (ServiceChat, AdviceConversation, AdviceBookingForm, ResourceSchedule, ConversationInbox, ReviewBookingCard, AppointmentTimeline, SuggestedSlots, WeekCalendar) and their CSS. They read data from client/src/data/ and contain demo controls; reuse markup and CSS, never their data or their demo logic.
5. The rubric's flow table, "Fix these in PA#3" and criteria 1–4 and 6: `pdftotext -enc UTF-8 -raw D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf -`.
6. The report of stage 1: D:\Do_AN\WEB\PA\GradStudio_PA3_Stage1_Report_2026-12-02.md, and the code it lists (committed). Read what that stage built before changing anything near it.
7. The report of stage 2: D:\Do_AN\WEB\PA\GradStudio_PA3_Stage2_Report_2026-12-02.md, and the code it lists (committed). Read what that stage built before changing anything near it.
</read_first>

<rules>
- docs/api/ is the specification. Call only the endpoints it lists, with relative /api paths, through apiRequest and useApiData. If a screen needs an endpoint or a field the contract does not have, stop that part, name it in the report and continue with the rest. Never edit docs/api/ or mock/, and never work around a mismatch in the mock; report it.
- No main-flow data in components: packages, prices, conversations, bookings, staff, rooms, photos, statuses, reminders and settings come from the API. UI labels, headings and button names may stay in the code. No new code imports client/src/data/.
- Every screen that loads data shows LoadingState while loading, ErrorState with Thử lại on an error (Retry reloads without a page reload), and EmptyState for every empty list, including lists inside an object (in empty mode the mock empties those too, also in the answers to POST/PUT/PATCH). Never a blank area.
- One request per thing loaded; no polling; after an action (send, propose, agree, create, pay, upload, choose, save), update the screen from the API's answer (setData or a retry of that screen's data), never with a page reload.
- Show the dates the API returns; never filter or hide by today's real date (24/10/2026 is in the past).
- Forms (all main-flow forms): a visible <label> for every input; validate before sending with the contract's limits and its Vietnamese messages; after the first submit attempt, one message per field next to it, tied with aria-describedby and aria-invalid; a 400 shows the API's `fields` on the matching fields and its `message` in a role="alert" area; a 409 shows its message (it names the reason); typed values stay after an error; the submit button is disabled while its request is out. The preview upload refuses a wrong type or a file over 5 MB before sending.
- Navigation is a <Link> (an <a href>) or a form's submit button; never a <button onClick> that navigates, never href="#", never a link to a route that does not exist yet. The one exception the contract describes: after starting a payment, the app goes to the redirectUrl the API returns, and the test gateway goes to the returnUrl; use the router's navigate for those two hash routes.
- Exact names: conversation statuses Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành; booking statuses Chờ cọc 30% (the review screen may show Đã thống nhất lịch · Chờ cọc 30%), Đã đặt lịch, Hoàn thành, Đã hủy; payment statuses Chưa thanh toán, Đã cọc 30%, Đã thanh toán đủ; never Đã xác nhận. Buttons the grader's script looks for keep these words: Tạo booking, Nhận ảnh, Thử lại; the test gateway page is titled Thanh toán thử nghiệm. Never say the studio holds the slot (giữ lịch) before the deposit succeeds.
- Fix these: no photos of real people; no demo controls (no Màn 1/2/3, Đặt lại demo, Mô phỏng …; changing role is signing out); every main-flow action works, and the only disabled main-flow button is Tạo booking before the customer agrees, with the reason on screen; the chat never covers the page at 360 px and stays in normal page flow; the chat and the whole booking form are readable by scrolling the page, with no inner scroll column; every resource-calendar label is fully readable at every width and a clash is shown with text, not colour or hatching alone; nothing leads nowhere.
- Stack and style: React 18 function components; HashRouter routes added inside the existing RequireRole groups in App.jsx; plain CSS with the tokens only (no raw px for margin/padding/gap, no !important, no overflow-x: hidden, no fixed width); mobile first 360 → 768 → 1280; no horizontal scroll; wide tables and calendars scroll inside their own overflow-x: auto wrapper; standalone buttons and links at least 44 px tall at 360 px; landmarks, one h1 per screen, no skipped heading levels; each screen sets document.title. One component per file; complete useEffect dependency arrays with cleanup; no useMemo, useCallback, React.memo, extra contexts, console.log or dangerouslySetInnerHTML. No new dependency.
- Keep what earlier stages built working; change their files only where this stage needs it, and say so in the report.
- Do not delete, rename or move any file; ask first.
- Do not stage, commit, amend, push or open a pull request. The team commits after this stage.
</rules>

<route_map>
The whole app uses these paths (as the browser shows them). Ids in FRONTEND.md rows must be ones a freshly started mock has; a route that needs data created by a step says so in its row (for example "after G6") and, opened early, shows a message from the API's 404, not a blank screen.
| Path | Role | Steps | Stage |
|---|---|---|---|
| /#/ | everyone | G1 | 1 |
| /#/customer | customer | G2 home, links to the customer's screens | 1, extended in 3 |
| /#/customer/chat | customer | G3, G6 (agree or decline) | 1, extended in 2 |
| /#/admin | admin | G2 home, links to the admin's screens | 2, extended in 4 |
| /#/admin/conversations | admin | G4 | 2 |
| /#/admin/conversations/:id (seed: c-linh) | admin | G4, G5, G6 (Tạo booking) | 2 |
| /#/customer/bookings | customer | G7 (Lịch chụp của tôi, reminders) | 3 |
| /#/customer/bookings/:id (GS-1024, after G6) | customer | G7, G9 | 3 |
| /#/test-payment/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/payments/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/staff | staff | G8 (assigned jobs) | 4 |
| /#/staff/bookings/:id/photos (seed: GS-1021 for tuan) | staff | G8 (preview upload) | 4 |
| /#/admin/bookings | admin | G10 | 4 |
| /#/admin/bookings/:id (seed: GS-1022) | admin | G10 | 4 |
| /#/superadmin/admins | superadmin | G11 | 4 |
| /#/superadmin/settings | superadmin | G11 | 4 |
If the contract makes one of this stage's paths awkward, choose a better path, keep it under the role's prefix, and say why in the report. Do not create the paths of later stages.
</route_map>

<stage>
Stage 3 — G7 and G9. Earlier work: the foundation, stage 1 (home, /#/customer, /#/customer/chat) and stage 2 (/#/admin, /#/admin/conversations, /#/admin/conversations/:id with the calendar, clash check, proposals and Tạo booking; agree and decline in the customer chat).
- Customer home (/#/customer): add a link to Lịch chụp của tôi.
- Lịch chụp của tôi (/#/customer/bookings): the customer's bookings with status and payment status, each opening its detail; and the reminders (GET /api/reminders) with when each goes out, its channels and its e-mail status.
- Booking detail (/#/customer/bookings/:id): package, shoot type, agreed times (each milestone: who, what, where, from–to), price, 30% deposit, remainder, status, payment status, all from the API. Pay the deposit: POST /api/bookings/:id/payments with kind deposit, then go to the redirectUrl from the answer. Before the deposit, write that the slot is held only after the deposit succeeds.
- Test gateway (/#/test-payment/:paymentId): titled Thanh toán thử nghiệm and plainly a test; shows the payment (GET /api/payments/:id); offers a successful and a failed payment (POST /api/payments/:id/complete with result success or failed); then goes to the returnUrl from the answer.
- Result (/#/payments/:paymentId): reads GET /api/payments/:id and shows its status and message, never a result taken from the URL; links back to the booking. A failed deposit leaves the booking Chờ cọc 30% with the message; a successful one shows Đã đặt lịch.
- Gallery on the booking detail: the preview photos (GET /api/bookings/:id/photos), choose up to the package limit with the count shown, save the choice (PUT /api/bookings/:id/selection); pay the remaining 70% the same way as the deposit (kind remainder); once the final file link is there, show it and Nhận ảnh (POST /api/bookings/:id/receive); the booking then shows Hoàn thành. Before photos exist, the gallery shows its empty message.
- Make the customer chat link to the booking once the conversation has one, if the API gives its id.
</stage>

<checks>
- Add each new route to FRONTEND.md section 4 (Path, Role, Steps, Endpoints), with the "after G…" note where it applies.
- Run and report, with actual results only (write "not run" and why when you could not):
  S1. `npm run lint` and `npm run build` in client/ exit 0.
  S2. On `npx vite preview` with a freshly started mock (normal): walk this stage's steps in a browser through the app's own links and buttons, as the right demo accounts, with the brief's example data. From a fresh mock, first replay the earlier steps the way the grader would: Linh sends a booking request for 24/10/2026 09:00 with make-up; Thảo checks 09:00 and sees that Mai is busy 08:00–12:00; Thảo proposes make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B; Linh agrees; Thảo presses Tạo booking and GS-1024 appears with Chờ cọc 30%; then Linh opens Lịch chụp của tôi and GS-1024, pays the deposit, chooses a failed payment on the test gateway (the booking stays Chờ cọc 30% with the message), pays again with success (Đã đặt lịch) and sees her reminder with its e-mail status. For G9 the photos are uploaded by staff in stage 4, which does not exist yet: send that one request yourself as tuan, outside the app (POST /api/bookings/GS-1024/photos with two or three small PNG files). Then, in the app, Linh chooses photos and pays the remaining 70% through the test gateway. Then send Thảo's final link yourself, outside the app (PUT /api/bookings/GS-1024/final-link; the Admin booking screen comes in stage 4). Then, in the app, Linh sees the link and presses Nhận ảnh, and the booking shows Hoàn thành. Say in the report which requests you sent outside the app.
  S3. Each new route opened directly and after a reload; signed out → sign-in → back.
  S4. The mock restarted in slow, error and empty modes: each new data screen shows loading, the error with Thử lại (and Retry works after restarting in normal), and empty messages.
  S5. At 360, 768 and 1280 px on each new screen: `document.documentElement.scrollWidth > document.documentElement.clientWidth` is false; one h1; labels on every input.
  S6. The mock's log for S2: every request is in the contract; no repeated requests while waiting.
  S7. `git status --short` shows changes only in client/ (and FRONTEND.md); `git diff -- docs/api mock` is empty.
- Stop every server you started, then write the report and stop. Do not start work that belongs to another stage.
</checks>

<report_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Stage3_Report_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:
## Kết quả chặng 3
Each file created, changed or deleted, one line each.
## Kiểm tra đã chạy
S1–S7, each with the steps and the actual result.
## Cần nhóm quyết định
Missing endpoints or fields, contract mismatches, rules you could not follow and why; or "Không có".
## Bản nháp entry AI-LOG
In English, in the course template:
### 2026-12-02 — Stage 3: G7 and G9 screens
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt>" (the team keeps the full prompt in brief.md, Prompt 12)
Kept: <what was built>
Changed: Pending team review. Checks run by the assistant: <S1–S7 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit for this stage (paths and a suggested message) and what to check by hand before committing.
</report_format>

Give a one-line progress note after each screen you finish and after each check.
````

## PA#3 — Prompt 13: stage 4 screens (G8, G10 and G11) and finishing

Given to Codex (Codex-6.2-sol) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: stage 4 of 4 of the React screens for the main flow, G8 (staff jobs and preview upload), G10 (Admin bookings: change, cancel, final link) and G11 (Superadmin: Admin accounts and settings), then the finishing work, built in client/ on top of the existing foundation and the earlier stages, then stop so the team can review and commit it. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
This is the graded core of PA#3. The lecturer builds nothing: they serve client/dist/ with /api forwarded to the mock (mock/server.mjs, started fresh), and a script signs in as each demo account, opens every route listed in FRONTEND.md directly and after a reload at 360, 768 and 1280 px, restarts the mock in slow, error and empty modes, then walks G1–G11 pressing the buttons the brief names (Tạo booking, Nhận ảnh …), and compares the mock's request log with the contract. Criterion 1 (the whole flow, 25 points) needs every step to work through the app's own links and buttons with the brief's example data; criteria 2–4 and 6 (30 points) are lost screen by screen. The work is split into four stages, each in its own session, and the team commits after each one because the history is graded (one commit per step or group of steps, each assistant change reviewable on its own). So this session does this stage only, and stops.
</why_this_matters>

<read_first>
Before writing code, read these completely and rely on them, not on habits:
1. AGENTS.md (all of it; "One story and exact status names", "Data and state", "Auth and routing", "Forms", "Payments and reminders", "Fix these", "Responsive, semantic and design system" and "React code rules" apply to every screen).
2. docs/api/README.md and every file docs/api/01-auth.md … 10-admin.md: the endpoints, fields, limits, Vietnamese messages, status values and the seed (README section 5). This is the specification for every request you send.
3. The foundation, committed as ac475c0: client/src/api/client.js (apiRequest, ApiError), client/src/auth/ (AuthProvider, useAuth, roles.js), client/src/hooks/useApiData.js, client/src/components/LoadingState.jsx, ErrorState.jsx, EmptyState.jsx, RequireRole.jsx, Layout.jsx, client/src/App.jsx, client/src/styles/tokens.css and foundation.css, FRONTEND.md.
4. The PA#2 screens you may reuse for their look: client/src/pages/ServicesPage.jsx, AdvicePage.jsx, ReviewPage.jsx and the components they use (ServiceChat, AdviceConversation, AdviceBookingForm, ResourceSchedule, ConversationInbox, ReviewBookingCard, AppointmentTimeline, SuggestedSlots, WeekCalendar) and their CSS. They read data from client/src/data/ and contain demo controls; reuse markup and CSS, never their data or their demo logic.
5. The rubric's flow table, "Fix these in PA#3" and criteria 1–4 and 6: `pdftotext -enc UTF-8 -raw D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf -`.
6. The report of stage 1: D:\Do_AN\WEB\PA\GradStudio_PA3_Stage1_Report_2026-12-02.md, and the code it lists (committed). Read what that stage built before changing anything near it.
7. The report of stage 2: D:\Do_AN\WEB\PA\GradStudio_PA3_Stage2_Report_2026-12-02.md, and the code it lists (committed). Read what that stage built before changing anything near it.
8. The report of stage 3: D:\Do_AN\WEB\PA\GradStudio_PA3_Stage3_Report_2026-12-02.md, and the code it lists (committed). Read what that stage built before changing anything near it.
</read_first>

<rules>
- docs/api/ is the specification. Call only the endpoints it lists, with relative /api paths, through apiRequest and useApiData. If a screen needs an endpoint or a field the contract does not have, stop that part, name it in the report and continue with the rest. Never edit docs/api/ or mock/, and never work around a mismatch in the mock; report it.
- No main-flow data in components: packages, prices, conversations, bookings, staff, rooms, photos, statuses, reminders and settings come from the API. UI labels, headings and button names may stay in the code. No new code imports client/src/data/.
- Every screen that loads data shows LoadingState while loading, ErrorState with Thử lại on an error (Retry reloads without a page reload), and EmptyState for every empty list, including lists inside an object (in empty mode the mock empties those too, also in the answers to POST/PUT/PATCH). Never a blank area.
- One request per thing loaded; no polling; after an action (send, propose, agree, create, pay, upload, choose, save), update the screen from the API's answer (setData or a retry of that screen's data), never with a page reload.
- Show the dates the API returns; never filter or hide by today's real date (24/10/2026 is in the past).
- Forms (all main-flow forms): a visible <label> for every input; validate before sending with the contract's limits and its Vietnamese messages; after the first submit attempt, one message per field next to it, tied with aria-describedby and aria-invalid; a 400 shows the API's `fields` on the matching fields and its `message` in a role="alert" area; a 409 shows its message (it names the reason); typed values stay after an error; the submit button is disabled while its request is out. The preview upload refuses a wrong type or a file over 5 MB before sending.
- Navigation is a <Link> (an <a href>) or a form's submit button; never a <button onClick> that navigates, never href="#", never a link to a route that does not exist yet. The one exception the contract describes: after starting a payment, the app goes to the redirectUrl the API returns, and the test gateway goes to the returnUrl; use the router's navigate for those two hash routes.
- Exact names: conversation statuses Chưa trả lời, Đang tư vấn, Đã chốt lịch, Hoàn thành; booking statuses Chờ cọc 30% (the review screen may show Đã thống nhất lịch · Chờ cọc 30%), Đã đặt lịch, Hoàn thành, Đã hủy; payment statuses Chưa thanh toán, Đã cọc 30%, Đã thanh toán đủ; never Đã xác nhận. Buttons the grader's script looks for keep these words: Tạo booking, Nhận ảnh, Thử lại; the test gateway page is titled Thanh toán thử nghiệm. Never say the studio holds the slot (giữ lịch) before the deposit succeeds.
- Fix these: no photos of real people; no demo controls (no Màn 1/2/3, Đặt lại demo, Mô phỏng …; changing role is signing out); every main-flow action works, and the only disabled main-flow button is Tạo booking before the customer agrees, with the reason on screen; the chat never covers the page at 360 px and stays in normal page flow; the chat and the whole booking form are readable by scrolling the page, with no inner scroll column; every resource-calendar label is fully readable at every width and a clash is shown with text, not colour or hatching alone; nothing leads nowhere.
- Stack and style: React 18 function components; HashRouter routes added inside the existing RequireRole groups in App.jsx; plain CSS with the tokens only (no raw px for margin/padding/gap, no !important, no overflow-x: hidden, no fixed width); mobile first 360 → 768 → 1280; no horizontal scroll; wide tables and calendars scroll inside their own overflow-x: auto wrapper; standalone buttons and links at least 44 px tall at 360 px; landmarks, one h1 per screen, no skipped heading levels; each screen sets document.title. One component per file; complete useEffect dependency arrays with cleanup; no useMemo, useCallback, React.memo, extra contexts, console.log or dangerouslySetInnerHTML. No new dependency.
- Keep what earlier stages built working; change their files only where this stage needs it, and say so in the report.
- Deleting files: allowed only for PA#2 files that nothing imports any more after this stage (for example the old AdvicePage, ReviewPage, client/src/data/ files and components no screen uses); list each deleted file in the report. Any other rename, move or delete: ask first.
- Do not stage, commit, amend, push or open a pull request. The team commits after this stage.
</rules>

<route_map>
The whole app uses these paths (as the browser shows them). Ids in FRONTEND.md rows must be ones a freshly started mock has; a route that needs data created by a step says so in its row (for example "after G6") and, opened early, shows a message from the API's 404, not a blank screen.
| Path | Role | Steps | Stage |
|---|---|---|---|
| /#/ | everyone | G1 | 1 |
| /#/customer | customer | G2 home, links to the customer's screens | 1, extended in 3 |
| /#/customer/chat | customer | G3, G6 (agree or decline) | 1, extended in 2 |
| /#/admin | admin | G2 home, links to the admin's screens | 2, extended in 4 |
| /#/admin/conversations | admin | G4 | 2 |
| /#/admin/conversations/:id (seed: c-linh) | admin | G4, G5, G6 (Tạo booking) | 2 |
| /#/customer/bookings | customer | G7 (Lịch chụp của tôi, reminders) | 3 |
| /#/customer/bookings/:id (GS-1024, after G6) | customer | G7, G9 | 3 |
| /#/test-payment/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/payments/:paymentId (after G7) | customer | G7, G9 | 3 |
| /#/staff | staff | G8 (assigned jobs) | 4 |
| /#/staff/bookings/:id/photos (seed: GS-1021 for tuan) | staff | G8 (preview upload) | 4 |
| /#/admin/bookings | admin | G10 | 4 |
| /#/admin/bookings/:id (seed: GS-1022) | admin | G10 | 4 |
| /#/superadmin/admins | superadmin | G11 | 4 |
| /#/superadmin/settings | superadmin | G11 | 4 |
If the contract makes one of this stage's paths awkward, choose a better path, keep it under the role's prefix, and say why in the report. Do not create the paths of later stages.
</route_map>

<stage>
Stage 4 — G8, G10, G11 and finishing. Earlier work: the foundation and stages 1–3 (home, customer chat, admin conversations with calendar, clash check, proposals and Tạo booking, Lịch chụp của tôi, booking detail with payments, gallery and Nhận ảnh, test gateway and result).
- Staff home (/#/staff): their jobs (GET /api/jobs) with when, where and what (date, from–to, place, the job's title, its booking), each job's status changed with a form (PATCH /api/jobs/:id); for a job with a booking, a link to that booking's photo page.
- Staff photos (/#/staff/bookings/:id/photos): the booking's current previews (GET /api/bookings/:id/photos) and the upload form (POST /api/bookings/:id/photos, multipart, field and limits as 08-photos.md states, type and size checked before sending, the API's field messages shown).
- Admin home (/#/admin): add a link to Bookings.
- Admin bookings (/#/admin/bookings): every booking with customer, date, status and payment status, each opening its detail. Admin booking (/#/admin/bookings/:id): the details and milestones; change the date or time (PATCH /api/bookings/:id) with the clash reasons shown on a 409; cancel (with a confirmation step on the page, not a browser dialog); add or replace the final file link (PUT /api/bookings/:id/final-link), with the API's 409 message when the booking is not fully paid. Link the admin conversation's created booking to this page now that it exists.
- Superadmin home (/#/superadmin): links to Admin accounts and Settings. Admin accounts (/#/superadmin/admins): the list (GET /api/admins) and a create form (POST /api/admins). Settings (/#/superadmin/settings): opening hours and the reminder lead time, read and saved (GET and PUT /api/settings).
- Small fixes in earlier stages' files, found in the team's review: on /#/admin/conversations/:id, once the booking exists, link its summary to /#/admin/bookings/:id; on /#/admin/conversations, a conversation whose lastMessage is null (its newest message is a request or an answer without text) says "Chưa có tin nhắn.", which is wrong because it has messages, so show a neutral line instead (for example "Tin nhắn mới nhất không có nội dung chữ."); on the home page, the hero line "Khách hàng đăng nhập để nhắn tin và gửi yêu cầu đặt lịch." also shows to a signed-in customer, so show it only when signed out.
- Finishing: every role's home links only to existing routes; delete PA#2 files nothing imports (list them); FRONTEND.md section 4 complete for every route of the app; add `## 5. Product owner decisions` with the single line "No product-owner decision is relied on yet (team to confirm)." and `## 7. Not done` listing anything that does not work, or "Nothing known.".
</stage>

<checks>
- Add each new route to FRONTEND.md section 4 (Path, Role, Steps, Endpoints), with the "after G…" note where it applies.
- Run and report, with actual results only (write "not run" and why when you could not):
  S1. `npm run lint` and `npm run build` in client/ exit 0.
  S2. On `npx vite preview` with a freshly started mock (normal): walk this stage's steps in a browser through the app's own links and buttons, as the right demo accounts, with the brief's example data. As mai and as tuan, see the 24/10/2026 jobs on a fresh mock; From a fresh mock, first replay the earlier steps the way the grader would: Linh sends a booking request for 24/10/2026 09:00 with make-up; Thảo checks 09:00 and sees that Mai is busy 08:00–12:00; Thảo proposes make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B; Linh agrees; Thảo presses Tạo booking and GS-1024 appears with Chờ cọc 30%; Linh pays the deposit; tuan sees the new shoot job, sets it to Đang thực hiện and Đã xong, and uploads previews to GS-1024 through the app; Thảo opens Bookings, sees the payment statuses, tries to move GS-1022 to a clashing time (409 with the reason) and to a free one (saved), cancels GS-1023, and after Linh pays the remainder (in the app) adds GS-1024's final link; superadmin lists Admins, creates one, and changes the closing time and the reminder lead time. Finally walk the whole G1–G11 once more end to end through the app only, on a fresh mock.
  S3. Each new route opened directly and after a reload; signed out → sign-in → back.
  S4. The mock restarted in slow, error and empty modes: each new data screen shows loading, the error with Thử lại (and Retry works after restarting in normal), and empty messages.
  S5. At 360, 768 and 1280 px on each new screen: `document.documentElement.scrollWidth > document.documentElement.clientWidth` is false; one h1; labels on every input.
  S6. The mock's log for S2: every request is in the contract; no repeated requests while waiting.
  S7. `git status --short` shows changes only in client/ (and FRONTEND.md); `git diff -- docs/api mock` is empty.
- Stop every server you started, then write the report and stop. Do not start work that belongs to another stage.
</checks>

<report_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Stage4_Report_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:
## Kết quả chặng 4
Each file created, changed or deleted, one line each.
## Kiểm tra đã chạy
S1–S7, each with the steps and the actual result.
## Cần nhóm quyết định
Missing endpoints or fields, contract mismatches, rules you could not follow and why; or "Không có".
## Bản nháp entry AI-LOG
In English, in the course template:
### 2026-12-02 — Stage 4: G8, G10 and G11 screens
Tool: Claude Code (Claude Opus 5.5)
Asked for: "<the first sentence of this prompt>" (the team keeps the full prompt in brief.md, Prompt 13)
Kept: <what was built>
Changed: Pending team review. Checks run by the assistant: <S1–S7 with results>
Rejected: Pending team review.
## Việc nhóm cần làm
The commit for this stage (paths and a suggested message) and what to check by hand before committing.
</report_format>

Give a one-line progress note after each screen you finish and after each check.
````

## PA#3 — Prompt 14: independent final review of G1–G11

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
<context>
You are reviewing the finished React front end of a university web project, GradStudio PA#3, before the team packs and submits it. The deadline is today, 2026-12-02 22:00. The team needs a short, accurate list of what must change before submitting, and of what can wait. A separate session will make the fixes later, so this session only reviews.

The repository is D:\Do_AN\WEB\PA\GradStudio, branch main, HEAD 24b1f30. Work so far:
- The API contract in docs/api/ (28 endpoints, 151 examples) is the specification.
- The mock in mock/ (Node built-ins only) passes the course checker 151/151.
- The front end in client/ was built in five sessions, each reviewed by the team and committed:
  - foundation ac475c0;
  - stage 1 0617181 (G1, G3);
  - stage 2 ad19164 (G4, G5, G6);
  - stage 3 3fd13e9 (G7, G9);
  - stage 4 4c92a61 (G8, G10, G11, deleting PA#2 files, FRONTEND.md sections 4, 5, 7).
- Stages 1, 2 and the foundation were written by Claude Code, and stages 3 and 4 by Codex. So the code may solve the same problem in different ways in different places.
- Each stage was checked on its own. No one has yet checked the whole app at once, across stages, as the lecturer will.

How the lecturer grades (rubric: D:\Do_AN\WEB\PA\PA3\PA3-rubric-react-front-end.pdf; brief: GradStudio-final-project-brief.pdf in the same folder; read both with `pdftotext -enc UTF-8 -raw <file> -`, or another local PDF reader if pdftotext is missing):
- They build nothing. They serve client/dist/ with /api forwarded to a freshly started mock.
- A script signs in as each demo account (FRONTEND.md section 3). It opens every route in FRONTEND.md section 4 directly and after a reload, at 360, 768 and 1280 px.
- It restarts the mock in slow, error and empty modes.
- It walks G1–G11 by pressing the buttons the brief names, and compares the mock's request log with the contract.
- A marker reads the code, the git history, FRONTEND.md, brief.md and AI-LOG.md.
- Criterion 1 (the whole flow, 25 points) needs every step to work through the app's own links and buttons with the brief's example data. Criteria 2–4 and 6 are lost screen by screen.

The team has already accepted these choices. Do not report them as defects unless they break a rubric or AGENTS.md rule, and then quote the rule:
- the customer request form offers every :00 and :30 time and leaves the opening-hours check to the API (customers cannot read GET /api/settings);
- there is no way to start a new conversation (the contract has no endpoint for it);
- the remainder payment appears after at least one photo choice is saved;
- the booking form does not pre-tick the extras the customer asked for;
- the proposal form is replaced by a sentence while an answer is awaited;
- FRONTEND.md section 5 says no product-owner decision is relied on.
</context>

<rules>
- Read-only review.
  - Do not create, edit, move or delete any file inside the repository. The only exception is client/dist/, which `npm run build` regenerates.
  - Do not stage, commit, amend, push or open a pull request.
  - Put scratch scripts and saved pages outside the repository.
- Servers:
  - The preview forwards /api to http://localhost:3001 (client/vite.config.js), so run the mock on port 3001 and `npx vite preview` (port 4173) in client/.
  - Check first that both ports are free. Restart the mock fresh, `MOCK_MODE=<mode> node mock/server.mjs` from the repository root, whenever a check needs a clean state.
  - Stop every server you started before you finish.
- Allowed tools: a local browser for the app (Playwright, the in-app browser or similar) and local commands.
  - No network requests to outside services (AGENTS.md forbids them). So do not run the W3C validator online. Instead, save the rendered HTML of each main screen to D:\Do_AN\WEB\PA\GradStudio_PA3_Rendered_HTML\ (one file per route and account) so that the team can check it by hand.
  - Do not install any package or skill.
- Never speculate about code you have not opened.
  - Every finding cites file:line and the rule it breaks: rubric, brief or AGENTS.md, with the file and a short exact quote.
  - Every finding also gives the steps that show it (account, route, width, mock mode, what you pressed) and what you saw.
  - If you found it by reading code but did not see it happen, mark it "not reproduced".
  - If a rule is unclear or you are unsure whether something costs points, say so; do not guess.
- Judge against the rubric, the brief, the contract and AGENTS.md, in that order. A style preference is at most "nit".
</rules>

<checks>
Run every check and report each one, even when it passes.

R1. Build and static checks.
- In client/, run `npm run lint` and `npm run build`; both must exit 0.
- Search client/src for:
  - `console.log`, `dangerouslySetInnerHTML`, `useMemo`, `useCallback`, `React.memo`, `!important`, `overflow-x: hidden`, `href="#"`;
  - `window.confirm`, `alert(`, `location.href`, `location.reload`;
  - raw px in margin, padding or gap;
  - imports of client/src/data/ or of deleted files;
  - unused files and exports.
- On a fresh mock, `node D:/Do_AN/WEB/PA/PA3/contract-check.mjs --repo . --base http://localhost:3001`; copy the summary line.

R2. The whole flow, G1–G11, once, on a fresh normal mock.
- Use only the app's own links, buttons and forms, as the right demo accounts, with the brief's example data.
- The order is:
  1. Linh's request: Tốt nghiệp cá nhân, 24/10/2026, 09:00, make-up.
  2. Thảo's reply, the 09:00 clash check, and the 14:00 proposal (make-up 13:00–14:00 Mai, shoot 14:00–16:00 Tuấn, Phòng B).
  3. Linh agrees; Thảo presses Tạo booking (GS-1024, Chờ cọc 30%, 1.800.000đ / 540.000đ / 1.260.000đ).
  4. Linh: one failed deposit, then a successful one (Đã đặt lịch), and the reminder.
  5. Tuấn: the new job, a status change, and an upload of three previews to GS-1024.
  6. Linh: chooses and saves photos, then pays the remainder.
  7. Thảo: the final file link.
  8. Linh: Nhận ảnh (Hoàn thành).
  9. Thảo on GS-1022: a 409 reschedule and a successful one, then cancels GS-1023.
  10. Superadmin: creates an Admin who can then sign in, and changes the closing time to 21:00 and the lead time.
  11. Linh: a request at 20:30 is then accepted.
- At each step, check:
  - every navigation is a link or a form submit (the one exception is following redirectUrl and returnUrl after a payment);
  - the screen updates from the API's answer without a page reload;
  - exact status names (never Đã xác nhận);
  - "giữ lịch" is never said before the deposit succeeds;
  - the only disabled main-flow button is Tạo booking before agreement, with its reason on screen.
- Keep the mock's log of this walk. Every request must be in docs/api/, and none may repeat while waiting.

R3. Routes and auth.
- For every row of FRONTEND.md section 4, as its role, open the route directly and after a reload. Use the ids the row names, which a fresh mock must have; rows marked "after G…" must show the API's 404 message when opened early.
- Also check:
  - signed out → sign-in → back to the same route;
  - another role's route → the no-access screen;
  - an unknown path → not-found;
  - document.title changes per screen.
- Restart the mock: a session of a seed account still works. A session of the Admin created in R2, whose account no longer exists, must end cleanly on the 401.

R4. Mock modes.
- For every screen that loads data, restart the mock in slow, error and empty modes, each on a fresh start.
- Slow: a loading state. Error: the API's message and Thử lại; Thử lại must work after restarting in normal, without a page reload.
- Empty: an empty message for every list, including lists inside an object and lists in the answers to POST/PUT/PATCH. Never a blank area and never a crash; check the browser console for errors.

R5. Layout and accessibility, on every route at 360, 768 and 1280 px.
- No horizontal scroll (`document.documentElement.scrollWidth > document.documentElement.clientWidth` is false).
- Wide tables and calendars scroll inside their own wrapper.
- One h1, no skipped heading level, and landmarks (header, nav, main, footer).
- Every input has a visible label. After a failed submit, messages are tied with aria-describedby and aria-invalid.
- Every image has alt.
- Standalone buttons and links are at least 44 px tall at 360 px.
- The resource calendar's labels are fully readable at 360 px, and a clash is shown with text, not colour alone.
- The chat stays in normal page flow and never covers the page; there is no inner scroll column.
- Keyboard: Tab through each form and press its buttons with Enter or Space; focus is visible and lands somewhere sensible after an error.
- Save the rendered HTML as stated in the rules.

R6. Code quality across stages.
- Read the code of every page, component, hook and util. Report:
  - places where the same job is done in two different ways and one of them is weaker (API calls, form state and errors, formatting, payment routing, CSS files);
  - duplicated helpers;
  - useEffect without full dependencies or cleanup;
  - more than one component per file;
  - main-flow data written into components;
  - extra contexts or global state.
- For each, say whether it costs points under a rubric criterion (quote it) or is a nit.

R7. Documents and history.
- FRONTEND.md:
  - sections 1–7 present;
  - section 4 complete, matching App.jsx, with the endpoints each screen really calls;
  - section 7 true.
- `git log --oneline --reverse`: the contract commits come before the mock commits, and the mock before the front-end commits; each assistant change is reviewable on its own.
- brief.md: holds Prompts 1–13 in order.
- AI-LOG.md under ## PA#3: one entry per task; its claims (commit hashes, check results, the Tool line) match the history and this review.
- PROTOTYPE.md: the image credits point to files that exist.
</checks>

<output_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Final_Review_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:

## Kết luận
One line: "Nộp như hiện tại", "Nộp sau khi sửa các mục must-fix" or "Chưa nộp được", then one sentence why.

## Phát hiện
A table with these columns: # | Mức độ | Tiêu chí rubric | file:line | Quy tắc bị vi phạm (nguồn và trích dẫn) | Cách tái hiện và kết quả thấy được | Đề xuất sửa.

Mức độ is one of:
- must-fix: the grader's script or the marker will see it and it costs points, or a G1–G11 step fails;
- should-fix: it costs points only on a path the walk is unlikely to take, or it is a clear code-quality loss;
- nit.

Sort by severity, then by step. Group findings that share one cause into one row. If there are no findings, write "Không có" and go on.

## Kiểm tra đã chạy
One line per check R1–R7: what you ran, đạt or không đạt, and the evidence (a count, a log excerpt, the checker's summary line). Write "not run" and why for anything you could not run.

## Việc nhóm cần tự làm
What only a person can do before submitting, for example: the W3C check of the files in GradStudio_PA3_Rendered_HTML\, confirming FRONTEND.md section 5, the self-assessment.
</output_format>

Start by reading AGENTS.md, FRONTEND.md, docs/api/README.md and the rubric. Then follow R1–R7 in order. Give a one-line progress note after each check you finish.
````

## PA#3 — Prompt 15: fixing the final review's findings

Given to Claude Code (Claude Opus 5.5) on 2026-12-02. Prompt text exactly as sent:

````text
You are the coding assistant for a three-person student team (course CSC13008) in the GradStudio repository at D:\Do_AN\WEB\PA\GradStudio. Your task in this session: fix the six findings below from the team's final review of the React front end, then stop so the team can review and commit them. Before your first tool call, say in one line what you are about to do.

<why_this_matters>
The project, GradStudio PA#3, is due today, 2026-12-02 22:00.
- An independent review of the whole app found no blocking problem. G1–G11 works through the app's own links and buttons, the course checker passes 151/151, and every route, mock mode and width passed.
- What is left are small defects a marker can still see: a form whose error messages are tied to nothing, CSS that breaks the team's rules, forms that lose focus after an error, a favicon 404 in the console, and the Vite template README.
- The app is otherwise finished and graded screen by screen. So each fix must be small and must not change anything else. If a fix turns out to need more than the finding describes, stop that fix, say why in the report, and go on with the others.
</why_this_matters>

<read_first>
1. AGENTS.md, all of it. Its rules on forms, CSS (tokens only, no raw px for margin, padding or gap, no fixed width), React code and files apply to every change.
2. The review report: D:\Do_AN\WEB\PA\GradStudio_PA3_Final_Review_2026-12-02.md. Findings 2, 3, 5, 7 and 10 below quote it; read its rows for the steps that show each one.
3. The files named in each fix, completely, before changing them.
</read_first>

<fixes>
F1 (review finding 2). The clash-check form on the Admin conversation screen.
- Where: client/src/components/ScheduleFields.jsx, about lines 32–34 and 78–120; client/src/components/AdminSchedulePanel.jsx, about lines 25 and 116–131.
- Steps that show it: as thao, open /#/admin/conversations/c-quoc-bao, a conversation without a booking request.
- Problem (a): pressing Kiểm tra trùng lịch on the empty form shows "Vui lòng chọn nhiếp ảnh gia." and "Vui lòng chọn phòng chụp.". No control points to these messages, because the people and room selects are replaced by a message while their lists are not loaded.
- Problem (b): choosing a day at the calendar (Xem lịch) loads the people and rooms, but the clash-check form's date stays empty. The calendar's date and the form's date are separate states.
- Fix (a): every message after a submit attempt is tied with aria-describedby to a control that is on the page. While the lists are not loaded, show one message on the date field, for example "Chọn ngày để tải nhân viên và phòng.", instead of messages on fields that have no control.
- Fix (b): keep the calendar's date and the clash-check form's date in step in both directions, from one source of truth, without a second request for the same day.
- Do the same for the proposal form if it shares the code.
- What must not change: the G5 path on c-linh (the request's date loads the lists at once), the clash results, the "Dùng <giờ> cho đề xuất" button, and the requests sent.

F2 (review finding 3). CSS against the team's rules.
- Delete client/src/index.css: the Vite template file, imported nowhere. Check with a search first; deleting is allowed for this file only.
- In client/src/styles/tokens.css, around lines 840–846 (.site-main-home .hero-section), replace `max(var(--space-6), calc((100% - 1680px) / 2))` with a token padding and a max-width on the hero's inner block, so the hero looks the same.
- Replace `calc(var(--space-8) * 2)` (line 843) and `calc(var(--space-7) + var(--space-4))` (line 273) with the nearest step of the spacing scale, and add a CSS comment saying which step and why.
- Compare the home page before and after at 360, 768, 1280 and 1920 px: screenshots or measured positions of the hero heading, buttons and home chat. If the look changes more than one spacing step, keep the old rule for that line and say so in the report.
- Do not change tokens or add spacing variables.

F3 (review finding 5). Focus after an error, as in SignInPage.jsx and BookingRequestForm.jsx.
- Files: CreateAdminForm.jsx, StudioSettingsForm.jsx, PreviewUploadForm.jsx and the forms in AdminBookingActions.jsx.
- After a failed client check or a 400, move focus to the first field with an error.
- After a 409 or another error without fields, move focus to the form's role="alert" area (tabIndex={-1}).
- Focus must not land on <body> when the submit button turns disabled.
- Reuse the stage 1 pattern; do not add a new hook or context unless the existing useManagementFields hook is the natural place.

F4 (review finding 7). Favicon.
- Add `<link rel="icon" href="./favicon.svg" type="image/svg+xml">` to client/index.html, inside <head>. The team allows this one edit to index.html. client/public/favicon.svg exists.
- After the build, check that the 404 for /favicon.ico is gone on `npx vite preview` and that the icon loads on a nested route after a reload.

F5 (review finding 10). README.md at the repository root is still the Vite template.
- Replace it with a short English README: what GradStudio PA#3 is (one sentence); the folders client/, docs/api/, mock/; how to run (the commands from FRONTEND.md section 2); links to FRONTEND.md, docs/api/README.md and AGENTS.md.
- No claims beyond what those files say. The team allows this edit to README.md.

F6 (review finding 10). Remove the empty, untracked folder client/src/data/, after checking that it is empty.
</fixes>

<rules>
- Change only what F1–F6 name.
- Never edit docs/api/, mock/, FRONTEND.md, AGENTS.md, AI-LOG.md, brief.md, SELF_ASSESSMENT_REPORT.md, package.json or the lock file.
- No new dependency.
- The rules of AGENTS.md still hold:
  - no useMemo, useCallback, React.memo, console.log or dangerouslySetInnerHTML;
  - one component per file;
  - complete useEffect dependencies with cleanup;
  - tokens only in CSS.
- Do not stage, commit, amend, push or open a pull request. The team commits after this session.
- Never claim a check you did not run. Write "not run" and why.
</rules>

<checks>
- C1: `npm run lint` and `npm run build` in client/ exit 0.
- C2: On `npx vite preview` with a freshly started mock (normal, port 3001), check the fixed screens:
  - F1: c-quoc-bao (steps (a) and (b) above, with Tab reaching each message with its field), then the G5 path on c-linh unchanged (the 09:00 check shows "Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00." and the 14:00 proposal is sent);
  - F3: each form's errors, with document.activeElement after each;
  - F4: the favicon request;
  - F2: the home page at the four widths.
- C3: At 360, 768 and 1280 px on the home page, /#/admin/conversations/c-linh, /#/admin/conversations/c-quoc-bao, /#/superadmin/admins, /#/superadmin/settings, /#/admin/bookings/GS-1022 and /#/staff/bookings/GS-1021/photos:
  - `document.documentElement.scrollWidth > document.documentElement.clientWidth` is false;
  - one h1;
  - every input has a label.
- C4: The admin conversation screen in slow, error and empty modes, each on a fresh mock: loading, error with Thử lại, empty messages, no console error.
- C5: The mock's log for C2: only requests listed in docs/api/, none repeated.
- C6: `git status --short` shows only the files F1–F6 name; `git diff -- docs/api mock` is empty.
- C7: Stop every server you started.
</checks>

<report_format>
Write the report in Vietnamese (code, paths, messages and quotes stay as they are). Save it as D:\Do_AN\WEB\PA\GradStudio_PA3_Final_Fix_Report_2026-12-02.md (outside the repository) and give the same content in your reply, with exactly these sections:
## Kết quả
F1–F6, one line each: done or not done, the files changed, and what changed.
## Kiểm tra đã chạy
C1–C7, each with what you ran and the actual result.
## Cần nhóm quyết định
Anything you stopped on, or "Không có".
## Việc nhóm cần làm
The commit for these fixes (paths and a suggested message) and what to check by hand before committing.
</report_format>

Give a one-line progress note after each fix and after each check.
````
