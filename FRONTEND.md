# GradStudio front end (PA#3)

## 1. Team

| Name | Student ID |
|---|---|
| Nguyễn Đức Đạt | 24120037 |
| Ngô Gia Minh | 24120095 |
| Tô Lãng Nghị | 24120101 |

## 2. How to run

1. Start the mock from the repository root (Node built-ins only, no `npm install`):

   ```sh
   node mock/server.mjs
   ```

   `MOCK_MODE` sets how it answers: `normal` (default, about 150 ms), `slow` (2 s), `error` (500 for every request except sign-in), `empty` (every list is `[]`). `PORT` sets the port, 3001 by default. Example in PowerShell: `$env:MOCK_MODE='slow'; node mock/server.mjs`; in a POSIX shell: `MOCK_MODE=slow node mock/server.mjs`.

2. In `client/`, install and start the dev server (it forwards `/api` to `http://localhost:3001`):

   ```sh
   npm ci
   npm run dev
   ```

3. Preview the build (what the grader serves; `vite preview` forwards `/api` the same way):

   ```sh
   npm run build
   npx vite preview
   ```

For the VNPay return flow, run the Express API on port 3001 and preview the built client on port 4173 with `npm run preview -- --port 4173 --strictPort`. The sandbox return address is `http://localhost:4173/payment-return.html`. The PA#3 mock does not implement signed payment confirmation, `POST /api/payments/:id/settle` or `POST /api/conversations`.

## 3. Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| `linh` | customer | `linh@gradstudio.test` | `linh-demo` |
| `thao` | admin | `thao@gradstudio.test` | `thao-demo` |
| `mai` | staff | `mai@gradstudio.test` | `mai-demo` |
| `tuan` | staff | `tuan@gradstudio.test` | `tuan-demo` |
| `superadmin` | superadmin | `superadmin@gradstudio.test` | `superadmin-demo` |

