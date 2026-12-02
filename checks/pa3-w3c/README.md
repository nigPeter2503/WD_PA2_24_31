# W3C check of the PA#3 screens

Date: 2026-12-02. Checker: Nu Html Checker at https://validator.w3.org/nu/ (vnu 26.11.28).

Result: 32 rendered pages, **0 errors, 0 warnings**.

## How the pages were made

- The build in `client/dist` (the working tree after the final fixes) was served with `npx vite preview` on port 4173, with `/api` forwarded to a freshly started mock (`node mock/server.mjs`, normal mode).
- Each screen was opened in a browser as the account in the table, through the sign-in form. After the data loaded, `<!DOCTYPE html>` plus `document.documentElement.outerHTML` was saved. The saved files are in [html/](html/).
- Phase A: the mock's seed data, as each demo account.
- Phase B: after G4–G9 state was made on the same mock:
  - Linh's request (24/10/2026, 09:00, make-up);
  - the 09:00 clash check pressed in the app as Thảo;
  - the 14:00 proposal, Linh's agreement and GS-1024;
  - one failed deposit, then a successful one;
  - three previews uploaded by Tuấn;
  - two photos chosen by Linh.
  Apart from the clash check, these steps were sent straight to the contract's endpoints.

## How each page was checked

- 29 pages: sent to the checker's API (`POST https://validator.w3.org/nu/?out=json`, `Content-Type: text/html; charset=utf-8`). The answer is saved as `<page>.json`. `"messages": []` means no errors, no warnings and no notes.
- 3 pages: the API answered with a "Just a moment..." bot check instead of JSON. These pages were pasted into the checker's own web form (text input), and its answer is recorded in `<page>.txt`.
- Control: a test page with a duplicate id, an `<img>` without `alt` and a link inside a `<button>` was pasted into the same form. The checker reported 3 errors and 1 warning, so a clean result means the checker found nothing.

Limits: the checker sees the HTML after React has rendered it, not the CSS or how the page behaves. Error and empty states of the mock modes were not captured.

## Pages

