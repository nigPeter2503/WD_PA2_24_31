# GradStudio PA#5 — Harness and AI dossier

## 1. Team

| Member | PA#5 work evidenced so far | Evidence |
|---|---|---|
| Ngô Gia Minh (24120095) | Set up formatting, server lint and the Actions workflow. | `8dacad9`, `3f366b9`, `9d5e549` on `pa5/quality-gates` |
| Nguyễn Đức Đạt (24120037) | Reviewed the C5a assertion and documented the test history. | `f335d64` on `pa5/backend-review` and the PR #3 review log |
| Tô Lãng Nghị (24120101) | Prepared the shared outline and traced ten changes to the rules file. | `4032a23`, `442041e` and the N03/N04 log |

## 2. The gates

## 3. How to run them

## 4. Rules file timeline

Checked on 2026-12-29 for N03 and N04, against the PA#5 branch's starting point `2c16448`. The history contains 10 changes to `AGENTS.md`: five in PA#2, three in PA#3 and two in PA#4. There is no PA#5 rules-file change at this checkpoint; N05 is still pending.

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

The entry titles above refer to [AI-LOG.md](AI-LOG.md). Three rule-to-evidence links are especially relevant:

- **One source for spacing values:** `4d592d2` removes the duplicated scale after the foundation task exposed a conflict with the design document. The foundation entry's `Changed` and `Rejected` fields record the conflict and the team's correction.
- **A log format that names the full prompt:** `5d3dcb3` follows the PA#3 review's finding about `6e5a106`. Both patches were inspected. The timeline preserves the fact that earlier log entries were rewritten; changing the rule afterwards is not evidence that those entries were untouched. The rewording was committed on 2026-12-02 at 18:43, before the PA#3 archive was made at 20:14. The archive holds all nine reworded lines, and every line of its log is still in the current one.
- **Preserve a failing original replay:** `88fca96` names C5a-F1 and forbids changing the test, seed, contract or stored data just to satisfy it. The rule came too late for the integrated test: `454b09d` had changed the expectation the day before, against the rule of `7f3981f` that a test changes only when the rule itself changed. The 2026-12-23 reproduction entry reports 15 of 16 tests passing; those historical results were not rerun for N03/N04. The later "Date-only assertion correction" entry distinguishes that replay from the integrated suite using `454b09d`, whose patch narrows the expected changed tables to bookings and jobs.

The PA#5 rows above describe the private handoff prepared after the original ten changes.

## 5. Self-review

Four incidents from three milestones: PA#2, PA#4 and the final build. An automated check caught I1 and I2. Both checks were started by hand, because the repository had no CI yet. The milestone follows the date of the wrong commit: PA#4 closed on 2026-12-23. The log keeps the entries behind I2 and I4 under `## PA#4`, because that work completed PA#4. For each incident an entry in [AI-LOG.md](AI-LOG.md) names the assistant.

### I1. Page title written during render (PA#2)

- **Produced:** Codex built the placeholder routes in `ff07823`. `ScreenPlaceholder` in `src/App.jsx` assigned `document.title` while it rendered.
- **Caught by:** ESLint, with `npm run lint`: 1 error at line 21, "This value cannot be modified". The build had passed. We ran lint again in PA#5: it fails at `ff07823` and passes at `6434757`.
- **Fix:** `6434757` sets the titles in `useEffect`, in the files of `src/pages/`.
- **Rule:** proposed, not in `AGENTS.md` yet: "Run `npm run lint` before every commit and fix every error without `eslint-disable`."

### I2. A shoot type that does not exist (final build)

- **Produced:** Claude Code wrote three contract examples in `a7ceb64` with the shoot type `Chân dung cá nhân`. The catalogue has no such type.
- **Caught by:** the lecturer's contract checker, once the endpoint existed (`a8295ec`). We ran it again in PA#5: 245 of 246 at `e144c19`, the commit before the fix, with 400 instead of 409.
- **Fix:** `1f8c477`, 246 of 246. The same edit also replaced a correct value at line 97 of `docs/api/03-conversations.md`. The checker prints that as a note and not as a failure, so it stayed until PA#5. `8cf312e` puts it back.
- **Rule:** proposed, not in `AGENTS.md` yet: "After a change in `docs/api/`, run the contract checker on a fresh seed as soon as the code answers, and read its notes as well as its failures."

### I3. A reminder for a finished booking (PA#4)

