-- Same reasoning as 0006: this project doesn't expose new tables to the Data
-- API roles by default, so grant explicitly. RLS (0008) still decides which
-- rows each role sees and whether the owner can write.

grant select on public.chip_denomination_defaults, public.game_chip_denominations
  to anon, authenticated;

grant update on public.chip_denomination_defaults, public.game_chip_denominations
  to authenticated;
