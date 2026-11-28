# Poker Night

A ledger for home poker nights: the pot, buy-ins, rebuys, chip sales, the payout and who owes whom. One owner edits; everyone with the link watches the live game and the history update in real time.

- **Site:** <https://matheussreis.github.io/poker-night/> (History at `#history`)
- **Stack:** Vite + React + TypeScript, Tailwind + shadcn/ui, Supabase (Postgres, Auth, Realtime), GitHub Pages
- **Spec:** [`docs/PLAN.md`](docs/PLAN.md). [`docs/index.html`](docs/index.html) is the old single-file version, kept as the reference for behaviour and money math.

Everything in the database is publicly readable, so use nicknames.

## Develop

```sh
cp .env.example .env.local   # fill in the project URL and anon key
npm install
npm run dev                  # http://localhost:5173/poker-night/
```

| Script                            | What it does                                    |
| --------------------------------- | ----------------------------------------------- |
| `npm run dev`                     | Dev server                                      |
| `npm run build`                   | Type-check and build to `dist/`                 |
| `npm run types:check`             | TypeScript only                                 |
| `npm run lint`                    | oxlint                                          |
| `npm run format` / `format:check` | Prettier                                        |
| `npm test`                        | Vitest (money math and game logic in `src/lib`) |

To edit, use **Owner login** in the footer. There's no sign-up.

## How it fits together

- `src/lib/game.ts` holds all the money math as pure functions, plus `applyChange`, the one reducer used for both the owner's optimistic actions and incoming Realtime rows.
- `src/lib/api.ts` is the only place that talks to Supabase.
- `src/context/live-game/` loads the live game, subscribes to Realtime and runs owner actions: applied at once, sent in order, rolled back with a toast if they fail. A "Not saved" banner offers Retry, which re-sends with the same ids, so nothing is duplicated.
- Ending a game calls the `end_game` function. It re-checks the numbers (Σ net = 0, Σ payout = pot) and freezes the results into `game_results`, which is what History reads.

## Database

Migrations live in `supabase/migrations/`. The **Supabase GitHub integration applies them when they land on `master`**; the result shows as a check on the commit. Don't run `supabase db push`.

- Never edit a migration that's already on `master`. Add a new, higher-numbered one.
- `src/types/database.ts` is written by hand to match the migrations. Keep it in sync. With CLI access you can regenerate it with `supabase gen types typescript --project-id <ref>`.
- `supabase/tests/rls_checks.sql` runs the permission checks (anon is read-only, only the owner writes, `end_game` validation). Paste it into the SQL editor. It rolls itself back.

Security: the anon key ships in the site by design. Row level security makes anonymous users read-only, and writes require a row in `owners`. The `service_role` key, the database password and access tokens are never used by this app. Don't put them in the repo, in `.env.local` or in GitHub variables.

## Deploy

`.github/workflows/deploy.yml` runs on every push to `master` (except `supabase/`, `docs/` and Markdown-only changes). It type-checks, lints, tests, builds and publishes to GitHub Pages. `keep-alive.yml` reads one row every three days so the free Supabase project doesn't pause. If it pauses anyway, restore it from the Supabase dashboard; no data is lost.

## Setting up a new copy

1. Create a Supabase project on the **Free plan** and don't add a card. When a limit is hit the project is restricted, not billed. If you ever upgrade, keep the spend cap on.
2. **Authentication → Sign In / Providers → Email:** enable it and turn off **Allow new users to sign up**.
3. **Authentication → Users → Add user:** your email and password. Put the user id in a new owner migration (see `0005_owner.sql`).
4. **Authentication → URL Configuration:** set the Site URL to `https://<user>.github.io/poker-night/`. Keep `supabase/config.jsonc` (`auth.site_url`, `enable_signup = false`) matching.
5. **Project Settings → Integrations → GitHub:** connect the repo, Supabase directory `supabase`, production branch `master`.
6. From **Connect** or **Project Settings → Data API**, copy the Project URL and the anon/publishable key into:
   - GitHub **repository variables** (Settings → Secrets and variables → Actions → **Variables**): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
   - `.env.local` for development
7. GitHub **Settings → Pages → Source: GitHub Actions**.
8. Push to `master`. Migrations apply, then the site deploys.