- **Produced:** Codex wrote the reminder queries in `d8c30cd`. They left out only `Đã hủy`, so a customer who already had the photos could still get a reminder. The contract had not named this case.
- **Caught by:** a review of the running application on 2026-12-28, then the tests in `b455b53`: 0 of 2.
- **Fix:** the contract in `6c683b7` and the code in `d9fe8e3`: 2 of 2.
- **Rule:** proposed, not in `AGENTS.md` yet: "A rule or query that depends on the booking status names all four statuses."

### I4. Two check results reported wrongly (final build)

- **Produced:** Claude Code wrote in `BACKEND.md` (`06c2547`) that the first C5a test "passes 15 of 16" and that the contract checker gives "no value notes".
- **Caught by:** repeated runs in PA#5. The C5a test gave 15 of 16 nine times and 16 of 16 six times, because the winner of a race decides. The checker printed six notes. The assistant's script had looked for `NOTE`, and the tool prints `note`.
- **Fix:** `f335d64` for the first sentence and `4a93cc7` for the second. `36c83f8` corrects a commit id in it.
- **Rule:** proposed, not in `AGENTS.md` yet: "Run a test that depends on timing at least five times and report every result."

## 6. Human gates

One command does not undo these steps, so a person must decide on each of them. The barrier is a rule: [AGENTS.md](AGENTS.md), section 12, asks for a separate permission for every Git write and for reaching a database or a network service. No GitHub setting enforced it when we checked on 2026-12-30: the ruleset for `main` was switched off.

| Step | Who ran it | Record |
|---|---|---|
| Merge of pull request 1 into `main` | Minh, by hand, 2026-12-28 | `fb8d0ab` |
| Merges of pull requests 2 to 5 | An assistant with Đạt's account, each time on Đạt's order, 2026-12-29 and 2026-12-30 | `2c16448`, `9b75e9e`, `8d89cfb`, `6d8a13b`; log entry "Independent review of pull request 6 and the record of the merges" |
| 24 direct pushes to `main`, 2026-11-11 to 2026-12-23 | The accounts `dat532006` (17), `bob35306` (5) and `nigPeter2503` (2). Not confirmed whether by hand | GitHub activity of `main` |
| Force push that replaced two commits on `main` | The account `bob35306`, 2026-11-11. Not confirmed whether by hand | GitHub activity of `main`: `fff6158` to `ea92e95`. The old commit opens on GitHub only |
| Two payments on the VNPay sandbox | Minh, by hand, 2026-12-28 | `BACKEND.md`, section 8 (`9898e6c`) |
| New seed, which empties the database | Assistants, on disposable databases. The members' own databases: not confirmed | Never list in `AGENTS.md`; `BACKEND.md`, "Mailpit acceptance" (fresh seeds, disposable database); log entry "Mailpit verification (28 December)" |
| Reminder e-mails | Assistants, recorded only to Mailpit or the tests' own mail server. Members' own runs: not confirmed | Log entries "Mailpit verification (28 December)" and "D05, D06 and D07" |
| Tag `final` and the submission | Planned: Đạt, by hand, after the last merge | Not done when this was written |

The server refuses every payment page outside two sandbox hosts (`server/src/payments.js`). `npm run reminders` has no such check: it uses whatever mail server is set.

**Work we kept for ourselves: the official screenshots and checker results of PA#2.** The first rules file (`e9c3157`) forbade assistants to create them, because "these must be real captures made by a team member". An assistant could have invented a result. The log entry "Sửa Screen 2" of 2026-11-11 leaves them to the members under Rejected. The PA#2 self-assessment says that we captured the nine screenshots and saved the three results (`d42a21c`). The final files are in `8f8fe1b`, which Codex packaged on request. Who made each capture is not recorded.

**Secrets.** A scan of 208 commits on 2026-12-30 found no key or password of a real service (`BACKEND.md`, section 8). `server/.env.example` leaves the six private variables blank. The other eight have public defaults.

## 7. What we would change

We would run lint on the first prototype push. Replaying `npm run lint` at `ff07823` caught a title assignment during render. At `6434757` each page sets its title in an effect and lint passes. A required check would have surfaced this before the next screen was built.

For concurrent booking moves, we would exercise each winner separately before accepting a green suite. The C5a-F1 log records a passing suite that missed the failing GS-1019 path. We would retain the first test, record both outcomes and review any change to the expected tables separately from the implementation.

We would also check the log format at each review. The PA#3 review found nine earlier requests rewritten in `6e5a106`. An agreed template and dated corrections would preserve the original wording and the reason for each correction.
