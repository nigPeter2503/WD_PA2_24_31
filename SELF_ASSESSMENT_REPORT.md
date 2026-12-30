# GradStudio PA#5 · Provisional self-assessment

Nghị's proposed estimate, updated on 2026-12-30 after PR #7 merged in `81b4529` and Đạt reviewed PR #8. Minh and Đạt still need to agree on the marks. Check the submission revision before naming the archive.

| Criterion | Estimate | Evidence and remaining work |
|---|---:|---|
| Rules | 14/15 | [Timeline](HARNESS.md#4-rules-file-timeline) records the rewrite and review changes. The commands match [section 3](HARNESS.md#3-how-to-run-them). The four incident rules and the assertion rule cite their evidence in [section 5](HARNESS.md#5-self-review). Final peer review is pending. |
| Gates | 21/25 | All five jobs passed on [main at `81b4529`](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52734023480) and the [first PR #8 follow-up at `6a7425e`](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52734652736). [The fresh-copy rehearsal](HARNESS.md#37-fresh-copy-rehearsal) at `0650f45` passed 267/267 HTTP tests and the other gates. [Failure evidence](HARNESS.md#22-failures-and-fixes) covers all five gates. CI began in PA#5, historical client lint and HTTP failures were replayed locally, and the final-tag run remains pending. |
| Self-review | 21/25 | [Section 5](HARNESS.md#5-self-review) records four incidents, how each was caught, its fix and the resulting rule. Automated checks caught I1 and I2. [Section 2](HARNESS.md#22-failures-and-fixes) records the C5a race outcomes and the correction in `454b09d`. Final peer validation of the new rules is pending. |
| AI log | 16/20 | Archive prefix checks and three sampled PA#4 changes are recorded in the log. Integration commit `c47b53a` preserved the full merged log and appended the seven dossier entries. Earlier rewrites in `6e5a106` and incomplete attribution still affect this criterion. |
| Human gates | 7/10 | [Section 6](HARNESS.md#6-human-gates) records who decided or ran the known Git operations, Minh's manual sandbox payments, the PA#2 evidence kept for team members and a 208-commit secret scan. Nghị confirmed the operator for his account's five ordinary pushes and its force push. The force-push reason, some other operators, the submission decision and the final history scan remain unconfirmed. |
| History | 4/5 | Separate rules, gate and log commits preserve the PA#5 evidence. Several older commits mixed changes, and continuous integration began in PA#5. |
| Total | 83/100 | Proposed total for team review. Confirm the final run and obtain agreement from all three members before using it. |
