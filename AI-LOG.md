## 2026-11-10 — Comparing AGENTS.md with the PA#2 rubric and brief
Tool: Copilot SDK in VS Code.
Asked for: Compare the AGENTS.md draft with the attached rubric and brief, evaluate it, and identify any conflicts.
Kept: The comparison of the three-screen scope, booking flow, responsive requirements, semantic HTML, design system, and submission requirements against the rubric and brief.
Changed: After the team's feedback, added a DevTools → Elements → Accessibility check for each route to the AGENTS.md checklist; the team will add the remaining screen details later.
Rejected: The claim that the rule against real-person photos conflicts with the requirement to cite licensed images was incorrect; the requirements are complementary under the team's chosen policy. The claim that the team's technology-stack choices conflict with the rubric was also incorrect; the rubric allows the team to choose.

## 2026-11-10 — Initializing the React/Vite project
Tool: None.
Asked for: Init react vite project.
Kept: The Vite template's project structure and starter files that were still useful.
Changed: Added react-router-dom for routing and removed the unused demo file to prepare the project for the assignment.
Rejected: None; no proposed changes were discarded.

## 2026-11-10 — Building the GradStudio foundation
Tool: Codex.
Asked for: You are helping my team build the PA#2 responsive prototype of GradStudio. Read AGENTS.md, docs/design.md, and docs/gradstudio-brief.md in order. Build the foundation only: design tokens and shared control styles, a shared layout and three placeholder routes, centralized Vietnamese story data, and the requested entry point, HTML metadata, and Vite base changes. Do not build the real screens, add packages, or commit. Run the build and report changed files, skipped items, and unclear conflicts.
Kept: The design system values and the three-screen GradStudio story, with initials instead of photos and placeholder-only routes.
Changed: Replaced the Vite starter with the shared responsive shell, HashRouter routes, reusable foundation styles, and centralized prototype data; set the document language/title and relative Vite base. After the team corrected the brief filename, updated AGENTS.md to resolve its spacing-scale conflict with docs/design.md. The team checked the prototype at 360, 768, and 1280 px and confirmed the layouts were okay.
Rejected: The initial assumption that the absent docs/gradstudio-brief.md meant the requested brief was unavailable was corrected by the team; the intended brief file was present under its correct name. The initial spacing-scale conflict was resolved by the team's AGENTS.md edit. No other proposed change was rejected.


## 2026-11-10 — Adding bundled variable font faces
Tool: Copilot SDK in VS Code.
Asked for: Add @font-face declarations for EB Garamond and Manrope using the four bundled latin and Vietnamese variable WOFF2 files, then build and check dist/assets.
Kept: The existing font-family tokens and the four local font files.
Changed: Added four font-face declarations at the start of tokens.css with subset unicode ranges, variable weight ranges, and font-display: swap; verified with npm run build and checked the emitted font assets.
Rejected: No external fonts, CDN URLs, additional font families, package changes, or commit.
## 2026-11-10 — Build Screen 1 services and chat
Tool: Codex
Asked for: Read AGENTS.md, docs/design.md and docs/gradstudio-brief.md (Screen 1 section), then look at the attached image and build Screen 1 at route / without touching /advice or /review or committing.
Kept: Existing React Router structure, bundled fonts, design tokens, and shared Vietnamese story data.
Changed: Added Screen 1 hero, service cards, chat and responsive in-flow layout; updated Screen 1 service and message data; `npm.cmd run build` succeeded.
Rejected: Photo background, demo controls, decorative promises, floating chat and typing indicator were omitted per prompt; viewport checks were not run because no browser session was available.

## 2026-11-10 — Change project-wide design rules
Tool: Codex.
Asked for: TASK A: change the project-wide design rules. This is a deliberate team decision, not an exception, so update the rules themselves.
1. Rounded corners are now part of the design language for ALL components (buttons, inputs, cards, chips, panels, message bubbles). Define radius tokens in src/styles/tokens.css: --radius-sm (4px), --radius-md (8px), --radius-lg (12px). Use only these tokens for border-radius; no raw px radius values in component CSS. Still no gradients. Shadows: none, unless docs/design.md already defines a shadow token; do not invent new ones.
2. Floating elements (position: fixed) are now allowed where a design needs them, with these hard conditions: they may float only from min-width 1280px. Below 1280px every element is in normal page flow (no fixed/sticky/absolute covering content). A floating element must never cover content: reserve space (padding on the page container) so everything can scroll fully clear of it, at 1280, 1440 and 1920px. The header and nav stay non-sticky.
3. Update AGENTS.md: replace the old rules (`square corners`, `no sticky/fixed`, etc.) with the new ones above. AGENTS.md states the rules only; token values live in docs/design.md and tokens.css, not in AGENTS.md.
4. Update docs/design.md: change the shape/corner section and the component specs to use the radius tokens, and add the floating-element conditions. Keep the colors, type and spacing sections unchanged.
5. Update PROTOTYPE.md (design choices that differ from the brief) with one line explaining that the team chose rounded corners and a floating chat panel from 1280px, and why (closer to the reference prototype).
6. Search AGENTS.md, docs/design.md, PROTOTYPE.md, src/styles/tokens.css and every component CSS for statements or values that contradict the new rules (square corners, border-radius: 0, "no fixed", etc.). Fix them and list every change with file and line.
7. Apply the radius tokens to the existing Screen 1 components so the page is consistent. Do not touch /advice or /review markup beyond shared styles.
Kept: The shared shell's existing desktop right-side reservation and the Screen 1 chat's desktop-only fixed positioning.
Changed: Replaced the project-wide square-corner guidance with --radius-sm, --radius-md, and --radius-lg tokens; applied token radii to shared controls and existing Screen 1 components; documented the floating-element breakpoint, reserved-space, and non-sticky header/nav rules; recorded the team's design choice in PROTOTYPE.md.
Rejected: No colors, typography, spacing rules, gradients, shadows, or /advice and /review markup were changed. Searched the requested documentation and CSS for contradictory radius and positioning rules; no build or viewport checks were run.

## 2026-11-10 — Screen 1 chat panel and layout
Tool: Codex with Brave preview.
Asked for: TASK B: Screen 1 chat panel and layout.
Kept: The existing Screen 1 services, six illustrations, process section, service selection behavior, and shared story data.
Changed: Reworked the chat header with collapse/reopen state, aligned Linh and GradStudio bubbles, and made both “Chat với studio” buttons expand, scroll to, and focus the input while respecting reduced motion. Removed the desktop two-column page grid, set the chat max-width to 360px at 1280px and above, and reserved token-based room on the right and below the shell. Added --radius-chat as an alias of --radius-lg. `npm.cmd run build` succeeded; the requested rg scan found only the desktop chat fixed-position rule. The preview rendered in Brave, but exact viewport measurements were not completed after Computer Use was stopped with Escape.
Rejected: No other layout alternatives. The optional hero background was omitted because `src/assets/images/hero-bg.webp` is absent, as instructed.

## 2026-11-10 — Simplifying Screen 1 consultation flow
Tool: Codex with Brave preview.
Asked for: “Update the shared design rules and Screen 1: standardize rounded corners, define floating-element conditions, use the supplied background asset, shorten the advice navigation label, and replace the intrusive Screen 1 chat panel with direct links to Screen 2; do not edit advice/review markup or package.json, and do not commit.”
Kept: The three service cards, full-width follow-on sections, route structure, bundled typography, and rounded-corner design system.
Changed: Removed the Screen 1 chat panel and routed consultation links to `/advice`; used `src/assets/background.avif` in the hero and changed the navigation label to “Tư vấn”. Updated AGENTS.md, docs/design.md, and PROTOTYPE.md to match. `npm.cmd run build` succeeded and the requested `rg` scan returned no matches. The built preview opened in Brave before the final CTA label copy adjustment; it showed the background and no chat panel. Exact viewport widths were not measured, and direct-route checks for `/advice` and `/review` remain unverified because Computer Use was stopped with Escape.
Rejected: The earlier floating chat direction was replaced after the user said the panel felt intrusive. No `/advice` or `/review` markup was changed, and no commit or package edit was made.

## 2026-11-10 — Fixing the hero background and chat launcher
Tool: Codex.
Asked for: “Explain why the hero background appeared only at the right edge, replace it with `src/assets/Background_final.jpg`, and resize and align the chat icon within its circular button.”
Kept: The full-screen Screen 1 hero, desktop-only launcher to `/advice`, existing design tokens, and responsive layout.
Changed: Replaced the opaque gradient with a translucent overlay using the new background asset; excluded the launcher from the content-section sizing rule and sized its circle around the icon. `npm.cmd run build` succeeded, and the requested `rg` scan found only the desktop fixed-position launcher.
Rejected: None; no routes, package files, or page markup changed.

## 2026-11-10 — Removing the unsupported no-clash claim
Tool: Codex.
Asked for: Gradually complete the two remaining routes, remove the “No schedule conflicts” claim, recheck the updated brief and AI log, treat the hero gradient as optional, recommend the preferred React and component structure, and identify any remaining conflicts or an ordered commit plan.
Kept: Treat Screen 2 and Screen 3 as intentionally being completed in stages; a dark hero overlay gradient remains optional.
Changed: Replaced “Không lo trùng lịch” in the Screen 1 value strip with “Chọn gói rõ ràng” after checking the current brief and source. `npm.cmd run build` succeeded; `npm.cmd run lint` still reports the existing direct `document.title` assignment in `src/App.jsx`.
Rejected: Did not change the two in-progress routes, package versions, or gradient choice, and did not commit. This entry is a draft for the team to review and confirm.

## 2026-11-10 — Aligning React, page components, and image attribution
Tool: Codex, npm, web.
Asked for: Follow AGENTS.md, document the supplied Magnific source, make the agreed corrections.
Kept: Screen 2 and Screen 3 remain staged for later completion; the hero gradient stays optional.
Changed: Aligned React and React DOM to 18.3.1 and their type packages to 18.3.0 with npm-generated lockfile updates; split route views and layout into individual component files; moved page title updates into effects; documented the Magnific asset and added a visible footer credit. `npm.cmd run build` and `npm.cmd run lint` succeeded.
Rejected: Did not add Screen 2 or Screen 3 content, select a gradient treatment, or modify the historical brief.


## 2026-11-11 — Screen 2 workspace prototyping and framework translation — Tô Lãng Nghị, 24120101 (draft)
Tool: Google Stitch, Codex.
Asked for: “Generate a high-fidelity studio management dashboard UI for Screen 2 via Google Stitch, then translate the exported layout into React and plain CSS conforming to GradStudio design tokens.” English summary of the original requests.
Kept: The three-column workspace architecture (conversation inbox on the left, center chat and booking form, right resource calendar and suggestions), warm cream palette, and typography foundations.
Changed: Decomposed the monolithic export into modular React function components (`ConversationInbox`, `AdviceConversation`, `AdviceBookingForm`, `ResourceSchedule`, `SuggestedSlots`); removed Tailwind and external CDN font links in favor of plain CSS, bundled fonts, and design tokens in `tokens.css`; connected centralized story data from `gradStudio.js`.
Rejected: Excluded Tailwind classes, non-standard layout grids, demo controls, dead `#` links, and real-person imagery per project constraints.
By hand: Nghị provided the Stitch specification, directed component boundaries, and verified visual alignment against the editorial reference.

