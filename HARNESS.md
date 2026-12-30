# GradStudio PA#5 — Harness and AI dossier

## 1. Team

The parts of GradStudio come from the commits under each member's account. The [AI log](AI-LOG.md) says which code an assistant wrote.

| Member | Parts of GradStudio |
|---|---|
| Ngô Gia Minh (24120095) | PA#2: project setup, design tokens, shared layout and Screen 1 (`d818c53`, `ff07823`, `6434757`). PA#4: reminders, VNPay payments and the signed return, and the integration of moves and cancellations (`d8c30cd`, `9a9f9f2`, `30105f3`, `fe87b00`, `9dafd39`). |
| Nguyễn Đức Đạt (24120037) | PA#2: Screen 3 (`10e66d8`). PA#3: the API contract, the mock and the React client (`3afb896`, `35150e7`, `ac475c0`). PA#4: the server foundation, schema and seed, sign-in, conversations, schedule, bookings, staff jobs, Admin settings, final links and the receipt (`9ff3f62`, `6c8276f`, `5af6b5e`, `5e4fd8c`, `f7b7557`, `4e3ee16`, `1fdac5a`, `309e1d9`, `d78e304`). Final build: the settlement of payments, the check for a changed schedule and new conversations after a booking (`460d07e`, `a2eefaf`, `a8295ec`). |
| Tô Lãng Nghị (24120101) | PA#2: Screen 2 and the hand-in (`bda59df`, `8f8fe1b`, `d42a21c`). PA#4: private galleries, the photo choice, and the client flows for payment and gallery (`6ec9901`, `fe6f4fd`, `4856863`). |

The estimated shares of the PA#5 work come from the [work plan](PA5-TASKS.md#ownership).

| Member | Estimated share | PA#5 contribution and evidence |
|---|---:|---|
| Ngô Gia Minh (24120095) | 40% | Implemented and debugged the format, lint and CI gates (`8dacad9`, `3f366b9`, `9d5e549`). Wrote sections 2–3 and recorded the fresh-copy rehearsal (`4e2497a`, `e845222`, `d9491ed`). |
| Nguyễn Đức Đạt (24120037) | 30% | Wrote sections 5–6 (`bcbf909`, `b8d7bff`). Led D01–D03 on test history, the C5a assertion and incident evidence, D05–D07 on reminders, persistence and the history scan, and D10 on remaining gaps (`f335d64`, `81f7456`, `6e2faf5`). The [AI log](AI-LOG.md) records when assistants ran checks. |
| Tô Lãng Nghị (24120101) | 30% | Prepared the shared outline, wrote sections 1, 4 and 7, shortened the rules, audited earlier logs and drafted the assessment (`4032a23`, `442041e`, `863458e`, `bbaae03`, `88599d4`, `a922b59`). Merged the quality gates into the dossier branch (`c47b53a`). |

## 2. The gates

### 2.1. Gate inventory

The five gates run locally on demand and in the
[Quality gates workflow](.github/workflows/quality-gates.yml)
on every push. Commit `9d5e549` added the workflow.
The commands below run from the repository root.
CI runs the equivalent npm scripts from each package directory.

| Gate | What it checks | Tool | Command | Trigger | Script added | RED evidence |
|---|---|---|---|---|---|---|
| Client format | Client source and configuration follow the formatting rules | Prettier | `npm --prefix client run format:check` | Local, every push | `8dacad9` | [65 files at 9d5e549](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) |
| Server format | Server source, tests and ESLint configuration follow the formatting rules | Prettier | `npm --prefix server run format:check` | Local, every push | `8dacad9` | [68 files at 9d5e549](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) |
| Client lint | JavaScript and React code comply with the configured rules | ESLint and React Hooks rules | `npm --prefix client run lint` | Local, every push | `d818c53` | `ff07823` and `1f1bde6`, local replay |
| Server lint | Server modules, tests and ESLint configuration comply with the configured rules | ESLint | `npm --prefix server run lint` | Local, every push | `3f366b9` | [28 errors at 9d5e549](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) |
| Server tests | HTTP behaviour, business rules and security checks against disposable PostgreSQL | Node.js test runner and Supertest | `npm --prefix server test` | Local, every push | `9ff3f62` | `b455b53`, local replay |

