# GradStudio contributor rules

## Stack and checks

Use Node 22, Express 5, PostgreSQL 17 with `pg`, and `node:test` with Supertest. The client uses React 18, Vite, HashRouter, JavaScript and plain CSS. Keep interface text in Vietnamese and documentation in English.

Run `npm ci --ignore-scripts` in each folder. [CI](.github/workflows/quality-gates.yml) runs the scripts below on every push and checks production output. Follow [HARNESS section 3](HARNESS.md#3-how-to-run-them) for local setup.

| Folder | Commands |
|---|---|
| `client/` | `npm run format:check`, `npm run lint`, `npm run build` |
| `server/` | `npm run format:check`, `npm run lint`, `npm test` |

Before every commit, run `npm run lint` in both folders. Fix lint errors without `eslint-disable`.

Use a new, disposable database for tests and a separate empty database for the demo. Set `DATABASE_URL` and `JWT_SECRET` outside Git. Follow [BACKEND.md](BACKEND.md) for the demo and run `npm run seed` then `npm start` in `server/`. Never reset a shared database.

## Code and product

Use two spaces, single quotes, semicolons and one function component per file. Use design tokens, visible labels, keyboard focus and stable list keys. Check 360, 768 and 1280 px. Cancel stale reads. Show loading, empty and error states. Retry reads once per click and never repeat a write automatically.

Call relative `/api` paths from [the contract](docs/api/README.md). Review contract changes first, then commit failing HTTP tests before implementation. Record the failure and rerun the original tests and full suite. For every contract edit, run the course checker on a fresh disposable seed as soon as the endpoint responds. Read its notes and failures before accepting the change. See `1f8c477` and `8cf312e` for the conversation examples.

Run timing-dependent tests at least five times and record every result.

Check role and ownership on the server, parameterize SQL and validate file contents and size. Calculate prices on the server. Recheck availability under the scheduling lock before confirming a deposit or moving a booking. Verify gateway signatures and apply each result once.

When a rule or query depends on booking status, name all four statuses and state how each is handled.

## Never

- Never commit credentials, environment files or runtime uploads. Never log tokens or payment details.
- Never use a live payment gateway. Use the VNPay sandbox. Never retry uncertain mail deliveries automatically.
- Never weaken, skip or delete a test to pass. Preserve the original. If an expectation is wrong, obtain this approval and explain the change in its commit and `HARNESS.md`. The date-only move in `454b09d` shows why both race winners matter.
- Never hide failures by changing the seed, mock or contract. Never fabricate results or rewrite Git history.

## Review and log

Get explicit approval before each commit, push or merge and before changing dependencies, tests, the contract or lint rules. Đạt gives it within one scope: whether the change is feasible and fits the project. Keep your Git identity.

Keep one concern per commit. Check the diff and share the comparison before opening a PR. Minh reviews Nghị, Nghị reviews Đạt and Đạt reviews Minh. Fix findings separately and use a merge commit after review approval.

Append a dated entry under `## PA#5` in `AI-LOG.md` after each task. Preserve earlier entries. Use separate paragraphs and distinguish assistant checks from human checks.

```md
### YYYY-MM-DD — Task

Tool: Tool and model, or none

Asked for: Request and purpose

Kept: Accepted work

Changed: Correction, reason, check and commit

Rejected: Discarded work and reason

By hand: Human work, or none
```