## 4. Routes

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/#/` | everyone (the home chat box links signed-out visitors to sign-in and customers to `/#/customer/chat`) | G1 | `GET /api/catalog` |
| `/#/sign-in` | signed-out users (a signed-in user is sent to their role home) | G2 | `POST /api/auth/login` |
| `/#/customer` | customer | G2 (customer home, links to chat and Lịch chụp của tôi) | none |
| `/#/customer/chat` | customer | G3 (chat message and booking request), G6 (Đồng ý or Từ chối on a waiting proposal; on a fresh mock Linh has none until Thảo proposes in G5), G7 (link to the booking after G6) | `GET /api/conversations`, `GET /api/bookings` (which conversations have ended), `GET /api/conversations/:id` (the customer's own, `c-linh` for `linh`), `POST /api/conversations/:id/messages`, `POST /api/conversations` (once the booking is cancelled or finished), `GET /api/catalog`, `POST /api/proposals/:id/answer` |
| `/#/customer/chat/c-linh` | customer | G3 (one conversation by its id, for example an ended one). Seed: `c-linh`, as `linh`. An unknown id shows the API's 404 message | as `/#/customer/chat` |
| `/#/customer/bookings` | customer | G7 (Lịch chụp của tôi, booking and payment statuses, reminders) | `GET /api/bookings`, `GET /api/reminders` |
| `/#/customer/bookings/GS-1024` | customer | G7 (booking detail and deposit), G9 (choose photos, pay the remainder, Nhận ảnh). Setup: not in the seed; on a fresh mock, sign in as `linh` after Thảo creates `GS-1024` in G6 (the first booking created). Shows the package, agreed times and deposit; before G6, shows the API's 404 | `GET /api/bookings/:id`, `POST /api/bookings/:id/payments`, `GET /api/bookings/:id/photos`, `PUT /api/bookings/:id/selection`, `POST /api/bookings/:id/receive` |
| `/payment-return.html` | gateway return | G7, G9. VNPay returns the browser here. The page transfers the unchanged query to tab storage and replaces its address. | none |
| `/#/payments/return` | customer | G7, G9. Opens after the gateway return or after signing in again. Without a stored result, links back to the booking list. | `POST /api/payments/confirm` |
| `/#/payments/pay-1024-1` | customer | G7, G9 (payment result and link back to the booking). Setup: not in the seed; as `linh`, after starting the first deposit of `GS-1024` in G7. Shows the payment's current status; before that, shows the API's 404 | `GET /api/payments/:id` |
| `/#/admin` | admin | G2 (admin home, links to conversations and bookings) | none |
| `/#/admin/conversations` | admin | G4 (conversation list with customer, topic, last message and status) | `GET /api/conversations` |
| `/#/admin/conversations/c-linh` | admin | G4 (messages and reply), G5 (resource calendar for the requested day, clash check, proposal), G6 (Tạo booking, enabled once the customer agreed; links to GS-1024 after G6). Seed: `c-linh`, as `thao` on a fresh mock. Shows Linh's messages, with Tạo booking disabled until Linh agrees; an unknown id shows the API's 404 message | `GET /api/conversations/:id`, `GET /api/catalog`, `POST /api/conversations/:id/messages`, `GET /api/resources?date=`, `POST /api/schedule/check`, `POST /api/conversations/:id/proposals`, `POST /api/bookings`, `GET /api/bookings/:id` (when the conversation already has a booking) |
| `/#/admin/bookings` | admin | G10 (all bookings and their payment statuses) | `GET /api/bookings` |
| `/#/admin/bookings/GS-1022` | admin | G10 (details and milestones, change or cancel, add or replace the final file link). Seed: `GS-1022`, as `thao` on a fresh mock. Shows Khánh's booking, its payment status and the Admin actions; `GS-1024` also opens after G6 | `GET /api/bookings/:id`, `GET /api/bookings/:id/photos`, `PATCH /api/bookings/:id`, `PUT /api/bookings/:id/final-link`, `POST /api/payments/:id/settle` (only for a payment that needs review) |
| `/#/staff` | staff | G2 (staff home), G8 (assigned jobs, update a job's status and open its gallery) | `GET /api/jobs`, `PATCH /api/jobs/:id` |
| `/#/staff/bookings/GS-1021/photos` | staff | G8 (view previews and upload photos for a booked shoot). Seed: `GS-1021`, as `tuan` on a fresh mock. Shows the six previews of a finished shoot, for viewing only: uploading needs an assigned booking that is `Đã đặt lịch`. `GS-1024` opens after the deposit succeeds in G7, before that the API returns 404 | `GET /api/bookings/:id/photos`, `POST /api/bookings/:id/photos` |
| `/#/superadmin` | superadmin | G2 (superadmin home, links to Admin accounts and system settings) | none |
| `/#/superadmin/admins` | superadmin | G11 (list and create Admin accounts) | `GET /api/admins`, `POST /api/admins` |
| `/#/superadmin/settings` | superadmin | G11 (opening hours and reminder lead time) | `GET /api/settings`, `PUT /api/settings` |
| any unknown path, for example `/#/no-such-page` | everyone | none (not-found screen) | none |

A protected route opened signed out goes to `/#/sign-in` and, after sign-in, back to that route. A signed-in user opening another role's route stays on that path and sees a no-access screen with a link to their own home.

## 5. Product owner decisions

No product-owner decision is relied on yet.

## 6. Libraries

- `react-router-dom`: the router, in library mode with `HashRouter` (never framework mode). With HashRouter every route lives after `#` in `index.html`, so a route opened directly or reloaded works on any static server and with Vite's `base: './'`, where BrowserRouter would break asset paths on nested routes.
- No form library: native forms with our own validation, using the limits and messages in `docs/api/`.
- No CSS framework: plain CSS with the design tokens in `client/src/styles/tokens.css`.

## 7. Not done

- The customer booking request cannot show current opening hours or validate against them before sending. The API checks these hours and returns the field message.

## 8. PA4 demonstration checklist

Build the client with `npm ci --ignore-scripts` and `npm run build` in `client/`. Start the API against a disposable seeded database as described in `BACKEND.md`. Use `npm run preview -- --port 4173 --strictPort` to serve the build.

| Step | Demonstration |
|---|---|
| G1 | Open the home page and catalogue. |
| G2 | Sign in with each demo role and sign out. |
| G3 | As Linh, open chat and send a booking request. |
| G4 | As Thảo, open the conversation and reply. |
| G5 | Check the 24 October clash and propose a free time. |
| G6 | As Linh, agree to the proposal, then create the booking as Thảo. |
| G7 | Open the booking and reminders. Use the sandbox only with authorized settings. |
| G8 | As assigned staff, open jobs and upload a preview. |
| G9 | As the customer, choose photos. Check remainder prerequisites before payment. |
| G10 | Open the admin booking and inspect payment and final-link controls. Booking changes remain incomplete. |
| G11 | As superadmin, inspect admin accounts and settings. |

This is a walkthrough plan. A complete run against the real API has not been recorded for this copy. The production build succeeded on this computer.
