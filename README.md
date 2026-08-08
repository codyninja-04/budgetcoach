# BudgetCoach

A conversational personal finance coach for Singapore millennials and Gen Z. Tell it what you spent like you are texting a friend, and it tracks your money, answers your finance questions, and gives you an honest weekly rundown of where your money went and what to do differently.

The chat is the app. No spreadsheets, no pie-chart onboarding, no setup wall. You just start talking.

## Stack

- Next.js 14 (App Router, PWA), TypeScript strict
- Supabase (Postgres + RLS, Auth via Google OAuth or email magic link)
- Claude (`claude-sonnet-4-6`) for conversational expense logging, coaching, and weekly reports
- Recharts for the dashboard
- Telegram Bot API for weekly report delivery
- Vercel Cron for the weekly report job
- Tailwind CSS

## Getting started

1. Copy `.env.example` to `.env.local` and fill in the values.
2. Create a Supabase project and run `supabase/migrations/001_initial_schema.sql` in the SQL editor. This also installs a trigger that creates a profile row on signup.
3. In Supabase Auth, enable Google OAuth and/or email, and add `http://localhost:3000/auth/callback` (and your production callback) to the redirect allow-list.
4. Install and run:

   ```bash
   npm install
   npm run dev
   ```

## Environment variables

| Key | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key, used only by the weekly-report cron |
| `ANTHROPIC_API_KEY` | Claude API key |
| `TELEGRAM_BOT_TOKEN` | Telegram bot token for report delivery |
| `CRON_SECRET` | Shared secret the cron route checks in the `Authorization` header |
| `NEXT_PUBLIC_APP_URL` | Public base URL, used in Telegram report links |

## How the chat logging works

1. The user types what they spent. The message goes to `POST /api/chat`, which builds a Singapore-aware coach system prompt seeded with the user's real month-to-date numbers and streams Claude's reply back as plain text.
2. When the coach recognises a spend it appends a machine-readable `[EXPENSE_EXTRACTED]` block. The client strips those blocks from the visible bubble and turns each one into a confirmation card.
3. Confirming a card writes the expense via `POST /api/expenses`. Nothing is saved to the ledger until the user confirms, so a misread never silently pollutes the data.

## Structure

- `app/(auth)` sign in / sign up
- `app/onboarding` three-step first-run setup
- `app/(app)` the authenticated shell: chat, dashboard, history, goals, reports, settings
- `app/api` route handlers (chat streaming, expenses, goals, profile, report generation, cron)
- `lib/claude` the coach persona, expense parser, and weekly report generator
- `lib/finance.ts` date maths and month/budget aggregation
- `components` UI, grouped by feature

## What this is not

No bank linking, no investment advice, no bill payment, no shared budgets. Those are deliberately out of scope for v1.