The Client lint and build job also runs `npm --prefix client run build`
and verifies the production output. We have no recorded independent
build failure, so the build is listed as an additional step of this job.
### 2.2. Failures and fixes

#### Client format

The [first CI run](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503)
at `9d5e549` reported 65 client files that differed from the
configured Prettier output. The check exited with code 1.

Minh applied Prettier in the separate formatting commit `4920b30`.
Replaying Prettier against the preceding revision reproduced all
65 changed files. The
[client formatting and lint/build jobs](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52670540187)
passed after the fix.

#### Server format

The first CI run reported 68 server files with formatting differences,
including HTTP tests and fixtures. The check exited with code 1.

Minh applied Prettier in `9f3c384`. The
[server formatting check](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52675429189/job/163016486861)
passed, and the
[HTTP suite](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52675429189/job/163016486764)
passed all 267 tests. The server lint job still reported its original
28 errors, which were handled separately.

#### Client lint

At PA#2 commits `ff07823` and `1f1bde6`, the
`react-hooks/immutability` rule reported an assignment to
`document.title` during the render of `ScreenPlaceholder` in
`src/App.jsx`. Both lint commands exited with code 1.

Commit `6434757` moved the title update into `useEffect`.
The lint command then exited with code 0. The package manifest,
lockfile and ESLint configuration were unchanged between
`1f1bde6` and `6434757`.

Minh replayed these revisions locally during PA#5 on 2026-12-30.
The PA#2 client was at the repository root, so the historical
command was `npm run lint` from that directory.

#### Server lint

The first CI run reported 28 errors and no warnings. The findings
included unused bindings, a control-character regular expression,
unsafe throws in finally blocks and caught errors without a cause.

The fixes were separated into four commits.

| Commit | Change |
|---|---|
| `ce1f9f0` | Resolve production lint findings while preserving booking responses and upload validation. |
| `fe99b62` | Remove unused test bindings while preserving expected object projections. |
| `093743c` | Prevent reminder worker cleanup from masking assertion failures. |
| `e929689` | Separate fixture error reporting from exception handling without exposing sensitive data. |

The fixture review included 176 synthetic cases across 11 files.
The [CI run at e929689](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52694474845)
passed all five jobs, including the
[267 backend tests](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52694474845/job/163078847599).

#### Server tests

At PA#4 commit `b455b53`, two R9 assertions in
`server/test/c9e-finished-reminder.test.js` failed.

- A finished booking, GS-1020, still appeared in the pending
  reminders alongside GS-1022. Only GS-1022 was expected.
- When GS-1020 finished during a reminder run, the test counted
  two reminders instead of one.

Commit `d9fe8e3` changed only `server/src/reminders.js`.
It excluded finished bookings when listing pending reminders,
finding due reminders and rechecking eligibility before delivery.
The tests, fixtures, seed and dependencies stayed unchanged
between these revisions.

Minh replayed both revisions locally during PA#5 on 2026-12-30
using separate disposable PostgreSQL 17.12 containers.
The test exit code changed from 1 to 0.
All 267 tests passed at `d9fe8e3`, with no failures,
cancellations, skips or todos. The local GREEN run took
317.635 seconds.

The manual replay procedure and the independent review are
recorded in [AI-LOG.md](AI-LOG.md), entries M11.1 and M11.2.

#### C5a race test and the date-only move

