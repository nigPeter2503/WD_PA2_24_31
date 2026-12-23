# Self-assessment — PA#4

Submitted by

- 24120037 — Nguyễn Đức Đạt
- 24120095 — Ngô Gia Minh
- 24120101 — Tô Lãng Nghị

**Total claimed: 68 / 100**

The supplied repository includes C6b-G, C6c-G and F1b. Git history is now present and the client production build succeeded. This is a provisional assessment.

The rubric was reviewed previously. Backend runtime results are attributed to AI-LOG.md and were not rerun in this session.

| Criterion | Max | Claimed | Evidence |
|---|---:|---:|---|
| Contract, served | 15 | 12 | `docs/api/README.md`, `server/src/app.js`, `server/src/payments.js` and `server/src/payment-confirmation.js` now include payment start/read/confirmation and remainder processing. The booking-change `PATCH /api/bookings/:id` route remains absent. Most routes are represented, but no complete independent fresh-seed contract run was supplied. |
| Business rules R1–R9 | 15 | 11 | The C3/C4, C7c, C8b and C6a/b/c HTTP suites support R1–R6 and R9. `payment-confirmation.js` applies an eligible deposit with jobs and a reminder transactionally; `payments.js` checks remainder prerequisites. R7 is not integrated and R8 has no verified live sandbox deposit or remainder. Local SMTP evidence does not establish final Mailpit acceptance. |
| Whole flow on the real API | 10 | 0 | `client/src/pages/PaymentReturnPage.jsx` and `FRONTEND.md` describe the F1b return flow. The F1b log reports 14 headless checks with a synthetic API, not G1–G11 on the real server. This supplied folder has no `client/dist/`; the earlier statement that a production build was included is not true of this copy. |
| Structure, database and seed | 5 | 5 | `server/src/` is modular, `server/src/config.js` centralizes environment configuration, and `server/db/schema.sql` and `server/src/seed.js` provide the schema and guarded repeatable seed. Full credit is a source-based estimate subject to reproducing empty-database and repeat-seed behavior on the final schema. |
| Sign-in, JWT and roles | 10 | 9 | `server/src/auth.js` uses salted scrypt, an explicitly allowed JWT algorithm, an eight-hour expiry, and the same wrong-password/unknown-account response. `server/test/c1-auth.test.js` and payment authorization tests cover the controls; `app.js` mounts authentication and role guards. `BACKEND.md` still lacks the required token-storage rationale. |
| Security S1–S5 | 15 | 11 | Parameterized data access, authenticated ownership checks and the C7b upload/private-file tests are present. See `server/src/auth.js`, `server/src/photos.js`, `server/src/photo-upload.js` and `server/test/c7b-photos.test.js`. Credit remains partial: the complete marking probes and every-branch/every-commit secret scan cannot be verified from this history-free copy. |
| Tests | 10 | 7 | The C6b-G log reports 212/212, followed by the C6c-G log reporting 223/223 in 84.44 seconds on Node 22.24.0/PostgreSQL 17.12 at reported commit `30105f3`. Fourteen HTTP test files are present, including C6b and C6c; none is named with R7. This supports the rubric's passing-but-incomplete-coverage band, conditional on reproducing the logged result. Original-commit test integrity and the constrained offline marking run remain unverified here. |
| Brief and rules file | 5 | 2 | `AGENTS.md` records the PA#4 stack, security constraints and test-first workflow. `brief.md` still contains PA#3 prompts; the PA#4 log repeatedly says exact prompts await filing and numbering. A compliant chronological PA#4 brief is missing. |
| AI-LOG.md | 10 | 7 | The PA#4 entries identify tools, task requests, RED/GREEN counts, protected-test checks and limitations through F1b. C8b-G explains the disconnect-after-DATA defect and correction; C5a records the rejected lucky passing run. Earlier PA#4 tasks are not fully logged here, exact prompt links are pending, and the exact prompt links remain pending. |
| Commit history | 5 | 4 | Git history is present at `fe87b00`. Separate C6b and C6c test and implementation commits are visible. Later frontend changes remain uncommitted. |
| **Total** | **100** | **68** | |

## Evidence limits and packaging findings

- Git HEAD at packaging was `fe87b0019865bfa9dfe9937b60a505be53b876fd`. The working tree also contains uncommitted frontend changes.
- The last reported all-green backend run is 223/223 at C6c-G, before F1b. F1b reports a successful build and synthetic browser checks. Neither is a fresh verification of this transferred folder.
- Git metadata is present. The client production build succeeded with `npm ci --ignore-scripts` and `npm run build`. Full browser acceptance remains unverified.
- The included `project.zip` is 81,920 bytes. A read-only .NET ZIP open failed with an end-of-central-directory error; Python's ZIP check also rejected it. Its contents and revision could not be assessed. No archive was repaired or regenerated during this review.
- The 68-point total remains provisional. Full marking checks remain outstanding.

## What we did not manage

C5a remains blocked by the original competing-move assertion when GS-1019 wins. C6b and C6c are logged GREEN. F1b is present and the frontend production build succeeded. Full real-API browser acceptance, live VNPay sandbox transactions, Mailpit acceptance and independent contract checks remain unverified. BACKEND.md now includes setup and a rules index; the manual request sequences remain incomplete. The exact PA4 prompt record remains incomplete.

## What we would do differently

Resolve the date-only move assertion with the lecturer before integrating the blocked change flow. Preserve the actual repository history and build output in the transfer. Assemble the exact PA#4 prompt record and complete `BACKEND.md` as work progresses, then rehearse grading from the final archive rather than relying on an earlier checkpoint's result.
