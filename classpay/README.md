# ClassPay

Student management, tuition tracking, and attendance for small private learning centers, tutoring academies, and language schools — a lightweight replacement for spreadsheets, paper attendance sheets, and manual tuition tracking.

## Stack

- React 19 + Vite, JavaScript
- Tailwind CSS v4
- Supabase (Postgres, Auth, Row Level Security)
- React Router, React Hook Form + Zod, Recharts, Sonner, Lucide React

## What's implemented

- **Auth & onboarding**: sign up, log in, log out, forgot/reset password, protected routes, workspace (organization) creation on first login.
- **Dashboard**: live stats (students, groups, collected/outstanding tuition, attendance rate), monthly revenue chart, collection progress, recent payments, overdue students, today's attendance, quick actions.
- **Students**: CRUD, search, filter by group/payment status/active-archived, pagination, detailed profile with payment & attendance history.
- **Groups**: CRUD, assign/remove students, per-group revenue and attendance.
- **Payments**: monthly payment periods per student, additive payment ledger (never overwrites history), full/partial/multiple payments per month, edit/delete with confirmation and automatic audit logging.
- **Attendance**: mark present/absent/late/excused per group/date, "mark all present", duplicate-proof (unique per group+student+date), history, attendance rate.
- **Reports**: date-range collection/outstanding/revenue-by-group/revenue-by-method reports with charts, CSV export for payments and attendance.
- **Reminders**: list of students owing tuition this month, editable Uzbek reminder message, copy to clipboard, call parent, mark reminder sent.
- **Settings**: organization info, owner profile, currency, language (Uzbek/English), default tuition, reminder template.
- **Plans**: Free / Starter / Pro limits enforced **in the database** (triggers reject inserts once a plan's active student/group limit is hit) — the frontend never relies on its own counts for security.

All business data lives in Supabase/Postgres behind Row Level Security scoped to `organization_members`; nothing is stored in `localStorage` except the UI's chosen locale.

## Project structure

```
src/
  components/      reusable UI (ui/, layout/) + feature components (students/, groups/, payments/, reports/, dashboard/)
  context/         AuthContext, OrgContext, LocaleContext
  hooks/           useAsync (data-fetching helper)
  lib/             supabase client, zod validators, currency/period helpers, i18n dictionaries
  pages/           route-level pages
  routes/          ProtectedRoute / RequireOrg / RequireNoOrg guards
  services/        one file per domain — the only place that talks to Supabase
supabase/migrations/
  0001_schema.sql            tables, indexes, constraints
  0002_functions_triggers.sql  updated_at triggers, profile auto-create, payment aggregation + audit triggers, plan-limit triggers, create_organization RPC
  0003_rls.sql               Row Level Security policies for every table
```

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor (or via the CLI), run the three migration files **in order**:
   - `supabase/migrations/0001_schema.sql`
   - `supabase/migrations/0002_functions_triggers.sql`
   - `supabase/migrations/0003_rls.sql`

   With the Supabase CLI, from the `classpay` directory:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```
3. In **Authentication → URL Configuration**, set the Site URL and add a redirect URL for `/reset-password` (e.g. `https://your-domain.com/reset-password`) so password-reset emails work.
4. Email confirmation is optional — if you disable it (Authentication → Providers → Email), signups land straight on the onboarding screen instead of waiting for a confirmation email.
5. Copy your project's **Project URL** and **anon public key** from Settings → API.

## Environment variables

```bash
cp .env.example .env
```

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Only the public anon key is used from the frontend — RLS enforces per-organization access, so no service-role key is ever shipped to the browser.

## Install & run

```bash
npm install
npm run dev       # start the dev server
npm run build     # production build to dist/
npm run preview   # preview the production build
```

## Deployment

The app is a static Vite build — deploy `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, etc.):

```bash
npm run build
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in your hosting provider, pointed at the same Supabase project you migrated above. Because routing is client-side, configure your host to rewrite all paths to `index.html` (a SPA fallback) — Vercel/Netlify do this automatically for Vite projects.

## Notes on scope (MVP)

- Pricing page lets an owner switch plans to demonstrate limit enforcement; no real payment gateway is wired up yet (by design — see the original spec). Swap `updateOrganization(orgId, { plan })` in `src/pages/Pricing.jsx` for a real checkout flow when ready.
- Multiple staff accounts are supported by the schema (`organization_members.role`) and RLS, but the invite-a-teammate UI isn't built yet — an owner can be added manually via SQL (`insert into organization_members (organization_id, user_id, role) values (..., 'staff')`) until that screen exists.
