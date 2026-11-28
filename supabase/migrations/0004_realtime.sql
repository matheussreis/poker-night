-- Live updates for viewers. Realtime respects the select policies.
alter publication supabase_realtime add table public.games, public.players, public.events;
