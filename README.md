# Rings Strength — Public Calisthenics App

A public, multi-user rings calisthenics web app. Anyone can sign up, set up a
profile (name, bodyweight, goals, equipment), build a weekly progression
schedule, and log training — including Iron Cross 50/50 and counterweight
pulley work with effective-load and % of bodyweight tracking, plus the full
handstand push-up ladder.

**Hosting plan (free):** GitHub Pages serves the static frontend; Supabase
(free tier) provides email/password auth and the Postgres database. Each
user's data is private: Row Level Security policies only let a signed-in user
read or write their own rows.

## Stack

- Vite + React + TypeScript (static SPA, relative base path + no server
  routing, so it works from a GitHub Pages repo subpath)
- `@supabase/supabase-js` with the browser-safe **publishable key** only
  (never a secret/service-role key in frontend code)

## Setup — exact steps for the site owner

### 1. Create the Supabase project (free)

1. Go to <https://supabase.com>, create an account, and create a new project
   (free plan). Pick a region near you and save the database password
   somewhere safe (you will not need it for this app day-to-day).
2. In the project, open **SQL Editor → New query**, paste the entire contents
   of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This
   creates the `profiles`, `schedules`, `workout_logs`, and `exercise_state`
   tables with Row Level Security enabled.
3. Open **Settings → API** and copy:
   - **Project URL** → this is `VITE_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_...`) → this is
     `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Do **not** copy or use the secret/service-role key anywhere in this app.

### 2. Create the GitHub repository (public) and push this code

GitHub Pages is free for **public** repositories. (Private-repo Pages needs a
paid GitHub plan.)

```bash
cd public-calisthenics-app
git init
git add .
git commit -m "Rings Strength public calisthenics app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

Create the empty repo first at <https://github.com/new> (public, no README —
this folder already has one), then run the commands above with your username
and repo name.

### 3. Add the Supabase values as GitHub Actions variables

In your GitHub repo: **Settings → Secrets and variables → Actions →
Variables tab → New repository variable**, and add both:

| Variable name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://YOUR-PROJECT-REF.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |

These are baked into the static build. That is safe: the publishable key only
identifies the project, and Row Level Security decides what each signed-in
user can access. (Using Actions *secrets* instead of variables also works if
you edit the workflow to read `secrets.` — variables are fine and simpler.)

### 4. Enable GitHub Pages via Actions

In your repo: **Settings → Pages → Build and deployment → Source:
GitHub Actions**. Then push to `main` (or re-run the workflow from the
**Actions** tab). The included workflow
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds the app
and deploys it. Your site URL will be:

```
https://YOUR-USERNAME.github.io/YOUR-REPO/
```

### 5. Point Supabase Auth at your Pages URL

In Supabase: **Authentication → URL Configuration**:

- **Site URL:** `https://YOUR-USERNAME.github.io/YOUR-REPO/`
- **Redirect URLs:** add the same URL (and `http://localhost:5173/` if you
  also run it locally).

This makes email-confirmation and password-reset links return to your site.
Under **Authentication → Providers → Email**, keep email confirmations on for
a public app (new users confirm via email before first login — the app
handles that state and tells them to check their inbox).

### 6. Test it

Open your Pages URL on your phone, sign up with your name/email/password,
confirm the email, set up your profile, build a schedule, and log a set.
Then sign up a second test account and confirm it cannot see the first
account's log.

## Local development

```bash
cp .env.example .env.local   # fill in your Supabase URL + publishable key
npm install
npm run dev                  # http://localhost:5173
npm run build                # typecheck + production build into dist/
npm run preview              # preview the production build
```

If the env vars are missing, the app still shows the landing page and
calculator with a clear "Setup needed" notice instead of crashing.

## Free-tier limits to know

- **GitHub Pages:** static files only — no server code, no database. It is
  meant for personal/project sites, not a commercial SaaS product; if this
  becomes a business, move hosting to a paid plan/provider. The repo (and
  therefore the source code) is public on the free plan.
- **Supabase free tier:** generous for a small app (hundreds of MB database,
  tens of thousands of monthly active users at time of writing), but free
  projects **pause after about a week of inactivity** — the app will stop
  loading data until you open the Supabase dashboard and restore/unpause the
  project. Regular use keeps it awake. There are no automatic backups on the
  free tier, so export your data occasionally if it matters.
- **Auth emails:** Supabase's built-in email sender has low rate limits on
  the free tier. Fine for friends-and-family scale; for real public growth,
  configure a custom SMTP provider in Supabase Auth settings.

## Project structure

```
src/
  App.tsx              # landing, auth, onboarding, tabs, calculator, logging
  data/exercises.ts    # full exercise library (44 exercises, grouped)
  schedule.ts          # weekly schedule generator (48h straight-arm rule)
  supabase.ts          # Supabase client from env vars
  types.ts             # shared types
supabase/schema.sql    # tables + Row Level Security policies + grants
.github/workflows/deploy.yml  # build + deploy to GitHub Pages
```

## Security notes

- Never commit a Supabase **secret/service-role key** — it bypasses Row Level
  Security. This app never needs it.
- All user tables have RLS enabled with `auth.uid() = user_id` policies and
  no anon/public read access.
- The publishable key in the built site is expected and safe under RLS.
