# Poker Night Ledger — React + Supabase plan

Rebuild the current single-file tracker (`docs/index.html`, the behaviour reference for the game screen and the money math) as a React + TypeScript app.
- Hosting: GitHub Pages.
- Data: Supabase.
- Access: **one editor (the owner)**. Everyone else gets a **read-only** view of the live game and the history.

Follow the `react-typescript-standards` skill for structure and style. This plan only adds what is specific to this app.

---

## 0. Already set up (by the owner, before handoff)

- **GitHub repo** `matheussreis/poker-night`, default branch **`master`** (the branch is deliberately named `master`; don't rename it). Pages → Source: **GitHub Actions**. Site URL: `https://matheussreis.github.io/poker-night/`.
- **Vite scaffold** already committed (React + TS template, minimal cleanup). It uses **oxlint**: keep it instead of adding ESLint (`npm run lint`). Use the versions already installed and adapt the Tailwind/shadcn setup steps to them; don't downgrade.
- **`docs/index.html`**: the old single-file app, used only as a behaviour reference. It isn't part of the build.
- **Supabase project** on the Free plan, with no card.
- **Supabase GitHub integration** connected to this repo: Supabase directory `supabase`, production branch `master`. **Migrations in `supabase/migrations/` are applied automatically on push to `master`.** Don't run `supabase db push`, and don't ask for database credentials.
- **Auth:** sign-ups disabled, owner user created, Site URL = the GitHub Pages URL.
- **GitHub repository variables** (not environment variables, so the build job can read them): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- **`.env.local`** in the project root with the same two values. Vite's `.gitignore` already ignores it (`*.local`).
- **Owner user id:** given to you in the handoff message. You need it for the `owners` seed migration (§5).

**Never** use, request or commit the `service_role` / secret key, the database password or a Supabase access token. The app doesn't need them. Any variable prefixed `VITE_` ends up in the public bundle, so only the URL and anon key may have that prefix.


---

## 1. Who can do what

| | Anyone with the link | Owner (logged in) |
|---|---|---|
| See the live game (pot, players, activity, payout, results), updating in real time | ✅ | ✅ |
| See history and the all-time leaderboard | ✅ | ✅ |
| Start / reset / end a game, add players, rebuy, sell, undo, set payout, change buy-in | ❌ | ✅ |

- There is no sign-up, anywhere. The owner account is created once in the Supabase dashboard.
- The UI hides edit controls when not logged in. **The database enforces this too** (RLS, §6), so a modified client can't write either.
- Login is a small "Owner login" link in the footer (email + password) that opens a dialog. Viewers never need it.

---

## 2. Features

**Live game** (default view)
- If a game is `live`, show it. Otherwise show "No game running", the last night's result, and, for the owner, a **Start game** button.
- **Buy-in** (owner, in Settings): default €15, quick picks €15 / €25. Every amount is `units × buyIn`, so changing it recalculates the whole game.
- **Players:** adding a player records one buy-in. Names are unique within a game (case-insensitive).
- **Rebuy:** `+1` buy-in to the pot.
- **Sell chips:** the seller sells N buy-ins' worth (1–20) to another player at buy-in value. The buyer pays the seller directly, so **the pot does not change**. The seller keeps playing.
- **Activity log:** newest first, with time. The owner can undo anything except the initial buy-in.
- **Remove player:** only while their only event is the initial buy-in. Needs a two-tap confirm.
- **Payout:** "Winner takes all" or "Split top two" (presets 50/50, 60/40 and 70/30, or a custom winner % from 1 to 99), with 1st and 2nd picked from the players.
- **Results:** per player: buy-ins, into pot, chips sold, chips bought, payout, net, plus "Settle up" (the fewest transfers).
- **Reset game** (owner, two-tap confirm): deletes the live game's players and events and keeps the buy-in.
- **End game** (owner, two-tap confirm): validates, then calls `end_game` (§5), which freezes the results into history. Afterwards the screen shows "No game running".

**History** (header button, URL `#history`)
- All-time table: player, games, wins, 2nd places, total paid in, total net, sorted by net.
- Nights list: date, player count, buy-in, payout summary and pot. Expands to that night's results.
- Loading, empty and error states.

**Removed on purpose:** Markdown/JSON export, the GitHub token, and the example game. The empty state replaces the example.

### Money rules (must match `docs/index.html`)

```
pot            = (Σ buyins + rebuys units) × buyIn
intoPot(p)     = buysUnits(p) × buyIn
soldValue(p)   = soldUnits(p) × buyIn
boughtValue(p) = boughtUnits(p) × buyIn
payout         = wta:   first → pot
                 split: first → round2(pot × pct/100), second → pot − that
net(p)         = payout(p) + soldValue(p) − intoPot(p) − boughtValue(p)
invariant      Σ net = 0
```
Round money to cents. Settle-up is a greedy match of the largest debtor with the largest creditor.

---

## 3. Stack and decisions

| Concern | Choice | Why |
|---|---|---|
| Build | Vite + React + TS (`strict`) | Static SPA on GitHub Pages |
| Styling | Tailwind + shadcn/ui (Button, Card, Input, Select, Table, ToggleGroup, Collapsible, Dialog, Sonner) | Per the standards skill |
| Backend | Supabase (Postgres + Auth + Realtime), `@supabase/supabase-js` v2 | Live view for friends, history queries |
| Data access | Postgres tables + RLS. Totals are computed **client-side** from the event log while live, and frozen into `game_results` at End game | Undo is a delete; history is cheap to query |
| Live updates | Supabase Realtime `postgres_changes` on `games`, `players` and `events`, filtered by `game_id` | Viewers see changes within about a second |
| Writes | Optimistic: apply locally, insert with a client-generated `uuid`, roll back and show a toast on error | Feels instant at the table; the uuid makes retries idempotent |
| Validation | zod for rows coming back from Supabase | Fail loudly on schema drift |
| Tests | Vitest for `lib/`; SQL checks for RLS (§10) | The money math and the permissions must be right |
| Icons / fonts | lucide-react; Archivo (display, condensed) + Inter, tabular numbers | Keeps the current look |

**Cost safety:** the Supabase **Free plan with no card attached**. When a limit is hit, the project is restricted, not billed. If you ever upgrade, keep the spend cap on.

---

## 4. Folder structure

```
poker-night/
  .github/workflows/
    deploy.yml                    # build + deploy to Pages
    keep-alive.yml                # pings Supabase so the free project doesn't pause
  supabase/
    migrations/
      0001_schema.sql
      0002_rls.sql
      0003_functions.sql
      0004_realtime.sql
      0005_owner.sql              # inserts the owner's user id into owners
    config.toml                   # from `supabase init`; needed by the GitHub integration
  docs/
    PLAN.md                       # this plan
    index.html                    # old single-file app; behaviour reference only, not built
  .env.example                    # VITE_SUPABASE_URL=, VITE_SUPABASE_ANON_KEY= (no values)
  .env.local                      # real values; git-ignored
  src/
    main.tsx                      # StrictMode → ThemeProvider → AuthProvider → LiveGameProvider
    App.tsx                       # header + view switch; lazy-load HistoryView
    vite-env.d.ts                 # typed VITE_ env vars
    components/
      ui/
      Header.tsx                  # pot band, History toggle, Settings (owner only)
      OwnerLoginDialog.tsx
      ConfirmButton.tsx
      sections/
        game/
          NoGameState.tsx
          StartGameButton.tsx
        settings/BuyInField.tsx
        players/{PlayersSection,AddPlayerForm,PlayerRow,SellChipsForm}.tsx
        activity/ActivityLog.tsx
        payout/PayoutPanel.tsx
        results/{ResultsTable,SettleUp,GameActions}.tsx
        history/{HistoryView,Leaderboard,NightsList}.tsx
    context/
      auth/{context.ts,types.ts,provider.tsx}            # session, isOwner, signIn, signOut
      live-game/{context.ts,types.ts,provider.tsx}       # loads the live game, subscribes, exposes actions
    hooks/
      use-auth.ts
      use-live-game.ts
      use-history.ts
      use-hash-view.ts
    lib/
      utils.ts                    # cn
      supabase.ts                 # createClient (singleton)
      api.ts                      # all Supabase calls (typed); no Supabase in components
      money.ts                    # round2, formatEuro
      game.ts                     # pure selectors + reducer (see §7)
      settle.ts
      results.ts                  # buildResults(state) → rows for end_game
      schemas.ts                  # zod for DB rows
    types/
      database.ts                 # Supabase `Database` type, hand-written to match the migrations (see §5)
      game.ts  index.ts
    constants/index.ts            # DEFAULT_BUY_IN, BUY_IN_PRESETS, SPLIT_PRESETS, MAX_UNITS=20
```

---

## 5. Database (`supabase/migrations`)

### Schema

```sql
create table owners (
  user_id uuid primary key references auth.users on delete cascade
);

create table games (
  id               uuid primary key default gen_random_uuid(),
  status           text not null default 'live' check (status in ('live','ended')),
  buy_in           numeric(8,2) not null default 15 check (buy_in between 1 and 1000),
  payout_mode      text not null default 'wta' check (payout_mode in ('wta','split')),
  split_pct        int  not null default 50 check (split_pct between 1 and 99),
  first_player_id  uuid,
  second_player_id uuid,
  started_at       timestamptz not null default now(),
  ended_at         timestamptz,
  pot              numeric(10,2),             -- set at end
  created_by       uuid not null default auth.uid() references auth.users
);
create unique index one_live_game on games ((true)) where status = 'live';

create table players (
  id         uuid primary key,                 -- client-generated
  game_id    uuid not null references games on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);
create unique index players_unique_name on players (game_id, lower(btrim(name)));

alter table games
  add foreign key (first_player_id)  references players on delete set null,
  add foreign key (second_player_id) references players on delete set null;

create table events (
  id           uuid primary key,               -- client-generated (idempotent retries)
  game_id      uuid not null references games on delete cascade,
  kind         text not null check (kind in ('buyin','rebuy','sale')),
  player_id    uuid not null references players on delete cascade,
  to_player_id uuid references players on delete cascade,
  units        int  not null check (units between 1 and 20),
  created_at   timestamptz not null default now(),
  check ((kind = 'sale') = (to_player_id is not null)),
  check (to_player_id is null or to_player_id <> player_id)
);
create index on events (game_id, created_at);

create table game_results (                    -- frozen at End game; history reads only this + games
  game_id      uuid not null references games on delete cascade,
  player_name  text not null,
  place        int check (place in (1,2)),
  buy_ins      int not null,
  chips_sold   int not null,
  chips_bought int not null,
  into_pot     numeric(10,2) not null,
  sold_value   numeric(10,2) not null,
  bought_value numeric(10,2) not null,
  payout       numeric(10,2) not null,
  net          numeric(10,2) not null,
  primary key (game_id, player_name)
);

create view leaderboard with (security_invoker = true) as
select lower(btrim(player_name))          as key,
       min(player_name)                   as name,
       count(*)                           as games,
       count(*) filter (where place = 1)  as wins,
       count(*) filter (where place = 2)  as seconds,
       sum(into_pot + bought_value)       as paid_in,
       sum(net)                           as net
from game_results group by 1;
```

### Functions (`0003_functions.sql`)

```sql
create function is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from owners where user_id = auth.uid())
$$;

-- Atomic end: validates, writes results, closes the game.
create function end_game(p_game_id uuid, p_results jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'not allowed'; end if;
  -- lock the game row; must be live; ≥ 2 players; first set; second set and ≠ first when split
  -- check Σ net = 0 (± 0.01) and Σ payout = pot in p_results
  -- insert into game_results from jsonb_to_recordset(p_results)
  -- update games set status='ended', ended_at=now(), pot=<computed from events × buy_in>
end $$;
```

The client computes the results (one source of truth: `lib/game.ts`). The function re-checks the sums so a buggy client can't save a broken night. The pot is recomputed server-side from `events`.

Reset game = `delete from players where game_id = …`. Events cascade, and the game row stays `live`.

### RLS (`0002_rls.sql`)

Enable RLS on **every** table. Policies:

| Table | select | insert / update / delete |
|---|---|---|
| `owners` | `is_owner()` | none (managed in the dashboard / SQL editor) |
| `games`, `players`, `events` | `true` (anon + authenticated) | `is_owner()` |
| `game_results` | `true` | none directly; only via `end_game` |

Revoke `execute` on `end_game` from `anon`. Grant it to `authenticated`; the function still checks `is_owner()`.

### Realtime (`0004_realtime.sql`)

```sql
alter publication supabase_realtime add table games, players, events;
```
Realtime respects the select policies, so anonymous viewers receive changes.

### Owner seed (`0005_owner.sql`)

```sql
insert into owners (user_id) values ('<owner user id from handoff>')
on conflict do nothing;
```
A user id isn't a secret, so it's fine in the repo. The migration fails if the user doesn't exist. That's intended, since it catches a wrong id.

### How migrations reach the database
- The Supabase GitHub integration applies new files in `supabase/migrations/` when they land on `master`. Name files with increasing prefixes and never edit a migration that has already been pushed. Add a new one instead.
- Run `supabase init` once (it doesn't need login) to create `supabase/config.toml`.
- After pushing, the integration's result shows as a check on the commit in GitHub, and under Supabase → Integrations. If it fails, fix it with a new migration.
- Types: without CLI access to the project, write `src/types/database.ts` by hand in the shape `supabase gen types typescript` produces (`Database['public']['Tables'][…]['Row' | 'Insert' | 'Update']`, plus `Views` and `Functions`). Keep it in sync with the migrations. If the owner later logs in to the CLI, regenerate it with `supabase gen types typescript --project-id <ref>`.

### One-time project setup (already done; document it in the README for re-creating the project)
1. Create a Supabase project on the **Free plan** and don't add a card.
2. **Authentication → Sign In / Providers → Email:** enable it and **disable "Allow new users to sign up"**.
3. **Authentication → Users → Add user:** your email and password. Copy the user id into `0005_owner.sql`.
4. **Authentication → URL Configuration:** set the Site URL to `https://<user>.github.io/poker-night/`.
5. **Project Settings → Integrations → GitHub:** connect the repo, directory `supabase`, production branch `master`.
6. From **Connect** / **Project Settings → Data API**, copy the Project URL (`https://<ref>.supabase.co`) and the anon / publishable key into GitHub **repository variables** (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and into `.env.local`. They're public by design. The `service_role` key goes nowhere.

---

## 6. Security model (summary)

- The anon key ships in the app. Safety comes from RLS: anonymous users can only **read**.
- There's no sign-up path, so no one can create an account. Even another authenticated user (if one ever existed) can't write, because writes require a row in `owners`.
- Database `check` constraints reject absurd values even from the owner's client.
- Treat everything read from the DB as text (React escapes it). Never use `dangerouslySetInnerHTML`.
- Worst case from an attacker: heavy read traffic. On the free plan that restricts or pauses the project, and costs nothing.
- Everything is publicly readable, so suggest nicknames.

---

## 7. Client logic

```ts
// types/game.ts (shape of the live game in memory, mapped from DB rows)
interface Player { id: string; name: string }
type GameEvent =
  | { id: string; createdAt: number; kind: 'buyin' | 'rebuy'; playerId: string; units: number }
  | { id: string; createdAt: number; kind: 'sale'; playerId: string; toId: string; units: number };
interface PayoutConfig { mode: 'wta' | 'split'; firstId: string | null; secondId: string | null; pct: number }
interface LiveGame { id: string; buyIn: number; startedAt: number; players: Player[]; events: GameEvent[]; payout: PayoutConfig }
```

`lib/game.ts` (pure, unit-tested):
- `applyChange(game, change)`: the reducer used for both optimistic local actions and incoming Realtime rows. It dedupes by id, so an echo of your own insert is a no-op.
- `playerStats`, `totalBuyIns`, `pot`, `payouts` (returns `{ ok, amounts } | { ok: false, reason }`), `resultRows`, `canRemovePlayer`, `validateForEnd`.

`LiveGameProvider`:
- On mount, fetch the live game with its players and events in one go (`games` + embedded `players`, `events`) and subscribe to the three tables filtered by `game_id`. When the tab becomes visible again, refetch everything to cover Realtime gaps.
- Owner actions (`startGame`, `addPlayer`, `rebuy`, `sell`, `undo`, `removePlayer`, `setBuyIn`, `setPayout`, `reset`, `endGame`):
  - Each one applies optimistically and calls `lib/api.ts`.
  - On error it rolls back and shows a toast that says what failed.
  - `addPlayer` inserts the player and the initial `buyin` event. If the event insert fails, delete the player.
- `endGame`: `validateForEnd`, then `end_game` RPC with `buildResults(game)`. On success, invalidate the history cache.

Unstable connection at the table: optimistic UI plus idempotent uuids means a failed write can be retried safely. Show a small "Not saved — Retry" banner listing pending writes. Don't build an offline queue in v1.

---

## 8. Deployment

**Database:** handled by the Supabase GitHub integration on push to `master` (§5). No workflow is needed.

**`deploy.yml`** (the site)
- Trigger: push to `master` with `paths-ignore: ['supabase/**', 'docs/**', '**/*.md']`, plus `workflow_dispatch`.
- Two jobs:
  - **`build`:** checkout → setup-node (LTS, npm cache) → `npm ci` → `npm run types:check` → `npm run lint` → `npm run test -- --run` → `npm run build` → `actions/upload-pages-artifact` (`dist`). The build step gets `env: { VITE_SUPABASE_URL: ${{ vars.VITE_SUPABASE_URL }}, VITE_SUPABASE_ANON_KEY: ${{ vars.VITE_SUPABASE_ANON_KEY }} }`. These are **repository** variables, which is why `build` needs no `environment:`. Fail the build if either one is empty.
  - **`deploy`:** `needs: build`, `environment: github-pages`, `actions/deploy-pages`.
- Permissions: `pages: write`, `id-token: write`. In the repo, set Pages → Source to **GitHub Actions**.
- `vite.config.ts`: `base: '/poker-night/'`.

**`keep-alive.yml`** (free projects pause after about a week without activity)
- `schedule: cron '0 9 */3 * *'` and `workflow_dispatch`.
- `curl -fsS "${{ vars.VITE_SUPABASE_URL }}/rest/v1/games?select=id&limit=1" -H "apikey: ${{ vars.VITE_SUPABASE_ANON_KEY }}"`.
- If the project is paused anyway, restore it from the Supabase dashboard. No data is lost.

---

## 9. Build order

1. **Set up the existing scaffold:** add Tailwind + shadcn + Prettier + Vitest (keep oxlint), the `@` alias and theme tokens (light and dark).
2. **Domain:** `lib/money.ts`, `lib/game.ts`, `lib/settle.ts`, `lib/results.ts` with tests.
3. **Database:** `supabase init`, migrations 0001–0005, hand-written `types/database.ts`. Push to `master` and confirm the integration applied them (the commit check is green) before building on them.
4. **Read-only app:** `lib/supabase.ts`, `lib/api.ts`, `LiveGameProvider` (fetch + Realtime), game screen with no edit controls, History.
5. **Owner mode:** `AuthProvider`, login dialog, every edit action with optimistic updates, Start, Reset and End game.
6. **Deploy:** both workflows, README with the setup steps from §5.

---

## 10. Acceptance checks

Unit tests (`lib/`):
- Example night (5 players, Bruno and Eva rebuy once, Carla sells 1 to Diogo, buy-in €15, Diogo 1st, Ana 2nd, 60/40):
  - Pot €105.
  - Nets: Ana +27, Bruno −30, Carla 0, Diogo +33, Eva −30.
  - Σ net = 0.
- A sale changes neither the pot nor the totals of other players.
- Changing the buy-in from 15 to 25 scales every amount.
- A 70/30 split of €105 gives €73.50 / €31.50.
- `applyChange` is idempotent: the same event twice counts once. Deleting an event restores the prior totals.
- `canRemovePlayer` is false once the player has a rebuy or appears in any sale.
- `validateForEnd` blocks fewer than 2 players, a missing winner, and second == first.
- Settle-up transfers sum to the total of negative nets.

Database / RLS (run in the SQL editor or with pgTAP):
- Anon `select` works on games, players, events, game_results and leaderboard.
- Anon `insert`/`update`/`delete` fails on every table. Anon `rpc('end_game')` fails.
- An authenticated user who isn't in `owners` can't write.
- The owner can write. A second `live` game fails (unique index). `units = 0` or `21` fails. A sale to self fails.
- `end_game` rejects results whose nets don't sum to 0, and it can't run twice on the same game.

Manual:
- Viewer phone and owner phone side by side: a rebuy on the owner's phone shows up on the viewer's within a couple of seconds.
- The viewer never sees edit controls. A logged-out reload stays read-only.
- End game moves the night into History and the leaderboard updates.
- Turning airplane mode on mid-action shows the "Not saved — Retry" banner, and Retry succeeds without duplicates.
- The layout works at 380px width and in both themes.
