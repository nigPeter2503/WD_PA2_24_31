# Self-assessment: PA#5

Submitted by

- 24120037: Nguyễn Đức Đạt
- 24120095: Ngô Gia Minh
- 24120101: Tô Lãng Nghị

**Total: 89 / 100**

| Criterion | Max | Claimed | Evidence |
|---|---:|---:|---|
| 1. The rules file and how it changed | 15 | 15 | [AGENTS.md](AGENTS.md) has about 580 words with the stack, the commands of [section 3](HARNESS.md#3-how-to-run-them), our conventions and a never list for this product. [Section 4](HARNESS.md#4-rules-file-timeline) lists its 21 changes from PA#2 to PA#5. Five rules come from something that happened: lint before a commit (`348d610`, incident I1), the contract checker (`176f75d`, I2), the four booking statuses (`edbff0f`, I3), tests that depend on timing (`6588d86`, I4) and changed expectations (`bbaae03`, after `454b09d`). **Limit:** 11 of the 21 changes are from 30 December. |
| 2. Gates that run and can fail | 25 | 21 | Two format checks, two lint checks and the server tests each run with one command. All five CI jobs pass on [`main` at `4be7587`](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52739645429), and CI runs the same scripts on every push. A [rehearsal in a fresh copy](HARNESS.md#37-fresh-copy-rehearsal) passed 267 of 267 tests. [Section 2.2](HARNESS.md#22-failures-and-fixes) names a red run or commit and its fix for each gate. The [first CI run](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) had three red jobs. **Limit:** CI began in PA#5, so the runs cover one milestone only. `checks/gates-final.txt` and `checks/ci-runs.png` are made from the tag `final` and added to the archive. |
| 3. Self-review: what the harness caught | 25 | 24 | [Section 5](HARNESS.md#5-self-review) has four incidents from three milestones. Each one names what the assistant produced, the check that caught it, the commit of the fix and the rule that followed. ESLint caught I1 and the contract checker caught I2. **Limit:** both checks were started by hand, because there was no CI yet, and all four rules were added in PA#5. |
| 4. `AI-LOG.md` for the whole project | 20 | 17 | [AI-LOG.md](AI-LOG.md) covers PA#2 to PA#5, with entries of all three members. Later corrections are new entries, for example "Correction: the scope of Đạt's approval". Every line of the log at the end of PA#2 (`eea4778`) and in the PA#3 archive is still there. **Limit:** `6e5a106` reworded nine requests on the evening of the PA#3 hand-in, before the archive was made, and `c305690` changed the `Tool` line of ten PA#4 entries twelve minutes after they were added. |
| 5. Human gates | 10 | 8 | [Section 6](HARNESS.md#6-human-gates) lists the steps that one command does not undo, who ran each one and the record. It names work that we kept for ourselves, the PA#2 screenshots and checker results, with the matching Rejected entry. A scan of 301 commits found no key or password of a real service. **Limit:** an assistant ran seven of the 24 direct pushes to `main` against our first rules file, two pushes are not confirmed, and nobody recorded who made each PA#2 screenshot. |
| 6. Commit history of the harness | 5 | 4 | In PA#5 each change to a gate, a rule or the log is a commit of its own, for example `8dacad9`, `3f366b9`, `348d610` and `edbff0f`. **Limit:** most harness commits of PA#5 are from its last day. Some older log commits also hold code, for example `ff07823`, `10e66d8` and `4856863`. |
| **Total** | **100** | **89** | |

## What we did not manage

- **CI before PA#5.** The workflow started on 30 December (`9d5e549`), and the format checks and the server lint arrived the same day. Before that every check was started by hand.
- **A red CI run for the client lint and the server tests.** Both failures are real commits (`ff07823`, `b455b53`), but we replayed them on our own computers.
- **A pre-commit hook.** Lint before a commit depends on the member. CI reports an error only after the push.
- **A log written alongside the work in PA#4.** Its entries were committed from 23 December, 23:36 on, in five commits.
- **Our own rule for tests, once.** `454b09d` changed a test expectation although the rule itself had not changed. [BACKEND.md](BACKEND.md#the-c5a-expectation-that-changed) gives the reason and shows that the test did not become weaker.
- **Reviews on GitHub from the start.** Pull requests 1 to 6 were merged without an approval on GitHub. The ruleset for `main` has asked for one since 30 December, 13:37.
- **A complete record of who did what.** Two direct pushes are not confirmed, and the reason for the force push of 11 November is not known.
- **The whole payment flow in the sandbox.** The settlement of a payment, a repeated result and a changed signature are covered by our tests only. [BACKEND.md](BACKEND.md#10-not-done) lists the other open points of the product.
