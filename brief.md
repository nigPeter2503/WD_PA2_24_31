# GradStudio PA#4 — Prompt record

## Source and coverage

The team supplied an edited compilation on 28 December 2026. The Vietnamese text below preserves that compilation, including approval times. Its section numbers identify groups of requests, not individual verbatim chat turns. Times are ICT. The original PA3 brief remains in Git at `81ee540:brief.md`.

| Source section | Related PA4 log or evidence |
|---|---|
| 1–2 | Checkout and baseline at `e5806db`. Instructions alone do not establish a successful run. |
| 3 | C8b-R and C8b-G |
| 4 | C5a-F1 on 23 December. Later integration is recorded separately in the log. |
| 5 | C6b-G only. The earlier confirmation test request is missing. |
| 6 | C6c-R and C6c-G |
| 7 | F1b, signed return at `fe87b00` |
| 8 | F1c scope. Related client changes at `4856863` do not establish who received the request. |
| 9–10 | Fixes of 29 December, `2b29e2b` to `ca0200d` |
| 11 | Approval of these fixes and the open product questions |
| 12–13 | F14 and F13, `6c683b7` to `85632a3` |
| 14 | PA5, tasks D02 and D01 |
| 15 | PA5, tasks D03 and D04 |
| 16 | PA5, tasks D05, D06 and D07 |
| 17 | PA5, tasks D08 and D10 |

The exact original turns remain unavailable for groups 1 to 8. Other missing sources include early contracts, C1–C4, original C5a, C5b, payment review, C6a, C6b-R, C7, C8a, F1a, later integration and verification, assessment, packaging and handoff. No wording has been inferred from commits. The earlier log's pending-prompt notes refer to the original turns.

## Supplied compilation

# GradStudio PA#4 · Prompt thực hiện hợp nhất

**Múi giờ:** ICT, UTC+7. Mỗi mục bắt đầu bằng ngày và giờ gửi prompt mở đầu, chính xác đến giây. Các lượt duyệt được ghi riêng trong mục tương ứng.

> Thực hiện GradStudio PA#4 theo contract trong `docs/api/` và quy tắc trong `AGENTS.md`. Phân biệt phần đã xây dựng, phần đã kiểm thử và phần còn bị chặn. Giữ nguyên các test đã duyệt, contract và seed trừ khi có yêu cầu riêng cho đúng đường dẫn. Mỗi lượt duyệt stage hoặc commit chỉ áp dụng cho những file được nêu trong lượt đó.

## 1. 23/12/2026 21:03:17 ICT — Tiếp nhận checkout

Kiểm tra checksum gói bàn giao, giải nén vào thư mục mới và clone bundle trên nhánh `resume/integration` tại `e5806db`. Xác minh HEAD, Git tree và trạng thái checkout trước khi chuyển sang bước tiếp theo.

## 2. 23/12/2026 21:04:44 ICT — Xác minh baseline

Trên checkout `e5806db`, cài dependency từ lockfile và chạy baseline trên Node 22/PostgreSQL 17 với database riêng. Seed hai lần, khởi động server và xác nhận API trả lời. Báo kết quả và dừng trước C8b.

## 3. 23/12/2026 21:10:14 ICT — C8b: Nhắc lịch

Tạo đúng `server/test/c8b-reminders.test.js` và `server/test/support/c8b-fixtures.js`. Chạy RED trên database riêng và trình kết quả để review trước khi stage, commit hoặc viết implementation.

- **23/12/2026 21:15:10 ICT — Duyệt C8b-R.** Stage và commit đúng hai file test và fixture. Ghi quyết định vào `AI-LOG.md`, để log unstaged và dừng trước implementation.
- **23/12/2026 21:16:39 ICT — Yêu cầu C8b-G.** Từ `b8762ba`, triển khai `GET /api/reminders` và `npm run reminders`. Kiểm tra quyền sở hữu, gửi đúng hạn, tránh gửi trùng và giữ lại để đối soát khi SMTP chưa xác nhận. Giữ nguyên test, contract và seed. Chạy GREEN và full suite trên database riêng, rồi dừng trước stage hoặc commit.
- **23/12/2026 21:21:19 ICT — Duyệt C8b-G.** Stage và commit đúng bốn file implementation đã review. Ghi quyết định vào `AI-LOG.md`, để log unstaged và dừng trước C5a.

## 4. 23/12/2026 21:22:06 ICT — C5a: Tái hiện lỗi đổi lịch