| Phase | Account | Route | State | Page | Checked by | Errors | Warnings |
|---|---|---|---|---|---|---:|---:|
| A | linh | `/#/customer` |  | [A_linh_customer.html](html/A_linh_customer.html) | API (`out=json`) | 0 | 0 |
| A | linh | `/#/customer/bookings` |  | [A_linh_customer_bookings.html](html/A_linh_customer_bookings.html) | API (`out=json`) | 0 | 0 |
| A | linh | `/#/customer/chat` |  | [A_linh_customer_chat.html](html/A_linh_customer_chat.html) | API (`out=json`) | 0 | 0 |
| A | mai | `/#/staff` |  | [A_mai_staff.html](html/A_mai_staff.html) | API (`out=json`) | 0 | 0 |
| A | superadmin | `/#/superadmin` |  | [A_superadmin_superadmin.html](html/A_superadmin_superadmin.html) | API (`out=json`) | 0 | 0 |
| A | superadmin | `/#/superadmin/admins` |  | [A_superadmin_superadmin_admins.html](html/A_superadmin_superadmin_admins.html) | API (`out=json`) | 0 | 0 |
| A | superadmin | `/#/superadmin/settings` |  | [A_superadmin_superadmin_settings.html](html/A_superadmin_superadmin_settings.html) | API (`out=json`) | 0 | 0 |
| A | thao | `/#/admin` |  | [A_thao_admin.html](html/A_thao_admin.html) | API (`out=json`) | 0 | 0 |
| A | thao | `/#/admin/bookings` |  | [A_thao_admin_bookings.html](html/A_thao_admin_bookings.html) | API (`out=json`) | 0 | 0 |
| A | thao | `/#/admin/bookings/GS-1022` |  | [A_thao_admin_bookings_GS-1022.html](html/A_thao_admin_bookings_GS-1022.html) | API (`out=json`) | 0 | 0 |
| A | thao | `/#/admin/conversations` |  | [A_thao_admin_conversations.html](html/A_thao_admin_conversations.html) | API (`out=json`) | 0 | 0 |
| A | thao | `/#/admin/conversations/c-linh` |  | [A_thao_admin_conversations_c-linh.html](html/A_thao_admin_conversations_c-linh.html) | API (`out=json`) | 0 | 0 |
| A | thao | `/#/admin/conversations/c-quoc-bao` |  | [A_thao_admin_conversations_c-quoc-bao.html](html/A_thao_admin_conversations_c-quoc-bao.html) | API (`out=json`) | 0 | 0 |
| A | tuan | `/#/staff` |  | [A_tuan_staff.html](html/A_tuan_staff.html) | API (`out=json`) | 0 | 0 |
| A | tuan | `/#/staff/bookings/GS-1021/photos` |  | [A_tuan_staff_bookings_GS-1021_photos.html](html/A_tuan_staff_bookings_GS-1021_photos.html) | API (`out=json`) | 0 | 0 |
| A | visitor | `/#/` |  | [A_visitor_home.html](html/A_visitor_home.html) | API (`out=json`) | 0 | 0 |
| A | visitor | `/#/no-such-page` |  | [A_visitor_no-such-page.html](html/A_visitor_no-such-page.html) | API (`out=json`) | 0 | 0 |
| A | visitor | `/#/sign-in` |  | [A_visitor_sign-in.html](html/A_visitor_sign-in.html) | API (`out=json`) | 0 | 0 |
| B | linh | `/#/customer` |  | [B_linh_customer.html](html/B_linh_customer.html) | API (`out=json`) | 0 | 0 |
| B | linh | `/#/customer/bookings/GS-1024` | Đã đặt lịch, three previews, two chosen | [B_linh_customer_bookings_GS-1024_photos.html](html/B_linh_customer_bookings_GS-1024_photos.html) | API (`out=json`) | 0 | 0 |
| B | linh | `/#/customer/bookings/GS-1024` | GS-1024 at Chờ cọc 30%, after one failed deposit | [B_linh_customer_bookings_GS-1024_unpaid.html](html/B_linh_customer_bookings_GS-1024_unpaid.html) | API (`out=json`) | 0 | 0 |
| B | linh | `/#/customer/chat` | proposal waiting for an answer | [B_linh_customer_chat_proposal.html](html/B_linh_customer_chat_proposal.html) | API (`out=json`) | 0 | 0 |
| B | linh | `/#/payments/pay-1024-1` | failed deposit | [B_linh_payments_pay-1024-1_failed.html](html/B_linh_payments_pay-1024-1_failed.html) | API (`out=json`) | 0 | 0 |
| B | linh | `/#/payments/pay-1024-2` | successful deposit | [B_linh_payments_pay-1024-2_success.html](html/B_linh_payments_pay-1024-2_success.html) | API (`out=json`) | 0 | 0 |
| B | linh | `/#/test-payment/pay-1024-2` |  | [B_linh_test-payment_pay-1024-2.html](html/B_linh_test-payment_pay-1024-2.html) | API (`out=json`) | 0 | 0 |
| B | thao | `/#/admin` |  | [B_thao_admin.html](html/B_thao_admin.html) | API (`out=json`) | 0 | 0 |
| B | thao | `/#/admin/bookings` |  | [B_thao_admin_bookings.html](html/B_thao_admin_bookings.html) | API (`out=json`) | 0 | 0 |
| B | thao | `/#/admin/bookings/GS-1024` |  | [B_thao_admin_bookings_GS-1024.html](html/B_thao_admin_bookings_GS-1024.html) | API (`out=json`) | 0 | 0 |
| B | thao | `/#/admin/conversations/c-linh` | after the proposal, agreement and GS-1024 | [B_thao_admin_conversations_c-linh_booked.html](html/B_thao_admin_conversations_c-linh_booked.html) | web form (text input) | 0 | 0 |
| B | thao | `/#/admin/conversations/c-linh` | after the 09:00 clash check | [B_thao_admin_conversations_c-linh_clash.html](html/B_thao_admin_conversations_c-linh_clash.html) | API (`out=json`) | 0 | 0 |
| B | tuan | `/#/staff` |  | [B_tuan_staff.html](html/B_tuan_staff.html) | web form (text input) | 0 | 0 |
| B | tuan | `/#/staff/bookings/GS-1024/photos` | three previews uploaded | [B_tuan_staff_bookings_GS-1024_photos.html](html/B_tuan_staff_bookings_GS-1024_photos.html) | web form (text input) | 0 | 0 |
