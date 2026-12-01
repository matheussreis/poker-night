-- Row level security for the default buy-in. Single seeded row, never
-- added to or removed from — only select/update policies are needed.

alter table public.game_settings_defaults enable row level security;

create policy "anyone reads default buy-in" on public.game_settings_defaults
  for select to anon, authenticated using (true);
create policy "owner updates default buy-in" on public.game_settings_defaults
  for update to authenticated
  using (public.is_owner())
  with check (public.is_owner());
