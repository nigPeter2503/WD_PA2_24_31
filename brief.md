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