The [D02 replay](BACKEND.md#the-c5a-expectation-that-changed) at `9b75e9e`
used the first committed `server/test/c5a-booking-changes.test.js` from
`30c334c`. It passed 15 of 16 tests when GS-1019 won the race and 16 of 16
when GS-1022 won. GS-1019 moves to another day with the same times, people
and room. The date lives in `bookings.shoot_date`, so the original assertion
incorrectly required a change to `booking_milestones`.

For that outcome, `454b09d` changed the exact expected list to `bookings`
and `jobs`. R7 did not change. Editing the test therefore violated the
team's test-change rule. D02 showed that the corrected assertion caught
a one-second milestone error that the original accepted when GS-1019 won.
The 267-test CI results above use the corrected assertion.

### 2.3. Evidence limits

The GitHub Actions workflow was introduced in PA#5 at `9d5e549`.
The client formatting, server formatting and server lint failures
are recorded GitHub Actions runs.

For client lint and server tests, the evidence comes from local
replays of historical PA#2 and PA#4 commits during PA#5.
We have no historical GitHub Actions runs for those two failures.
The replays establish the command exit codes and the behaviour
of the historical revisions. They do not establish that CI ran
at those earlier milestones.

The client production build has no recorded independent RED run.

The historical backend GREEN replay exceeded the PA#4
300-second target on the local machine. It does not establish
performance in the grading environment.

## 3. How to run them

### 3.1. Requirements

Start in the root of a fresh checkout with Node.js 22, npm and Docker
running Linux containers. Use a new PowerShell session without application
credentials. Do not copy an environment file, installed dependencies or
build output into the checkout. Setup needs access to npm and the
`postgres:17` image. For the hand-in check, use the `final` revision.

### 3.2. Install dependencies

Run each block in order. Stop on an error and keep the failing command's
output after removing any sensitive data.

```powershell
npm --prefix client ci --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw 'Client installation failed.' }
npm --prefix server ci --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw 'Server installation failed.' }
```

### 3.3. Prepare for the HTTP tests

**The tests replace database contents.** Use the complete test block in
section 3.4 for each run. It starts a new PostgreSQL 17 container on a
loopback port and checks the database before running the suite. No manual
seed, running application server, SMTP account or payment credentials are needed.

| Variable | Value supplied by the test block |
|---|---|
| `DATABASE_URL` | Connection to the new disposable database |
| `JWT_SECRET` | Random signing key for this run |
| `PORT` | `3001` |
| `UPLOAD_DIR` | New temporary directory outside the checkout |

### 3.4. Run the gates

Run these four commands individually. Check `$LASTEXITCODE` immediately
after each command. Each gate must return `0`.

| Gate | Command from the repository root |
|---|---|
| Client format | `npm --prefix client run format:check` |
| Server format | `npm --prefix server run format:check` |
| Client lint | `npm --prefix client run lint` |
| Server lint | `npm --prefix server run lint` |

The client job also builds the production site and checks its output.

```powershell
npm --prefix client run build
if ($LASTEXITCODE -ne 0) { throw 'Client build failed.' }
foreach ($file in 'client/dist/index.html', 'client/dist/payment-return.html') {
    if ((Get-Item -LiteralPath $file -ErrorAction Stop).Length -eq 0) {
        throw "Empty production file $file"
    }
}
$bundle = Get-ChildItem client/dist/assets -Recurse -File -Filter '*.js' -ErrorAction Stop |
    Where-Object { $_.Length -gt 0 } | Select-Object -First 1
if (-not $bundle) { throw 'Missing JavaScript bundle.' }
```

The fifth gate is `npm --prefix server test`. Paste the entire block
below at once. It includes setup, the test command and cleanup. Never
print the connection string, database password or signing key.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $keys = 'DATABASE_URL','JWT_SECRET','PORT','UPLOAD_DIR','POSTGRES_PASSWORD'
    foreach ($key in $keys) {
        if (Test-Path "Env:$key") { throw "Start a clean session without $key." }
    }
    $id = [Guid]::NewGuid().ToString('N')
    $name = "gradstudio-check-$id"
    $uploads = Join-Path ([IO.Path]::GetTempPath()) "gradstudio-uploads-$id"
    $containerId = $null
    try {
        New-Item -ItemType Directory -Path $uploads | Out-Null
        $env:POSTGRES_PASSWORD = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
        if ($LASTEXITCODE -ne 0 -or $env:POSTGRES_PASSWORD.Length -ne 64) { throw 'Password generation failed.' }
        $containerId = docker run --detach --rm --name $name --publish 127.0.0.1::5432 --env POSTGRES_DB=gradstudio_test --env POSTGRES_USER=gradstudio_ci --env POSTGRES_PASSWORD postgres:17
        if ($LASTEXITCODE -ne 0 -or $containerId -notmatch '^[a-f0-9]{64}$') { throw 'Container start failed.' }
        $ready = $false
        foreach ($attempt in 1..30) {
            docker exec $containerId pg_isready -h 127.0.0.1 -U gradstudio_ci -d gradstudio_test | Out-Null
            if ($LASTEXITCODE -eq 0) {
                $ready = $true
                break
            }
            Start-Sleep -Seconds 2
        }
        if (-not $ready) { throw 'PostgreSQL did not become ready.' }
        $check = docker exec $containerId psql -U gradstudio_ci -d gradstudio_test -Atc "SELECT current_database(), current_setting('server_version_num'), count(*) FROM pg_tables WHERE schemaname = 'public';"
        if ($LASTEXITCODE -ne 0 -or $check -notmatch '^gradstudio_test[|]17[0-9]{4}[|]0$') { throw 'Expected PostgreSQL 17 with zero public tables.' }
        $binding = docker port $containerId 5432/tcp
        if ($LASTEXITCODE -ne 0 -or $binding -notmatch '^127\.0\.0\.1:([0-9]+)$') { throw 'Unexpected database binding.' }
        $env:DATABASE_URL = "postgresql://gradstudio_ci:$($env:POSTGRES_PASSWORD)@127.0.0.1:$($Matches[1])/gradstudio_test"
        Remove-Item Env:POSTGRES_PASSWORD
        $env:JWT_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('hex'))"
        if ($LASTEXITCODE -ne 0 -or $env:JWT_SECRET.Length -ne 96) { throw 'Key generation failed.' }
        $env:PORT = '3001'
        $env:UPLOAD_DIR = $uploads
        npm --prefix server test
        $testExit = $LASTEXITCODE
        Write-Output "HTTP test exit code $testExit"
        if ($testExit -ne 0) { throw 'HTTP tests failed.' }
    } finally {
        foreach ($key in $keys) { Remove-Item "Env:$key" -ErrorAction SilentlyContinue }
        if ($containerId -match '^[a-f0-9]{64}$') {
            docker stop $containerId | Out-Null
            if ($LASTEXITCODE -ne 0) { Write-Warning "Check container $name." }
        }
        Write-Output "Temporary upload directory $uploads"
    }
}
```

### 3.5. Clean up

Use the printed HTTP test exit code. The later Docker command updates
`$LASTEXITCODE`. The block clears its variables and stops its own
auto-removed container. Check `docker ps -a --filter "name=gradstudio-check-"`
if interrupted. After checking the printed path, remove only this run's
temporary upload directory. Check `git status --short --untracked-files=all`
for unexpected changes.

### 3.6. Continuous integration

[GitHub Actions](https://github.com/nigPeter2503/WD_PA2_24_31/actions)
runs the [workflow](.github/workflows/quality-gates.yml) on every push.
CI runs the same scripts inside each package directory. It uses a
PostgreSQL 17 service with a password from `CI_POSTGRES_PASSWORD` in
GitHub Secrets. Local runs generate their own credentials.

### 3.7. Fresh-copy rehearsal

Minh rehearsed the gates at `0650f45` with Node.js 22.24.0, npm 10.9.9
and PostgreSQL 17.12. Both installs, all five gates and the build exited
with `0`. The production output checks passed. The database started with
zero public tables. All 267 tests passed in 135.954 seconds with no skips,
cancellations or todos. No tracked or staged changes remained. Minh
confirmed that the container and temporary environment variables were gone.
This rehearsal preceded the `final` check.

## 4. Rules file timeline

N03 and N04 checked the history at `2c16448` on 2026-12-29 and found ten changes to `AGENTS.md`: five in PA#2, three in PA#3 and two in PA#4. The PA#5 rows record the rewrite and the changes from PR #8 review.

From the repository root, list the history with `git log --follow --reverse --date=short --format='%h %ad %s' -- AGENTS.md`. Read a row's patch with `git show --format=fuller 4d592d2 -- AGENTS.md`, substituting that row's SHA. Dates below are the author dates reported by Git. Each patch was opened for this review. Reasons come from the commit message, the changed text and the log entries named below; a design decision is not counted as a detected bug.

| Date | Milestone | Commit | Rule added, changed or removed | Reason and evidence |
|---|---|---|---|---|
| 2026-11-10 | PA#2 | `e9c3157` | Added the first rules file: React/Vite and plain CSS, three prototype screens, exact booking story, responsive and semantic checks, permissions and task logging. Its checklist includes an accessibility-tree inspection in DevTools. | Establish the prototype's scope and checks before implementation. The log entry "Comparing AGENTS.md with the PA#2 rubric and brief" records the team's request to add the accessibility inspection. |
| 2026-11-10 | PA#2 | `4d592d2` | Replaced copied spacing values with `var(--space-1)` through `var(--space-8)`; made `src/styles/tokens.css` the single source of values; prohibited raw spacing pixels. | Resolve the spacing-scale conflict with the design document recorded in "Building the GradStudio foundation". The commit removes the duplicated numeric scale. |
| 2026-11-10 | PA#2 | `2f4822a` | Added radius-token rules and allowed floating elements only from 1280 px, with reserved space and a non-sticky header and nav. | Apply the deliberate team design change recorded in "Change project-wide design rules". This was a design decision, not a failed automated check. |
| 2026-11-10 | PA#2 | `e2f4d7c` | Changed Screen 1 from services and chat to services linking to consultation; clarified the staff handoff, named the radius tokens and allowed a hero overlay gradient for contrast. | Align the rules with the simplified consultation flow recorded in "Simplifying Screen 1 consultation flow". The patch narrows the gradient ban to decorative gradients. |
| 2026-11-11 | PA#2 | `ac3460e` | Replaced the floating-chat allowance with an always-in-flow chat, expanded by default and minimisable in place; added a documented exception for the disabled Screen 1 send button without a separate note. | Match the reworked chat described in "Reworking Screen 1 chat". The button exception is explicit in the patch and points to `PROTOTYPE.md`; it is not an accessibility pass. |
| 2026-12-02 | PA#3 | `4a63a88` | Replaced the three-screen scope with G1–G11, roles and API-backed data. Added contract-before-mock-before-client ordering, protected routes, four mock modes and checks for unrequested contract or mock edits. Kept earlier log entries and introduced the PA#3 log section. | Move from a static prototype to a React client on a contract and mock. The commit message and the new scope, workflow and checklist state this milestone change, and "Rewriting AGENTS.md for PA#3" records it. |
| 2026-12-02 | PA#3 | `24b1f30` | Removed the temporary instruction to interpret every `client/` path as a repository-root path until the move landed. | Remove an obsolete migration instruction. "Fixing stale src/ paths in the PA#2 notes and AGENTS.md" records this cleanup after the move into `client/`. |
| 2026-12-02 | PA#3 | `5d3dcb3` | Changed `Asked for` from the exact prompt to its purpose plus a reference to the full prompt in `brief.md`; added model names and blank lines between log fields. | "Independent final review of G1–G11" reports that `6e5a106` had reworded nine earlier entries against the previous rule. The team chose to change the template to match its format. This records the decision; it does not undo the earlier edits. |
| 2026-12-22 | PA#4 | `7f3981f` | Replaced the mock-focused rules with the Express/PostgreSQL stack, R1–R9 and S1–S5, contract/tests/RED/code/GREEN ordering, disposable-database checks and separate payment and reminder safeguards. Added explicit per-action Git permissions and a ban on weakening tests. | Define the constraints for the real server. The new rules explicitly distinguish future live-gateway verification from simulated evidence and retain the client requirements. |
| 2026-12-28 | PA#4 | `88fca96` | Added the R7/C5a subsection: preserve the original test and fixture, report the line 633 assertion conflict, and verify both race winners plus a control that changes the shoot time. | Preserve the evidence from C5a-F1 instead of changing data or tests to satisfy the assertion. "C5a-F1 reproduction and blocked disposition" records the failing GS-1019 winner and the separate control. `454b09d` had already changed that assertion on 2026-12-27, one day before this rule. |
| 2026-12-30 | PA#5 | `bbaae03` | Replaced PA#4 work orders with setup, commands and safeguards. | Check contract examples before committing (`1f8c477`) and explain assertion corrections (`454b09d`). |
| 2026-12-30 | PA#5 | `a509f7f` | Added the review rotation and the PA#5 template with `By hand`. | Preserve decisions after the PA#3 log rewrite in `6e5a106`. |
| 2026-12-30 | PA#5 | `176f75d` | Linked the merged gate instructions and specified the seed, timing and output review for the course checker. | Use the commands from [section 3](#3-how-to-run-them) and catch both failures and notes as in [I2](#i2-a-shoot-type-that-does-not-exist-final-build). |
| 2026-12-30 | PA#5 | `348d610` | Required lint in both packages before every commit and prohibited fixing lint errors with `eslint-disable`. | Catch render-time side effects such as [I1](#i1-page-title-written-during-render-pa2). |
| 2026-12-30 | PA#5 | `edbff0f` | Required rules and queries that depend on booking status to name all four statuses and their handling. | Cover finished bookings explicitly after [I3](#i3-a-reminder-for-a-finished-booking-pa4). |
| 2026-12-30 | PA#5 | `6588d86` | Required at least five runs and a record of every result for timing-dependent tests. | Expose results that vary with the race winner as in [I4](#i4-two-check-results-reported-wrongly-final-build). |
| 2026-12-30 | PA#5 | `f522b98` | Documented that CI runs the listed scripts on every push. | PR #7 merged the workflow into `main` at `81b4529`. |
| 2026-12-30 | PA#5 | `233f25d` | Restored owner approval before commits, pushes and merges, and restored Git identity and attribution rules. | Keep the approval requirements in [section 6](#6-human-gates) current. |
| 2026-12-30 | PA#5 | `8bb2765` | Removed the clause on AI attribution in commit messages. | Đạt's decision in the review of PR #8. |
| 2026-12-30 | PA#5 | `f415321` | Named the project owner in the approval rule. | A stranger could not tell who approves, found in the review of PR #8. |
| 2026-12-30 | PA#5 | `50018df` | Replaced the title of project owner by the scope of the approval: whether a change is feasible and fits the project. | Đạt corrected the previous change: the title was wrong. |

The entry titles above refer to [AI-LOG.md](AI-LOG.md). Three rule-to-evidence links are especially relevant:

- **One source for spacing values:** `4d592d2` removes the duplicated scale after the foundation task exposed a conflict with the design document. The foundation entry's `Changed` and `Rejected` fields record the conflict and the team's correction.
- **A log format that names the full prompt:** `5d3dcb3` follows the PA#3 review's finding about `6e5a106`. Both patches were inspected. The timeline preserves the fact that earlier log entries were rewritten; changing the rule afterwards is not evidence that those entries were untouched. The rewording was committed on 2026-12-02 at 18:43, before the PA#3 archive was made at 20:14. The archive holds all nine reworded lines, and every line of its log is still in the current one.
- **Preserve a failing original replay:** `88fca96` names C5a-F1 and forbids changing the test, seed, contract or stored data just to satisfy it. The rule came too late for the integrated test: `454b09d` had changed the expectation the day before, against the rule of `7f3981f` that a test changes only when the rule itself changed. The 2026-12-23 reproduction entry reports 15 of 16 tests passing; those historical results were not rerun for N03/N04. The later "Date-only assertion correction" entry distinguishes that replay from the integrated suite using `454b09d`, whose patch narrows the expected changed tables to bookings and jobs.

## 5. Self-review

Four incidents from three milestones: PA#2, PA#4 and the final build. An automated check caught I1 and I2. Both checks were started by hand, because the repository had no CI yet. The milestone follows the date of the wrong commit: PA#4 closed on 2026-12-23. The log keeps the entries behind I2 and I4 under `## PA#4`, because that work completed PA#4. For each incident an entry in [AI-LOG.md](AI-LOG.md) names the assistant.

