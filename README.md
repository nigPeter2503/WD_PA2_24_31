# GradStudio

GradStudio is a booking site for a graduation photo studio. Customers chat with the studio, agree on a time, pay a 30% deposit and later the remaining 70% through the VNPay sandbox, choose their photos and receive them. It is the team project of CSC13008.

**Current milestone: PA#5, harness and AI dossier.** Due 30 December 2026, 22:00 ICT. The product was built in PA#2 to PA#4. PA#5 adds the checks that run without us and the record of how the team worked with AI. [PA5-TASKS.md](PA5-TASKS.md) says who does what.

## Folders

| Folder | What it holds |
|---|---|
| `client/` | The React app: React 18, Vite, React Router with `HashRouter`, plain CSS |
| `server/` | The API: Node 22, Express 5 and PostgreSQL 17, with its schema in `server/db/` and its tests in `server/test/` |
| `docs/api/` | The API contract: base path, auth header, error shape, status codes and one file per resource |
| `checks/` | Evidence files of the checks. Today it holds the HTML validation of PA#3 |
| `mock/` | The PA#3 mock API, kept as history. It lacks the endpoints that were added later, so use `server/` |

## How to run

You need Node 22 and PostgreSQL 17. These steps use a new local database in Docker. Choose your own password.

1. Start an empty database:

   ```sh
   docker run --name gradstudio-pg -e POSTGRES_PASSWORD=<password> -p 127.0.0.1:5432:5432 -d postgres:17
   ```

2. In `server/`, install the packages and create your settings file:

   ```sh
   npm ci --ignore-scripts
   cp .env.example .env
   ```

   In `.env`, set `DATABASE_URL` to `postgres://postgres:<password>@localhost:5432/postgres` and `JWT_SECRET` to a long random value. Git ignores this file. Never commit it.

3. Still in `server/`, load the sample data and start the API on port 3001:

   ```sh
   npm run seed
   npm start
   ```

   `npm run seed` replaces the data in the database. It refuses a database made before 29 December 2026, because the schema has changed since. Use a new empty database then.

4. In a second terminal, in `client/`, start the site. It forwards `/api` to `http://localhost:3001`:

   ```sh
   npm ci --ignore-scripts
   npm run dev
   ```

The demo accounts are in [BACKEND.md](BACKEND.md#3-demo-accounts). Payments also need the VNPay sandbox settings in `.env` and the built site on port 4173, as [FRONTEND.md](FRONTEND.md#2-how-to-run) describes. Reminder e-mails need a mail catcher such as Mailpit.

## Checks

Follow the [fresh-copy setup](HARNESS.md#3-how-to-run-them) from the repository root.
**The HTTP tests replace database contents.** Use the [complete test block](HARNESS.md#34-run-the-gates)
to run the server command against a disposable PostgreSQL 17 database.

| Check | Tool | Command from the repository root |
|---|---|---|
| Client format | Prettier | `npm --prefix client run format:check` |
| Server format | Prettier | `npm --prefix server run format:check` |
| Client lint | ESLint | `npm --prefix client run lint` |
| Server lint | ESLint | `npm --prefix server run lint` |
| Server HTTP tests | Node.js test runner and Supertest | `npm --prefix server test` |
| Client production build | Vite | `npm --prefix client run build` |

The [workflow](.github/workflows/quality-gates.yml) runs five gates on every push.
The client lint job also builds the site and verifies the production files.
See [GitHub Actions](https://github.com/nigPeter2503/WD_PA2_24_31/actions) for runs
and [The gates](HARNESS.md#2-the-gates) for failures and fixes.

## Documents

| File | What it holds |
|---|---|
| [PA5-TASKS.md](PA5-TASKS.md) | The PA#5 work plan: baseline, owners, tasks and schedule |
| [HARNESS.md](HARNESS.md) | PA#5 quality gates, fresh-copy setup, failure evidence and AI dossier |
| [AGENTS.md](AGENTS.md) | The rules for every assistant and team member |
| [AI-LOG.md](AI-LOG.md) | What the team asked assistants for, and what was kept, changed or rejected |
| [brief.md](brief.md) | The prompts of PA#4 |
| [BACKEND.md](BACKEND.md) | The server: data model, rules and their tests, payments, open points |
| [FRONTEND.md](FRONTEND.md) | The client: team, demo accounts, routes, libraries |
| [docs/api/README.md](docs/api/README.md) | The API contract and the table of every endpoint |
| [SELF_ASSESSMENT_REPORT.md](SELF_ASSESSMENT_REPORT.md) | The self-assessment of PA#4, to be replaced for PA#5 |
| [PROTOTYPE.md](PROTOTYPE.md) | The PA#2 prototype |

The final submission will include `checks/gates-final.txt` and `checks/ci-runs.png` from the final verification.