Khôi phục RED `551d7dc` và năm file candidate gốc trong checkout riêng. Chạy test trên database riêng để tái hiện C5a-F1. Giữ nguyên test, contract và seed. Báo kết quả và dừng trước khi sửa code.

- **23/12/2026 21:25:12 ICT — Quyết định giữ C5a blocked.** Ghi kết quả tái hiện và quyết định vào `AI-LOG.md`, để log unstaged. Giữ nguyên candidate và test gốc. Rà soát payment contract và báo các điểm cần sửa trước khi chỉnh file.

## 5. 23/12/2026 21:55:27 ICT — C6b: Xác nhận tiền cọc

Triển khai C6b-G từ `765e6b7` trong đúng sáu file đã duyệt: `server/db/schema.sql`, `server/src/app.js`, `server/src/booking-reads.js`, `server/src/payment-confirmation.js`, `server/src/payment-view.js` và `server/src/payments.js`.

Xác minh kết quả có chữ ký, xử lý gửi lặp an toàn và lưu khoản cần đối soát. Khi cọc hợp lệ và lịch còn trống, cập nhật booking, tạo công việc và tạo nhắc lịch trong cùng giao dịch. Cài dependency từ lockfile, chạy 18 test C6b và full suite trên Node 22/PostgreSQL 17 với database riêng. Giữ nguyên test, contract, seed và candidate C5a. Dừng trước stage hoặc commit.

- **23/12/2026 22:01:02 ICT — Yêu cầu tiếp tục C6b-G.** Tiếp tục từ `765e6b7` theo phạm vi đã duyệt và chạy cả suite riêng lẫn full suite.
- **23/12/2026 22:04:57 ICT — Duyệt C6b-G.** Stage và commit đúng sáu file triển khai. Ghi quyết định và kết quả **212/212 pass** vào `AI-LOG.md`, để log unstaged.

## 6. 23/12/2026 22:06:06 ICT — C6c: Thanh toán khoản 70% còn lại

Từ `9a9f9f2`, tạo đúng `server/test/c6c-remainder.test.js` và `server/test/support/c6c-fixtures.js`. Chạy RED và full suite trên Node 22/PostgreSQL 17 với database riêng. Giữ nguyên test cũ, contract, seed và C5a. Báo kết quả rồi dừng trước stage, commit và implementation.

- **23/12/2026 22:10:59 ICT — Duyệt C6c-R.** Stage và commit đúng hai file test và fixture. Ghi quyết định và kết quả RED vào `AI-LOG.md`, để log unstaged và dừng trước C6c-G.
- **23/12/2026 22:11:48 ICT — Duyệt triển khai C6c-G.** Từ `b948c55`, triển khai khởi tạo và xác nhận khoản 70%. Server tự tính số tiền và kiểm tra buổi chụp đã hoàn thành cùng lựa chọn ảnh không rỗng ở cả hai bước. Chạy 11 test C6c và full suite trên database riêng. Giữ nguyên test, contract, seed và C5a. Dừng trước stage hoặc commit.
- **23/12/2026 22:15:07 ICT — Duyệt commit C6c-G.** Chỉ stage và commit `app.js`, `payments.js` và `payment-confirmation.js` trong `server/src/`. Ghi quyết định và kết quả **223/223 pass** vào `AI-LOG.md`, để log unstaged.

## 7. 23/12/2026 22:15:58 ICT — F1b: VNPay return trên frontend

Từ `30105f3`, tích hợp luồng VNPay return theo contract. Mở trang thanh toán trong cùng tab, chuyển nguyên văn query về API xác minh và xóa query khỏi địa chỉ trình duyệt. Xử lý đăng nhập lại, sai vai trò hoặc tài khoản, mất kết nối, thử lại, tải lại và hết hạn lưu. Giữ C5a blocked. Build, kiểm tra luồng trả về và dừng trước stage hoặc commit.

- **23/12/2026 22:19:32 ICT — Duyệt dọn luồng mô phỏng.** Xóa `client/src/pages/TestPaymentPage.jsx` và `client/src/components/CompletePaymentForm.jsx`, bỏ helper chỉ phục vụ demo trong `client/src/utils/payment.js` và cập nhật `FRONTEND.md` theo route VNPay.
- **23/12/2026 22:22:06 ICT — Duyệt commit F1b.** Stage và commit đúng các file F1b và `FRONTEND.md`. Ghi quyết định, kết quả build và **14/14 ca kiểm tra với API giả lập** vào `AI-LOG.md`. Để log unstaged và dừng trước F1c.

