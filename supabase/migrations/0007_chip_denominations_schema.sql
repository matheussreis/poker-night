-- Chip denominations: a global default set, plus a per-game copy seeded from
-- it when a game starts. Admin edits either independently afterwards.

create table public.chip_denomination_defaults (
  id       uuid primary key default gen_random_uuid(),
  color    text not null check (color in ('black', 'green', 'red', 'white', 'blue')),
  quantity int not null default 0 check (quantity >= 0),
  value    numeric(10, 2) not null default 0 check (value >= 0),
  unique (color)
);

create table public.game_chip_denominations (
  id       uuid primary key default gen_random_uuid(),
  game_id  uuid not null references public.games on delete cascade,
  color    text not null check (color in ('black', 'green', 'red', 'white', 'blue')),
  quantity int not null default 0 check (quantity >= 0),
  value    numeric(10, 2) not null default 0 check (value >= 0),
  unique (game_id, color)
);

-- Race-free seeding: copies the current defaults into every new game's row
-- set, atomically with the insert.
create function public.seed_game_chip_denominations() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.game_chip_denominations (game_id, color, quantity, value)
  select new.id, color, quantity, value from public.chip_denomination_defaults;
  return new;
end $$;

create trigger seed_chip_denominations
  after insert on public.games
  for each row execute function public.seed_game_chip_denominations();
