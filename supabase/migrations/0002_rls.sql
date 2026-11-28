-- Row level security: everyone reads, only the owner writes.

-- Needed by the policies below; defined here so 0002 stands on its own.
-- security definer so it can read owners regardless of the caller's RLS.
create function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.owners where user_id = auth.uid())
$$;

revoke execute on function public.is_owner() from public;
grant execute on function public.is_owner() to anon, authenticated;

create function public.is_live_game(p_game_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.games where id = p_game_id and status = 'live')
$$;

revoke execute on function public.is_live_game(uuid) from public;
grant execute on function public.is_live_game(uuid) to anon, authenticated;

alter table public.owners       enable row level security;
alter table public.games        enable row level security;
alter table public.players      enable row level security;
alter table public.events       enable row level security;
alter table public.game_results enable row level security;

-- owners: the owner can see their own row; managed only from the dashboard.
create policy "owner reads owners" on public.owners
  for select to authenticated using (public.is_owner());

-- games
create policy "anyone reads games" on public.games
  for select to anon, authenticated using (true);
create policy "owner starts games" on public.games
  for insert to authenticated
  with check (public.is_owner() and status = 'live');
-- Ended games are frozen; only end_game (security definer) closes a game.
create policy "owner updates live games" on public.games
  for update to authenticated
  using (public.is_owner() and status = 'live')
  with check (public.is_owner() and status = 'live');
create policy "owner deletes games" on public.games
  for delete to authenticated using (public.is_owner());

-- players
create policy "anyone reads players" on public.players
  for select to anon, authenticated using (true);
create policy "owner adds players" on public.players
  for insert to authenticated
  with check (public.is_owner() and public.is_live_game(game_id));
create policy "owner updates players" on public.players
  for update to authenticated
  using (public.is_owner() and public.is_live_game(game_id))
  with check (public.is_owner() and public.is_live_game(game_id));
create policy "owner removes players" on public.players
  for delete to authenticated
  using (public.is_owner() and public.is_live_game(game_id));

-- events
create policy "anyone reads events" on public.events
  for select to anon, authenticated using (true);
create policy "owner adds events" on public.events
  for insert to authenticated
  with check (public.is_owner() and public.is_live_game(game_id));
create policy "owner removes events" on public.events
  for delete to authenticated
  using (public.is_owner() and public.is_live_game(game_id));

-- game_results: read-only; written only by end_game.
create policy "anyone reads results" on public.game_results
  for select to anon, authenticated using (true);