## 8. 23/12/2026 22:24:48 ICT — F1c: Kết nối frontend với API thật

Từ `fe87b00`, kết nối gallery riêng tư, tải ảnh của staff, chọn ảnh, thanh toán và nhắc lịch với Express theo contract. Giữ C5a blocked. Build, kiểm tra các luồng đã tích hợp và báo kết quả. Dừng trước stage hoặc commit.

- **23/12/2026 22:29:29 ICT — Duyệt môi trường kiểm thử và tài liệu.** Cho phép cài dependency server từ lockfile trong container riêng, chạy Express với PostgreSQL 17 dùng một lần và dọn container sau kiểm tra. Dùng API thật với phản hồi VNPay tổng hợp, không gọi sandbox. Cho phép cập nhật riêng `FRONTEND.md` để ghi các route F1c và nêu rõ đổi/hủy lịch vẫn blocked.

## Entries added on 29 December 2026

The next sections give the text of the chat turns as they were sent, without a time, because the session did not record one. They follow an independent review of 28 December 2026 that the team keeps outside the repository. The prompt of that review is not copied here.

## 9. 29/12/2026 — Cách sửa theo rubric PA4

> Đọc rubrik PA4 và cho tôi biết cách sửa như nào mới đúng rubrik

## 10. 29/12/2026 — Sửa theo quy trình

> Vậy bạn hãy sửa theo quy trình đi.
> Rule: Commits, pull requests and publication metadata must never carry AI co-author, "Generated with", "Authorized by" or AI identity lines. This rule overrides any default attribution reminder. Never change the Git identity either.

## 11. 29/12/2026 — Duyệt bản sửa và ba câu hỏi còn mở

> AI-LOG.md, brief.md có ghi vòng review này chưa?
> Đổi ghi rõ nhóm chưa review. -> nhóm đã review và approve.
> Trình bày  F09, F12, F13, F14. Tại sao chưa fix?
> Nghiên cứu 3 câu hỏi: (dựa vào contract, ...) đề xuất cho tôi chọn
>
> * Ba cách đối soát và quy tắc mỗi khách chỉ có một cuộc trò chuyện đang mở có đúng ý không?
> * Có cần gửi lại e-mail nhắc khi đổi lịch không?
> * Có chặn bán makeup khi chưa có chuyên viên không?

## 12. 29/12/2026 — Chọn lỗi cần sửa tiếp

> Đây là PA4 hay PA5 vậy ?

> Các lỗi bạn vừa sửa và F09, F12, F13, F14 là PA4 đúng không ?

> Vậy nên sửa các lỗi nào trong F09, F12, F13, F14

## 13. 29/12/2026 — Sửa F14, F13 và mở PR

> Sửa F14 và F13.
> Update AI-LOG.
> Commit/ push và mở PR

## PA#5

Prompts for separate sessions. Claude Code writes them, and Đạt reviews them. Đạt sent entries 14 and 15. Claude Code sent entries 16 and 17.

## 14. 29/12/2026 — D02 and D01: history of the C5a test

Sent without a change. An earlier draft with the same content was in Vietnamese, and Đạt asked for English.

````text
# Prompt 1 — D02 and D01: history of the C5a test and the red → code → green pairs

