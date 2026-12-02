# GradStudio front end (PA#3)

## 1. Team

| Name | Student ID |
|---|---|
| Tô Lãng Nghị | 24120101 |
| Ngô Gia Minh | 24120095 |
| Nguyễn Đức Đạt | 24120037 |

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
| `/#/customer` | customer | G2 (customer home, links to `/#/customer/chat`) | none |
| `/#/customer/chat` | customer | G3 (chat message and booking request) | `GET /api/conversations`, `GET /api/conversations/:id` (the customer's own, `c-linh` for `linh`), `POST /api/conversations/:id/messages`, `GET /api/catalog` |
| `/#/admin` | admin | G2 (admin home) | none yet |
| `/#/staff` | staff | G2 (staff home) | none yet |
| `/#/superadmin` | superadmin | G2 (superadmin home) | none yet |
| any unknown path, for example `/#/no-such-page` | everyone | none (not-found screen) | none |

A protected route opened signed out goes to `/#/sign-in` and, after sign-in, back to that route. A signed-in user opening another role's route stays on that path and sees a no-access screen with a link to their own home.

## 6. Libraries

- `react-router-dom`: the router, in library mode with `HashRouter` (never framework mode). With HashRouter every route lives after `#` in `index.html`, so a route opened directly or reloaded works on any static server and with Vite's `base: './'`, where BrowserRouter would break asset paths on nested routes.
- No form library: native forms with our own validation, using the limits and messages in `docs/api/`.
- No CSS framework: plain CSS with the design tokens in `client/src/styles/tokens.css`.
