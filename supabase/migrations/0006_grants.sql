-- This project doesn't expose new tables to the Data API roles by default,
-- so grant explicitly. RLS (0002) still decides which rows each role sees
-- and whether the owner can write. anon gets no write privileges at all.

grant usage on schema public to anon, authenticated;

grant select on public.games, public.players, public.events,
  public.game_results, public.leaderboard
  to anon, authenticated;

grant insert, update, delete on public.games, public.players, public.events
  to authenticated;

grant select on public.owners to authenticated;
