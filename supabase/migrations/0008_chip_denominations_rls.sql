-- Row level security for chip denominations. Palette is fixed (seeded once,
-- never added to or removed from), so only select/update policies are needed:
-- per-game rows only ever come from the seed_game_chip_denominations trigger
-- (security definer, bypasses RLS).

alter table public.chip_denomination_defaults enable row level security;
alter table public.game_chip_denominations    enable row level security;

create policy "anyone reads chip defaults" on public.chip_denomination_defaults
  for select to anon, authenticated using (true);
create policy "owner updates chip defaults" on public.chip_denomination_defaults
  for update to authenticated
  using (public.is_owner())
  with check (public.is_owner());

create policy "anyone reads game chip denominations" on public.game_chip_denominations
  for select to anon, authenticated using (true);
create policy "owner updates game chip denominations" on public.game_chip_denominations
  for update to authenticated
  using (public.is_owner() and public.is_live_game(game_id))
  with check (public.is_owner() and public.is_live_game(game_id));
