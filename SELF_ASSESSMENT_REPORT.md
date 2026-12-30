# GradStudio PA#5 · Provisional self-assessment

Working estimate updated on 2026-12-30 after the quality gates merged in `81b4529`. The team will reassess the marked evidence on the submission revision and agree on the total before naming the archive.

| Criterion | Estimate | Evidence and remaining work |
|---|---:|---|
| Rules | 13/15 | [Timeline](HARNESS.md#4-rules-file-timeline) records the rewrite and the follow-up in `176f75d`. The commands match [section 3](HARNESS.md#3-how-to-run-them) and the integrated npm scripts. I1, I3 and I4 rule proposals remain open in section 5. |
| Gates | 14/25 | [All five CI jobs passed](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52734023480) on `81b4529`. [The fresh-copy rehearsal](HARNESS.md#37-fresh-copy-rehearsal) at `0650f45` passed 267/267 HTTP tests and all other gates. [Failure and recovery evidence](HARNESS.md#22-failures-and-fixes) covers all five gates. CI began in PA#5. The historical client lint and HTTP failures come from local replays, and the final-tag run remains pending. |
| Self-review | 10/25 | [Section 5](HARNESS.md#5-self-review) records four incidents. Automated checks caught the PA#2 render error (`6434757`) and the invalid contract examples (`1f8c477`, `8cf312e`). [Section 2](HARNESS.md#22-failures-and-fixes) records the separate C5a race outcomes and the correction in `454b09d`. The team still needs to decide which of the remaining proposed rules to adopt and record its decisions. |
| AI log | 16/20 | Archive prefix checks and three sampled PA#4 changes are recorded in the log. Integration commit `c47b53a` preserved the full merged log and appended the seven dossier entries. Earlier rewrites in `6e5a106` and incomplete attribution still affect this criterion. |
| Human gates | 3/10 | [Section 6](HARNESS.md#6-human-gates) records the PR merges, Minh's manual sandbox payments, the PA#2 evidence kept for team members and a 208-commit secret scan. The submission decision and scan of the final history remain pending. Attribution for some manual steps remains unconfirmed. |
| History | 4/5 | Separate rules, gate and log commits preserve the PA#5 evidence. Several older commits mixed changes, and continuous integration began in PA#5. |
| Total | 60/100 | Provisional estimate only. All three members still need to agree. |
