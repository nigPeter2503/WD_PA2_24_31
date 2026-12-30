# GradStudio PA#5 — Team work plan

**Deadline** 30 December 2026, 22:00 ICT. Target submission by 20:00 ICT.

**Planning baseline** `main` after [pull request 2](https://github.com/nigPeter2503/WD_PA2_24_31/pull/2) is merged. Create all three branches from it. It holds the integrated PA4 work and the fixes of 29 December.

**If you started from the earlier baseline** `d844072`, merge `main` into your branch before you continue. The database schema is now version 2, so use a new empty database: `npm run seed` refuses an older one.

PA5 documents how the team checks AI-assisted work, which mistakes those checks caught and what changed afterwards. Every claim should point to a reproducible command, a commit, a CI run or a dated log entry.

## Ownership

| Owner | Branch | Responsibility | `HARNESS.md` sections | Estimated effort |
|---|---|---|---|---:|
| Ngô Gia Minh (24120095) | `pa5/quality-gates` | Design, implement and debug the automated checks | 2 The gates, 3 How to run them | 40% |
| Nguyễn Đức Đạt (24120037) | `pa5/backend-review` | Verify backend behavior and investigate incidents | 5 Self-review, 6 Human gates | 30% |
| Tô Lãng Nghị (24120101) | `pa5/ai-dossier` | Trace rules and AI use through Git and review the dossier | 1 Team, 4 Rules file timeline, 7 What we would change | 30% |

Each member writes and commits their own sections of `HARNESS.md` and their own `AI-LOG.md` entries. Only Nghị edits `AGENTS.md` and `SELF_ASSESSMENT_REPORT.md`. Only Đạt edits `BACKEND.md`. Only Minh edits package files, lint and formatter settings and the workflow.

**Approved by Đạt on 29 December 2026:** adding Prettier to `client/` and `server/`, and ESLint with `@eslint/js` and `globals` to `server/`. Any other package needs a new approval.

## What the rubric scores

Read the row before you start a task. If your work does not serve a row, leave it for after the deadline.

| # | Criterion | Points | What the top band needs | Tasks |
|---|---|---:|---|---|
| 1 | The rules file and how it changed | 15 | `AGENTS.md` reads in two minutes and names the stack, the commands, the conventions and a never list about this product. At least two lines trace to an incident or a log entry | N03, N04, N05 |
| 2 | Gates that run and can fail | 25 | Formatter, linter and tests each run with one command in a fresh copy and pass. CI runs the same commands on every push. Each gate names a run or commit where it was red | M01 to M13, D02 |
| 3 | Self-review | 25 | Three incidents from two milestones, each with the check that caught it, the fix commit, and the rule added or why none was needed. One was caught by an automated gate | D01 to D04, N07 |
| 4 | `AI-LOG.md` for the whole project | 20 | Entries are dated and in order, old entries are unchanged, and Changed and Rejected name things that can be found in commits | N06, N08, everyone |
| 5 | Human gates | 10 | Steps that cannot be undone with one command, who ran each and where that is recorded. One piece of work the team kept for itself. No secret in the history | D07, D08 |
| 6 | Commit history of the harness | 5 | One commit for each change to the rules file, a gate or the log, by the person who did it, with a message that says what and why | Everyone |

Two parts cannot reach the top band, and the self-assessment should say so. CI starts in PA5, so its runs do not cover more than one milestone. The formatter, the server lint and CI arrive in the last two days, and several older log commits also hold other files. Do not rebuild or backdate history to hide either.

## How everyone works

Follow these steps for every task.

1. **Start.** Pull `main`, merge it into your branch, and read the rubric row and the task.
2. **Do one thing.** Keep each change to the rules file, a gate, a `HARNESS.md` section or the log apart from the others.
3. **Check it yourself.** Run the command or open the commit you are about to name. Use `git show <sha>` for every SHA. Copy results, never recall them.
4. **Commit under your own name.** One concern for each commit. The message says what changed and why, not "update".
5. **Log it.** Add an entry to `AI-LOG.md` in its own commit, in the format below.
6. **Pass the review round** below. No pull request opens before it.
7. **Open a small pull request** into `main`. Name the reviewer and what the review changed. Merge it with a merge commit, never with squash or rebase, because those join or rewrite the commits that the rubric counts.
8. **Tick the box** only when the evidence is recorded.

When you use an assistant, give it the task id, the rubric row and the files it may edit. Ask for the SHA or the command behind each claim, and check that yourself before you accept it.

**Stop and ask Đạt**, who approves whether a change is feasible and fits the project, before you install another package, change a test, change the contract, switch off a lint rule, delete a branch or touch a file that another member owns. Formatting and lint fixes may touch test files, but never an assertion.

## Writing standard

These rules hold for `HARNESS.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`, `README.md`, `AGENTS.md`, `BACKEND.md`, commit messages and pull requests.

- **Write everything in English.** Vietnamese stays only where it is the thing itself: product text such as `Đã đặt lịch`, people's names, and prompts quoted word for word in `brief.md`. Old log entries in Vietnamese stay as they are, because the rubric compares them with the earlier hand-ins.
- **Be exact.** Name the file, the command, the SHA with seven characters, and the result with its numbers. Put commands, paths, SHAs and status names in backticks. Write dates as `YYYY-MM-DD`.
- **Say only what you checked.** Write "not run" or "not known" where that is true. Leave no placeholder in a finished section.
- **Keep one fact in one place** and link to it. `HARNESS.md` and `AGENTS.md` use the same command names.
- **Keep it short.** Use short sentences, and a table when rows share the same columns.
- **No secret and no personal data.** No AI attribution in commits or pull requests: the use of assistants is declared in `AI-LOG.md`.

### Format of a log entry

One entry for each task, written right after it, at the end of `AI-LOG.md` under `## PA#5`. One blank line stands between all parts, as in the PA3 and PA4 entries.

```md
### 2026-12-29 — <what was being worked on>

Tool: <tool and model, or none>

Asked for: <the request and its purpose, in one sentence>

Kept: <what was taken as it came>

Changed: <what was rewritten and why, with the check that caught it and the SHA>

Rejected: <what was thrown away, and why>

By hand: <what you did yourself, or none>
```

- `By hand` is in the course template, but only four entries of PA2 have it. Add it to every new entry, and leave the old ones as they are.
- `Changed` and `Rejected` name things that a reader finds in the commits. If nothing went wrong, name the checks that ran. Never invent a problem.
- The date of the entry is the date of its commit. The rubric compares the two.
- Never edit or delete an old entry. A correction is a new entry with its own date.
- `Asked for` states the request in one sentence. A member who keeps the full prompt puts it word for word into `brief.md`, under `## PA#5`, and names it in `Asked for`. The rubric does not ask for `brief.md`.
- `AGENTS.md` still shows the PA4 template without `By hand`. Until N05 updates it, use the format above.

## Review round before every pull request

Every change passes one round **before** the pull request opens. The author checks first, then the reviewer.

| Author | Reviewer |
|---|---|
| Minh | Đạt |
| Đạt | Nghị |
| Nghị | Minh |

1. The author pushes the branch, goes through the list below and sends the reviewer the comparison page: `https://github.com/nigPeter2503/WD_PA2_24_31/compare/main...<branch>`.
2. The reviewer reads the whole diff against the same list and answers with findings, or with "no findings" and what was checked.
3. The author fixes the findings in new commits and never rewrites the old ones. The reviewer looks at the fixes.
4. The author opens the pull request. The reviewer approves it on GitHub, so that the review leaves a record, and then it is merged.

**Exception since 30 December 2026.** Đạt decided for pull requests of the backend review that an independent review of the whole diff, by a reviewer who did not write it, takes the place of the approval by a teammate. The pull request opens first and names the result. `AI-LOG.md` says who reviewed it. Teammates can still comment. The exception ended the same day at 13:37, when the ruleset for `main` became active: every pull request needs one approval on GitHub again.

**Review list**

- [ ] The change serves a task and its rubric row, and nothing else is in it.
- [ ] Every SHA opens and shows what the text says. Every command was run, and its result is the one in the text.
- [ ] The text follows the writing standard, and a log entry follows its format.
- [ ] Each commit has one concern, a message with the reason, and the author who did the work.
- [ ] No old log entry changed: `git diff origin/main...HEAD -- AI-LOG.md` shows added lines only.
- [ ] No gate became weaker: no skipped test, no loosened assertion, no switched-off rule without a reason.
- [ ] No secret, `.env` file or runtime upload is in the diff.
- [ ] CI ran on the branch. If it is red, the pull request says why and which commit will fix it.

When a review finds a mistake of an assistant, tell Đạt: it may be an incident for section 5.

## Minh — CI and test infrastructure

Minh owns the workflow, formatter and lint configuration, package scripts, manifest and lockfile changes, and final gate evidence. Rubric criterion 2.

### Order of work

| Step | Do | Check before you go on |
|---|---|---|
| 1 | M01. Open the Actions tab of the repository and confirm that Actions is on. As the owner of the repository, protect `main`: a pull request with one approval is needed, and no force push. It is not protected today | You can list each existing command with its folder: client lint, client build, server tests |
| 2 | M02, configuration only. Add Prettier and a `format:check` script to both folders. Match `AGENTS.md`: 2 spaces, single quotes, also in JSX, and semicolons. Set `endOfLine` to `auto`, because Windows checkouts have CRLF line ends and would fail otherwise. Leave out `docs/`, `mock/`, `dist/` and lockfiles | `npm run format:check` reports files and exits with an error. About 129 of 154 files at a line width of 120 |
| 3 | M04, configuration only. Add ESLint and a `lint` script to `server/` | `npm run lint` in `server/` reports errors. A first trial with the recommended rules found 28 |
| 4 | M05 to M08. Add the workflow with one job for each gate, on every push, with the same commands as on your machine | The first run is **red** for the formatter and the server lint. Write down its link and commit |
| 5 | Fix the findings. Put the formatting in commits that contain nothing else, and the lint fixes in others | The tests and the build still pass. Running the formatter on the commit before gives exactly the formatting commit, so nothing else is in it |
| 6 | Push until every job is green. Then make the jobs required for `main` | Write down the link and the commit of the first **green** run |
| 7 | M11 to M13. Write sections 2 and 3 | A member who did not write them can follow section 3 in a fresh copy |

A gate must be able to fail. Never use `continue-on-error`, `|| true`, a switched-off rule or an `eslint-disable` comment to get to green. If one is truly needed, give the reason in the commit message and in section 2.

The rubric asks for a red run or commit for every gate in section 2. The client build has none so far. List it as a step of the client job, not as a gate, unless it goes red on its own.

### P0 — Make checks reproducible

- [ ] M01 Inventory existing scripts and dependencies. Record the working directory and command for each check.
- [ ] M02 Set up a read-only formatter check for client and server. Keep formatting fixes separate from configuration changes.
- [ ] M03 Verify the React lint configuration and resolve actionable findings.
- [ ] M04 Configure linting for the Node.js server and tests. Document any justified exceptions.
- [ ] M05 Run the same local commands in GitHub Actions on every push. Turn the workflow on before the findings are fixed, so that the first red run is a real one.
- [ ] M06 Provision PostgreSQL 17 in CI with a disposable database and a readiness check.
- [ ] M07 Run the backend suite with Node 22 after a clean install. Confirm a failing test fails the job.
- [ ] M08 Build the Vite client in CI and verify the expected production output exists.

### P1 — Verify failure handling

- [ ] M09 Use isolated test configuration and keep credentials out of logs and artifacts.
- [ ] M10 If time permits, cache npm downloads by lockfile and compare run times.
- [ ] M11 Verify formatter, lint and test commands return a nonzero exit code on invalid input. Keep controlled local experiments distinct from historical incidents.
- [ ] M12 Record genuine failed runs, their causes, fix commits and passing reruns. Two earlier red points exist: `ff07823` for the client lint and `b455b53` for the server tests. Flag missing historical evidence explicitly.
- [ ] M13 Rehearse setup and all commands in a clean copy without relying on local state. Update the table of checks in `README.md` to match.

**Done when** section 2 has one row for each gate with purpose, tool, command, trigger, the commit that added it and a red run or commit. Section 3 has the setup, the variables to set, one command for each gate and folder, and the Actions link.

## Đạt — Backend verification and incident review

Đạt owns backend verification and `BACKEND.md`. Use the existing PA4 scripts and a separate disposable database so work can start before CI is ready. Rubric criteria 3 and 5.

### Order of work

| Step | Do | Check before you go on |
|---|---|---|
| 1 | D02. Give Minh the reason for the changed assertion in `454b09d` for section 2 | The text says what changed, why the old expectation was wrong, that the rule itself did not change, and that the result of the first version depends on which booking wins the race: 15 of 16 or 16 of 16. Without it the rubric can count the test as weakened |
| 2 | D03 and D04. Write each incident with the form below, starting from the two candidates | Run the check at the commit before the fix and see it fail, then at the fix and see it pass |
| 3 | Ask Nghị for the rule each incident led to, or write why none was needed | The rule has a row in section 4 with the same SHA |
| 4 | D05 to D07 on the current `main` | Each result names the revision and the environment |
| 5 | D08. List the steps that cannot be undone with one command | Each row says who ran it and where that is recorded. The work the team kept for itself has a true `Tool: none` or Rejected entry |
| 6 | D09. Commit section 5, then section 6 | Every SHA opens and shows what the text says |

**Form for an incident:** what the assistant produced · which check caught it · the command that shows it · the commit of the fix · the rule added, or why none was needed.

**Candidates from PA4 and from the fixes of 29 December:**

| Incident | Caught by | Commits |
|---|---|---|
| The contract example used a shoot type that is not in the catalogue | The lecturer's contract checker | wrong in `a7ceb64`, fixed in `1f8c477` |
| Moving a booking kept its shoot as done, so the remainder could be paid before the new shoot | The review of 28 December, then a failing test in `85c4940` | fixed in `a379340` |

**Steps to consider for section 6:** pushing or merging to `main`, resetting or migrating the database, sending a reminder to a real e-mail address, a payment outside the gateway's sandbox, and tagging and submitting. The protection of `main` is a setting that backs the first one.

**Work the team kept for itself:** `AI-LOG.md` has one entry with `Tool: None`, the setup of the React project on 2026-11-10. Use it only if the team chose on purpose not to delegate it, and say why. Otherwise log another true example.

### P0 — Trace failures to fixes

- [x] D01 Compare original RED tests with implementation commits and subsequent GREEN runs.
- [x] D02 Review the C5a date-only move assertion. Distinguish the original replay from the corrected integration suite, and write the reason for the change for `HARNESS.md`.
- [x] D03 Identify at least two incidents from PA4 or from the fixes of 29 December, with evidence of an assistant mistake. Include an automated detection if available. An expected RED test alone does not establish an AI mistake.
- [x] D04 Match each incident to the faulty output, detecting check, fix SHA and resulting rule or reason no rule was needed.

### P1 — Verify remaining risks

- [x] D05 Check Mailpit for one due reminder, no duplicate on rerun and none after cancellation.
- [x] D06 Verify data persists across a server restart without reseeding.
- [x] D07 Review secret exposure across Git history. Report findings without copying secret values.
- [ ] D08 Document who controlled irreversible operations and where each decision is recorded. Include one deliberately non-delegated task with a matching AI log entry.
- [x] D09 Write and commit sections 5–6 of `HARNESS.md` and check the incident references against Git.
- [x] D10 List remaining verification gaps, including any untested browser flows or viewport widths.

**Done when** section 5 has at least three incidents together with the one from N07, and section 6 names a person and a record for every step. Identify the exact revision and environment for each reported test result.

## Nghị — Rules, AI history and dossier

Nghị owns `AGENTS.md` and `SELF_ASSESSMENT_REPORT.md`, and reviews the whole of `HARNESS.md` and `AI-LOG.md` before the submission. Rubric criteria 1 and 4.

### Order of work

| Step | Do | Check before you go on |
|---|---|---|
| 1 | N02. Push `HARNESS.md` with the seven headings and no text, then the `## PA#5` heading in `AI-LOG.md`, in two commits | Minh and Đạt can fill their sections without waiting |
| 2 | N03 and N04. List the changes with `git log --follow --date=short -- AGENTS.md` and open each one | One row for each change: date, commit, the line added, changed or removed, and the reason. There were 10 before PA5 |
| 3 | N07. Confirm the PA2 candidate below | The lint fails at the first commit and passes after the fix |
| 4 | N05. Shorten `AGENTS.md` in a few commits, one topic each | A stranger reads it in two minutes, and at least two lines name an incident or a log entry |
| 5 | N06 and N08. Read the log from PA2 to PA5 | Dates are in order, no old entry has changed, and three entries picked at random match their commits |
| 6 | N09 to N11. Fill the assessment, then review the dossier | Every claimed mark has an evidence line. The total is the number in the file name |

**Candidate from PA2:** the assistant set `document.title` directly while a component rendered, in `src/App.jsx` at `ff07823`. ESLint reported "This value cannot be modified". Fixed in `6434757`, which moves the titles into effects.

**Rules that can trace to an incident.** Section 5 of `HARNESS.md` proposes four, one for each incident: run lint before every commit (I1), run the contract checker after a change in `docs/api/` as soon as the code answers and read its notes (I2), name all four statuses in a rule that depends on the booking status (I3), and run a test that depends on timing at least five times (I4). Add each one in its own commit, add its row in section 4, and tell Đạt the commit for section 5. A rule that is not added needs a reason there. A fifth comes from `454b09d`, which Minh proposed: "Never change an assertion to make a test pass. If the test is wrong, say why in the commit and in `HARNESS.md`."

**The short `AGENTS.md`** has about 500 words, down from almost 4,000. Keep the stack, the commands as in section 3, the conventions and the never list. Update the log template to the format above, and add the rules for English and for the review round. Remove the PA4 deadline, work orders and finished C5a instructions: Git keeps them. The never list is about this product, for example never commit `.env`, never edit or skip a test to make it pass, and never call the payment gateway outside its sandbox.

**Claim marks honestly.** The goal is the full 100, but the claim is what the evidence supports. A total within 10 points of the real mark costs nothing. A total that is 11 or more too high loses points, and so does one that is 21 or more too low. A row without evidence counts as not done.

### P0 — Build the evidence index

- [ ] N01 Map the six rubric criteria to evidence and record missing items.
- [ ] N02 Create `HARNESS.md` with its seven headings first. Then draft team contributions and the retrospective.
- [ ] N03 Trace the rules file from PA2 through PA5 using Git history.
- [ ] N04 Record each change's date, SHA, affected rule and reason. Connect at least two rules to incidents or AI log entries.
- [ ] N05 Shorten the rules to about 500 words and bring them up to date. Verify command names against Minh's scripts before publishing.
- [ ] N06 Audit PA2–PA4 log coverage by member and milestone. Preserve prior entries and append dated corrections only where supported.

### P1 — Complete the record

- [ ] N07 Find at least one documented PA2 or PA3 incident independently of the PA4 review. Start from the candidate above.
- [ ] N08 Check each member's PA5 entries and verify concrete Changed and Rejected statements against commits.
- [ ] N09 Prepare six assessment rows covering rules (15), gates (25), self-review (25), AI log (20), human gates (10) and history (5). Include evidence, claimed marks and remaining gaps.
- [ ] N10 Open every referenced commit and check that the evidence supports the claim. Record any missing cross-milestone CI history honestly.
- [ ] N11 Review the seven sections and confirm at least three supported incidents across two milestones, including one caught automatically.

**Done when** the timeline matches the history of `AGENTS.md`, the seven sections agree with each other, and the assessment total is signed off by all three members.

## P2 — Integration and submission

Use separate working copies. Do not reformat files outside Minh's formatting commits. When two members add to `AI-LOG.md` at the same time, keep both entries in date order.

| Target (ICT) | Owner | Completion check |
|---|---|---|
| 29 Dec, 12:00 | Everyone | Branches exist and start from the new `main`. The seven headings of `HARNESS.md` are on `main`. |
| 29 Dec, 16:00 | Minh and Đạt | The first red CI run is recorded. The incident records are written. |
| 29 Dec, 22:00 | Everyone | CI is green on `main`. The short `AGENTS.md` and sections 5 and 6 are merged. |
| 30 Dec, 12:00 | Everyone | All seven sections are on `main`, and the assessment total is agreed. |
| 30 Dec, 14:00 | Everyone | Each member has read the whole dossier and can explain the sections of the other two. PA6 questions start from it. |
| 30 Dec, 15:00 | Đạt | CI is green on the submission commit itself. Then tag it `final` and push the tag. |
| 30 Dec, 17:00 | Minh | In a fresh copy at `final`, follow section 3 and save all gate output in `checks/gates-final.txt`. Save the Actions page, with a red and a green run, in `checks/ci-runs.png`. Rebuild `client/dist/`. |
| 30 Dec, 20:00 | Đạt | Submit the archive from the student account `@student.hcmus.edu.vn`. |

If time runs out, drop M10 and D10 first, then D06. Never drop the formatter check, CI, the three incidents or the self-assessment.

### Before you submit

- [ ] The archive is the project folder itself, from the fresh copy at `final`, with the hidden `.git` folder.
- [ ] It contains `client/dist/`, `checks/gates-final.txt` and `checks/ci-runs.png`. The last two are made after the tag, so they are in the archive and not in the tagged commit.
- [ ] It contains `HARNESS.md`, `AGENTS.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`, `.github/workflows/`, the formatter and lint settings and `server/.env.example`.
- [ ] It contains no `node_modules/`, `.env`, `marking.env` or `server/uploads/`.
- [ ] Its name is `24120037-24120095-24120101_<total>.zip`, with the total from the signed-off assessment.
- [ ] You downloaded it again from Classroom and opened it.

A late submission loses 20% within two hours and 50% within a day. After that it is not accepted. You may submit again before the deadline, and the last version counts.
