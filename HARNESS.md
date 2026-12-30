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

## 6. Human gates

## 7. What we would change

We would run lint on the first prototype push. Replaying `npm run lint` at `ff07823` caught a title assignment during render. At `6434757` each page sets its title in an effect and lint passes. A required check would have surfaced this before the next screen was built.

For concurrent booking moves, we would exercise each winner separately before accepting a green suite. The C5a-F1 log records a passing suite that missed the failing GS-1019 path. We would retain the first test, record both outcomes and review any change to the expected tables separately from the implementation.

We would also check the log format at each review. The PA#3 review found nine earlier requests rewritten in `6e5a106`. An agreed template and dated corrections would preserve the original wording and the reason for each correction.
