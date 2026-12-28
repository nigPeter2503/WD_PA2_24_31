# Self-assessment — PA#4

Submitted by

- 24120037 — Nguyễn Đức Đạt
- 24120095 — Ngô Gia Minh
- 24120101 — Tô Lãng Nghị

**Provisional total for the current integration revision (3a3ad7d) — 81 / 100**

| Criterion | Max | Claimed | Evidence |
|---|---:|---:|---|
| Contract, served | 15 | 14 | The lecturer's checker passed 232/232 examples on `9dafd39` in default mode, with a fresh seed before each contract file. In a separate strict run, five valid binary image bodies triggered notes treated as failures because the examples omit image bytes. |
| Business rules R1–R9 | 15 | 13 | R7 move and cancellation checks passed, including both legal winners in competing moves. GS-1024 passed both sandbox payments. On `b4b456b`, Mailpit received exactly one due reminder for GS-1022 and no duplicate on the second run. After a fresh seed and cancellation before sending, Mailpit received no message and the reminder disappeared from the customer's list. See `BACKEND.md`. |
| Whole flow on the real API | 10 | 8 | A team member verified GS-1024 through the 540,000 VND deposit, the 1,260,000 VND remainder and photo receipt. On `d844072`, the screens checked with the built client and Express had no page overflow at 360, 768 and 1280 px. A new chat message, a booking move and a private preview survived an Express restart without reseeding. See `BACKEND.md`. |
| Structure, database and seed | 5 | 5 | `server/src/config.js`, `server/db/schema.sql` and `server/src/seed.js`. The Node 22/PostgreSQL 17 baseline recorded identical seed data twice and an HTTP 200 startup probe. |
| Sign-in, JWT and roles | 10 | 9 | `server/src/auth.js`, `server/test/c1-auth.test.js` and the C6a authorization tests. Session expiry handling is in `cee0409`. |
| Security S1–S5 | 15 | 11 | Parameterized data access and authenticated route guards in `server/src/`. C7b HTTP tests cover private uploads. The history scan covered reachable text blobs across seven GitHub branch tips and the preserved C5a checkout. It found no committed secret-bearing environment filename or credible secret match for the configured patterns. One historical PostgreSQL URL in `server/.env.example` used placeholders. See `BACKEND.md`. |
| Tests | 10 | 7 | The corrected integration suite passed 244/244 in 237.1 seconds on Node 22.24.0 and PostgreSQL 17.12. The original C5a replay at `551d7dc` passed 15/16 and reproduced the date-only assertion failure. Full first-committed replay compliance and the exact constrained marking run remain unverified. |
| Brief and rules file | 5 | 2 | `AGENTS.md` records the PA#4 stack, security rules and test-first workflow. `brief.md` still lacks a complete chronological PA#4 prompt record. |
| AI-LOG.md | 10 | 8 | The PA#4 entries record C8b, the C5a failure and payment decisions. The log identifies the SMTP disconnect defect and the tests that exposed the C5a discrepancy. |
| Commit history | 5 | 4 | `b8762ba` precedes `d8c30cd`. Contract `5d259b4` precedes C6a tests `0f077aa` and implementation `7a051c2`. The integration assertion correction `454b09d` and R7/R9 implementation `9dafd39` are separate commits. The original C5a checkpoint is preserved separately. |
| **Total** | **100** | **81** | |

## What we did not manage

- The original C5a test still fails at line 633 when GS-1019 wins with a date-only move. We preserved that test and its failure evidence. The corrected integration expectation passed both the focused tests and the full suite.
- The live sandbox walkthrough covered the two successful installments and photo receipt. Negative gateway scenarios have automated coverage and were outside the manual walkthrough.
- The three-width browser check covered screens and navigation. A replay of every browser write and sandbox payment at each width remains outstanding.
- The history scan checked text against configured patterns. Binary contents, live credential validation and the complete set of marking security probes remain outside the recorded evidence.
- `BACKEND.md` still lacks independent manual request sequences for every rule and security check. `brief.md` and the PA#4 log do not yet contain the complete prompt record.
- This assessment applies to the current integration revision. The existing archive has not been rebuilt or verified against it.

## What we would do differently

Assert the booking date, resource calendars and schedule version directly in date-only competition tests. Complete the prompt record as each work order is finished and rehearse the grading run from the final archive.