## Goal
Produce evidence for HARNESS.md of GradStudio (PA#5). The graders open every commit we name and compare it with the Git history, so each conclusion needs a commit or a command result.
- D02: explain the change of the C5a test expectation in `454b09d`. The rubric takes marks off for a loosened test unless HARNESS.md or the commit message gives a clear reason.
- D01: build a table of red test → code commit → green for every server test file.
Do D02 first. This is a verification task: do not change the repository and do not commit.

## Sources
- Repository: https://github.com/nigPeter2503/WD_PA2_24_31, branch `main` at `9b75e9e`.
- Rubric: `D:\Do_AN\WEB\PA\PA5\PA5-rubric-harness-and-ai-dossier.pdf`, criteria 2 and 3.
- Plan: `PA5-TASKS.md`, the section for Đạt. Team rules: `AGENTS.md`. Log: `AI-LOG.md`.

## Environment
- Clone the repository with its full history into your session's temporary folder and work only there.
- Use Docker with `node:22-slim` and `postgres:17`. Prefix every container, network and volume you create with `gsd02-`, and remove exactly those at the end. Do not touch existing containers.
- Give every parallel run its own empty database. The tests overwrite data.
- Get the code of a commit with `git archive`, and install with `npm ci --ignore-scripts` from that commit's lockfile. Share one install where the lockfiles are identical.
- Run tests with `npm test` or `npm exec -c "node --test ..."`. Calling `node --test` directly makes the reminder tests fail for a false reason.
- See `server/.env.example` for the variable names. Use `APP_NOW=2026-10-23T17:00:00+07:00` and a dummy `JWT_SECRET`.

## Task 1 — D02
Known facts. Verify them yourself:
- 2026-12-22 `7f3981f`: AGENTS.md gains the rule "A test changes only when the rule itself changed".
- 2026-12-26 `30c334c`: first version of `server/test/c5a-booking-changes.test.js`, 16 tests.
- 2026-12-27 16:40:58 `454b09d`: for GS-1019 in the test "R7 of two moves sent at once...", the expectation goes from three tables (`booking_milestones`, `bookings`, `jobs`) to two (`bookings`, `jobs`).
- 2026-12-27 16:41:51 `9dafd39`: the code for moving a booking is committed.
- 2026-12-28 `88fca96`: AGENTS.md forbids changing the test just to satisfy that assertion.
- AI-LOG.md mentions `551d7dc`, but that commit is not in the repository. Do not use it as evidence.

Answer with evidence:
1. What exactly does the diff of `454b09d` change, and what does it leave alone?
2. Why was the old expectation wrong? Compare it with PATCH booking in `docs/api/05-bookings.md` and with `server/db/schema.sql` (the date is in `bookings.shoot_date`; `booking_milestones` holds times only).
3. Did the business rule or the contract change? If not, say plainly that this edit went against the rule of `7f3981f`.
4. What does the first version of the test give on the code of `9b75e9e`? Run it at least 5 times, because the result depends on which booking wins. For each run, record the number of passes, the winner in each sending order, and the assertion that failed.
5. What does the current version of the test give in 5 runs on the same code?
6. Is the test weaker after the change? The assertion uses `assert.deepEqual` on the list of tables, so it may be as strict as before. Prove it with at least two deliberate faults in the code that moves bookings, only in a temporary copy. One fault must make the list of changed tables wrong when GS-1019 wins. Record which assertion catches each fault.
7. Does the repository show who decided on the change: Minh, or a proposal of the assistant? If not, write "Not confirmed, ask Minh". Do not guess.

## Task 2 — D01
Build a table of all 22 files in `server/test/*.test.js`:
- the first commit of the file, and the number of later commits that changed it;
- the matching code commit: confirm it by reading the diff, not only by the order in time;
- RED: run the test file at its own first commit and record passes and failures;
- the reason it is red: missing endpoint, wrong business rule, or an environment error. An environment error does not count as red;
- GREEN: run that same first version of the test at the code commit.
Then run the full `npm test` once at `9b75e9e`.

Three files, `c5a-booking-changes`, `c5a-race-verification` and `c8b-move-delivery`, all lead to `9dafd39`. Report each one separately.
If a pair is not red, not green, or red for the wrong reason, list it separately and do not skip it. A test that is red as part of the process is not a mistake of an assistant. If you see signs of a real assistant mistake, list it as a candidate for D03 without drawing a conclusion.

Run independent runs in parallel, each with its own database.

## Limits
- Do not commit, push, open a pull request or comment on GitHub.
- The folders `D:\Do_AN\WEB\PA\GradStudio*` are read-only.
- Do not open `.env`, `.env.local` or `marking.env`. Do not call the real VNPay and do not send e-mail outside.
- Do not write passwords, tokens or keys into the report.
- Do not change a test, the contract or the seed to get a better result.
- Report the real results. For anything you did not run, write "Not run" and the reason.

## Report
Save it in English as `D:\Do_AN\WEB\PA\PA5\D02-D01_Test_History_2026-12-29.md`. If the file exists, add a suffix and do not overwrite it. Contents:
1. Summary: 5 lines at most.
2. D02 evidence: answers to the 7 questions, with a table of the runs and a table of the deliberate faults.
3. Text for HARNESS section 2: one paragraph of 120 words at most. Say what changed, why the old expectation was wrong, that the business rule did not change, which team rule the edit went against, and why the test still catches faults. Include only what you proved.
4. D01 table: 22 rows.
5. Candidates for D03, if any.
6. Not confirmed / Not run.
7. How to reproduce: commands, environment, Node and PostgreSQL versions.

Done when: all 7 questions are answered, the table has 22 rows, every commit named opens, and all `gsd02-` resources are removed. In your final reply give the path of the report, the D02 conclusion in 3 sentences, and the list of what is not confirmed.
````

## 15. 29/12/2026 — D03 and D04: records of the assistant's mistakes

Sent without a change.

````text
# Prompt 2 — D03 and D04: records of the assistant's mistakes for HARNESS section 5

## Goal
Prepare the evidence and the text for section 5 (Self-review) of HARNESS.md of GradStudio (PA#5). The rubric gives 25 points for at least three incidents from at least two milestones. Each incident needs: what the assistant produced, which check caught it, the commit of the fix, and the rule added afterwards or why none was needed. At least one must be caught by an automated gate. The graders open every commit we name.
This is a verification and writing task: do not change the repository and do not commit.

## Sources
- Repository: https://github.com/nigPeter2503/WD_PA2_24_31. Use `main` at `9b75e9e` and the branch `pa5/backend-review` at `aef00e1`. `f335d64` is only on that branch.
- Rubric: `D:\Do_AN\WEB\PA\PA5\PA5-rubric-harness-and-ai-dossier.pdf`, criteria 1 and 3.
- Earlier report, already checked: `D:\Do_AN\WEB\PA\PA5\D02-D01_Test_History_2026-12-29.md`.
- Review of 28 December: `D:\Do_AN\WEB\PA\PA5\GradStudio_Logic_Flow_Review_2026-12-28.md`, findings F04 and F14.
- Contract checker: `D:\Do_AN\WEB\PA\PA4\contract-check.mjs`, with its README in the same folder.
- `AI-LOG.md`, `AGENTS.md`, and the plan in `PA5-TASKS.md`.

## The four incidents
The owner approved these. Verify every fact yourself. If one does not hold, say so and do not repair the story.

| Id | What went wrong | Caught by | Wrong → fixed |
|---|---|---|---|
| I1 | `document.title` is assigned while a component renders, in `src/App.jsx` | ESLint | `ff07823` → `6434757` |
| I2 | A contract example uses the shoot type `Chân dung cá nhân`, which is not in the catalogue | The contract checker | `a7ceb64` → `1f8c477` |
| I3 | A finished booking (`Hoàn thành`) still gets a reminder e-mail | The review of 28 December (F14), then the failing tests in `b455b53` | `d8c30cd` → `d9fe8e3` |
| I4 | `BACKEND.md` says that the first C5a test "passes 15 of 16", as if that were always so | Repeated runs of that test in task D02 | `06c2547` → `f335d64` |

Reserve, not confirmed to be the work of an assistant:
- R1: moving a booking keeps its shoot as `Đã xong` (`9dafd39` → `a379340`, failing tests in `85c4940`).
- R2: the changed test expectation in `454b09d`.
Write a record for each, marked "Reserve: ask Minh". Do not count them among the three.

## Task 1 — Verify each incident
For each of I1 to I4, R1 and R2:
1. Open the wrong commit and quote the exact lines that are wrong, 5 lines at most.
2. Open the fix commit and quote the lines that correct them.
3. Find the evidence that an assistant produced the wrong part: the entry in `AI-LOG.md`, with its title and its `Tool` line. A Git author does not prove this. If there is no evidence, write "Not confirmed".
4. Show the check failing before the fix and passing after it:
   - I1: run `npm run lint` at `ff07823` and at `6434757`. At these commits the app is in the root folder.
   - I2: run the contract checker with `--only 03-conversations.md`, and with all files, at `1f8c477^` (`e144c19`) and at `1f8c477`. The endpoint does not exist yet at `a7ceb64`, so do not run it there.
   - I3 and R1: use the red and green results of the earlier report. Do not run them again.
   - I4: use the 15 runs of the earlier report. Quote the sentence before and after the correction.
   - R2: use the earlier report.
5. Name the milestone by the date of the wrong commit. PA#4 was due on 2026-12-23, so commits of 2026-12-29 belong to the final build. Count how many different milestones the four incidents cover.
6. Check whether a team rule already covered the case at that time (`git show <sha>:AGENTS.md`). If a rule existed and was not followed, say so.

## Task 2 — Propose the rules
For each incident, propose one rule for `AGENTS.md`, or explain why none is needed. Nghị owns that file and decides, so these are proposals.
- One sentence each, about this product, that a member can follow and check.
- Say which section 4 row and which commit it will need once Nghị adds it.
- Do not write that a rule was added: no rule for these incidents is in the repository yet, except where you can show the commit.
- Starting points: run the contract checker after every change of `docs/api/`; name every booking status in a rule that depends on the status; run a test whose result depends on timing several times before reporting it.

## Task 3 — Find the weak points
Read each record as a strict grader would. List what they could object to: a commit that does not show the claim, a check that was not automatic, a contract that had not named the case, a missing link to an assistant, or an incident too close to the deadline. Give the honest wording that answers each objection.

## Environment
- Clone the repository with its full history into your session's temporary folder and work only there.
- Use Docker with `node:22-slim` and `postgres:17`. Prefix everything you create with `gsd03-` and remove exactly those at the end. Do not touch existing containers.
- For the contract checker, use a new empty database, run `npm run seed`, and start the server again before every run. See `server/.env.example` for the variables, with `APP_NOW=2026-10-23T17:00:00+07:00` and dummy values for `JWT_SECRET`, `VNP_TMN_CODE` and `VNP_HASH_SECRET`.
- Install with `npm ci --ignore-scripts`. Run independent checks in parallel.

## Limits
- Do not commit, push, open a pull request or comment on GitHub.
- The folders `D:\Do_AN\WEB\PA\GradStudio*` are read-only.
- Do not open `.env`, `.env.local` or `marking.env`. Do not call the real VNPay and do not send e-mail outside.
- Do not write passwords, tokens or keys into the report.
- Never invent a detail to make an incident look better. Write "Not confirmed" or "Not run" with the reason.
- Do not use `551d7dc` as evidence: it is not in the repository.

## Report
Save it in English as `D:\Do_AN\WEB\PA\PA5\D03-D04_Incidents_2026-12-29.md`. If the file exists, add a suffix and do not overwrite it. Contents:
1. Summary: 5 lines at most, with the number of incidents, milestones and automated checks.
2. Evidence for each incident: the answers of Task 1, with the command and its result.
3. Text for HARNESS section 5: I1 to I4, each as a short record of 90 words at most with these labels: Produced, Caught by, Fix, Rule. For a rule that Nghị has not added yet, write `Rule: <proposal, commit to be added>`.
4. Text for R1 and R2 in the same form, marked as reserve.
5. Rule proposals for Nghị, as a table: incident, rule, reason.
6. Weak points and the honest answer to each.
7. Not confirmed / Not run.
8. How to reproduce: commands and versions.

Done when: every incident has its wrong commit, its fix and a check that is red before and green after, every commit named opens, and all `gsd03-` resources are removed. In your final reply give the path of the report, one line for each incident saying whether it holds, and the list of what is not confirmed.
````

## 16. 30/12/2026 — D05, D06 and D07: reminders, persistence and secrets

Sent without a change, with a short background note about the project. Đạt read and approved it shortly after the session had started.

````text
# Prompt 3 — D05, D06 and D07: reminders, persistence and secrets on the current code

## Goal
Repeat three checks of GradStudio (PA#5) on the current code and report the real results. The earlier results in `BACKEND.md` are from older revisions: the reminder code and the database schema have changed since. The results go into `BACKEND.md` and into section 6 (Human gates) of `HARNESS.md`. The graders open every commit we name.
This is a verification task: do not change the repository and do not commit.

## Sources
- Repository: https://github.com/nigPeter2503/WD_PA2_24_31. Test the code of `main`, and name the exact commit in the report. The branches `pa5/backend-review` and `pa5/quality-gates` are open work: only scan them for secrets in D07.
- `BACKEND.md` for the setup, the demo accounts and the earlier results ("Mailpit acceptance", "Browser, persistence and history checks").
- `docs/api/05-bookings.md`, `docs/api/08-photos.md`, `docs/api/09-reminders.md`.
- Rubric: `D:\Do_AN\WEB\PA\PA5\PA5-rubric-harness-and-ai-dossier.pdf`, criterion 5.

## Environment
- Clone the repository with its full history into your session's temporary folder and work only there.
- Use Docker with `node:22-slim`, `postgres:17` and `axllent/mailpit`, all already on this computer. If Docker is still starting, wait for it. Prefix everything you create with `gsd05-` and remove exactly those at the end. Do not touch existing containers, and do not publish ports that they use.
- `npm ci --ignore-scripts` in `server/`. Use `APP_NOW=2026-10-23T17:00:00+07:00`, dummy secrets and a new empty database for each scenario. `npm run seed` refuses a database with an older schema.
- All mail goes to Mailpit inside your Docker network. Read the counts through its API.

## D05 — Reminders with Mailpit
Start each scenario with a new seed and an empty mailbox. Record the count before and after, the recipient, and the text of the message.
1. **One due reminder.** Run `npm run reminders` once. Expect one message for GS-1022.
2. **No duplicate.** Run it again, and again after a restart of the server. Expect no new message, and the same message id.
3. **None after a cancellation.** Cancel GS-1022 as Admin Thảo through `PATCH /api/bookings/GS-1022` before the first run. Expect none, and no reminder of GS-1022 in the customer's list.
4. **None for a finished booking.** See the row "Finished before sending" in `BACKEND.md` for the setup.
5. **After a move.** Move GS-1022 to a free time before the first run. Compare what the customer's list says with what is sent, by the rules of `09-reminders.md`.

## D06 — Data survives a restart
1. With one database and one upload folder, make these changes through the API: a customer message, a move of a booking, a private preview uploaded by staff, a photo choice if the state allows it, and a new conversation if the state allows it.
2. Read them back, stop the server, start it again **without a new seed**, and read them again. Compare the answers and the bytes of the image.
3. Restart the PostgreSQL container as well, with its data kept, and read them once more.
4. Sign in before the restart and use the same token after it, with the same `JWT_SECRET`. Then start with another `JWT_SECRET` and record the answer.

## D07 — Secrets in the Git history
1. Scan every commit on every branch and tag of the remote, and the commits of the pull requests: names of files that were ever committed, and the content of every text blob. List the exact patterns you used. Look for private keys, tokens of known services, payment-gateway keys, mail passwords, `JWT_SECRET` values and database URLs with a password.
2. Look at binary files by name and type, and say what you did not inspect.
3. Look at the workflow file on `pa5/quality-gates` and at the text of the pull requests and their comments.
4. Check that `server/.env.example` lists the variables, and that the secret ones have no value.
5. Sort every match into: a real secret, a value that works only on a local machine or in a test, a placeholder, or a false match. The rubric counts only keys and passwords of real services. **Never copy a value into the report**: give the commit, the file and the kind.
6. If you find a real secret, stop this part and put it first in your final reply.

## Limits
- Do not commit, push, open a pull request or comment on GitHub.
- The folders `D:\Do_AN\WEB\PA\GradStudio*` are read-only.
- Do not open `.env`, `.env.local` or `marking.env`. Do not call the real VNPay and do not send e-mail outside. Do not download a scanning tool.
- Do not write passwords, tokens or keys into the report, except to say that a demo account from `BACKEND.md` was used.
- Report the real results. If something differs from what this prompt expects, report the difference and do not repeat the run until it fits. For anything you did not run, write "Not run" and the reason.

## Report
Save it in English as `D:\Do_AN\WEB\PA\PA5\D05-D07_Verification_2026-12-30.md`. If the file exists, add a suffix and do not overwrite it. Contents:
1. Summary: 5 lines at most.
2. D05: a table with one row for each scenario: setup, command, count before and after, result.
3. D06: a table with one row for each piece of data: before, after the server restart, after the database restart.
4. D07: the number of commits, branches and files scanned, the patterns, and the sorted matches.
5. Text for `BACKEND.md`: two short tables in the style of the existing ones, with the revision and the environment.
6. Differences from the earlier results in `BACKEND.md`.
7. Not confirmed / Not run.
8. How to reproduce: commands and versions.

Done when: every scenario has a result with its revision, every commit named opens, and all `gsd05-` resources are removed. In your final reply give the path of the report, one line for each of D05, D06 and D07, and the list of what is not confirmed.
````

## 17. 30/12/2026 — D08 and D10: human gates and open gaps

Sent without a change, with a short background note about the project. Đạt read and approved it before the session started.

````text
# Prompt 4 — D08 and D10: human gates and open gaps

## Goal
Prepare the evidence and a draft for section 6 (Human gates) of HARNESS.md of GradStudio (PA#5), and an honest list of what was never verified. Criterion 5 of the rubric (10 points) asks for: the steps of this project that cannot be undone with one command, who ran each one, and where that is recorded; at least one piece of work that the team chose not to delegate, and why, with a matching `Tool: none` or Rejected entry in `AI-LOG.md`; no secret in the history. The graders compare every sentence with the Git history.
This is a reading and writing task: do not change the repository and do not commit.

## Sources
- Repository: https://github.com/nigPeter2503/WD_PA2_24_31, `main` at `8d89cfb` or later. Also read the branch `pa5/quality-gates` for its workflow and log entries.
- Rubric: `D:\Do_AN\WEB\PA\PA5\PA5-rubric-harness-and-ai-dossier.pdf`, criterion 5 and the description of section 6.
- `AI-LOG.md`, `AGENTS.md` (sections 5, 8 and 12), `BACKEND.md` (sections 8 to 10), `HARNESS.md`, `PA5-TASKS.md`, `server/.env.example`.
- GitHub, read-only through `gh`: pull requests, their merges and comments, and the protection of `main`. Pull request 3 answers 404 at the moment; use `9b75e9e` and the log for it.

## Facts from Đạt's side
- An assistant ran the merge commands of pull requests 2, 3 and 4 and the pushes of these branches with Đạt's account, after Đạt had ordered each merge in the chat. For pull request 4 the order was "merge if the independent review passes". Do not write that a person pressed the button.
- Minh and Nghị were asked on pull request 4 which steps they ran themselves. Read the answers there if they exist. If not, write "Not confirmed, ask Minh" or "Not confirmed, ask Nghị".
- Đạt plans to run the new payment flows on the VNPay sandbox by hand today, without an assistant, and to set the tag `final` and submit by hand. None of this has happened yet: put it under "Planned", never as done.

## Task 1 — Steps that cannot be undone with one command (D08)
1. Find the steps that really exist in this project. Consider: a push or merge to `main`; a reset or a new seed of the database, and the schema version 2 that refuses an old database; a reminder to a real e-mail address; a payment on the VNPay sandbox or outside it; a deposit, a settlement or a "refunded" mark inside the application; an upload that replaces private photos; the tag `final` and the submission.
2. For each step give: why one command does not undo it; who ran it, and whether by hand or through an assistant; the date; where it is recorded (commit author, log entry with its title, a line of the never list with its section, a hook or CI setting); and what stops an assistant from doing it alone. If nothing stops it, say so.
3. Check these controls in the code and in the settings, and do not take the documents' word for it: what the seed refuses, what the reminder command does with a real SMTP host, which gateway address the configuration accepts, and whether `main` is protected.
4. List every merge to `main` with date, account and pull request.

## Task 2 — Work that was not delegated (D08)
1. Search `AI-LOG.md`, `brief.md` and `BACKEND.md` for work done without an assistant, for decisions of a member, and for Rejected entries where the team refused what an assistant proposed. Quote title and line.
2. For each candidate say whether it is truly "chosen not to delegate, and why", or only "happened without an assistant". The setup of the React project on 2026-11-10 has `Tool: None.`: judge it by the same test. Minh's work on `pa5/quality-gates` may hold manual checks: look there too.
3. Recommend the strongest one that is already true today, and say what is missing for the planned VNPay run to count.

## Task 3 — Open gaps (D10)
1. Compare `BACKEND.md` section 10 with the current state. Which points are still open, closed, or missing?
2. List what was never verified on the current code: browser flows and the widths 360, 768 and 1280 px, the payment flows on the sandbox, the contract checker, reminders, the restart, and the submission package. Tasks D05 to D07 run in another session: mark them "in progress" and do not repeat them.
3. For each gap give the risk for the PA#6 demo in one sentence, and the smallest check that would close it.

## Limits
- Do not commit, push, open or merge a pull request, or comment on GitHub.
- The folders `D:\Do_AN\WEB\PA\GradStudio*` are read-only. If you need a checkout, clone into your session's temporary folder.
- Do not open `.env`, `.env.local` or `marking.env`. Do not call VNPay and do not send e-mail.
- No Docker is needed: another session is using it.
- Never invent who did something. "Not confirmed" is a valid answer. Do not write passwords, tokens or keys into the report.

## Report
Save it in English as `D:\Do_AN\WEB\PA\PA5\D08-D10_Human_Gates_2026-12-30.md`. If the file exists, add a suffix and do not overwrite it. Contents:
1. Summary: 5 lines at most.
2. Table of the steps of Task 1, with a column "Evidence opened" (commit, file and line, or command).
3. Work not delegated: candidates, judgement, recommendation.
4. Draft for section 6 of HARNESS.md, 250 words and one table at most, with only confirmed facts. Mark each open spot as `<ask Minh>`, `<ask Nghị>` or `<planned: Đạt>`.
5. Open gaps of Task 3 as a table: gap, risk, smallest check.
6. Weak points a strict grader could raise, and the honest answer to each.
7. Not confirmed.

Done when: every step has a person or "Not confirmed", every commit named opens, and no planned step is written as done. In your final reply give the path of the report, the recommended piece of non-delegated work, and the list of what is not confirmed.
````
