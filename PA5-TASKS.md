# GradStudio PA#5 — Team work plan

**Deadline** 30 December 2026, 22:00 ICT. Target submission by 20:00 ICT.

**Planning baseline** [resume/integration at d844072](https://github.com/nigPeter2503/WD_PA2_24_31/commit/d84407282477f95fec4b812eeb5b7d11b610143a). Use this shared PA4 baseline for all three workstreams. The older main branch lacks the integrated PA4 work.

PA5 documents how the team checks AI-assisted work, which mistakes those checks caught and what changed afterwards. Every claim should point to a reproducible command, a commit, a CI run or a dated log entry.

## Ownership

| Owner | Proposed branch | Responsibility | Estimated effort |
|---|---|---|---:|
| Ngô Gia Minh (24120095) | `pa5/quality-gates` | Design, implement and debug the automated checks | 40% |
| Nguyễn Đức Đạt (24120037) | `pa5/backend-review` | Verify backend behavior and investigate incidents | 30% |
| Tô Lãng Nghị (24120101) | `pa5/ai-dossier` | Trace rules and AI use through Git and assemble the dossier | 30% |

These are proposed assignments. Check a box only after recording the evidence. P0 work starts in parallel. P1 fills evidence gaps. P2 covers integration and submission.

## Minh — CI and test infrastructure

Minh owns the workflow, formatter and lint configuration, package scripts, manifest and lockfile changes, and final gate evidence.

### P0 — Make checks reproducible

- [ ] M01 Inventory existing scripts and dependencies. Record the working directory and command for each check.
- [ ] M02 Set up a read-only formatter check for client and server. Keep formatting fixes separate from configuration changes.
- [ ] M03 Verify the React lint configuration and resolve actionable findings.
- [ ] M04 Configure linting for the Node.js server and tests. Document any justified exceptions.
- [ ] M05 Run the same local commands in GitHub Actions on every push. Use separate client and server jobs so failures are easy to locate.
- [ ] M06 Provision PostgreSQL 17 in CI with a disposable database and a readiness check.
- [ ] M07 Run the backend suite with Node 22 after a clean install. Confirm a failing test fails the job.
- [ ] M08 Build the Vite client in CI and verify the expected production output exists.

### P1 — Verify failure handling

- [ ] M09 Use isolated test configuration and keep credentials out of logs and artifacts.
- [ ] M10 If time permits, cache npm downloads by lockfile and compare run times.
- [ ] M11 Verify formatter, lint and test commands return a nonzero exit code on invalid input. Keep controlled local experiments distinct from historical incidents.
- [ ] M12 Record genuine failed runs, their causes, fix commits and passing reruns. Flag missing historical evidence explicitly.
- [ ] M13 Rehearse setup and all commands in a clean copy without relying on local state.

**Handoff** Supply sections 2–3 of `HARNESS.md` to Nghị. For each gate include purpose, tool, command, trigger, introducing SHA and failure evidence. Include setup, required variable names and the Actions link.

## Đạt — Backend verification and incident review

Đạt owns backend verification and `BACKEND.md`. Use the existing PA4 scripts and a separate disposable database so work can start before CI is ready.

### P0 — Trace failures to fixes

- [ ] D01 Compare original RED tests with implementation commits and subsequent GREEN runs.
- [ ] D02 Review the C5a date-only move assertion. Distinguish the original replay from the corrected integration suite.
- [ ] D03 Identify at least two PA4 incidents with evidence of an assistant mistake. Include an automated detection if available. An expected RED test alone does not establish an AI mistake.
- [ ] D04 Match each incident to the faulty output, detecting check, fix SHA and resulting rule or reason no rule was needed.

### P1 — Verify remaining risks

- [ ] D05 Check Mailpit for one due reminder, no duplicate on rerun and none after cancellation.
- [ ] D06 Verify data persists across a server restart without reseeding.
- [ ] D07 Review secret exposure across Git history. Report findings without copying secret values.
- [ ] D08 Document who controlled irreversible operations and where each decision is recorded. Include one deliberately non-delegated task with a matching AI log entry.
- [ ] D09 Draft sections 5–6 of `HARNESS.md` and check the incident references against Git.
- [ ] D10 List remaining verification gaps, including any untested browser flows or viewport widths.

**Handoff** Give Nghị the incident records and human decisions. Identify the exact revision and environment for each reported test result.

## Nghị — Rules, AI history and dossier

Nghị owns edits to `AGENTS.md`, `HARNESS.md`, `AI-LOG.md` and `SELF_ASSESSMENT_REPORT.md`. Each member supplies and confirms their own dated entries.

### P0 — Build the evidence index

- [ ] N01 Map the six rubric criteria to evidence and record missing items.
- [ ] N02 Create all seven sections of `HARNESS.md`. Draft team contributions and the retrospective.
- [ ] N03 Trace the rules file from PA2 through PA5 using Git history.
- [ ] N04 Record each change's date, SHA, affected rule and reason. Connect at least two rules to incidents or AI log entries.
- [ ] N05 Draft concise current rules. Verify command names against Minh's final handoff before publishing.
- [ ] N06 Audit PA2–PA4 log coverage by member and milestone. Preserve prior entries and append dated corrections only where supported.

### P1 — Complete the record

- [ ] N07 Find at least one documented PA2 or PA3 incident independently of the PA4 review.
- [ ] N08 Collect each member's PA5 entries and verify concrete Changed and Rejected statements against commits.
- [ ] N09 Prepare six assessment rows covering rules (15), gates (25), self-review (25), AI log (20), human gates (10) and history (5). Include evidence, claimed marks and remaining gaps.
- [ ] N10 Open every referenced commit and check that the evidence supports the claim. Record any missing cross-milestone CI history honestly.
- [ ] N11 Assemble the seven sections and confirm at least three supported incidents across two milestones, including one caught automatically.

## P2 — Integration and submission

Use separate working copies. Only the designated owner edits each shared file. Avoid broad formatting changes while another member is editing the same source. Keep each rules, gate and log change in a separate commit under its actual author's identity.

| Target (ICT) | Owner | Completion check |
|---|---|---|
| 28 Dec | Everyone | Start P0 independently from the shared baseline. |
| 29 Dec, afternoon | Minh and Đạt | Send gate commands and incident evidence to Nghị. Flag gaps while verification continues. |
| 29 Dec, evening | Nghị | Assemble the draft dossier and circulate references for review. |
| 30 Dec, morning | Everyone | Rehearse the integrated build, check citations and agree on the assessment total. |
| 30 Dec, afternoon | Project owner | Select the submission commit and tag it `final` after review. |
| 30 Dec, afternoon | Minh | Check out `final` in a fresh copy, follow the documented setup and capture all gate output in `checks/gates-final.txt`. Save the actual Actions history in `checks/ci-runs.png`. |
| 30 Dec, before 20:00 | Designated submitter | Verify the archive includes the tagged source, build, evidence, dossier, assessment and hidden Git history. Exclude dependencies, local credentials and runtime uploads. |

Use `24120037-24120095-24120101_<total>.zip` with the total from the signed-off assessment. Zip the project folder itself. Confirm the evidence files generated after tagging are included in the archive.
