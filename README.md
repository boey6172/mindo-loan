# Mindo Loan

A personal loan tracker with sign-in, amortization, payments, a schedule, and a calendar.

The API uses Node.js, Express, Sequelize, and PostgreSQL. The browser app uses React and Materialize. Loan math stays on the server.

## Requirements

- Node.js 20 or newer
- PostgreSQL already installed and running

## Setup

1. Copy [backend/.env.example](backend/.env.example) to `backend/.env`.
2. Leave `USE_LOCAL_POSTGRES=true` to start a project-local database on port 5433 with the PostgreSQL 16 binaries already installed. The API then creates the `mindo_loan` database.
3. To use an existing server instead, set `USE_LOCAL_POSTGRES=false` and put that server's user and password in `DATABASE_URL`.
4. Set `SESSION_SECRET` to a long random string.

## Run

```bash
npm install --prefix backend
npm install --prefix frontend
npm start --prefix backend
npm run dev --prefix frontend
```

Open http://localhost:5173.

On a local machine, the first startup creates a demo user when no accounts exist:

- Username: `demo`
- Password: `demo-password`

That account includes a sample loan: ₱750,000 at 15% for 36 months, reducing balance. Production startup (`NODE_ENV=production`) still creates the database and loan products, and does not create the demo user.

## Tests

```bash
npm test --prefix backend
```

The tests lock the sample amortization, flat interest, partial payments, additional principal, payoff quotes, closure rules, and payment reversals.
