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

The exact original turns remain unavailable for these groups. Other missing sources include early contracts, C1–C4, original C5a, C5b, payment review, C6a, C6b-R, C7, C8a, F1a, later integration and verification, assessment, packaging and handoff. No wording has been inferred from commits. The earlier log's pending-prompt notes refer to the original turns.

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