### I1. Page title written during render (PA#2)

- **Produced:** Codex built the placeholder routes in `ff07823`. `ScreenPlaceholder` in `src/App.jsx` assigned `document.title` while it rendered.
- **Caught by:** ESLint, with `npm run lint`: 1 error at line 21, "This value cannot be modified". The build had passed. We ran lint again in PA#5: it fails at `ff07823` and passes at `6434757`.
- **Fix:** `6434757` sets the titles in `useEffect`, in the files of `src/pages/`.
- **Rule:** run `npm run lint` in both packages before each commit and fix errors without `eslint-disable` (`348d610`).

### I2. A shoot type that does not exist (final build)

- **Produced:** Claude Code wrote three contract examples in `a7ceb64` with the shoot type `Chân dung cá nhân`. The catalogue has no such type.
- **Caught by:** the lecturer's contract checker, once the endpoint existed (`a8295ec`). We ran it again in PA#5: 245 of 246 at `e144c19`, the commit before the fix, with 400 instead of 409.
- **Fix:** `1f8c477`, 246 of 246. The same edit also replaced a correct value at line 97 of `docs/api/03-conversations.md`. The checker prints that as a note and not as a failure, so it stayed until PA#5. `8cf312e` puts it back.
- **Rule:** [AGENTS.md](AGENTS.md#code-and-product) now requires the checker on a fresh disposable seed as soon as the endpoint responds and requires reading both notes and failures before accepting the change (`176f75d`).

### I3. A reminder for a finished booking (PA#4)

- **Produced:** Codex wrote the reminder queries in `d8c30cd`. They left out only `Đã hủy`, so a customer who already had the photos could still get a reminder. The contract had not named this case.
- **Caught by:** a review of the running application on 2026-12-28, then the tests in `b455b53`: 0 of 2.
- **Fix:** the contract in `6c683b7` and the code in `d9fe8e3`: 2 of 2.
- **Rule:** name all four statuses and how each is handled in any rule or query that depends on booking status (`edbff0f`).

### I4. Two check results reported wrongly (final build)

- **Produced:** Claude Code wrote in `BACKEND.md` (`06c2547`) that the first C5a test "passes 15 of 16" and that the contract checker gives "no value notes".
- **Caught by:** repeated runs in PA#5. The C5a test gave 15 of 16 nine times and 16 of 16 six times, because the winner of a race decides. The checker printed six notes. The assistant's script had looked for `NOTE`, and the tool prints `note`.
- **Fix:** `f335d64` for the first sentence and `4a93cc7` for the second. `36c83f8` corrects a commit id in it.
- **Rule:** run timing-dependent tests at least five times and record every result (`6588d86`). The separate assertion rule in `bbaae03` requires preserving the original test and an approval before correcting an expectation.

## 6. Human gates

One command does not undo these steps, so a person must decide on each of them. The barrier is a rule in `AGENTS.md`. The first version (`e9c3157`) forbade an assistant any `git push`. The PA#3 version (`4a63a88`) allowed it on an explicit request only. Since `7f3981f` (2026-12-22) section 12 asked for a separate permission for every Git write and for reaching a database or a network service. A rule alone did not hold every time: on 2026-11-11, when the first version was in force, an assistant ran five pushes from `bob35306` and two from `dat532006`, the last two with Đạt's permission. Since 2026-12-30, 13:37 a GitHub ruleset also guards `main`. It asks for a pull request with one approval and five green CI jobs, and it refuses a force push. Pull requests 1 to 3 were merged before the ruleset existed, and 4 to 6 while it was switched off. The [current rules](AGENTS.md#review-and-log) require Đạt's separate approval before a commit, push or merge, within the scope of whether the change is feasible and fits the project, and peer approval before a PR merge.

| Step | Who ran it | Record |
|---|---|---|
| Merge of pull request 1 into `main` | Minh, by hand, 2026-12-28 | `fb8d0ab` |
| Merges of pull requests 2 to 6 | An assistant with Đạt's account, each time on Đạt's order, 2026-12-29 and 2026-12-30 | `2c16448`, `9b75e9e`, `8d89cfb`, `6d8a13b`, `dcc03e4`; log entries "Independent review of pull request 6 and the record of the merges" and, for 6, "Second round of the review of pull request 6" |
| Merges of pull requests 7 and 9 | An assistant with Đạt's account on Đạt's order, 2026-12-30, after Nghị approved both on GitHub | `81b4529`, `7890490`; log entry "Independent review of the dossier sections" |
| Merge of pull request 8 | Đạt, by hand on GitHub, 2026-12-30 | `4be7587`; log entry "Self-assessment and the last records of section 6" |
| 24 direct pushes to `main`, 2026-11-11 to 2026-12-23 | Đạt confirmed that an assistant (Claude Code) ran the 17 pushes from `dat532006`, with Đạt's permission and after Đạt's approval. Nghị confirmed that an assistant ran the five pushes from `bob35306`. The two pushes from `nigPeter2503` remain unconfirmed. | GitHub activity of `main`; log entries "Record push attribution" (Nghị) and "Self-assessment and the last records of section 6" (Đạt) |
| Force push on `main`, 2026-11-11 | Nghị confirmed that he ran it from `bob35306`. The reason at the time remains unconfirmed. | The [tip comparison](https://github.com/nigPeter2503/WD_PA2_24_31/compare/fff6158...ea92e95) shows two old commits replaced by one Screen 2 documentation commit. |
| Two payments on the VNPay sandbox | Minh, by hand, 2026-12-28 | `BACKEND.md`, section 8 (`9898e6c`) |
| Three more payments on the VNPay sandbox, 2026-12-30 | Đạt, by hand: one left open and one that failed. An assistant at Đạt's request: one that succeeded | `BACKEND.md`, section 8; the two log entries "Sandbox run of the new payment flows" |
| New seed, which empties the database | Assistants, on disposable databases. The members' own databases: not confirmed | [Database setup rules](AGENTS.md#stack-and-checks); `BACKEND.md`, "Mailpit acceptance" (fresh seeds, disposable database); log entry "Mailpit verification (28 December)" |
| Reminder e-mails | Assistants, recorded only to Mailpit or the tests' own mail server. Members' own runs: not confirmed | Log entries "Mailpit verification (28 December)" and "D05, D06 and D07" |
| The last merge, the tag `final` and the submission | Planned: Đạt, by hand | Not done when this was written |

The server refuses every payment page outside two sandbox hosts (`server/src/payments.js`). `npm run reminders` has no such check: it uses whatever mail server is set.

**Work we kept for ourselves: the official screenshots and checker results of PA#2.** The first rules file (`e9c3157`) forbade assistants to create them, because "these must be real captures made by a team member". An assistant could have invented a result. The log entry "Sửa Screen 2" of 2026-11-11 leaves them to the members under Rejected. The PA#2 self-assessment says that we captured the nine screenshots and saved the three results (`d42a21c`). The final files are in `8f8fe1b`, which Codex packaged on request. Who made each capture is not recorded.

**Secrets.** Three scans on 2026-12-30, the last one of 301 commits, found no key or password of a real service (`BACKEND.md`, section 8). `server/.env.example` leaves the six private variables blank. The other eight have public defaults.

## 7. What we would change

The first gate we would set up is lint, as a required check from the first push of the prototype. Replaying `npm run lint` at `ff07823` caught a title assignment during render. At `6434757` each page sets its title in an effect and lint passes. A required check would have surfaced this before the next screen was built. Our lint ran by hand until PA#5, and `9d5e549` added it to CI.