## 2026-11-11 — Screen 2 FRAME 2 alignment, timeline schedule, and verification — Tô Lãng Nghị, 24120101 (draft)
Tool: Codex, npm, headless Chrome.
Asked for: “Refactor Screen 2 (/#/advice) to strictly render FRAME 2 after Linh agreed to the 14:00 slot, reconstruct the authentic 5-row resource timeline, enable the booking form submit to /#/review, and complete responsive verification.” English translation of the combined requests.
Kept: The core booking facts (Linh, GS-1024, 1.800.000đ total, 540.000đ deposit), the five resource rows (Mai, Tuấn, Hà, Phòng A, Phòng B), lunch break, and confirmed conversation status.
Changed: Standardized the screen to post-agreement FRAME 2: replaced the active 09:00 red clash indicator with a neutral historical note; styled Linh's reserved appointment with a dashed border labeled “Đã thống nhất · Chờ cọc” (clarifying that slots are held only upon deposit payment); contained the timeline inside a horizontal `overflow-x: auto` wrapper; enabled the "Tạo booking" form submit to route directly to `/#/review`; disabled chat sending with a visible explanation. Built successfully with 0 lint errors; verified responsive layouts at 360, 768, 1280, and 1440 px with zero horizontal document overflow.
Rejected: Discarded active clash indicators and interactive re-selection controls in FRAME 2; rejected nested inner scrollbars that obscure form fields; disallowed spacing or radius outside the token scale.
By hand: Nghị checked the timeline labels against the reference layout, confirmed mobile single-column readability, and reviewed and approved this log entry.

## 2026-11-11 — Screen 3 research and implementation brief — Nguyễn Đức Đạt, 24120037 (draft)
Tool: Codex.
Asked for: “Your task in this turn is to research the full context, analyze the existing interface, design Screen 3 and prepare a detailed implementation brief for my review.” English translation of the original request.
Kept: The Screen 3 requirements and Fix these matrices, source audit, proposed week calendar, timeline and deposit card, and file and validation plans in SCREEN3_BRIEF_DRAFT_DAT_24120037.md. The design is awaiting Đạt’s approval.
Changed: Compared the PA#1 proposal with the Final Project Brief, rubric and source at ea92e95. Specified a single pending-deposit state and distinguished the original 09:00 clash from the agreed schedule. Checked the October 19–25 week, payment arithmetic, proposed token contrast, Markdown structure and source links. Rewrote the draft and this entry in English at Đạt’s request. Implementation, build, browser and W3C verification are pending.
Rejected: Excluded the PA#1 payment simulation, the simulated transition to booked, tabs and map. PA#2 requires a disabled deposit button with a visible note and a self-contained state on direct entry.
By hand: Đạt provided the requirements, booking facts, authorized file scope, English-language preference and approval gate. His review and confirmation are pending.

## 2026-11-11 — Implementing approved Screen 3 — Nguyễn Đức Đạt, 24120037 (draft)
Tool: Codex, npm, Playwright with headless Chrome, local Nu HTML Checker 26.11.9.
Asked for: APPROVE SCREEN 3 BRIEF — DAT 24120037. Follow-up instruction: Continue.
Kept: The approved week calendar, timeline, booking and deposit layout, shared fixture and design tokens. Screen 3 uses the required localized product copy. It opens directly and through the existing Screen 2 booking-form handoff.
Changed: Replaced the ReviewPage placeholder and added WeekCalendar, AppointmentTimeline, ReviewBookingCard and review.css. Lint passed. The build initially failed on the checkout path's # character; a temporary subst drive mapping allowed the same source to build successfully into dist/. Chrome checks passed all three routes at 360/768/1280/1440px, the full navigation flow, refresh, keyboard focus, disabled payment, offline local fonts and Review contrast of at least 5.12:1. Review also passed 200% text reflow at 360px and date checks in two time zones. Visual inspection caught a localized month/day hyphen, which was changed to a slash. Nu validation of rendered HTML found 0 errors and 2 redundant-role warnings on Review, 0 errors on Services, and 5 existing generic-div aria-label errors on Advice. Manual DevTools Accessibility review and team-owned submission captures and checker evidence are pending.
Rejected: Excluded payment processing, payment simulation, booking-state transitions and additional routes in accordance with the approved scope. Recorded the existing Screen 1 missing-chat finding and Screen 2 validator errors for their owners.
By hand: Đạt approved the design and authorized continuation. The implementation and automated checks were performed by Codex. Đạt's review of the completed UI and this log entry is pending.

## 2026-11-11 — Reworking Screen 1 chat — Ngô Gia Minh
Prompt author timestamp: Ngô Gia Minh — 2026-11-11 18:25:54 (+07:00)
Tool: Codex, npm.cmd, rg.
Asked for: “Rework the Screen 1 chat (route / only).”
Kept: The hero visuals and copy, service cards, sample work, process section, closing call to action, existing message data, and the navigation label “Tư vấn”.
Changed: Placed the chat in the hero row, moved its expanded state and focus handling into ServicesPage, replaced the chat’s final link with “Nhận tư vấn”, removed the send note, updated the requested documentation, and rebuilt successfully. The source search found no fixed or sticky positioning.
Rejected: Removed the earlier floating layout and outdated chat link and note. Browser viewport measurements were not run because Computer Use could not determine Brave’s current URL; the responsive measurements remain unverified.

## 2026-11-11 — Screen 1 chat controls and service selection — Ngô Gia Minh
Prompt author timestamp: Ngô Gia Minh — 2026-11-11 18:35:38 (+07:00)
Tool: Codex, npm.cmd, rg.
Asked for: “Two small changes on Screen 1 (route / only).”
Kept: The hero layout and copy, chat collapse behavior and messages, “Nhận tư vấn” link, service-card copy, and all content on /advice and /review.
Changed: Replaced the Screen 1 “Gửi” label with an accessible arrow icon; made the service cards and chat topic share one selected-service state; added pressed/selected styling and reused the open-chat scroll/focus behavior. Updated PROTOTYPE.md. The build succeeded and the requested source searches were run.
Rejected: Did not alter other routes, tokens, or package files. Browser viewport and contrast measurements were not run because a browser session was unavailable.



## 2026-11-11 — Sửa Screen 2 (bản nháp để nhóm xác nhận)

Tool: Codex, Playwright với Chrome 157, Nu HTML Checker 26.11.9.

Asked for (nguyên văn):

> Sửa toàn bộ finding thuộc Screen 2 — Advice and clash handling tại `/#/advice` của GradStudio PA#2. Báo cáo bằng tiếng Việt. Trước khi sửa, đọc `AGENTS.md`, hai PDF trong `docs/`, `docs/design.md`, `PROTOTYPE.md` và các mục Screen 2 trong `brief.md`, `AI-LOG.md`. Kiểm tra HEAD hiện tại và giữ các thay đổi có sẵn trong working tree.
>
> Phạm vi gồm mã và dữ liệu Screen 2, hai điểm chuyển route đi vào và đi ra từ Advice, cùng các dòng tài liệu mô tả Screen 2 và bàn giao sang Review. Giữ nguyên nội dung, bố cục và tính năng của Screen 1 và Screen 3. Nếu cần sửa router hoặc layout dùng chung để xử lý focus, giới hạn hành vi ở `/#/ → /#/advice` và `/#/advice → /#/review`. Không thêm dependency, màn, backend, điều khiển demo hoặc bước xác nhận giờ. Không commit. Để thành viên nhóm tự lưu ảnh và kết quả chính thức trong `screenshots/` và `checks/`.
>
> 1. Sửa dữ liệu gợi ý lịch. Ngày 24/10/2026, ca chụp 15:00–17:00 ở Phòng A trùng lịch Cặp đôi 14:00–16:00. Tuấn cũng trùng ca Linh 14:00–16:00 và ca CV 16:30–17:30. Bỏ gợi ý sai hoặc thay bằng một ca mẫu đã kiểm tra đủ ngày, Mai, nhiếp ảnh gia, phòng và thời lượng 1 giờ makeup + 2 giờ chụp. Với ca 25/10 lúc 09:00, cung cấp dữ liệu mẫu đủ để chứng minh cả người và phòng rảnh, hoặc bỏ khỏi danh sách “Gợi ý giờ trống”. Hiển thị ngày trên mỗi thẻ. Các phương án tham khảo ở dạng chỉ đọc. Giữ ca Linh đã đồng ý lúc 14:00.
>
> 2. Căn nhãn trục giờ và biên ô lịch trên cùng một lưới thời gian. Giữ nhãn đầu/cuối đọc đủ. Hiển thị bằng chữ hoặc tên truy cập thích hợp để nhận biết từng ca đã đặt, ca Linh chờ cọc và giờ nghỉ trưa. Giữ ghi chú lịch sử 09:00 vì Mai bận 08:00–12:00. Trạng thái phải hiểu được khi ẩn màu và họa tiết. Giữ bảng có header hàng/cột, vùng cuộn có tên truy cập, dùng được bằng phím và chỉ cuộn ngang khi cần.
>
> 3. Sửa 5 lỗi Nu từ `aria-label` trên `div` generic của ô nghỉ trưa. Giữ thông tin “Nghỉ trưa 12:00–13:00” bằng nội dung có ngữ nghĩa. Xử lý 10 cảnh báo `article` thiếu heading bằng markup phù hợp với các mục hội thoại và tin nhắn. Kiểm tra lại landmarks, một `h1`, thứ tự heading, label gắn đúng trường, tên truy cập, tab order và focus. Giữ `Gửi` disabled có ghi chú hiển thị.
>
> 4. Sửa bàn giao qua Advice. Khi kích hoạt `Nhận tư vấn` hoặc submit `Tạo booking`, tiêu đề màn đích phải vào viewport và nhận focus sau khi React render. Giữ `Nhận tư vấn` là router link, `Tạo booking` là nút submit và giữ lời dẫn chuyển vai. Tại đầu Advice, nói rõ Admin đang mở cuộc tư vấn mẫu Tốt nghiệp đã thống nhất của Linh, kể cả khi khách vừa chọn xem gói khác ở Screen 1. Khi sang Review, khách xem lịch và khoản cọc ngay, không cần xác nhận giờ lần nữa.
>
> 5. Làm form `Booking mới` dễ tới từ đầu chat. Ưu tiên một liên kết nội trang rõ nghĩa, có focus thấy được và cao tối thiểu 44 px ở 360 px. Giữ toàn bộ form ngay dưới chat, cuộn cùng trang. Dùng radius và màu token cho các ô lịch, chú giải và tiêu đề hàng để xử lý sai lệch 2 px và màu ngoài token. Giữ bố cục Stitch làm tham chiếu cho thứ tự ba khu vực. Tuân thủ `AGENTS.md` và rubric về nội dung, spacing, typography, contrast và responsive.
>
> 6. Đồng bộ các dòng liên quan trong `PROTOTYPE.md`. Mô tả đúng Advice, `Gửi` bằng chữ có ghi chú, form mẫu và điểm bàn giao sang Review đã hiển thị booking cùng nút cọc disabled. Cập nhật ghi chú về màu và radius theo CSS sau sửa. Giữ nguyên prompt lịch sử trong `brief.md`. Nếu bổ sung bản ghi sửa Screen 2 trong `AI-LOG.md`, dùng prompt thực tế và kết quả đã chạy. Để nhóm xác nhận những mục lịch sử thiếu căn cứ.
>
> Nghiệm thu
> - Advice mở trực tiếp và reload được. Hiển thị Admin Thảo, Linh đã đồng ý, `Đã chốt lịch`, `Chờ cọc 30%`, GS-1024, Gói Tốt nghiệp Premium, 2 giờ, 30 ảnh chỉnh sửa, 1.800.000đ, cọc 540.000đ, còn 1.260.000đ. Ngày 24/10/2026, makeup 13:00–14:00 với Mai, chụp 14:00–16:00 với Tuấn tại Phòng B. Chỉ giữ lịch sau khi cọc thành công và kiểm tra lại tài nguyên.
> - Tìm có dấu, không dấu và chữ `đ`, bộ lọc, trạng thái rỗng, `Gửi` disabled và luồng bàn phím `Nhận tư vấn → Tạo booking → Review` đều hoạt động.
> - Chạy `npm run build`, `npm run lint` và `npx vite preview`. Kiểm tra bản build với JavaScript bật, chỉ cho phép localhost. Tại 360/768/1280 px, ghi `clientWidth`, `scrollWidth`, phần tử vượt mép ngoài wrapper lịch và số cột. Kiểm tra đọc đủ chat/form, nhãn lịch, cuộn lịch bằng bàn phím, nút và link độc lập cao ít nhất 44 px ở 360 px, chữ nội dung từ 16 px và contrast từ 4.5:1.
> - Kiểm tra DOM và cây trợ năng Chrome. Chạy Nu trên `<!DOCTYPE html>` cộng `document.documentElement.outerHTML` của Advice. Mục tiêu 0 errors. Ghi riêng warnings còn lại và cách tái hiện nếu có.
>
> Khi xong, liệt kê từng finding đã xử lý, file và dòng liên quan, kết quả chạy mới và mọi phần chưa xác minh. Kiểm tra `git diff` để bảo đảm thay đổi nằm trong phạm vi Screen 2.

Kept: Bố cục ba khu vực theo Stitch, hội thoại mẫu của Linh và ca đã thống nhất 14:00 ngày 24/10/2026. Giữ lời dẫn chuyển vai, nút gửi bị vô hiệu hóa và form ngay dưới chat.

Changed: Dùng chung lưới 30 phút cho nhãn giờ và ô lịch. Ghi trạng thái bằng chữ trong mỗi ô, sửa markup hội thoại, đưa focus đến tiêu đề khi bàn giao và thêm liên kết từ chat tới form. Nu phát hiện dấu `#` thứ hai trong bản liên kết đầu tiên. Bản sửa dùng `?section=booking` trên route Advice. Chrome ở 768 px phát hiện trường “Loại buổi chụp” hẹp. Đã dùng trường toàn hàng cho loại buổi chụp và tên khách hàng. `npm run build`, `npm run lint` và Vite preview chạy thành công. Chrome với JavaScript bật và chỉ cho phép localhost xác nhận luồng bàn phím, mở trực tiếp và reload, tìm/lọc và kích thước trang 360/360, 768/768, 1280/1280. Nu trên HTML đã render của Advice trả về 0 lỗi và 0 cảnh báo.

Rejected: Bỏ ca 15:00 ngày 24/10 vì trùng Phòng A và Tuấn. Bỏ ca 09:00 ngày 25/10 vì dữ liệu mẫu chưa chứng minh tài nguyên rảnh. Thành viên nhóm xác nhận các mục lịch sử và lưu minh chứng chính thức.

## 2026-11-11 — Hoàn thiện dự án GradStudio PA#2

Tool: Codex, npm, Nu HTML Checker.

Asked for: Hoàn thiện luồng ba màn của GradStudio PA#2 và kiểm tra bản nộp (tóm tắt công việc).

Kept: Luồng Dịch vụ → Tư vấn → Lịch chụp của tôi và ca đã thống nhất của Linh. Booking GS-1024 hiển thị khoản cọc 540.000đ và trạng thái chờ cọc.

Changed: Nhóm hoàn thiện focus khi xem dịch vụ, chọn gói và thu nhỏ hoặc mở lại chat ở Screen 1. Nút gửi có ghi chú trạng thái, còn liên kết “Nhận tư vấn” giải thích cuộc tư vấn mẫu mà nhân viên studio sẽ mở. Ở Screen 3, nhóm bỏ hai thuộc tính role dư thừa trên danh sách và đồng bộ mô tả ba màn trong PROTOTYPE.md. Build và lint đều qua. Bộ minh chứng gồm chín ảnh chụp ở 360, 768 và 1280 px. Ba ảnh Nu HTML Checker khớp với tài nguyên của bản build và ghi nhận 0 lỗi, 0 cảnh báo.

Rejected: Không ghi nhận phương án nào bị loại ở bước hoàn thiện cuối.

## PA#3

### 2026-12-02 — Rewriting AGENTS.md for PA#3

Tool: Claude Code (Claude Opus 5.5)

Asked for: Rewrite AGENTS.md as the rules file for PA#3 (React front end in client/, API contract in docs/api/, Node mock in mock/), keeping the PA#2 rules that still apply and adding the PA#3 rules on the contract, data, auth, forms, payments and the "Fix these" items (full prompt in brief.md, Prompt 1).

Kept: The PA#2 responsive, semantic HTML, spacing and radius token, no-`!important`, React code-style, AI-LOG template and Workflow rules, with paths updated to `client/`; the Fix these items on real-people photos, demo controls, the Booking mới form, calendar labels, status names and the slot-hold wording; and the PA#2 Forbidden items that still apply.

Changed: None — a team member read the full diff and accepted AGENTS.md as written, including the assistant's two proposals (changes to mock/ are logged in the ## Changes section of the matching docs/api/ file; contract-check.mjs stays outside the repository). Checks run by the assistant: V1 — `git status --short` lists only AGENTS.md and AI-LOG.md, with no untracked files; V2 — `git diff --numstat -- AI-LOG.md` shows 0 deleted lines; V3 — none of the nine retired PA#2 phrases is left in AGENTS.md (0 matches each), and no rule lets an assistant commit on its own; V4 — each of R1–R20 maps to its own AGENTS.md heading; V5 — AGENTS.md is 295 lines, and the only TODO/TBD/placeholder grep hits are the anti-lorem-ipsum rule, the "placeholder is not a label" rule and the `handleXxx` naming rule; V6 — every status name and story value is present with exact characters (NFC, en dashes), and `Đã xác nhận` appears only in the rule that forbids it.

Rejected: None.

### 2026-12-02 — Moving the React app into client/

Tool: Claude Code (Claude Opus 5.5)

Asked for: Move the PA#2 React app into client/ with git mv only, without changing any file content, so that the contract, the mock and the front end each have their own folder (full prompt in brief.md, Prompt 2).

Kept: index.html, package.json, package-lock.json, vite.config.js, eslint.config.js, public/ and src/ moved into client/ with one git mv each; no file content changed (42 renames at 100% similarity, committed as 4dc14b4).

Changed: After the move, `npm run build` in client/ failed with os error 123 on the six `../assets/*.svg?no-inline` imports (V6 failed, V7 not run). The assistant stopped as the prompt required and changed no code, then traced the cause to the "#" in the parent folder name `D:\Do_AN\WEB\PA#`: HEAD 4a63a88, built unchanged in scratch folders, failed in a path with "#" and built in one without it, so the failure came from the folder name, not from the move. The team renamed the parent folders (PA# → PA, PA#2 → PA2, PA#3 → PA3) outside the repository; the build in client/ then exited 0 and created client/dist/index.html, and `npx vite preview` rendered /#/, /#/advice and /#/review with no console errors. Other checks run by the assistant: V1–V4 pass (42 staged R lines only, rename 100%, 0/0 line changes, root and client/ contents as expected); V5 pass (client/node_modules/ and client/dist/ ignored).

Rejected: None — the renames were committed exactly as the assistant staged them. Fixing the build by editing the `?no-inline` imports was not done, because it would have mixed content changes into the move commit.

### 2026-12-02 — Writing the PA#3 API contract (docs/api/ and FRONTEND.md)

Tool: Claude Code (Claude Opus 5.5)

Asked for: Write the PA#3 API contract in docs/api/ (every endpoint of the main flow G1–G11 with fields, limits, Vietnamese messages, status codes, seed data and checked examples) and start FRONTEND.md with the Team and Demo accounts sections, before any mock or front-end code (full prompt in brief.md, Prompt 3).

Kept: docs/api/README.md and ten resource files (01-auth.md to 10-admin.md) with 28 endpoints and 151 examples, the seed data and the example run order; FRONTEND.md with the Team and Demo accounts sections. The team accepted the assistant's own choices that the brief leaves open: the proposal, payment, job and reminder e-mail status names; make-up in the 60 minutes before the shoot; the 12:00–13:00 break; the extra seed people and bookings GS-1021 to GS-1023; the test gateway routes /#/test-payment/<id> and /#/payments/<id>; and the sample images at /samples/sample-<id>.svg.

Changed: An independent review in a separate session (Prompt 4) found four rules that contradicted the checked examples or left a reachable error without an answer: 06-payments.md said every payment answer carries a short booking, but the three payment-start examples do not; 01-auth.md said only demo accounts can sign in, but the example "Phương signs in with the new account" expects 200; the photo selection had no 409 for a booking still in Chờ cọc 30%; extraIds forbade the same id twice with no message for it. It also found three smaller gaps: a payment still waiting when its booking is cancelled, two new Admin e-mails giving the same id, and the order of reasons in a clash message. The explanation of a decline used two invented keys (newMessage, proposalStatus). The team had the original session fix these (Prompt 5) before the first commit, without changing any example. Checks run after the fix: contract-check.mjs against an empty port reported 151 examples in 11 files, the sign-in example at 01-auth.md:40, every endpoint in the table has an example (28/28) and no structural error (all 151 FAILs were refused connections, as no mock exists yet); 302 http/sh blocks, the same count as before the fix; git status listed only docs/api/ and FRONTEND.md. Committed as 3afb896.

Rejected: Two review findings. Moving the remainder-payment examples after the photo choice, because it would reorder many examples and the run order, and README already says the app offers the remainder after the choice. Tying the paid make-up extra to a make-up milestone, because it lies outside the story. The team also did not add a sixth demo account to send a successful decline: the checker compares only status codes and field names, the decline body is already sent by the 409 example, and every demo account adds a full pass over the routes for the grader; the decline is checked in the browser walk of G6 instead.

### 2026-12-02 — Independent review of the API contract and the fixes

Tool: Claude Code (Claude Opus 5.5)

Asked for: Review the API contract independently before it is committed, against the brief, the rubric and the course checker, and list must-fix, should-fix and nit findings (brief.md, Prompt 4); then fix the findings the team accepted (brief.md, Prompt 5).

Kept: The review's verdict (commit after the must-fix items), its four must-fix findings, should-fix findings 6 and 7, nit 9, and its advice to leave the decline example out and rewrite the decline explanation in the real answer shape. The fix session's edits to docs/api/ as reported; the team read each edited line in the files and re-ran the checker (results in the entry above).

Changed: None. The fix session also reworded three related sentences (01-auth.md success line, README lines 323 and 325) so the same rule reads the same everywhere; the team read them and kept them.

Rejected: Review findings 5 and 8 (reasons in the entry above).

### 2026-12-02 — Writing the mock API (mock/server.mjs and mock/data/), its review and the contract clarifications

Tool: Claude Code (Claude Opus 5.5)

Asked for: Write the mock API (mock/server.mjs and mock/data/) from Node built-ins only, following docs/api/ exactly, with the normal, slow, error and empty modes and one log line per request, so that the course checker passes on every example (brief.md, Prompt 6); review the mock independently (brief.md, Prompt 7); then clarify the contract points the review found (brief.md, Prompt 8).

Kept: A mock built from Node built-ins only: mock/server.mjs (start-up, MOCK_MODE normal/slow/error/empty, router, one log line per request), mock/handlers.mjs (one handler per endpoint, checks in the order 401, 403, 404, 400, 409), mock/schedule.mjs (milestones, clash reasons, suggestions), mock/store.mjs (loads mock/data/ into memory), mock/util.mjs (error shape, validation, times, multipart parsing) and eleven JSON files in mock/data/ with the README section 5 seed and the 02-catalog.md answer. The assistant's own checks: contract-check on a fresh mock 151/151, 0 FAIL, exit 0, also with --strict-values and again after a restart; slow, error, empty and restart probes; a decline followed by a new proposal and agreement; node --check on all five .mjs files; git status showing only mock/. Committed as 35150e7.

Changed: The mock's assistant reported that docs/api/04-schedule.md:61 named a top-level `busy` field in GET /api/resources while the example has busy lists only inside staff[] and rooms[]; a front end reading the table would draw every person and room as free. The independent review (Prompt 7, mock on port 3002) agreed, found the seed, the modes, the G1–G11 rules and malformed requests all correct, and reported five edge cases in the mock (times near midnight shown as -00:30 or 25:30, a 400 with a combined error listing only one field, a request note counted after trimming, the year 0096 read as 1996, e-mail length counted in UTF-16 units). The team had the mock's session clarify the contract (Prompt 8) without changing the mock: `staff[].busy`, `rooms[].busy` in 04-schedule.md; a preferred start from the opening time up to before the closing time (08:00 to 19:30, 20:00 refused) in 03-conversations.md; the e-mail part of a new Admin id in lower case in 10-admin.md and README.md; one `## Changes` line in each edited file. Checks run by the team: contract-check on a fresh mock, before and after the clarifications, 151/151 and exit 0 (also with --strict-values before); GET /api/catalog about 155 ms in normal and about 2010 ms in slow; in error mode sign-in 200 and every other request 500 SERVER_ERROR; in empty mode catalogue, bookings and resource lists []; PATCH /api/bookings/GS-1022 with a bad date, a bad time and a cancel returned 400 with only fields.status, confirming the review's combined-error finding; git diff of docs/api/ limited to the four edited files, mock/ unchanged. Committed as ef1c728.

Rejected: The five edge cases are left in the mock for now: the front-end forms cannot send those inputs (times outside opening hours, malformed dates, over-long e-mails), and the combined-error case is rare because the form validates each field before sending. The review also suggested writing two more mock choices into the contract (joining a room's touching busy periods, whether the declared file type must match the file's first bytes); the team did not, because the front end does not depend on them.

### 2026-12-02 — Front-end foundation: proxy, API client, auth, routing and shared states

Tool: Claude Code (Claude Opus 5.5)

Asked for: Build the front-end foundation in client/: the /api proxy, one API client, the auth context and hook, sign-in, role-based routing, a not-found screen and the shared loading, error and empty states, so that later tasks only add screens on top of it (full prompt in brief.md, Prompt 9).

Kept: The /api → http://localhost:3001 proxy in server.proxy and preview.proxy; one API client (client/src/api/client.js: apiRequest, ApiError with status, code, message and fields, a 401 listener that skips sign-in); one auth context with AuthProvider and useAuth, the session kept in localStorage and cleared only by a 401 or by signing out; useApiData(path) with an abort in the effect's cleanup, retry and setData; LoadingState, ErrorState (Thử lại) and EmptyState; HashRouter routes /, /sign-in, /customer, /admin, /staff, /superadmin and a not-found screen, guarded by RequireRole (sign-in and back through location state, a no-access screen for another role); the sign-in screen with the limits and messages of 01-auth.md; a header with the role home link, the user's name and Đăng xuất; FRONTEND.md sections 2, 4 and 6. The PA#2 routes /advice and /review were removed from App.jsx and Layout.jsx; their files were kept. Committed as ac475c0.

Changed: None to the code. The assistant chose to send a user to their own role home after sign-in when the remembered route belongs to another role (getSignInTarget in client/src/auth/roles.js); the team accepted it, because the grader signs in with each demo account in turn and each must land on its own home. Checks run by the assistant: npm run lint and npm run build exit 0; POST /api/auth/login as linh returns 200 through the preview (4173) and the dev server (5173); in the in-app browser on the preview with a fresh mock, all five demo accounts land on their role home, sign-out works, /#/admin signed out goes to sign-in and back after thao signs in, linh on /#/admin sees the no-access screen, /#/no-such-page shows not-found, a reload of /#/customer keeps the session, a wrong password shows the API's message and keeps the e-mail, empty fields show one message per field; at 360 px no horizontal scroll and 44 px targets; the mock's log shows 7 lines, all POST /api/auth/login, none repeated; git diff -- docs/api mock empty. Checks run by the team: npm run lint and npm run build exit 0 again; read client.js, useApiData.js, AuthProvider.jsx, RequireRole.jsx and roles.js; git status limited to client/ and FRONTEND.md. Not run yet: slow, error and empty modes, because no data screen uses the shared states yet.

Rejected: None. Two problems the assistant reported are left for the G1 task: the home page's Nhận tư vấn link still points to the removed /advice route and now opens the not-found screen, and the home page's document.title stays on the other screens.

### 2026-12-02 — Stage 1: G1 and G3 screens

Tool: Claude Code (Claude Opus 5.5)

Asked for: Build stage 1 of 4 of the main-flow screens: G1, the home page and catalogue on the API, and G3, the customer chat with the booking request form, then stop for the team to review and commit (full prompt in brief.md, Prompt 10).

Kept: The home page rebuilt on GET /api/catalog (services, packages, prices, extras, sample illustrations copied to client/public/samples/, reviews) with loading, error with Thử lại and empty states; the home chat box with no demo conversation and no /advice link (sign-in link for visitors, a link to /#/customer/chat for customers, a note for other roles); a link from /#/customer to the chat; /#/customer/chat with the customer's own conversation, messages with sender and time, proposals with their milestones in words, a chat message form and a booking request form (shoot type and extras from the catalogue, date, time 08:00–19:30 on :00/:30, note) using the contract's limits and messages; usePageTitle on every screen, so the home title no longer stays on other screens; the FRONTEND.md route rows. Committed as 0617181.

Changed: The assistant fixed two of its own problems during its checks: the chat screen's Thử lại first left the request form's catalogue error in place and now reloads every failed part, and a 22 px back link at 360 px now uses the nav-link class. Checks run by the assistant: npm run lint and npm run build exit 0; the G1 and G3 walk on vite preview with a fresh mock (catalogue as a visitor, sign-in as linh, a chat message and the request Tốt nghiệp cá nhân, 24/10/2026, 09:00, make-up appear from the 201 answers); routes opened directly, after a reload and through sign-in and back; slow, error and empty modes; no horizontal scroll, one h1 and labels at 360, 768 and 1280 px; every request in the mock's log is in the contract, none repeated; git diff -- docs/api mock empty. Checks run by the team: npm run lint and npm run build exit 0 again; read CustomerChatPage.jsx and BookingRequestForm.jsx and compared the form messages with 03-conversations.md; walked the same G1 and G3 steps in the in-app browser on a fresh mock; at 360 px on / and /#/customer/chat no horizontal scroll, one h1, no inner scroll column, 44 px buttons; the mock's log had only contract requests. Not run again by the team: slow, error and empty modes.

Rejected: None. Left as known limits, to be listed in FRONTEND.md section 5: a customer cannot read the opening hours (GET /api/settings is Superadmin only), so the form uses the seed hours 08:00–20:00 the contract states; there is no endpoint to start a conversation, and linh has the seed conversation c-linh. The unused PA#2 files are left for stage 4 to delete.

### 2026-12-02 — Stage 2: G4, G5 and G6 screens

Tool: Claude Code (Claude Opus 5.5)

Asked for: Build stage 2 of 4 of the main-flow screens: G4, the Admin conversation list and conversation; G5, the resource calendar, clash check and proposal; G6, the customer's agree or decline and Tạo booking, then stop for the team to review and commit (full prompt in brief.md, Prompt 11).

Kept: The admin home link to the conversation list; /#/admin/conversations (customer, topic, last message, status in words, a link to each conversation) on GET /api/conversations; /#/admin/conversations/:id with the messages and a reply form; the resource calendar for the requested day on GET /api/resources, with every busy time written as text and the clashing busy time marked in words; the clash check on POST /api/schedule/check (clash or not, every reason, the milestones and the free times in words, a button that fills the proposal form with a free time); the proposal form on POST /api/conversations/:id/proposals showing the 409 message; Đồng ý and Từ chối on a waiting proposal in the customer chat on POST /api/proposals/:id/answer; the booking form with Tạo booking disabled and the reason beside it until the customer agrees, then POST /api/bookings showing GS-1024 (Chờ cọc 30%, price, deposit, remainder), read again with GET /api/bookings/:id after a reload; the new rows in FRONTEND.md section 4. Stage 1 files changed where this stage needed it: App.jsx, AdminHomePage.jsx, ChatMessage.jsx, ChatMessageForm.jsx, CustomerChatPage.jsx, customer-chat.css, format.js. Committed as ad19164.

Changed: The assistant fixed three of its own problems during its checks: an old 409 message stayed on the proposal form after a free time refilled it; the booking panel said the conversation already had a booking right after creating one; in slow mode the people and room fields said to choose a day while the calendar was still loading. Checks run by the assistant: npm run lint and npm run build exit 0; the brief's walk on vite preview with a fresh mock (the 09:00 check shows "Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00." with 14:00 and 18:00 free, a 09:00 proposal refused with the 409 message, the 14:00 proposal, Linh agrees, Tạo booking creates GS-1024 Chờ cọc 30%, 1.800.000đ / 540.000đ / 1.260.000đ) and a second walk where Linh declines first and agrees to 18:00; routes opened directly, after a reload and through sign-in and back, an unknown id shows the API's 404; slow, error and empty modes; no horizontal scroll, one h1 and labels at 360, 768 and 1280 px; every request in the mock's log is in the contract, none repeated; git diff -- docs/api mock empty. Checks run by the team: npm run lint and npm run build exit 0 again; the same walk in the in-app browser on a fresh mock, with Đồng ý pressed by keyboard, ending in GS-1024 with the same amounts; linh opening /#/admin/conversations sees the no-access screen; at 360 px on both admin screens no horizontal scroll, one h1, no skipped heading, no inner scroll column, 44 px controls; the mock's log had only contract requests. Not run by the team: Thử lại on the conversation list in error mode.

Rejected: None. Accepted as the assistant chose them: people and rooms come from GET /api/resources for a day, because the contract has no staff list; the extras the customer asked for are not ticked in the booking form, because the Premium package already includes make-up and the contract's GS-1024 has no extras; the proposal text is prefilled from the API's suggestion and stays editable; the proposal form is replaced by a sentence while an answer is awaited or after agreement, since the API would answer 409. Left for stage 4: a link from the booking block to the admin booking detail; the conversation list shows "Chưa có tin nhắn." when the newest message has no text.

### 2026-12-02 — Stage 3: G7 and G9 screens

Tool: Codex (Codex-6.2-sol)

Asked for: Build stage 3 of 4 of the main-flow screens: G7, Lịch chụp của tôi with reminders, the booking detail and the deposit through the test gateway, and G9, the photo choice, the remainder payment and Nhận ảnh, then stop for the team to review and commit (full prompt in brief.md, Prompt 12; the prompt was written for Claude Code and given to Codex unchanged, so its report template still names Claude Code).

Kept: A link to Lịch chụp của tôi on the customer home and a link to the booking in the customer chat once the API returns its bookingId; /#/customer/bookings with each booking's status and payment status and the reminders (GET /api/reminders: when each goes out, its channels, its e-mail status); /#/customer/bookings/:id with package, shoot type, price, 30% deposit, remainder and the agreed milestones (who, what, where, from–to), the deposit started with POST /api/bookings/:id/payments and followed to the redirectUrl; the test gateway /#/test-payment/:paymentId titled Thanh toán thử nghiệm, with a successful and a failed payment (POST /api/payments/:id/complete) followed to the returnUrl; the result /#/payments/:paymentId read from GET /api/payments/:id; the gallery (GET /api/bookings/:id/photos, choose up to the package limit with the count, PUT /api/bookings/:id/selection), the remaining 70% paid the same way, the final file link and Nhận ảnh (POST /api/bookings/:id/receive); getSignInTarget in roles.js treats the two payment routes as the customer's; the FRONTEND.md rows with their "after G6/G7" notes. Committed as 3fd13e9.

Changed: None to the code after the assistant's report. Checks run by the assistant: npm run lint and npm run build exit 0; the brief's walk on vite preview with a fresh mock from Linh's request to GS-1024, then a failed deposit that left the booking Chờ cọc 30%, a successful one (Đã đặt lịch), the reminder at 13:00 on 23/10/2026, P01 and P03 saved (2/30), the remainder paid and Nhận ảnh giving Hoàn thành, with the photo upload (as tuan) and the final link (as thao) sent outside the app because their screens come in stage 4; routes opened directly, after a reload and through sign-in and back, the API's 404 on a fresh mock; slow, error and empty modes with Thử lại working after a restart; no horizontal scroll and one h1 at 360, 768 and 1280 px; 59 requests in the mock's log all in the contract; the course checker 151/151; git diff -- docs/api mock empty. Not run by the assistant: the W3C checker. Checks run by the team: npm run lint and npm run build exit 0 again; read the payment forms and the roles.js change; on a fresh mock, GS-1024 created through the contract endpoints by a script, then G7 and G9 walked in the in-app browser as linh (failed then successful deposit, reminder, 2/30 saved, remainder 1.260.000đ paid, Nhận ảnh gives Hoàn thành), with the upload and the final link sent outside the app; at 360 px on the four new screens no horizontal scroll, one h1, no skipped heading, labelled inputs, 44 px controls; the app's requests in the mock's log were all in the contract and none repeated.

Rejected: None. Accepted as the assistant chose it: the remainder payment button appears only after at least one photo is saved and no change is unsaved, following the brief's G9 order, although the payment API itself checks only the booking and payment status.

### 2026-12-02 — Stage 4: G8, G10 and G11 screens and finishing

Tool: Codex (Codex-6.2-sol)

Asked for: Build stage 4 of 4 of the main-flow screens: G8, the staff jobs and the preview upload; G10, the Admin booking list and detail with rescheduling, cancelling and the final file link; G11, the Superadmin Admin accounts and settings; then finish the app: three small fixes found in the team's review of earlier stages, deleting the PA#2 files nothing imports, and completing FRONTEND.md sections 4, 5 and 7 (full prompt in brief.md, Prompt 13; the prompt was written for Claude Code and given to Codex unchanged, so its report template still names Claude Code).

Kept: /#/staff with each job's date, time, place and booking and a status form (GET and PATCH /api/jobs); /#/staff/bookings/:id/photos with the current previews and a multipart upload form that refuses a wrong type, a wrong file signature, a file over 5 MB, no file or more than 10 files before sending; /#/admin/bookings with customer, date, status and payment status; /#/admin/bookings/:id with details and milestones, a reschedule form showing the 409 clash reasons, a cancel step confirmed on the page and the final file link form; /#/superadmin/admins with the list and a create form; /#/superadmin/settings with opening hours and the reminder lead time; links from the Admin and Superadmin homes; the three fixes (a link from the conversation's booking block to the Admin booking page, a neutral line when the newest message has no text, the hero sign-in line shown only when signed out); 23 unused PA#2 files deleted; FRONTEND.md section 4 complete, section 5 with the line the prompt asked for, section 7 listing the two known gaps. Committed as 4c92a61.

Changed: The assistant removed the fixed 08:00–20:00 hours from the customer request form, so after G11 changes the closing time the form still sends any :00 or :30 time and shows the API's field message when it is outside the current hours; the team accepted this because the contract gives customers no way to read the hours. Checks run by the assistant: npm run lint and npm run build exit 0; two app-only walks of G1–G11 on vite preview, each on a fresh mock (177 requests, all in the contract); the nine stage 4 route and account pairs opened directly, after a reload and through sign-in and back; slow, error and empty modes on the six new data screens; 69 account, route and width combinations at 360, 768 and 1280 px with no horizontal scroll and one h1; the course checker 151/151; git diff -- docs/api mock empty. Not run by the assistant: the W3C checker. Checks run by the team: npm run lint and npm run build exit 0 again; no remaining import of a deleted file; on a fresh mock in the in-app browser, tuan saved a job as Đang thực hiện and an upload to the completed GS-1021 showed the API's 409 message; thao saw three bookings, GS-1022 at 10:00 was refused with "Không đổi được giờ: Phòng A bận 09:00–11:30, trùng giờ chụp 10:00–11:00.", 18:15 was refused before sending, 18:00 was saved, and GS-1023 was cancelled after the on-page confirmation; superadmin saw the field messages on an empty form, the duplicate e-mail message for thao, created Phương, and saved a closing time of 21:00 with a 36-hour reminder; at 360 px on the six new screens no horizontal scroll, one h1, no skipped heading, labelled inputs, 44 px controls; the mock's log had only contract requests and none repeated.

Rejected: None. Section 5 of FRONTEND.md still says no product-owner decision is relied on; the team has to confirm that line before submitting. The empty client/src/data/ folder left by the deletions is not tracked by git and is to be removed before packing the zip.

### 2026-12-02 — Fixing stale src/ paths in the PA#2 notes and AGENTS.md

Tool: Claude Code (Claude Opus 5.5)

Asked for: Update the paths left from before the move into client/ in PROTOTYPE.md, docs/design.md and AGENTS.md, as a separate change before the final review (asked in chat; not a prompt in brief.md).

Kept: PROTOTYPE.md now names client/src/assets/Background_final.jpg, client/public/samples/ for the six sample illustrations (the copies in src/assets/ were deleted in stage 4) and client/src/styles/tokens.css; docs/design.md names client/src/assets/fonts/ and client/src/styles/tokens.css; the AGENTS.md line telling readers to treat client/ paths as root paths until the move landed was removed, because the move is committed (4dc14b4).

Changed: None. Checks run by the team: git diff shows only these five path changes and the removed line; ls client/public/samples lists the six SVG files named in PROTOTYPE.md.

Rejected: None.

### 2026-12-02 — Independent final review of G1–G11

Tool: Claude Code (Claude Opus 5.5)

Asked for: Review the whole finished front end at once, the way the lecturer will grade it, without changing any file: lint and build, one walk of G1–G11 through the app's own links and buttons on a fresh mock, every route in FRONTEND.md section 4 as its role at 360, 768 and 1280 px, the slow, error and empty mock modes, code consistency across the four stages, and the documents and history; then list what must change before submitting (full prompt in brief.md, Prompt 14).

Kept: The verdict "submit after the must-fix items" and the findings the team turned into the fix list. The self-assessment was still the PA#2 one (the must-fix; the team wrote the PA#3 one). On a conversation without a booking request, the clash-check form showed "Vui lòng chọn nhiếp ảnh gia." and "Vui lòng chọn phòng chụp." tied to no control, and the date chosen at the calendar did not reach the form. client/src/index.css (the unused Vite file), a raw 1680px in the home hero padding and two off-scale spacing values broke the AGENTS.md CSS rules. The stage 4 forms left focus on the button after an error. Every page logged a 404 for /favicon.ico. README.md was the Vite template and the empty client/src/data/ was still on disk. The prompts after Prompt 13 were missing from brief.md (Prompts 14 and 15 are added with these entries). Checks run by the assistant: npm run lint and npm run build exit 0; the course checker 151/151 with 28/28 endpoints; the G1–G11 walk (94 requests, all in the contract, none repeated; 67 screen changes, each by a link or a form submit); 102 route measurements opened directly and after a reload; the three mock modes on every data screen with no console error; no horizontal scroll and one h1 on every route at the three widths; the rendered HTML of 36 screens saved outside the repository for the team.

Changed: The review reported that 6e5a106 reworded the Asked for lines of nine earlier entries in one commit after stage 4, against the AGENTS.md line "Asked for is the prompt actually given, not a rewritten summary". The rewording was the team's own choice (each line now states what the prompt asked for and points to the full text in brief.md), so the team changed the AGENTS.md template to match in 5d3dcb3 instead of undoing it.

Rejected: Two nits were left as they are. Labels such as status chips use 14 px caption text; the review was not sure the 16 px body-text rule covers labels. The same helpers are written twice across stages and the forms use two styles; no rule is broken. Changing either on the last day would touch many screens.

### 2026-12-02 — Fixing the final review's findings

Tool: Claude Code (Claude Opus 5.5)

Asked for: Fix six findings of the final review, each as a small change that leaves the rest of the app alone: tie every clash-check message to a control on the page and share the calendar's date with the clash check (F1); remove the unused Vite CSS and put the home hero spacing on the token scale (F2); move focus after an error in the stage 4 forms (F3); link the favicon (F4); replace the Vite README (F5); remove the empty client/src/data/ (F6); then stop so the team can review and commit (full prompt in brief.md, Prompt 15).

Kept: F1, a new tieResourceErrors in client/src/utils/schedule.js: while the people and room lists are not loaded, their messages move to the date field ("Chọn ngày để tải nhân viên và phòng."), and the calendar and the clash-check form share one date, with one GET /api/resources per day. F2, index.css deleted; the hero uses padding-inline var(--space-6) with a 1680px max-width on .hero-row; line 273 uses --space-8. F3, useManagementFields keeps a ref per field and moves focus to the first field with an error, or to the form's role="alert" area after a 409. F4, the favicon link in client/index.html. F5, a short README pointing to FRONTEND.md, docs/api/README.md and AGENTS.md. F6, the empty folder removed (not tracked, so in no commit). Committed in the five commits just before this entry.

Changed: One value stays off the scale: padding-top calc(var(--space-8) * 2) in tokens.css, because the nearest step put the hero heading under the header from 1280 px; it carries a comment, as AGENTS.md asks. A date typed in the clash-check form reaches the calendar when the field loses focus, not on every key, so a half-typed year sends no request. Checks run by the assistant: npm run lint and npm run build exit 0; on c-quoc-bao each message tied to its control with focus on the date; G5 on c-linh unchanged (09:00 refused with "Mai bận 08:00–12:00, trùng giờ makeup 08:00–09:00."); document.activeElement after each error in the four forms; home-page positions at 360, 768, 1280 and 1920 px moved at most 8 px; no horizontal scroll and one h1 on seven routes at the three widths; slow, error and empty modes on c-linh; 64 mock requests, all in the contract. Checks run by the team: npm run lint and npm run build exit 0 again; in the in-app browser on a fresh mock, an empty clash check on c-quoc-bao tied the three messages to the date, time and package fields with focus on the date; choosing 24/10 at the calendar and pressing Xem lịch set the form's date and showed the five selects; an empty create-Admin form put focus on Họ tên, and thao's e-mail gave the 409 with focus on the message and the typed values kept.

Rejected: In empty mode the message "Vui lòng chọn gói chụp." is tied to no control, because the package select is replaced by "Danh mục chưa có gói chụp nào."; it happens only with an empty catalogue, outside the main flow, so it is left. The favicon stays the Vite logo already in client/public/.

## PA#4

### 2026-12-23 — C8b-R reminder tests

Tool: Codex (GPT-6.2-Sol)

Asked for: Add two C8b-R files on e5806db, run RED on a disposable database, and stop for review. The handoff reference is PA4_C8b_Tests_Only_v1.md. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C8b-R, then explicitly authorized staging and committing only server/test/c8b-reminders.test.js and server/test/support/c8b-fixtures.js. The approved commit is b8762baea23df0ddd07abe6d60dad3089e1954de. The user separately authorized this log entry and directed the assistant to stop before implementation.

Changed: No test changes were requested after review. Assistant checks on Node 22.24.0 and PostgreSQL 17.12 found all 14 new tests RED at the authenticated GET /api/reminders positive control, which returned 404 instead of 200. The full run had 169 passes and the same 14 expected failures. The assistant checked the staged and unstaged server/test diffs before staging and verified that the commit adds only the two approved paths. SMTP listener preflight covered acceptance, refusal, and disconnect after DATA.

Rejected: The review did not identify a rejected change. The RED run did not reach the reminder worker assertions. No implementation, Mailpit, or end-to-end delivery result was claimed.

### 2026-12-23 — C8b-G reminder implementation

Tool: Codex (GPT-6.2-Sol)

Asked for: Implement GET /api/reminders and npm run reminders from the approved C8b-R commit, preserve tests, contract and seed, and run GREEN on a disposable database. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C8b-G and authorized staging and committing only server/package.json, server/src/app.js, server/src/reminders.js and server/src/send-reminders.js. The approved commit is d8c30cd6dfda8801aa0b33cb310042a92da686fa. The user directed the assistant to keep this log unstaged and stop before C5a.

Changed: The committed R9 test for disconnect after DATA caught a delivery incorrectly treated as retryable. A loopback probe showed that Nodemailer used CONN for both an initial connection error and a disconnect after DATA. The assistant narrowed the retryable classification to positive evidence of refusal or a pre-delivery failure. The rerun passed all 14 C8b tests and all 183 tests on Node 22.24.0 and PostgreSQL 17.12. The assistant checked staged and unstaged test diffs and compared all 23 tracked test and helper blobs with their first committed versions.

Rejected: No change was rejected during the user review. The initial classification based on CONN alone was removed after the failed test. Mailpit and reminder creation or updates through the payment and booking-change flows were outside this check.

### 2026-12-23 — C5a-F1 reproduction and blocked disposition

Tool: Codex (GPT-6.2-Sol)

Asked for: Restore the original C5a RED commit and frozen production candidate in an isolated checkout, reproduce C5a-F1 on a disposable database, and stop before repairs. The user then requested this record and a review of the payment contract before edits. The exact chat prompts await filing and numbering in brief.md.

Kept: The original RED commit 551d7dc0225fac038c5f136e741940e4040bf7c6, its 15 test and helper blobs, the contract and seed, and the exact five-file candidate were preserved. The user decided to keep C5a blocked and preserve the original test and candidate. Neither the candidate nor any repair was staged, committed or integrated.

Changed: No candidate or test source was changed. Assistant execution on Node 22.24.0 and PostgreSQL 17.12 reproduced the original line 633 assertion. The standalone C5a run passed 15 of 16 tests, with GS-1019 winning 200 and the competing request receiving 409 after both requests were observed waiting for a lock. The date-only move changed bookings and jobs. The control changing the shoot time also changed booking_milestones. Both controls returned 200, advanced the schedule version from 1 to 2, and preserved the sent reminder. The full suite passed 122 of 122 when GS-1022 won in both launch orders.

Rejected: The passing full run was rejected as evidence that C5a-F1 was resolved. That run did not exercise the failing winner, and the standalone assertion interrupted its remaining post-race checks. No test adjustment, artificial write, winner selection or production fix was attempted. The disposable runtime was cleaned up. These are assistant checks.

### 2026-12-23 — Payment contract review and approval

Tool: Codex (GPT-6.2-Sol)

Asked for: Review the payment contract before edits, update only docs/api/06-payments.md and docs/api/README.md, and present the diff. After review, the user approved the contract and authorized staging and committing exactly those two paths. The exact chat prompts await filing and numbering in brief.md.

Kept: The approved contract commit is 5d259b4a24d5ca0c7d5a3ac556e5bd9e50ee776b. The decision on C5a is unchanged. C5a remains blocked with the original candidate and tests preserved separately. The user directed the assistant to record this approval and stop before C6a-R.

Changed: The contract now distinguishes verified possible debits from final failures and inconclusive results. It defines a durable booking-wide review hold without creating a receipt, clarifies terminal bookings and additional receipts, and describes repeat-start inputs and provisional same-machine sandbox defaults. Both files have dated Changes entries and setup notes. The assistant checked that existing fenced examples were preserved and that the staged diff contained only the approved contract paths.

Rejected: No post-review correction was requested. The review did not accept treating a verified possible debit as an ordinary unchanged response that could leave a retry available. No tests, implementation, seed, sandbox payment or provider acceptance check was run for this contract change.

### 2026-12-23 — C6a-R deposit start and payment read tests

Tool: Codex (GPT-6.2-Sol)

Asked for: Write tests for the E16 deposit start and E17 payment read cases independent of C5a, starting at contract commit 5d259b4a24d5ca0c7d5a3ac556e5bd9e50ee776b. Run RED on a disposable database and stop for review. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C6a-R and authorized staging and committing only server/test/c6a-payments.test.js and server/test/support/c6a-fixtures.js. The approved test commit is 0f077aa8f13d7a1a3f558d2699c5cc2d79a2e6e1. The user directed the assistant to keep this log unstaged, keep C5a blocked with its original test and candidate preserved, and stop before C6a-G.

Changed: No edits to the reviewed tests were requested. On Node 22.24.0 and PostgreSQL 17.12 all 11 new tests reached their positive HTTP control and failed as expected. E16 returned 404 where the test expected 201. E17 returned 404 where the test expected 200. The GS-1024 case first completed proposal, agreement and booking creation. The full run recorded 183 existing passes and the same 11 RED failures, with no skips, cancellations or todos. The assistant verified the original 23 test and helper blobs and the exact two staged additions.

Rejected: No review change was rejected. Move and cancellation cases, E18 confirmation and remainder processing were outside this slice. Assertions after the positive control and live sandbox behavior remain unverified. No production, contract or seed changes were included.

### 2026-12-23 — C6a-G deposit start and payment reads

Tool: Codex (GPT-6.2-Sol)

Asked for: Implement the C6a-R deposit start and payment read cases on 0f077aa8f13d7a1a3f558d2699c5cc2d79a2e6e1, preserve tests, contract and seed, and run GREEN on a disposable database. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C6a-G and authorized staging and committing only server/db/schema.sql, server/src/app.js, server/src/booking-reads.js, server/src/payment-view.js and server/src/payments.js. The approved commit is 7a051c2667f1e750c678a0dbe1e0d44da88393ac. The user directed the assistant to leave the log unstaged, keep C5a blocked, and stop before C6b-R.

Changed: E16 starts or continues a deposit and holds no calendar slot. E17 reads payments with role and ownership checks. The schema stores a private signed redirect so a continuation can reuse the original address. On Node 22.24.0 and PostgreSQL 17.12 the assistant ran 11 of 11 C6a tests and 194 of 194 total tests successfully. An offline probe checked the outgoing signature with a synthetic key, stable redirect after a configuration change, and refusal when opening hours make the slot unavailable. The assistant verified that all 25 test and helper blobs still matched their first committed versions and that only the five approved files were staged.

Rejected: No review change was rejected. E18, remainder payments, migration of existing databases and acceptance by the live sandbox were outside this check. No C5a candidate or test was changed.

### 2026-12-23 — C6b-R deposit confirmation tests

Tool: Codex (GPT-6.2-Sol)

Asked for: Write E18 deposit confirmation tests for cases independent of C5a from 7a051c2667f1e750c678a0dbe1e0d44da88393ac, run RED on a disposable database, and stop for review. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C6b-R and authorized staging and committing only server/test/c6b-deposit-confirm.test.js and server/test/support/c6b-fixtures.js. The approved commit is 765e6b7c098453ca33ef92baf688c542391044cb. The user directed the assistant to leave this log unstaged, keep C5a blocked with its original test and candidate preserved, and stop before C6b-G.

Changed: No edits to the reviewed tests were requested. On Node 22.24.0 and PostgreSQL 17.12, all 18 new tests successfully started a deposit via E16 and failed at the E18 positive HTTP control with 404 instead of 200. The full suite recorded 194 existing passes and the same 18 expected RED failures, with no skips, cancellations or todos. The assistant verified the original 25 test and helper blobs and the exact two staged additions.

Rejected: No change was rejected during review. E18 assertions after the positive control remain unverified. Move and cancellation flows through C5a, live sandbox acceptance and production implementation were outside this check.

### 2026-12-23 — C6b-G deposit confirmation

Tool: Codex (GPT-6.2-Sol)

Asked for: Implement E18 deposit confirmation from 765e6b7, keep tests, contract, seed and the C5a candidate intact, and run GREEN on a disposable database. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C6b-G and authorized staging and committing only server/db/schema.sql, server/src/app.js, server/src/booking-reads.js, server/src/payment-confirmation.js, server/src/payment-view.js and server/src/payments.js. The approved commit is 9a9f9f2d466021dbcb824a32771ba14e87d1c492. The user requested that this log remain unstaged.

Changed: E18 verifies gateway results and records receipts or review warnings. It rechecks the calendar and applies an eligible deposit with its jobs and reminder in one transaction. On Node 22.24.0 and PostgreSQL 17.12, 18 of 18 C6b tests passed in 5.64 seconds and 212 of 212 tests passed in 90.26 seconds. The assistant verified the 27 first-committed test and helper blobs, checked both test diffs and removed the disposable runtime.

Rejected: No change was rejected during review. The offline run used synthetic gateway settings. Live sandbox acceptance, C6c and C5a integration were outside the check. The existing submission ZIP was not regenerated for this checkpoint.

### 2026-12-23 — C6c-R remainder payment tests

Tool: Codex (GPT-6.2-Sol)

Asked for: Add C6c-R HTTP tests and a fixture from 9a9f9f2, run the focused RED and full suite on a disposable database, and preserve existing tests, contract, seed and the C5a candidate. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C6c-R and authorized staging and committing only server/test/c6c-remainder.test.js and server/test/support/c6c-fixtures.js. The approved commit is b948c5513295a7bffcd6ab2db5abd1a62aea475a. The user directed the assistant to leave this log unstaged and stop before C6c-G.

Changed: No post-review edits to the tests were requested. On Node 22.24.0 and PostgreSQL 17.12, all 11 new tests read the seeded deposit and saved a photo selection successfully, then received 404 at the authorized E16 remainder start where 201 was expected. The focused run took 1.95 seconds. The full run took 83.55 seconds with 212 existing passes and 11 expected RED failures, with no skips, cancellations or todos. The assistant verified the 27 original test and helper blobs, the five candidate C5a blobs and the exact two staged paths. The disposable runtime was removed.

Rejected: No change was rejected during review. Assertions after the E16 positive control, including E18 confirmation, review and photo receipt, were not reached. No implementation, sandbox payment or C5a integration result was claimed.

### 2026-12-23 — C6c-G remainder payment implementation

Tool: Codex (GPT-6.2-Sol)

Asked for: Implement initiation and confirmation of the remaining 70 percent from b948c55, preserve tests, contract, seed and the C5a candidate, and verify the change on a disposable database. The exact chat prompts await filing and numbering in brief.md.

Kept: The user reviewed and approved C6c-G and authorized staging and committing only server/src/app.js, server/src/payments.js and server/src/payment-confirmation.js. The approved commit is 30105f38fe92288e3a15d3fbf5fb70bd4927cc7a. The user directed the assistant to leave this log unstaged and stop after the checkpoint.

Changed: The API takes the remainder from the booking and checks the completed shoot and saved nonempty selection at initiation, continuation and confirmation. A verified receipt that can no longer be applied is kept for review. On Node 22.24.0 and PostgreSQL 17.12, the assistant verified 11 of 11 C6c tests in 2.41 seconds and 223 of 223 tests in 84.44 seconds. The assistant checked index and worktree test diffs, the 29 first-committed test and helper blobs and the five pinned C5a candidate blobs. The disposable runtime was removed.

Rejected: No change was rejected during review. The suite used synthetic gateway results. Live sandbox acceptance and the browser return flow were outside this check. The existing submission archive was not regenerated.

### 2026-12-23 — F1b VNPay browser return

Tool: Codex (GPT-6.2-Sol)

Asked for: Implement the signed VNPay browser return from 30105f3, keep C5a blocked, build the frontend, verify the return and stop for review. The exact chat prompts await filing and numbering in brief.md.

Kept: The user approved F1b and authorized committing only its nine frontend files and FRONTEND.md. The approved commit is fe87b0019865bfa9dfe9937b60a505be53b876fd. The user requested that this log remain unstaged and directed the assistant to stop before F1c.

Changed: The frontend now opens the allowed sandbox address in the same tab and sends the unchanged returned query through the authenticated confirmation API. The legacy local checkout route and its two components were removed after separate approval. npm run build succeeded with Vite 8.3.7 and included payment-return.html. All 14 Edge headless checks against the built frontend and a synthetic API passed, including exact query transfer, URL and storage cleanup, authentication, wrong role or customer, retry, expiry and reload.

Rejected: Automatic review initially held the deletion of two tracked demo files and the FRONTEND.md edit pending path-specific approval. The user provided that approval before those changes. No live gateway transaction or C5a integration was run. The existing submission archive was not regenerated.


#### PA4 retrospective additions — 2026-12-28 ICT

These additions address the review of `81ee540`. They describe evidence available today, not contemporaneous chat transcripts. For historical tasks, “Asked for” describes the documented purpose. “Changed” and “Rejected” distinguish recorded changes from limitations of this review. See [the prompt index](brief.md#source-and-coverage).

### 2026-12-28 — F1c client integration (23 December)

Tool: Codex

Asked for: Connect the private gallery and payment flows to Express (brief section 8).

Kept: The supplied request distinguishes synthetic gateway responses from a live sandbox run.

Changed: `4856863` records client payment and private gallery changes after the F1b return page.

Rejected: The request alone does not prove every browser flow passed or establish the original assistant session.

### 2026-12-28 — C5a handoff and integration (26–27 December, F-06)

Tool: Codex

Asked for: Trace the origin of the booking move and cancellation work.

Kept: The 23 December C5a-F1 entry remains the record of the blocked candidate.

Changed: Minh committed the tests at `30c334c` and integrated the move, cancellation and reminder code at `9dafd39`. The reviewer reports a match to the 23 December handoff.

Rejected: Git attribution alone cannot establish original authorship. The cited `551d7dc` did not resolve locally. Original author and file identity await confirmation from the preserved checkout.

### 2026-12-28 — Concurrent move verification (27 December)

Tool: Codex

Asked for: Check both possible winners of a contested slot.

Kept: The original failure remains documented under C5a-F1.

Changed: `8fbe561` adds winner-specific checks, a concurrent request pair and a control that changes the shoot time.

Rejected: A time-changing control cannot establish that date-only moves must rewrite milestone rows.

### 2026-12-28 — Reminder refusal after a move (27 December)

Tool: Codex

Asked for: Check the result of a definite SMTP refusal during a move.

Kept: The moved appointment determines the next reminder time.

Changed: `9c2143c` adds the R9 move and delivery regression test.

Rejected: This case does not establish that an uncertain SMTP delivery is safe to retry.

### 2026-12-28 — Date-only assertion correction (27 December, F-02)

Tool: Codex

Asked for: Explain the C5a-F1 failure at original line 633 when GS-1019 wins.

Kept: R7, the contract and the other assertions in this test stayed unchanged.

Changed: Minh changed the GS-1019 expected table list in `454b09d` before `9dafd39`. Only bookings and jobs must change. The date lives on the booking. Times, people and room stay the same, so booking_milestones can remain identical.

Rejected: The original replay reported 15/16. The integrated 244/244 result uses the revised expectation. Removing a required table change narrows the assertion without a rule change and remains a grading risk.

### 2026-12-28 — VNPay sandbox verification (28 December)

Tool: Codex

Asked for: Verify both installments and delivery for GS-1024.

Kept: The F1b synthetic checks remain separate.

Changed: `9898e6c` records successful sandbox deposit, remainder and final receipt in BACKEND.md.

Rejected: The later reviewer used simulated signatures. That review did not repeat the live payments.

### 2026-12-28 — Mailpit verification (28 December)

Tool: Codex

Asked for: Check reminder delivery, repetition and cancellation at `b4b456b`.

Kept: Each scenario started from its documented setup.

Changed: `d844072` records one GS-1022 message, no duplicate on the second run and none after cancellation before sending.

Rejected: These observations cover local Mailpit delivery only.

### 2026-12-28 — Browser walkthrough (28 December)

Tool: Codex

Asked for: Check selected role pages at 360, 768 and 1280 px.

Kept: The recorded check used the existing client build.

Changed: `3a3ad7d` records the tested pages and absence of horizontal overflow.

Rejected: This does not establish every write or sandbox payment at every width.

### 2026-12-28 — Restart persistence (28 December)

Tool: Codex

Asked for: Check saved state across an Express restart without reseeding.

Kept: The check used a chat message, a GS-1022 move and a private preview.

Changed: `3a3ad7d` records post-restart reads in BACKEND.md.

Rejected: The check covers the recorded data only.

### 2026-12-28 — History scan (28 December)

Tool: Codex

Asked for: Check repository history for exposed credentials.

Kept: The scan distinguished example placeholders from real credentials.

Changed: `3a3ad7d` records the text scan, branch coverage and placeholder finding.

Rejected: Binary content and live credential validation were outside the scan.

### 2026-12-28 — Prompt and log reconciliation (F-02, F-04–F-06)

Tool: Codex (GPT-6.3-Astra)

Asked for: Synchronize the PA4 prompt record and AI log.

Kept: Preserved earlier entries and the supplied Vietnamese compilation.

Changed: Replaced the PA3 working brief with the PA4 source index and appended retrospective entries after checking Git history and the assertion diff.

Rejected: Did not reconstruct missing turns, assign unverified tools or treat reviewer results as new runs.

### 2026-12-28 — Independent review of logic and flows (28 December)

Tool: Claude Code (Opus 5.6)

Asked for: Review `main` at `fb8d0ab` for flows that do not run smoothly: cancellations, moves, late or failed payments, two people acting at once and screens with old data. Report only, without code changes. The prompt is not copied in brief.md.

Kept: The report stays outside the repository, as the team asked. It holds 14 findings: 2 high (F01, F02), 6 medium (F03 to F08) and 6 low (F09 to F14). The team decided on 29 December to fix them in the order of the PA4 rubric.

Changed: No file of this repository. The review ran the API, the reminder worker and the client on a disposable database, with Mailpit and with gateway results signed by a test key.

Rejected: F03 is the only finding where the code broke the contract. The other 13 are gaps in the design, so the report does not call them failed rules.

### 2026-12-29 — Fix order for the review findings

Tool: Claude Code (Opus 5.6)

Asked for: Read the PA4 rubric and explain how to fix the findings of an independent review so that the fixes follow it (full prompt in brief.md, Prompt 9).

Kept: The order of the rubric for every server change: contract with a dated line, failing HTTP tests in their own commit, then code. The team then asked for the fixes in this order.

Changed: No file. The answer chose the findings to fix now and left scaling, retry and monitoring topics (F09, F12, F13, F14) for later.

Rejected: Editing a committed test to fit new behaviour, because the rubric replays each test file as it was first committed.

### 2026-12-29 — Jobs of a moved booking (F04)

Tool: Claude Code (Opus 5.6)

Asked for: Fix the review findings with the agreed process (full prompt in brief.md, Prompt 10). Purpose here: a booking whose shoot was done could be moved to a later day and its remainder paid before the new shoot, against R6.

Kept: The move of a finished shoot itself, which an earlier C5a test requires.

Changed: `2b29e2b` contract, `85c4940` tests (0 of 2 passed), `a379340` code. A move now sets the jobs of the booking back to `Chưa bắt đầu`.

Rejected: Refusing to move a booking after its shoot, because the earlier test accepts that move.

### 2026-12-29 — Schedule seen by the customer (F03)

Tool: Claude Code (Opus 5.6)

Asked for: Fix the review findings with the agreed process (full prompt in brief.md, Prompt 10). Purpose here: a customer could pay for a time that the Admin had changed while the old time was still on the screen.

Kept: Payment starts without a date and time still work, as the earlier C6a and C6c tests send them.

Changed: `6a7a3c8` contract, `a5f3bc9` tests (0 of 3 passed), `a2eefaf` code and `631c059` client. The client sends the date and time on the screen, and the server answers 409 with the new time when they are outdated.

Rejected: Making the two fields required, because it would break committed tests and other callers.

### 2026-12-29 — Settlement of payments under review (F01)

Tool: Claude Code (Opus 5.6)

Asked for: Fix the review findings with the agreed process (full prompt in brief.md, Prompt 10). Purpose here: a payment that needed review closed its booking for good, because nobody could record the outcome.

Kept: The rule that a booking moves only on money that the gateway has confirmed. The app still moves no money.

Changed: `2e4e473` contract, `552b072` tests (0 of 11 passed), `460d07e` code, `cb1039e` and `2736b2d` client. An Admin records that no money arrived, applies confirmed money after the slot is checked again, or records that the money was given back. The assistant tried these tests against a draft of the code before it committed them, then ran them from a clean copy of the test commit, where all failed. The schema became version 2, so an older development database must be replaced by a new empty one.

Rejected: An automatic refund through the gateway and a free choice of booking status by the Admin. The product owner has not confirmed the three outcomes.

### 2026-12-29 — Booking again after a cancellation (F02)

Tool: Claude Code (Opus 5.6)

Asked for: Fix the review findings with the agreed process (full prompt in brief.md, Prompt 10). Purpose here: a customer whose booking was cancelled or finished could never book again, because a conversation takes one agreement and one booking.

Kept: The old conversation, its agreement and its booking stay as they were. One conversation still leads to one booking.

Changed: `a7ceb64` contract, `54c75c5` tests (0 of 5 passed), `a8295ec` code, `9bd9b75` and `ca0200d` client. The assistant also tried these tests against a draft of the code before committing them, and the draft showed that one check of the list order was wrong, so it was corrected before the test commit. The contract checker then found a shoot type in the new examples that is not in the catalogue, corrected in `1f8c477`.

Rejected: Reopening the old conversation, and a new field that says a conversation has ended, because earlier tests compare the whole conversation.

### 2026-12-29 — Outdated screens and lost photo choices (F06, F10)

Tool: Claude Code (Opus 5.6)

Asked for: Fix the review findings with the agreed process (full prompt in brief.md, Prompt 10). Purpose here: a refused change left the old data and its button on the screen, and `Thử lại` cleared photos that were ticked but not saved.

Kept: One `Thử lại` for each screen. No request that changes data is repeated by itself.

Changed: `3a816e3` keeps ticked photos while the screen loads again and after a failed read, and offers no payment until the booking has been read. `a87bf6e` shows the reason of a refusal in a notice that takes the focus and reads the data again on the customer, Admin and staff screens.

Rejected: Reading the data at intervals. A clash of times keeps its place in the form, because it is about the values just typed.

### 2026-12-29 — Hints on the Admin and customer screens (F05, F07, F08, F11)

Tool: Claude Code (Opus 5.6)

Asked for: Fix the review findings with the agreed process (full prompt in brief.md, Prompt 10). Purpose here: the screens did not show payments to review in the booking list, what a cancellation means, a reminder that is out of date, or a make-up extra without an artist.

Kept: The server rules and the contract for these four findings did not change.

Changed: `7b8380e` marks bookings with a payment to review, `59920cb` explains a cancelled or reviewed booking and links to the chat, `19d6774` marks a sent reminder whose booking has changed, and `e144c19` warns the Admin about make-up.

Rejected: A second reminder e-mail after a move and a refusal of make-up without an artist. Both change the product and wait for the product owner.

### 2026-12-29 — Checks and records of the fixes

Tool: Claude Code (Opus 5.6)

Asked for: Fix the review findings with the agreed process (full prompt in brief.md, Prompt 10). Purpose here: check the final code and bring BACKEND.md, FRONTEND.md, brief.md and this log up to date.

Kept: No committed test was edited and no AGENTS.md rule was changed.

Changed: Results on Node 22 and PostgreSQL 17: 265 of 265 tests, 246 of 246 contract examples, a clean lint and build, and a browser run of the new screens with gateway results signed by a local script. The first version of the C5a test still passes 15 of 16, as before the fixes. BACKEND.md section 5 now gives a test name and requests for each rule.

Rejected: No claim about the live VNPay sandbox or a new Mailpit run, because neither was done.

### 2026-12-29 — Team review of the fixes

Tool: Claude Code (Opus 5.6)

Asked for: Record the team's decision on the fixes and prepare the open product questions (full prompt in brief.md, Prompt 11).

Kept: The team reviewed and approved the fixes `2b29e2b` to `ca0200d` and their records on 29 December 2026.

Changed: This log and brief.md only. The entry about the review of 28 December was missing and was added here.

Rejected: Counting the team's approval as an answer of the product owner. BACKEND.md section 10 still lists the points that only the product owner decides.

### 2026-12-29 — Reminders of finished bookings (F14)

Tool: Claude Code (Opus 5.6)

Asked for: Fix F14 and F13, update this log, commit, push and open a pull request (full prompt in brief.md, Prompt 13). Purpose here: a customer who already had the photos could still get an e-mail about the shoot when the reminder command had not run for a while.

Kept: A reminder that was sent stays in the customer's list. The order of the work was again contract, failing tests, code.

Changed: `6c683b7` contract, `b455b53` tests (0 of 2 passed), `d9fe8e3` code. The command leaves out bookings that are `Hoàn thành`, also when a booking finishes while the command runs, and the list no longer shows a reminder that will never go out. All 267 tests and 246 contract examples passed afterwards, and a run with Mailpit sent the reminder of GS-1022 once and none for the finished GS-1020.

Rejected: Changing the reminder when the customer presses Nhận ảnh, because the status of the booking already says enough and that request would then write to one more table.

### 2026-12-29 — Opening hours and existing bookings (F13)

Tool: Claude Code (Opus 5.6)

Asked for: Fix F14 and F13, update this log, commit, push and open a pull request (full prompt in brief.md, Prompt 13). Purpose here: the settings screen did not say what new opening hours mean for bookings that exist already.

Kept: The contract rule that existing bookings keep their times. The server did not change.

Changed: `85632a3` adds a note under the opening hours. A run against the API confirmed what it says: with an opening time of 11:00 the deposit of GS-1018 at 10:00 was refused. The assistant's own script for the contract checker had left out `10-admin.md` in the runs with a fresh seed for each file. It was corrected, and that file passed as well.

Rejected: A list of the affected bookings and a clearer reason for the customer, because both need a change of the contract. BACKEND.md section 10 names them, together with F09 and F12, which the team left for later.

## PA#5

### 2026-12-29 — N02: Create the shared dossier structure

Tool: Codex (GPT-6)

Asked for: Complete Nghị's first assigned task by creating `pa5/ai-dossier` from the latest `origin/main`, adding the empty harness sections and the PA#5 log heading, and pushing the branch.

Kept: The seven section names and their order from `PA5-TASKS.md`. Commit `4032a23` adds the headings without section text so each member can write their own sections.

Changed: None after the structure was drafted. Assistant checks: `git diff --check` passed, and `git show --stat --oneline 4032a23` confirmed that the first commit contains only `HARNESS.md`. The branch starts at `2c16448`, the fetched `origin/main`. Application tests were not run for this documentation change. Team review has not happened yet.

Rejected: None. No earlier log entry was edited.

By hand: None in this task; the assistant performed the repository operations and drafted this entry. Minh's review is pending.

### 2026-12-29 — N03 and N04: Trace the rules file and record its timeline

Tool: Codex (GPT-6)

Asked for: Trace the history of `AGENTS.md` and write the dated changes and their reasons in section 4 of `HARNESS.md`.

Kept: All 10 changes returned by `git log --follow --reverse --date=short --format='%h %ad %s' -- AGENTS.md`, from `e9c3157` to `88fca96`. Each row records its date, milestone, SHA, affected rules and reason. The assistant opened every rules-file patch and checked the related log entries.

Changed: Section 4 now distinguishes the five PA#2, three PA#3 and two PA#4 changes from the still-pending N05 work. It connects the spacing correction `4d592d2`, the log-template change `5d3dcb3` and the C5a preservation rules `88fca96` to their recorded evidence. Inspection of `6e5a106` confirms the older log rewrites; inspection of `454b09d` confirms the narrowed date-only assertion. Neither is described as an unchanged historical record. Assistant checks: `git diff --check` passed, the timeline has 10 rows and all seven section headings remain. Historical application checks were not rerun.

Rejected: None. Proposed N05 rules are labelled as pending, and `AGENTS.md` is unchanged.

By hand: None in this task; the assistant researched and drafted the timeline and this entry. Team review is pending.

### 2026-12-29 — Review of pull request 3 and corrections to the timeline

Tool: Claude Code (Opus 5.6)

Asked for: Review pull request 3, comment if something is wrong, then correct it on Nghị's behalf and merge it, so that the other members can start on their sections.

Kept: The structure and all ten rows of the timeline. The dates, commits and rule changes matched `git log` and each patch, every quoted log title exists, and no earlier log entry had changed.

Changed: `1a87c3a` adds two facts that the text had left out. `454b09d` changed the C5a expectation on 2026-12-27, one day before `88fca96` forbade it. `6e5a106` reworded nine PA#3 entries before the PA#3 archive was made, and a comparison found every line of that archive's log in the current file. `bb44408` names the log entry behind `4a63a88`. Reading the commit dates next to the text found the gaps; no automated check covers them.

Rejected: Merging the first version, because a reader could take the rule for a protection that had worked, and the rewording for a change after the hand-in.

By hand: Đạt asked for the review and decided on the corrections and the merge. The assistant read the diff, wrote the comments and the corrections, and ran the Git commands. Nghị and Minh have not reviewed the corrections yet.

### 2026-12-29 — D02 and D01: the C5a expectation and the red and green commits of the tests

Tool: Claude Code (Opus 5.6), one session for the prompt and the check, a separate one for the investigation

Asked for: Explain why the C5a expectation was changed in `454b09d`, and find the red and the green commit of every server test file (full prompt in brief.md, Prompt 14).

Kept: The findings of the report. A second run of all 22 pairs, of the C5a race and of two deliberate faults gave the same results.

Changed: `f335d64` corrects BACKEND.md. The entry "Checks and records of the fixes" says that the first C5a test still passes 15 of 16. That is true only when GS-1019 wins the race; when GS-1022 wins it passes 16 of 16. `20c9fc2` corrects the same sentence in PA5-TASKS.md.

Rejected: `551d7dc` as evidence, because it is not in this repository. The first attempt at the second run was also discarded: every file failed because of a mistake in the checking script, not in the code.

By hand: Đạt reviewed the prompt, asked for it in English, sent it to the separate session and brought back the report. Whether Minh or an assistant decided on `454b09d` is not confirmed yet.

### 2026-12-30 — D03 and D04: the incidents for the self-review

Tool: Claude Code (Opus 5.6), one session for the prompt and the check, a separate one for the investigation

Asked for: Verify four mistakes of the assistants with their commits and checks, and write the records for section 5 of HARNESS.md (full prompt in brief.md, Prompt 15).

Kept: The four incidents and the order of their evidence. A second run gave the same results: lint fails at `ff07823` and passes at `6434757`, and the contract checker gives 245 of 246 at `e144c19` and 246 of 246 at `1f8c477`. The first C5a test had given 15 of 16 nine times and 16 of 16 six times in task D02.

Changed: `bcbf909` adds section 5. The report found two mistakes that the assistant had made on 2026-12-29. `1f8c477` had also changed a correct topic in the contract, put back in `aef00e1`. The entry "Checks and records of the fixes" and BACKEND.md relied on a script that searched for `NOTE` while the tool prints `note`, so "no value notes" was wrong. `4a93cc7` corrects it. `a91b6b3` changes the rule proposals in PA5-TASKS.md.

Rejected: Two more candidates, `9dafd39` and `454b09d`, because nothing proves that an assistant did that work. Minh has to answer. The text does not say that a rule was added, because AGENTS.md has none of the four yet.

By hand: Đạt approved the four incidents and the prompt, sent it to the separate session, brought back the report and approved the six commits.

### 2026-12-30 — Correction of the previous entry: the commit of the contract fix

Tool: Claude Code (Opus 5.6)

Asked for: Create and push the six approved commits of D03 and D04.

Kept: The text of the five commits `4a93cc7` to `cbcb461`, except for one commit id.

Changed: The previous entry says that `aef00e1` puts the topic back. That is wrong. The edit of the contract failed because the script expected other line ends, and the script then went on and committed the rest with the id of an older commit. Reading the output before the review showed it. `8cf312e` now holds the contract fix, and `36c83f8` and `1ad8db1` correct the id in BACKEND.md and HARNESS.md.

Rejected: Rewriting the pushed commits, because the team does not amend or force-push.

By hand: None for this correction. Đạt had approved the six commits before.

### 2026-12-30 — Minh's answer on the changed C5a expectation

Tool: none for the decision. Claude Code (Opus 5.6) wrote this entry.

Asked for: Record who proposed the change in `454b09d`. The entry on D02 and D01 had left the question open.

Kept: Minh's answer. Minh proposed the change, because C5a was blocked and the expectation was wrong: when GS-1019 wins, only the date changes.

Changed: `9d24919` says so in BACKEND.md. The older entry "Date-only assertion correction" has `Tool: Codex`. `c305690` had shortened that line from "Original tool unconfirmed. Retrospective review by Codex.", so it does not show who decided. Minh will give the reason in section 2 of HARNESS.md.

Rejected: `454b09d` as a mistake of an assistant in section 5. `9dafd39` stays out as well until Minh says who wrote it.

By hand: Minh gave the answer, and Đạt passed it on.

### 2026-12-30 — Independent review of pull request 4

Tool: Claude Code (Opus 5.6), a separate agent that had not written the text

Asked for: Review the whole diff of pull request 4 against the review list before the merge. Đạt decided that an independent review takes the place of a teammate's approval for his pull requests.

Kept: The evidence. Every commit named in the text exists and shows what the text says, all 22 rows of the test table match the history, and the corrected contract value is right.

Changed: Two blocking findings. A sentence in section 4 of HARNESS.md had become false, corrected by `d93439e` in PA5-TASKS.md, and the milestones of section 5 were not explained, corrected by `63fcb65`. Smaller ones: `3ee68e7`, `c0fc05a` and `cc4a487` make a sentence exact in BACKEND.md, the contract and brief.md, and `a47e4dc` records the way of reviewing. The entry on D03 and D04 says that the words "no value notes" came from "Checks and records of the fixes". They stood only in BACKEND.md.

Rejected: Splitting `20c9fc2` and `a91b6b3`, which hold more than one concern, because pushed commits stay as they are.

By hand: Đạt decided on this way of reviewing and on the merge after it. An assistant did the review. No teammate has approved the pull request.

### 2026-12-30 — Second round of the review of pull request 4

Tool: Claude Code (Opus 5.6), the same separate agent

Asked for: Check the corrections of the first round and look for new mistakes in them.

Kept: The corrections of the first round. The reviewer found all eleven findings closed.

Changed: The previous entry says that every commit named in the text exists. `551d7dc` is the exception: it is not in this repository, and BACKEND.md says so. The reviewer compared the commits with the text and did not run lint, the contract checker or the tests. Those results come from the runs of D01 to D04. `7d8d70c` corrects PA5-TASKS.md, which called `454b09d` a decision of the team although Minh proposed it. `1bbf538` removes "not an assistant" from BACKEND.md, because Minh's answer does not say that.

Rejected: A third round. The reviewer gave the wording of the corrections and agreed to the merge with them.

By hand: Đạt had decided to merge after a review that passes. An assistant did the review and the corrections.

### 2026-12-30 — Minh's answers on `9dafd39` and the `Tool` lines

Tool: none for the answers. Claude Code (Opus 5.6) wrote this entry.

Asked for: Settle two open questions: who did the work in `9dafd39`, and whether the ten `Tool` lines that `c305690` shortened are right.

Kept: Minh's answers on pull request 4. Minh did the work on moves and cancellations in `9dafd39`, with Codex as an adviser, and answers for the mistake that `a379340` corrected. All ten lines with `Tool: Codex` are right. Which model Codex used at that time is not confirmed.

Changed: Nothing in the older entries. This entry completes "C5a handoff and integration", which names `9dafd39`.

Rejected: `9dafd39` as a mistake of an assistant in section 5 of HARNESS.md, because Minh did that work.

By hand: Minh gave the answers. Đạt explained the part on `9dafd39`.

### 2026-12-30 — D05, D06 and D07: reminders, persistence and secrets

Tool: Claude Code (Opus 5.6), one session for the checks and another for the prompt, the repeat and the documents

Asked for: Repeat the reminder check with Mailpit and the restart check on the current code, and scan the whole Git history for secrets (entry 16 of brief.md).

Kept: The results. One due reminder gives one message, and none is sent twice or after a cancellation. All data and uploaded pictures were the same after a restart of the server and of PostgreSQL. The scan of 208 commits found no real secret. The second session repeated the due, second, restarted and cancelled runs, both restarts and a smaller scan, with the same results.

Changed: `81f7456` adds the results to BACKEND.md. `c9dc9e2` removes lines from four contract files that still said that the reminder command, the return page or their checks did not exist. The report had named two of these files.

Rejected: The first repeat of the restart check. It sent the message without its `kind` and got 400, so it showed nothing about messages. The second one sent it correctly. The statement that tests cover every extra check of the photo contract was also rejected: a cancellation during an upload has no test, and section 10 of BACKEND.md now says so.

By hand: Đạt read and approved the prompt shortly after the session had started. The assistant checked the results, not a member.

### 2026-12-30 — Independent review of pull request 5

Tool: Claude Code (Opus 5.6), the separate agent that also reviewed pull request 4

Asked for: Review the whole diff of pull request 5 against the report, the code and the tests before the merge.

Kept: The new rows in BACKEND.md. The reviewer compared them with the report and found one sentence without a record: the runs on `20fe913`. They did take place. The session that repeated the checks also ran the due reminder, a second run and a run after a restart on that commit of `pa5/quality-gates`, but the entry on D05 to D07 does not say so.

Changed: `5501b44` corrects 06-payments.md and the contract README, which still described the server and the return page as not built. `0eadcb0` corrects 08-photos.md, because the tests make the app again and do not restart the server. `7a3c541` lists in BACKEND.md the checks that were not run in the sandbox or with Mailpit. `94cd01a` says in brief.md who sent each prompt. `b201363` removes one more outdated line about previews, which the review had missed. The entry on `9dafd39` also left something out: Minh wrote that Codex did the original work in all ten entries, and one of them names `9dafd39`. That Minh did this work and Codex advised is Đạt's explanation.

Rejected: Deleting the sentence on `20fe913`, because the run is real. The first version of the four contract changes had searched for a few phrases only and missed the lines that the review found.

By hand: Đạt read the report on D05 to D07 and approved the results. An assistant did the review and the corrections.

### 2026-12-30 — Correction: the origin of the code in `9dafd39`

Tool: Claude Code (Opus 5.6) for the comparison and this entry

Asked for: Check again who wrote the code in `9dafd39`, because the entry of today that names Minh did not fit the files.

Kept: Minh's part. Minh integrated and committed the change. The 18 added lines in `app.js` and `reminders.js` came with that integration.

Changed: The entry "Minh's answers on `9dafd39` and the `Tool` lines" is wrong about the authorship. Claude Code (Opus 5.6) wrote the code for moves and cancellations on Đạt's computer on 2026-12-23. The other 247 of the 265 added lines, in `booking-changes.js`, `booking-reminders.js`, `bookings.js` and `resources.js`, are the same as in the handover package of that day, which is not in this repository. `ff2701c` adds the date of the sandbox payments and Minh's name to BACKEND.md.

Rejected: Listing the mistake that `a379340` corrected as a mistake of an assistant in section 5 of HARNESS.md. The work order of 23 December asked to keep the status of a finished shoot after a move, and Đạt had approved that decision. The code did what was asked.

By hand: Đạt confirmed who wrote the code. An assistant compared the files.

### 2026-12-30 — D08 and D10: human gates and open gaps

Tool: Claude Code (Opus 5.6), one session for the evidence and another for the prompt, the check and the documents

Asked for: List the steps that one command does not undo, who ran each one and where that is recorded, find work that the team kept for itself, and list what was never verified (entry 17 of brief.md).

Kept: The table of steps with its people and commits, the PA#2 screenshots and checker results as the work kept by the team, and three new gaps for BACKEND.md.

Changed: `b8d7bff` adds section 6 to HARNESS.md and `6e2faf5` adds the gaps to section 10 of BACKEND.md. The check compared the merges and the force push with the activity list of GitHub, and the quoted rule with `e9c3157`. The report also found that the entry on `9dafd39` was wrong, which the correction above records. "Independent review of pull request 5" repeats the same wrong explanation, so the correction holds for it too.

Rejected: The setup of the React project as work kept by the team. Its entry has `Tool: None`, but nothing says that this was a choice. The sandbox payments of 28 December are not used either until Minh says whether it was one. The report's proposal to count the mistake corrected in `a379340` as a mistake of an assistant, was not taken over either, because the code followed a work order that an assistant had drafted and Đạt had approved.

By hand: Đạt read and approved the prompt before the session started.

### 2026-12-30 — Independent review of pull request 6 and the record of the merges

Tool: Claude Code (Opus 5.6), the separate agent that also reviewed pull requests 4 and 5

Asked for: Review section 6 of HARNESS.md and the open gaps against the report, the rubric, the history and the activity list of GitHub before the merge.

Kept: The merges and the force push with their dates and accounts, the quoted rule of `e9c3157`, and the statements about the payment hosts and the reminder command.

Changed: `dee9ea5` corrects section 6. It adds the 24 direct pushes to `main`, marks the tag and the submission as planned, names the log entries as records, and says that nobody recorded who made each PA#2 capture. `4f50c7d` corrects the gap about the seed, because the seed refuses an old or changed database. `542f4cb` opens D08 again, because two rows name only an account. `deee438` adds a second secret scan. The first one looked for keys of 32 characters with at least one digit, and the sandbox key has none. The second scan found nothing.

Rejected: Nothing from the review. One superfluous comma in the entry on D08 and D10 stays, because entries are not edited.

By hand: Đạt gave the order for each merge of pull requests 2 to 5. For 4 and 5 the order was to merge if the independent review passes. An assistant ran the merge commands with Đạt's account. No teammate approved pull requests 4 and 5.

### 2026-12-30 — Second round of the review of pull request 6

Tool: Claude Code (Opus 5.6), the same separate agent

Asked for: Check the corrections of the first round and look for new mistakes in them.

Kept: The other corrections of the first round. The reviewer repeated the second secret scan and also found nothing.

Changed: `aea6837` corrects two cells of the table in section 6: the record for the seed, and who sent the reminder e-mails. `593c807` takes a detail about the sandbox key out of BACKEND.md. The previous entry does not say how the assistant knew the form of that key. Đạt had sent a picture of the gateway's e-mail in the chat, to ask which values the local sandbox run needs, and the test key was in it. The assistant did not copy the key into any file or command. Đạt fills in the settings himself.

Rejected: A third round. The reviewer gave the wording for the two cells and agreed to the merge with it.

By hand: Đạt had decided to merge after a review that passes. An assistant did the review, the corrections and the merge.

### 2026-12-30 — M01 inventory of existing checks and repository settings

Tool: OpenAI Codex (GPT-6)

Asked for: Review Minh's manual setup against M01 and record the existing checks and who performed each step.

Kept: At `9b75e9e`, `client/package.json` defines `npm run lint` (ESLint) and `npm run build` (Vite). In `server/`, `npm test` uses the Node.js test runner with Supertest. No workflow was tracked under `.github/workflows/`.

Changed: The assistant checked the installed executables directly because its shell resolved Node.js 24.24.0 from Codex and could not find npm. The NVM installation returned Node.js 22.24.0 and npm 10.9.9. The active version in Minh's own terminal remains unverified.

Rejected: None. The inventory covered the manifests and tracked workflow paths. No lint, build or test command ran during this review.

By hand: Minh reported enabling the ruleset for `main`, requiring a pull request with one approval, blocking force pushes, installing Node.js 22 and checking that GitHub Actions was available with no workflows. The assistant reviewed the local setup and drafted this entry.

### 2026-12-30 — M02 Prettier checks for the client and server

Tool: OpenAI Codex (GPT-6)

Asked for: Review the formatter setup and explain why the first server check reported a missing file.

Kept: A shared `.prettierrc.json` and separate `format:check` and `format:write` scripts in both packages. The check reports formatting issues without rewriting files.

Changed: Minh removed `eslint.config.js` from both server scripts after the first check reported that the file did not exist. The server configuration is planned for M04. The client scripts still include the existing client ESLint configuration.

Rejected: Counting the missing file as evidence of a formatting violation. After the correction, Minh reported exit code `1` from both `npm --prefix client run format:check` and `npm --prefix server run format:check`.

By hand: Minh installed Prettier, configured both packages, corrected the server scripts and ran the checks locally. The assistant reviewed the file changes and drafted this entry without rerunning the checks.

### 2026-12-30 — M03 Verify React linting

Tool: OpenAI Codex (GPT-6)

Asked for: Review Minh's client lint result against M03 and record the manual check.

Kept: At `dc94569`, the client lint script runs `eslint .`. The assistant verified that `client/eslint.config.js` applies the JavaScript, React Hooks and React Refresh rules to JS and JSX files and excludes `dist/`.

Changed: None. The output Minh shared showed no errors or warnings, so no source or configuration changes were needed.

Rejected: None. The assistant reviewed the configuration and the supplied output without rerunning ESLint.

By hand: Minh ran `npm --prefix client run lint` from the repository root in PowerShell and checked `$LASTEXITCODE`. It returned `0`.

### 2026-12-30 — M04 Configure and run server ESLint

Tool: OpenAI Codex (GPT-6)

Asked for: Review the first local server lint result and record Minh's manual setup and verification.

Kept: Commit `3f366b9` applies the recommended ESLint rules with Node.js globals to server modules, tests and `eslint.config.js`.

Changed: Minh added the lint configuration, script and development dependencies in `3f366b9`. The first run flagged `no-unused-vars`, `no-control-regex`, `no-unsafe-finally` and `preserve-caught-error`. The commit left the source and tests unchanged so CI could reproduce the findings.

Rejected: None. The assistant reviewed the commit and Minh's terminal output without rerunning ESLint.

By hand: Minh configured ESLint for the server and ran `npm --prefix server run lint` in PowerShell. ESLint reported 28 errors and 0 warnings. Minh checked `$LASTEXITCODE` and confirmed exit code `1`.

### 2026-12-30 — M05 Run quality checks on every push

Tool: OpenAI Codex (GPT-6)

Asked for: Design and review the workflow and assess its first run.

Kept: Five independent jobs use the same npm scripts as the local checks.

Changed: Minh added `.github/workflows/quality-gates.yml` in `9d5e549`. [Run #1](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) failed in 2m 6s. `npm run format:check` flagged 65 client files and 68 server files. Server `npm run lint` reproduced M04's 28 errors and 0 warnings. All three checks exited with code `1`.

Rejected: None. The logs identified formatting and lint findings in all three failed jobs.

By hand: Minh created the workflow using the assistant's guidance, committed and pushed it to `pa5/quality-gates`, then opened the run and collected the logs. GitHub Actions ran the five jobs automatically.

### 2026-12-30 — M06 Provide PostgreSQL for HTTP tests

Tool: OpenAI Codex (GPT-6)

Asked for: Set up a disposable PostgreSQL 17 database for CI.

Kept: A `postgres:17` service scoped to the server test job.

Changed: In `9d5e549`, the workflow added a `pg_isready` health check before the test steps. The server test job passed in run #1.

Rejected: None. The passing job supports the database setup. The assistant did not inspect the container startup log separately.

By hand: Minh configured the service in the workflow and shared the job summary. GitHub Actions started the container.

### 2026-12-30 — M07 Run the backend suite on Node.js 22

Tool: OpenAI Codex (GPT-6)

Asked for: Verify the backend suite after a clean install in CI.

Kept: The existing `npm test` command and its full test scope.

Changed: In `9d5e549`, CI runs `npm ci --ignore-scripts` in `server/` before `npm test`. Run #1 passed 267 of 267 tests in 85.26 seconds, with 0 failures, cancellations, skips or todos.

Rejected: None. Whether a failing test makes this job fail still needs a separate demonstration.

By hand: Minh configured the job and copied the test summary from Actions. The runner executed the suite.

### 2026-12-30 — M08 Verify the production client build

Tool: OpenAI Codex (GPT-6)

Asked for: Check that the client builds and produces the required files.

Kept: The client job runs `npm run lint` followed by `npm run build`.

Changed: In `9d5e549`, the job also checks both `dist/index.html` and `dist/payment-return.html` and looks for a nonempty JavaScript bundle in `dist/assets/`. Run #1 passed lint and output verification. Vite transformed 99 modules and built the client in 185 ms.

Rejected: None. The output checks passed. Browser behavior was outside this check.

By hand: Minh added the verification steps and collected the build output from Actions.

### 2026-12-30 — M09 Isolate CI credentials and uploads

Tool: OpenAI Codex (GPT-6)

Asked for: Review how the server test job handles credentials and temporary files.

Kept: A dedicated GitHub Actions secret for PostgreSQL and a fresh JWT secret generated by the runner.

Changed: In `9d5e549`, the test step builds the database URL for the runner's loopback address, masks the URL and JWT secret, and puts uploads under `runner.temp`.

Rejected: None. The excerpts Minh supplied showed no credentials. A review of the complete run logs remains unconfirmed.

By hand: Minh created the GitHub Actions secret and configured the test environment in the workflow. The assistant reviewed the committed configuration and supplied excerpts.

### 2026-12-30 — M02 Resolve the client formatting failures

Tool: OpenAI Codex (GPT-6)

Asked for: Review the client formatting commit and verify that Prettier alone could reproduce every change.

Kept: The existing Prettier configuration and all client lint and build checks.

Changed: After [run #1](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) flagged 65 client files at `9d5e549`, Minh formatted them in `4920b30`. Minh reported that both `Client format` and `Client lint and build` passed in the [CI run for the fix](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52670540187).

Rejected: None. Codex replayed Prettier 3.10.3 in memory on the 65 changed files from parent commit `274cc09`. All 65 outputs matched `4920b30` exactly.

By hand: Minh ran `npm --prefix client run format:write` to format the 65 files. He then ran `npm --prefix client run format:check`, `npm --prefix client run lint` and `npm --prefix client run build` locally. All three checks returned exit code `0`. Minh pushed the commit and checked both client jobs in GitHub Actions.

### 2026-12-30 — M02 Resolve the server formatting failures

Tool: OpenAI Codex (GPT-6)

Asked for: Verify the server formatting change, check the test results and distinguish Minh's work from the automated checks.

Kept: Codex replayed Prettier 3.10.3 in memory on the 68 changed files from `91f4c65`. All 68 outputs matched `9f3c384` exactly, including 37 test and support files. This covered the three integrated C5a files. The original C5a revision `551d7dc` was unavailable locally and was not replayed.

Changed: [Run #1](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) flagged 68 server files. After Minh's formatting commit `9f3c384`, [Server format](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52675429189/job/163016486861) passed. Codex verified that [Server tests](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52675429189/job/163016486764) passed 267 of 267 tests in 68.58 seconds with no skips, cancellations or todos.

Rejected: None. Codex ran `npm --prefix server run format:check` locally (exit 0) and `npm --prefix server run lint` (exit 1). The 28 errors and 0 warnings matched [Server lint](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52675429189/job/163016486712). Lint fixes remain separate. Codex did not rerun HTTP tests locally because no disposable PostgreSQL 17 database was confirmed.

By hand: Minh formatted the server files, ran checks, reviewed the changes for unintended logic edits, committed and pushed `9f3c384`, and shared the Actions run for verification.

### 2026-12-30 — M04 group A — Resolve server source lint findings

Tool: OpenAI Codex (GPT-6)

Asked for: Address four source findings without changing booking responses, Express error handling or filename filtering.

Kept: The four-parameter Express error handler and the existing booking response fields.

Changed: In `ce1f9f0`, Minh removed two internal fields from a booking copy, referenced `next` without calling it and used the Unicode control character category for filename filtering. Local server lint fell from 28 errors to 24.

Rejected: Keeping the old destructured parameter alongside the new local `booking` variable. ESLint reported a duplicate declaration, so Minh changed the parameter to `stored`.

By hand: Minh edited all three modules, ran `npm --prefix server run lint` and committed the fixes.

### 2026-12-30 — M04 group B — Remove unused test bindings

Tool: OpenAI Codex (GPT-6)

Asked for: Resolve unused bindings while retaining the expected objects in the HTTP tests.

Kept: The fields excluded from expected objects and the C6b `scenario` re-export.

Changed: In `fe99b62`, Minh removed unwanted fields from copies in the auth test and fixtures, including the integrated C5a helper. He removed the unused local `scenario` import in C6b.

Rejected: Deleting fields directly from the original objects could change later comparisons. Neither C5a test file changed across groups A–D.

By hand: Minh edited the test and fixture code and committed group B separately. Codex checked the diff against the preceding revision.

### 2026-12-30 — M04 group C — Preserve reminder assertion failures during cleanup

Tool: OpenAI Codex (GPT-6)

Asked for: Resolve `no-unsafe-finally` in the two reminder tests while still releasing SMTP and waiting for the worker.

Kept: Both tests release SMTP and await the worker in `finally`.

Changed: In `093743c`, Minh moved the worker failure check after cleanup in C8b and C9e. If the assertion and worker both fail, the assertion now takes precedence. Prettier flagged indentation in C8b, which Minh corrected.

Rejected: Throwing the worker error from `finally` could mask the original assertion failure.

By hand: Minh edited both tests, ran the formatting and lint checks and committed the change. He reported a passing format check and 11 remaining lint errors.

### 2026-12-30 — M04 group D — Verify fixture error reporting and the green CI run

Tool: OpenAI Codex (GPT-6)

Asked for: Review the remaining 11 `preserve-caught-error` findings and compare fixture behavior with synthetic data.

Kept: The C1 helper pattern and each fixture's existing message and code filters. Codex compared `093743c` with `e929689` in memory using synthetic inputs and stubbed external calls. All 176 comparisons matched across 11 fixtures, including 16/16 for the integrated C5a helper.

Changed: Minh extracted error helpers in `e929689`. [Server lint previously reported 28 errors](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52675429189/job/163016486712). Codex verified that [all five jobs passed](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52694474845) at `e929689`. The [backend suite](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52694474845/job/163078847599) passed 267/267 in 69.42 seconds with no skips, cancellations or todos.

Rejected: Attaching raw exceptions as `cause` could expose request or child-process details. The comparison confirmed behavioral equivalence only. Both revisions displayed a synthetic marker in accepted codes in 10 fixtures and in allowed error messages in four.

By hand: Minh edited the 11 fixtures, ran Prettier and ESLint locally, committed the changes, pushed the branch and checked the Actions results. Codex ran the synthetic comparisons and reviewed the CI logs.

### 2026-12-30 — M11.1 Replay the PA2 client lint failure

Tool: OpenAI Codex (GPT-6)

Asked for: Guide Minh through replaying the PA2 client lint failure and review the terminal output against Git history.

Kept: At `ff07823` and `1f1bde6`, ESLint reported one `react-hooks/immutability` error and no warnings. `ScreenPlaceholder` assigned `document.title` during render at `src/App.jsx:21:3`. Commit `6434757` moved title updates into `useEffect` and lint passed.

Changed: Minh added the fix's direct parent `1f1bde6` to the replay because it switched the client to React 18. The error persisted there. Git showed no changes to `package.json`, `package-lock.json` or `eslint.config.js` between `1f1bde6` and `6434757`.

Rejected: None. Codex reviewed the transcript and Git diff. The first summary omitted the lint exit code for `ff07823`, so Minh reran that revision and confirmed exit code `1`.

By hand: Minh manually replayed all three PA2 revisions in a separate local checkout during PA5 using Node.js 22.24.0 and npm 10.9.9. He ran `npm ci --ignore-scripts` and `npm run lint` from each revision's repository root. All three installs exited with `0`. Lint exit codes were `1 → 1 → 0` for `ff07823 → 1f1bde6 → 6434757`, respectively.

### 2026-12-30 — M11.2 Replay the PA4 backend reminder failures

Tool: OpenAI Codex (GPT-6)

Asked for: Guide Minh through a local replay of two PA4 revisions during PA5 and check the R9 failures against the fix.

Kept: At `b455b53` (RED, exit `1`), two assertions failed in `server/test/c9e-finished-reminder.test.js`. The first (`deepStrictEqual`) found a pending reminder for the already finished GS-1020 alongside GS-1022 when only GS-1022 was expected. The second (`strictEqual`) counted two reminders instead of one when GS-1020 finished during delivery. At `d9fe8e3` (GREEN, exit `0`), both cases passed. The full suite passed 267/267 with zero failures, cancellations, skips or todos in 317.635 seconds.

Changed: Codex independently checked Git history and the complete diff. The direct child `d9fe8e3` changed only `server/src/reminders.js`. It excluded finished bookings when listing pending reminders, finding due reminders and rechecking eligibility before delivery. Tests, fixtures (including C5a), seed and dependencies stayed unchanged.

Rejected: None. Codex reviewed Minh's terminal output and verified that the main checkout remained clean at `7583c13`. Codex did not run the tests or access either database.

By hand: Minh manually replayed both commits in a separate checkout, using a fresh disposable PostgreSQL 17.12 container for each. He ran `npm --prefix server ci --ignore-scripts` (both installs exited with `0`) and `npm --prefix server test` at each revision. He checked Node.js 22.24.0 and npm 10.9.9 after the replay and confirmed that `docker ps -a` filtered by `gradstudio-m11-` listed no remaining containers.

### 2026-12-30 — M12 Document the five quality gates and their failure history

Tool: OpenAI Codex (GPT-6)

Asked for: Help Minh draft section 2 of HARNESS.md and review its commands, commit references and RED-to-GREEN evidence against the PA#5 rubric.

Kept: Minh used the structure, gate table and English wording proposed by Codex for the five gates, their failures and fixes, and the limits of the evidence. Codex checked all 16 distinct commit SHAs against Git history and matched the commands to the npm scripts and workflow working directories.

Changed: The draft distinguished three failures recorded in [the first CI run](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52665753503) at `9d5e549` (65 client files, 68 server files and 28 server lint errors) from Minh's local PA#5 replays of PA#2 client lint and PA#4 server tests. Codex checked GitHub Actions jobs and logs for the [client formatting fix](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52670540187) at `4920b30`, the [server formatting fix](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52675429189) at `9f3c384` and [all five passing jobs](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52694474845) at `e929689`.

Rejected: The client build remained an additional step because no independent build failure was recorded. Section 2 discloses the missing historical CI runs and the 317.635-second local backend replay.

By hand: Minh manually integrated the draft into HARNESS.md, reviewed the Markdown, committed section 2 as `4e2497a`, pushed it and checked GitHub Actions. Codex reviewed the evidence without rerunning the historical tests.

Verification: Codex independently confirmed that all five jobs passed in the [M12 push run](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52708250516) for `4e2497a`.

### 2026-12-30 — M13 Rehearse the gates in a fresh checkout and document the setup

Tool: OpenAI Codex (GPT-6)

Asked for: Guide Minh through a fresh-copy rehearsal and draft section 3 of `HARNESS.md` and the checks in `README.md`.

Kept: Codex drafted the setup, commands and cleanup instructions in both files. Minh personally reviewed both files, accepted responsibility for their contents, and committed and pushed them as `e845222`.

Changed: During setup, Minh found an empty image variable and no running rehearsal container. He resolved the image ID and started a disposable container. The draft uses a single-line Docker command, checks readiness and database identity, and puts cleanup in a PowerShell `finally` block.

Rejected: None. Codex checked the syntax of all three PowerShell blocks and matched all six commands across the documents. Codex did not run the revised instructions end to end.

By hand: Minh performed the rehearsal at `0650f45` in a fresh checkout using Node.js 22.24.0, npm 10.9.9 and disposable PostgreSQL 17.12. He verified zero initial public tables, installed both packages with `npm ci --ignore-scripts`, ran all five gates, built the client and checked its production files. All commands exited with `0`. The HTTP suite passed 267/267 in 135.954 seconds with no skips, cancellations or todos. Minh checked the Git diffs and confirmed removal of the container and temporary environment variables.

Verification: Codex independently confirmed that all five jobs passed in the [M13 push run](https://github.com/nigPeter2503/WD_PA2_24_31/actions/runs/52728642582) for `e845222`.

### 2026-12-30 — Sandbox run of the new payment flows, the part by hand

Tool: none for the steps in the browser. Claude Code (Opus 5.6) prepared the local setup and the list of steps, and wrote this entry.

Asked for: Nothing from an assistant in these steps. The purpose was to see on the real sandbox that a customer with an old page is refused, and what a payment that is left open or fails does to the booking.

Kept: All results. The old page of GS-1018 was refused after the move to 11:00. The payment `pay-1018-1` was started and left open. The payment `pay-1019-2` failed, and GS-1019 stayed as it was.

Changed: Nothing in the code. `12982cd` adds the results to BACKEND.md. The times and states come from the local database.

Rejected: Nothing.

By hand: Đạt filled in the gateway settings, did the steps in the browser and took four pictures. The pictures stay outside the repository, because two of them show a session address of the gateway. Đạt did not remember whether the failed payment had been cancelled or refused, so BACKEND.md leaves that open.

### 2026-12-30 — Sandbox run of the new payment flows, the part by an assistant

Tool: Claude Code (Opus 5.6)

Asked for: Finish the sandbox run of GS-1019 and GS-1018, and record the results.

Kept: The payment of the remainder of GS-1019, `pay-1019-3`. It succeeded on the sandbox after the failed one, with the test card that the gateway publishes.

Changed: `12982cd` adds the result to BACKEND.md and `607d196` adds the payments to section 6 of HARNESS.md. The assistant also opened 17 pages at 768 and 1280 px, and `d5432c4` closes that gap in BACKEND.md. None of the pages had a horizontal overflow. A block of 3000 px, added for a moment as a control, was detected. `c575667` corrects section 6, because the ruleset for `main` has been active since 13:37.

Rejected: Recording this payment as done by hand. An assistant made it. The settlement of GS-1018 was not run, so BACKEND.md lists it as open.

By hand: Đạt agreed to the gateway's terms of use for this payment.

### 2026-12-30 — Independent review of the sandbox record

Tool: Claude Code (Opus 5.6), the separate agent that also reviewed pull requests 4 to 6

Asked for: Compare the new parts of BACKEND.md and HARNESS.md with the database of the sandbox run, the settings of GitHub and the history, before the pull request opens.

Kept: The amounts, times and states of the three payments. They match the database.

Changed: `731d349` says that only some of the payment flows ran, adds the changed amount to the checks that did not, and takes back a claim about the width that nobody had recorded. `4547a5b` names the 17 pages. The nine pages of 29 December are not listed by name, so the 17 were opened at 360 px as well. `e04a462` corrects section 6: the ruleset was created on 30 December at 08:37, after pull requests 1 to 3. `c01cfaf` ends the exception for the approval in PA5-TASKS.md, because the ruleset asks for one.

Rejected: Nothing from the review.

By hand: None for this review.

### 2026-12-30 — Second look at the sandbox record

Tool: Claude Code (Opus 5.6), the same separate agent

Asked for: Check the five corrections of the first look and look for new mistakes in them.

Kept: The corrections about the payment flows, the ruleset and the approval.

Changed: `b3b526f` adds the Admin's conversation list to the pages of the overflow check, because the list named 16 of the 17 pages. `53328cc` names the version of AGENTS.md whose section 12 guarded these steps, because the shorter rules file has no numbered sections. The previous entry left out the verdict and one remark: the reviewer first asked for corrections, and objected to the word "assistant" in the messages of `f6953f7` and `34efd95`.

Rejected: New messages for these two commits. They describe who did a step and do not credit a tool with the commit.

By hand: Đạt decided to keep both messages and approved the 11 commits before the push.

### 2026-12-30 — N07 · Reproduce the PA2 render error

Tool: Codex (GPT-6.3 Astra)

Asked for: Reproduce the PA2 render error for the private handoff.

Kept: Separate clean installs and lint runs on Node 24.19.0.

Changed: At `ff07823` lint exited 1 at src/App.jsx:21. At `6434757` it exited 0 after title updates moved into effects.

Rejected: A new lint rule because react-hooks/immutability already detected it.

By hand: None reported for this assistant task. Team review pending.

### 2026-12-30 — N02 · Complete sections 1 and 7

Tool: Codex (GPT-6.3 Astra)

Asked for: Complete sections 1 and 7 for the private handoff.

Kept: The reviewed outline and PR 3 corrections.

Changed: `863458e` records contributions and lessons from the replay, C5a and the log rewrite.

Rejected: Attributing pending sections to completed work.

By hand: None reported for this assistant task. Team review pending.

### 2026-12-30 — N05 · Shorten the rules and trace their history

Tool: Codex (GPT-6.3 Astra)

Asked for: Shorten the rules and trace their history for the private handoff.

Kept: The commands from the manifests and workflow at `20fe913`.

Changed: `bbaae03` and `a509f7f` replace obsolete instructions and add peer review. `9b0ffac` records both changes.

Rejected: Claiming these scripts already exist on the base branch.

By hand: None reported for this assistant task. Team review pending.

### 2026-12-30 — N06 · Audit earlier log coverage

Tool: Codex (GPT-6.3 Astra)

Asked for: Audit earlier log coverage for the private handoff.

Kept: All earlier entries and their original dates.

Changed: The three local archive logs matched the main prefix after newline normalization and trimming. F1c, reminder refusal and F02 matched the recorded commits.

Rejected: Inferring individual prompt authorship from Git alone.

By hand: None reported for this assistant task. Team review pending.

### 2026-12-30 — N08 · Check available PA5 peer entries

Tool: Codex (GPT-6.3 Astra)

Asked for: Check available PA5 peer entries for the private handoff.

Kept: The shared log prefix at `9b75e9e`.

Changed: At `20fe913` and `aef00e1` all 12 additional entries have six fields. The original C5a count depends on the race winner.

Rejected: Treating historical runs as independent reruns.

By hand: None reported for this assistant task. Team review pending.

### 2026-12-30 — N01 and N09 · Map the rubric and draft estimates

Tool: Codex (GPT-6.3 Astra)

Asked for: Map the rubric and draft estimates for the private handoff.

Kept: Six criteria worth 100 points.

Changed: `6facd7d` lists gaps and provisional marks for review.

Rejected: Using this estimate as a signed submission score.

By hand: None reported for this assistant task. Team review pending.

### 2026-12-30 — N10 and N11 · Check available references and section coverage

Tool: Codex (GPT-6.3 Astra)

Asked for: Check available references and section coverage for the private handoff.

Kept: The seven headings and ten historical rules changes.

Changed: Section 4 now has two PA5 rows. Sections 2, 3, 5 and 6 still require integration.

Rejected: Final sign-off before the peer sections and CI evidence are available.

By hand: None reported for this assistant task. Team review pending.

### 2026-12-30 — N11 · Integrate the quality gates into the dossier

Tool: Codex (GPT-6)

Asked for: Resolve the integration finding from Minh's PR #8 review.

Kept: Both parent histories, all quality gate files and both sets of PA#5 log entries.

Changed: `c47b53a` merges `81b4529` and appends the seven dossier entries after the complete main log. Verified both parent log versions against their blob IDs before writing the combined log.

Rejected: Taking either side alone when resolving the log conflict.

By hand: None for this assistant run.

### 2026-12-30 — N05 · Reconcile the rules with the integrated dossier

Tool: Codex (GPT-6)

Asked for: Align the gate commands, incident I2 and the human approval references.

Kept: The verified rules history and the existing review rotation.

Changed: `176f75d` links the actual gate setup and names how to run the checker for I2. `fde587d` records that change and links the historical permission rule and the current review rules.

Rejected: Keeping a reference to section 12 of the shortened rules file.

By hand: None for this assistant run.

### 2026-12-30 — N09 and N10 · Refresh the provisional assessment evidence

Tool: Codex (GPT-6)

Asked for: Update the score rationale to reflect the evidence from the integrated quality gate, self-review and human gate sections.

Kept: The team's six rubric categories and the provisional 60/100 estimate.

Changed: `a922b59` cites the five passing CI jobs on `81b4529`, the rehearsal at `0650f45` and the recorded failure and recovery evidence. It names the incident decisions and final verification still pending.

Rejected: Treating green CI on main as the final-tag rehearsal or marking the score as agreed.

By hand: None for this assistant run. Team sign-off is pending.

### 2026-12-30 — Apply the incident and review rules

Tool: Codex (GPT-6)

Asked for: Address Đạt's remaining rules and CI findings in PR #8.

Kept: The checker rule in `176f75d` and the assertion rule in `bbaae03`.

Changed: `348d610`, `edbff0f` and `6588d86` add I1, I3 and I4 in separate commits. `f522b98` documents CI on every push. `233f25d` restores owner approval, Git identity and commit attribution rules. Both package lint scripts passed locally.

Rejected: Combining the three incident rules in a single commit.

By hand: Đạt identified the missing rules in the PR review.

### 2026-12-30 — Record push attribution

Tool: Codex (GPT-6)

Asked for: Resolve who operated the five ordinary pushes and the 11 November force push for `bob35306`.

Kept: The GitHub event counts and the old and new tips, `fff6158` and `ea92e95`.

Changed: `3750b40` records Nghị's confirmation in HARNESS §6. The two tips diverge from `bda59df`, with two commits on the old side and one Screen 2 documentation commit on the replacement side.

Rejected: Recording a presumed reason for the force push as established fact.

By hand: Nghị confirmed that an assistant ran all five ordinary pushes and that he ran the force push. The reason at the time was not confirmed.

### 2026-12-30 — Reconcile contributions and propose revised marks

Tool: Codex (GPT-6)

Asked for: Credit each member's work and reassess PA#5 after integrating the gates.

Kept: The planned 40/30/30 shares, the six rubric criteria and their evidence.

Changed: `3750b40` adds the completed work to HARNESS §1 and reconciles §§4–5 with the rules commits. `851559a` proposes 83/100 across the six criteria and records the remaining checks.

Rejected: Reusing the pre-integration estimate or reporting the revised estimate as a team decision.

By hand: Nghị confirmed that team agreement is still pending.

### 2026-12-30 — Finish the dossier sections of pull request 8

Tool: Claude Code (Opus 5.6)

Asked for: Make the corrections that were still open in the review of pull request 8, except the self-assessment, so that the dossier can be merged.

Kept: Nghị's rules for I1, I3 and I4, the answers about the pushes, and the first paragraph of section 7.

Changed: `69ad47d` merges `main` and keeps the log entries of both sides. `7091a53` adds the parts of GradStudio from PA#2 to PA#4 to section 1. It also replaces `3a3ad7d`, which was named as Đạt's work although Minh made that commit. `a439012` reduces section 7 to one gate, as the rubric asks. `8bb2765` takes the clause on AI attribution out of AGENTS.md, and `80cffb6` adds that change to the timeline. `4de27b6` adds the merges of pull requests 7 and 9 to section 6. `0969174` ticks D04 and D09: all commits named in sections 5 and 6 exist, and each rule of section 5 matches the commit that it names.

Rejected: The paragraphs of section 7 on the race test and the log format. The rubric asks for one paragraph on one gate.

By hand: Đạt decided to leave the clause on AI attribution out and to keep the self-assessment for the end. Đạt gave the order for the merges of pull requests 7 and 9.

### 2026-12-30 — Independent review of the dossier sections

Tool: Claude Code (Opus 5.6), the separate agent that also reviewed pull requests 4 to 6 and 9

Asked for: Compare pull request 8 with the rubric, the history and `main` before the new commits are pushed.

Kept: The merge with `main`, the 19 rows of the timeline, the four rules of section 5 and the commits named for each member.

Changed: `647d426` corrects section 6. It named a version of the rules from 28 December for steps that are older, and it now says that the five pushes from `bob35306` went against the first rules file. `6415e0a` corrects two records in the table and removes a guess about the force push. `4a57386` adds the work of 29 December and the receipt to section 1. `f415321` names the project owner in AGENTS.md, and `40ea498` adds that change to the timeline. The previous entry says that all commits named in sections 5 and 6 exist. One of them, `fff6158`, opens on GitHub only, because the force push took it off `main`.

Rejected: Nothing from the review.

By hand: Nghị approved pull requests 7 and 9 on GitHub. An assistant ran the merge commands of both with Đạt's account, each time on Đạt's order.

### 2026-12-30 — Correction: the scope of Đạt's approval

Tool: Claude Code (Opus 5.6)

Asked for: Correct the approval rule. Đạt is not the project owner and approves within one scope: whether a change is feasible and fits the project.

Kept: The rule that every commit, push and merge needs an explicit approval.

Changed: `50018df` replaces the title in AGENTS.md by that scope. `f415321` had added the title after the review. `7048fee` uses the same wording in the timeline and in sections 5 and 6 of HARNESS.md. `1a3ea5e` takes the title out of PA5-TASKS.md.

Rejected: Editing the earlier entries, prompts and commit messages that call Đạt the project owner. They stay as they were written, and this entry corrects them.

By hand: Đạt read the list of commits before the push, found the wrong title and gave the scope of the approval.

### 2026-12-30 — Self-assessment and the last records of section 6

Tool: Claude Code (Opus 5.6). A separate agent of the same tool checked the facts in the draft.

Asked for: Write the final self-assessment for PA#5 and record who ran the direct pushes.

Kept: The six criteria and most of the evidence of Nghị's estimate in `851559a`.

Changed: `02387f6` rewrites the assessment and adds the part "What we did not manage". The total is 89 instead of the 83 that Nghị had proposed: three more for the self-review and one more each for the rules, the log and the human gates. Only the last one has new evidence, the 22 confirmed pushes. The check of the draft added two limits to the row on the log and the part after the table: `c305690` changed ten `Tool` lines in place, and the PA#4 entries were committed late. `7b6e3ca` adds the seven pushes that went against our first rules file. `056988a` and `3a3407c` add a third secret scan and a date to BACKEND.md. `438370f`, `fd13865` and `df0a227` add the operators of the pushes and the merge of pull request 8 to section 6.

Rejected: A higher total. Our CI runs cover one milestone only, and the rubric scores the log and the history since PA#2.

By hand: Đạt decided on the total of 89. Đạt confirmed that Claude Code ran the 17 direct pushes from `dat532006`, with Đạt's permission and approval. Đạt approved and merged pull request 8 on GitHub, although 18 of its commits had been pushed from Đạt's account.
