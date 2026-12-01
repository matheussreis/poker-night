-- Same reasoning as 0006/0010: this project doesn't expose new tables to
-- the Data API roles by default, so grant explicitly. RLS (0013) still
-- decides which rows each role sees and whether the owner can write.

grant select on public.game_settings_defaults to anon, authenticated;
grant update on public.game_settings_defaults to authenticated;
