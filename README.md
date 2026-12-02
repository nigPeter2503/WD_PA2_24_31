# GradStudio (PA#3)

GradStudio PA#3 is the GradStudio React front end, built on the API contract in `docs/api/` and a Node mock that answers it.

## Folders

| Folder | What it holds |
|---|---|
| `client/` | The React app (React 18, Vite, React Router with `HashRouter`, plain CSS) |
| `docs/api/` | The API contract: base path, auth header, error shape, status codes and one file per resource |
| `mock/` | The mock API, `mock/server.mjs`, Node built-in modules only, with its starting data in `mock/data/` |

## How to run

1. Start the mock from the repository root (Node built-ins only, no `npm install`):

   ```sh
   node mock/server.mjs
   ```

   `MOCK_MODE` sets how it answers: `normal` (default), `slow`, `error` or `empty`. `PORT` sets the port, 3001 by default.

2. In `client/`, install and start the dev server (it forwards `/api` to `http://localhost:3001`):

   ```sh
   npm ci
   npm run dev
   ```

3. Preview the build (`vite preview` forwards `/api` the same way):

   ```sh
   npm run build
   npx vite preview
   ```

## More

- [FRONTEND.md](FRONTEND.md): team, how to run, demo accounts, routes, product owner decisions, libraries, what is not done.
- [docs/api/README.md](docs/api/README.md): the API contract and the table of every endpoint.
- [AGENTS.md](AGENTS.md): the rules for everyone working on the project.
