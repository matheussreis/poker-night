-- Poker Night Ledger: tables, indexes and the leaderboard view.

create table public.owners (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.games (
  id               uuid primary key default gen_random_uuid(),
  status           text not null default 'live' check (status in ('live', 'ended')),
  buy_in           numeric(8, 2) not null default 15 check (buy_in between 1 and 1000),
  payout_mode      text not null default 'wta' check (payout_mode in ('wta', 'split')),
  split_pct        int not null default 50 check (split_pct between 1 and 99),
  first_player_id  uuid,
  second_player_id uuid,
  started_at       timestamptz not null default now(),
  ended_at         timestamptz,
  pot              numeric(10, 2),            -- set by end_game
  created_by       uuid not null default auth.uid() references auth.users,
  check ((status = 'ended') = (ended_at is not null)),
  check (second_player_id is null or second_player_id <> first_player_id)
);

-- At most one live game at a time.
create unique index one_live_game on public.games ((true)) where status = 'live';
create index games_ended_at on public.games (ended_at desc) where status = 'ended';

create table public.players (
  id         uuid primary key,                -- client-generated
  game_id    uuid not null references public.games on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  -- Target for the composite foreign keys below, so a row can only point
  -- at players of its own game.
  unique (id, game_id)
);
create unique index players_unique_name on public.players (game_id, lower(btrim(name)));

alter table public.games
  add constraint games_first_player_fk
    foreign key (first_player_id, id) references public.players (id, game_id)
    on delete set null (first_player_id),
  add constraint games_second_player_fk
    foreign key (second_player_id, id) references public.players (id, game_id)
    on delete set null (second_player_id);

create table public.events (
  id           uuid primary key,              -- client-generated (idempotent retries)
  game_id      uuid not null references public.games on delete cascade,
  kind         text not null check (kind in ('buyin', 'rebuy', 'sale')),
  player_id    uuid not null,
  to_player_id uuid,
  units        int not null check (units between 1 and 20),
  created_at   timestamptz not null default now(),
  foreign key (player_id, game_id) references public.players (id, game_id) on delete cascade,
  foreign key (to_player_id, game_id) references public.players (id, game_id) on delete cascade,
  check ((kind = 'sale') = (to_player_id is not null)),
  check (to_player_id is null or to_player_id <> player_id)
);
create index events_game_created on public.events (game_id, created_at);
create index events_to_player on public.events (to_player_id) where to_player_id is not null;

-- Frozen at End game. History reads only this table and games.
create table public.game_results (
  game_id      uuid not null references public.games on delete cascade,
  player_name  text not null,
  place        int check (place in (1, 2)),
  buy_ins      int not null,
  chips_sold   int not null,
  chips_bought int not null,
  into_pot     numeric(10, 2) not null,
  sold_value   numeric(10, 2) not null,
  bought_value numeric(10, 2) not null,
  payout       numeric(10, 2) not null,
  net          numeric(10, 2) not null,
  primary key (game_id, player_name)
);

create view public.leaderboard with (security_invoker = true) as
select lower(btrim(player_name))          as key,
       min(player_name)                   as name,
       count(*)                           as games,
       count(*) filter (where place = 1)  as wins,
       count(*) filter (where place = 2)  as seconds,
       sum(into_pot + bought_value)       as paid_in,
       sum(net)                           as net
from public.game_results
group by 1;
