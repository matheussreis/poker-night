-- Live updates for viewers watching a live game's chip set. Defaults are
-- edited by the owner alone on the settings page, so they don't need
-- realtime fan-out.
alter publication supabase_realtime add table public.game_chip_denominations;
