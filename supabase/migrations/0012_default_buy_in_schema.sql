-- Default buy-in: a single global value every new game starts with. The
-- owner can change it any time; it doesn't affect games already running.

create table public.game_settings_defaults (
  id     boolean primary key default true check (id), -- forces a single row
  buy_in numeric(8, 2) not null default 15 check (buy_in between 1 and 1000)
);

insert into public.game_settings_defaults (buy_in) values (15)
on conflict do nothing;
