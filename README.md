# FinVision AI

**An AI-assisted personal finance tracker: manage accounts, transactions and budgets, and turn receipt photos into transactions with Google Gemini.**

[![CI](https://github.com/deekshith967/finvision-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/deekshith967/finvision-ai/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Google%20Gemini-API-8E75B2?logo=googlegemini&logoColor=white)
![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF?logo=clerk&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [AI Workflow](#ai-workflow)
- [Database Schema](#database-schema)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Testing & Quality](#testing--quality)
- [Roadmap](#roadmap)
- [Acknowledgements](#acknowledgements)
- [License](#license)
- [Author](#author)

---

## Overview

Keeping track of money across several bank accounts usually means typing in every purchase by hand and checking spreadsheets to see whether you are over budget. FinVision AI is a full-stack web app that brings accounts, transactions and a monthly budget into one dashboard. Users can photograph a receipt and let Google Gemini pull out the amount, date, merchant and a suggested category. Background jobs process recurring transactions, send budget alerts by email, and email a monthly report with AI-generated insights.

---

## Key Features

| Feature | Description | Tech used |
|---|---|---|
| **Authentication** | Sign-in / sign-up pages. `/dashboard`, `/account` and `/transaction` require a signed-in user. Each Clerk user is synced to a `User` row on first visit. | Clerk, Next.js middleware |
| **Multiple accounts** | Create *Current* or *Savings* accounts with an opening balance. One account is marked as the default. | Server Actions, Prisma |
| **Transactions** | Add and edit income/expense transactions with category, date, description and account. Balances are updated in the same database transaction, including both accounts when an edit moves a transaction to another account. | React Hook Form, Zod, Prisma `$transaction` |
| **Recurring transactions** | Mark a transaction as daily, weekly, monthly or yearly. A daily background job creates the next occurrence and updates the balance. | Inngest (cron + events) |
| **AI receipt scanner** | Upload or photograph a receipt (≤ 5 MB). Gemini extracts amount, date, description, merchant and a suggested category, which pre-fill the form. | Google Gemini (`@google/generative-ai`) |
| **Transaction table** | Search, filter by type or recurring status, sort by date/category/amount, paginate (10 per page) and bulk-delete. | React, shadcn/ui |
| **Account analytics** | Income vs. expense bar chart for the last 7 days, 1, 3 or 6 months, or all time. | Recharts |
| **Dashboard** | Pick an account to see its 5 most recent transactions and a pie chart of this month's expenses by category. | Recharts |
| **Monthly budget** | Set a budget and track this month's spending on the default account with a progress bar. | Server Actions |
| **Budget alerts** | Every 6 hours, users who have used ≥ 80% of their budget get an email (at most once per month). | Inngest, Resend, React Email |
| **Monthly AI report** | On the 1st of each month, each user is emailed last month's income, expenses, category breakdown and 3 Gemini-generated insights. | Inngest, Gemini, Resend |
| **Abuse protection** | Bot detection and attack shielding on every request. Creating accounts and transactions is rate-limited to 10 per user per hour. | Arcjet |

---

## Screenshots

> Screenshots will be added to [`docs/screenshots/`](docs/screenshots/). See that folder's README for the list of screens to capture.

<!--
Uncomment once the images exist:

| Dashboard | Account details |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Account details](docs/screenshots/account-details.png) |

| Add transaction + receipt scan | Budget alert email |
|---|---|
| ![Add transaction](docs/screenshots/add-transaction.png) | ![Budget alert email](docs/screenshots/budget-alert-email.png) |
-->

---

## Architecture

The app is a single Next.js (App Router) project. Pages are React Server Components that call **Server Actions** for data. There is no separate REST backend. Background work runs as **Inngest** functions served from `/api/inngest`.

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["Next.js pages<br/>React 19 + shadcn/ui"]
    end

    subgraph Server["Next.js server"]
        MW["Middleware<br/>Arcjet shield + bot detection<br/>Clerk route protection"]
        SA["Server Actions<br/>accounts · transactions · budget"]
        INN["/api/inngest<br/>background functions"]
        PR["Prisma ORM"]
    end

    subgraph External["External services"]
        CLERK["Clerk<br/>authentication"]
        GEM["Google Gemini API"]
        RS["Resend<br/>email"]
        AJ["Arcjet<br/>rate limiting"]
        INNC["Inngest Cloud<br/>cron + events"]
    end

    DB[("PostgreSQL<br/>hosted on Supabase")]

    UI --> MW --> SA
    MW -. session .-> CLERK
    SA --> PR --> DB
    SA -- receipt image --> GEM
    SA -- rate-limit check --> AJ
    INNC -- triggers --> INN
    INN --> PR
    INN -- monthly insights --> GEM
    INN -- alerts & reports --> RS
```

---

## AI Workflow

### Receipt scanning

Scanning does **not** save anything. It only fills in the form, so the user can check and correct the values before submitting.

```mermaid
sequenceDiagram
    actor U as User
    participant F as Transaction form<br/>(client)
    participant SA as scanReceipt<br/>(Server Action)
    participant G as Gemini API
    participant CT as createTransaction<br/>(Server Action)
    participant AJ as Arcjet
    participant DB as PostgreSQL (Prisma)
    participant D as Dashboard

    U->>F: Upload / photograph receipt
    F->>F: Reject files over 5 MB
    F->>SA: File
    SA->>SA: Check Clerk session
    SA->>G: Base64 image + extraction prompt
    G-->>SA: JSON {amount, date, description, merchantName, category}
    SA->>SA: Strip code fences, JSON.parse
    SA-->>F: Parsed fields
    F->>F: Pre-fill amount, date, description, category
    U->>F: Review and submit
    F->>CT: Validated form data (Zod)
    CT->>AJ: Rate-limit check (10/hour per user)
    AJ-->>CT: Allowed
    CT->>DB: Insert transaction + update account balance (one DB transaction)
    CT->>D: revalidatePath("/dashboard")
    D-->>U: Updated balances and charts
```

**Categorization:** the receipt prompt asks Gemini to pick one of the app's fixed expense categories (`data/categories.js`). Manually entered transactions are categorized by the user. There is no separate categorization model.

### Monthly insights

On the 1st of each month an Inngest cron job collects each user's totals for the previous month. It sends them to Gemini and asks for three short insights as a JSON array, then emails them with Resend. If the Gemini call or parsing fails, fixed fallback tips are used instead.

---

## Database Schema

Generated from [`prisma/schema.prisma`](prisma/schema.prisma). All child records are deleted when their parent is deleted (cascade).

```mermaid
erDiagram
    User ||--o{ Account : owns
    User ||--o{ Transaction : records
    User ||--o| Budget : sets
    Account ||--o{ Transaction : contains

    User {
        String id PK "uuid"
        String clerkUserId UK
        String email UK
        String name "optional"
        String imageUrl "optional"
        DateTime createdAt
        DateTime updatedAt
    }

    Account {
        String id PK "uuid"
        String name
        AccountType type "CURRENT | SAVINGS"
        Decimal balance "default 0"
        Boolean isDefault "default false"
        String userId FK
        DateTime createdAt
        DateTime updatedAt
    }

    Transaction {
        String id PK "uuid"
        TransactionType type "INCOME | EXPENSE"
        Decimal amount
        String description "optional"
        DateTime date
        String category
        String receiptUrl "optional"
        Boolean isRecurring "default false"
        RecurringInterval recurringInterval "DAILY | WEEKLY | MONTHLY | YEARLY"
        DateTime nextRecurringDate "optional"
        DateTime lastProcessed "optional"
        TransactionStatus status "PENDING | COMPLETED | FAILED"
        String userId FK
        String accountId FK
        DateTime createdAt
        DateTime updatedAt
    }

    Budget {
        String id PK "uuid"
        Decimal amount
        DateTime lastAlertSent "optional"
        String userId FK, UK
        DateTime createdAt
        DateTime updatedAt
    }
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, Tailwind CSS 3, shadcn/ui (Radix UI), Recharts, React Hook Form, Zod, Sonner, Lucide icons |
| **Backend** | Next.js Server Actions and Route Handlers, Inngest (background and scheduled jobs) |
| **Database** | PostgreSQL (hosted on Supabase), Prisma ORM 6 with migrations |
| **AI** | Google Gemini API via `@google/generative-ai` (receipt extraction, monthly insights). Default model `gemini-3.5-flash-lite`, configurable with `GEMINI_MODEL` |
| **Auth** | Clerk (`@clerk/nextjs`) |
| **Email** | Resend, React Email |
| **Security** | Arcjet (shield, bot detection, token-bucket rate limiting) |
| **Tooling** | ESLint (`next/core-web-vitals`), Node.js built-in test runner (`node:test`), GitHub Actions CI, npm |

---

## Project Structure

```text
finvision-ai/
├── actions/              # Server Actions (account, budget, dashboard, transaction, email, seed)
├── app/
│   ├── (auth)/           # Clerk sign-in / sign-up pages
│   ├── (main)/           # Signed-in pages
│   │   ├── dashboard/    #   overview, budget, accounts grid
│   │   ├── account/[id]/ #   account details, chart, transaction table
│   │   └── transaction/  #   create / edit form + AI receipt scanner
│   ├── api/
│   │   ├── inngest/      # Inngest endpoint (background jobs)
│   │   └── seed/         # Sample-data seeder (development only)
│   ├── lib/schema.js     # Zod schemas for forms
│   └── page.js           # Landing page
├── components/           # Header, hero, create-account drawer
│   └── ui/               # shadcn/ui components
├── data/                 # Transaction categories, landing-page content
├── emails/               # React Email template (budget alert, monthly report)
├── hooks/                # useFetch hook for calling Server Actions
├── lib/
│   ├── inngest/          # Inngest client + functions (recurring, alerts, reports)
│   ├── arcjet.js         # Rate-limit rules
│   ├── balance.js        # Pure balance-adjustment helpers (unit-tested)
│   ├── checkUser.js      # Syncs the Clerk user to the database
│   ├── gemini.js         # Gemini model selection
│   └── prisma.js         # Prisma client singleton
├── prisma/               # schema.prisma + migrations
├── tests/                # Unit tests (node:test)
├── docs/                 # Screenshots and extra documentation
├── middleware.js         # Arcjet + Clerk middleware
└── .github/workflows/    # CI pipeline
```

---

## Getting Started

### Prerequisites

- **Node.js 18.18+** to run the app; **Node.js 22+** to run the unit tests (CI uses Node 22)
- A **PostgreSQL** database, e.g. a free [Supabase](https://supabase.com) project
- Free accounts for [Clerk](https://clerk.com), [Google AI Studio](https://aistudio.google.com/app/apikey) (Gemini key), [Resend](https://resend.com) and [Arcjet](https://arcjet.com)

### 1. Clone and install

```bash
git clone https://github.com/deekshith967/finvision-ai.git
cd finvision-ai
npm install
```

`npm install` also runs `prisma generate` (via `postinstall`). The repository's `.npmrc` sets `legacy-peer-deps=true`, which some packages need to install alongside React 19.

### 2. Configure environment variables

```bash
cp .env.example .env
```

| Variable | Required | Where to get it |
|---|---|---|
| `DATABASE_URL` | ✅ | Postgres connection string. On Supabase, use the pooled connection (port 6543). |
| `DIRECT_URL` | ✅ | Direct (non-pooled) connection, used by Prisma migrations (port 5432). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | Clerk dashboard → API keys |
| `CLERK_SECRET_KEY` | ✅ | Clerk dashboard → API keys |
| `GEMINI_API_KEY` | ✅ | Google AI Studio |
| `GEMINI_MODEL` | Optional | Override the Gemini model (default `gemini-3.5-flash-lite`) |
| `ARCJET_KEY` | ✅ | Arcjet dashboard |
| `RESEND_API_KEY` | For emails | Resend dashboard |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` | Deployed background jobs only | Inngest Cloud dashboard. Not needed with the local Dev Server. |

### 3. Set up the database

```bash
npx prisma migrate deploy
```

This applies the migrations in `prisma/migrations` to your database. If you change `schema.prisma` during development, use `npm run db:migrate` (`prisma migrate dev`) to create a new migration instead.

### 4. Run the development server

```bash
npm run dev
```

Open <http://localhost:3000>, sign up, and create your first account from the dashboard.

### 5. (Optional) Run background jobs locally

Recurring transactions, budget alerts and monthly reports are Inngest functions. To run them locally, start the Inngest Dev Server in a second terminal:

```bash
npx inngest-cli@latest dev
```

It finds the app at `http://localhost:3000/api/inngest` and lets you trigger the functions by hand.

### Available scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests |
| `npm run email` | Preview email templates with React Email |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:migrate` | Create and apply a migration (development) |
| `npm run db:deploy` | Apply existing migrations (CI / production) |
| `npm run db:studio` | Open Prisma Studio |

---

## API Reference

Most server logic runs as **Server Actions**, which Next.js calls through its own internal endpoints. The app defines only two HTTP route handlers.

### HTTP routes

| Method | Path | Purpose | Auth |
|---|---|---|---|
| `GET` `POST` `PUT` | `/api/inngest` | Inngest endpoint: registers and runs the background functions | Inngest request signing (in production) |
| `GET` | `/api/seed` | Development helper: inserts 90 days of sample transactions into a hard-coded account ID (edit `ACCOUNT_ID`/`USER_ID` in `actions/seed.js` first) | Development only. Returns `404` unless `NODE_ENV=development` |

### Server Actions

| Action | File | Purpose | Auth |
|---|---|---|---|
| `getUserAccounts`, `createAccount`, `getDashboardData` | `actions/dashboard.js` | List / create accounts (rate-limited), fetch dashboard transactions | Clerk session |
| `getAccountWithTransactions`, `updateDefaultAccount`, `bulkDeleteTransactions` | `actions/account.js` | Account details, change the default account, bulk delete with balance correction | Clerk session |
| `createTransaction`, `updateTransaction`, `getTransaction`, `getUserTransactions` | `actions/transaction.js` | Transaction CRUD (create is rate-limited) | Clerk session |
| `scanReceipt` | `actions/transaction.js` | Send a receipt image to Gemini and return the parsed fields | Clerk session |
| `getCurrentBudget`, `updateBudget` | `actions/budget.js` | Read / upsert the monthly budget | Clerk session |

### Background functions (Inngest)

| Function | Trigger | What it does |
|---|---|---|
| `trigger-recurring-transactions` | Cron `0 0 * * *` (daily) | Finds due recurring transactions and sends one event per transaction |
| `process-recurring-transaction` | Event `transaction.recurring.process` | Creates the next occurrence and updates the balance (throttled to 10/min per user) |
| `check-budget-alerts` | Cron `0 */6 * * *` | Emails users who have used ≥ 80% of their budget |
| `generate-monthly-reports` | Cron `0 0 1 * *` | Emails each user last month's stats plus Gemini insights |

---

## Testing & Quality

| Check | Status |
|---|---|
| ESLint (`npm run lint`) | ✅ Passes with no errors (2 `react-hooks/exhaustive-deps` warnings remain) |
| Production build (`npm run build`) | ✅ Passes |
| Continuous integration | ✅ GitHub Actions runs install, lint, unit tests and build on every push and pull request (`.github/workflows/ci.yml`) |
| Database migrations | ✅ Apply cleanly to an empty PostgreSQL database and match `schema.prisma` |
| Unit tests (`npm test`) | ✅ 8 tests for the balance math used when transactions are edited or moved between accounts (`tests/balance.test.js`) |
| Integration / end-to-end tests | ❌ **None yet.** Server Actions, the database layer and the UI are not covered by automated tests. |

CI builds with placeholder environment values only. No real secrets are stored in the repository or the workflow.

---

## Roadmap

These are **planned** improvements, not features that exist today.

- [ ] Add integration tests for Server Actions against a test database, and Playwright end-to-end tests
- [ ] Validate Gemini responses with a Zod schema before they reach the form
- [ ] Make the seed helper create its own demo user and account instead of using hard-coded IDs
- [ ] Store receipt images (the `receiptUrl` column exists but is not used yet)
- [ ] Support multiple budgets (per account or per category)
- [ ] CSV export of transactions

---

## Acknowledgements

This project is based on the *Welth* AI finance platform tutorial by **RoadsideCoder**.

---

## License

Released under the [MIT License](LICENSE).

---

## Author

**Nagireddi Sai Deekshith Kumar**

- GitHub: [@deekshith967](https://github.com/deekshith967)
- LinkedIn: [Sai Deekshith Kumar Nagireddi](https://www.linkedin.com/in/sai-deekshith-kumar-nagireddi-bbab932b1)
