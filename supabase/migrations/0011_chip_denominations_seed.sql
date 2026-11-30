-- Initial default chip set. blue isn't part of the physical set yet, so it
-- starts at zero; the owner can turn it on later from the settings page.
insert into public.chip_denomination_defaults (color, quantity, value) values
  ('black', 6, 500),
  ('green', 8, 100),
  ('red', 8, 50),
  ('white', 10, 25),
  ('blue', 0, 0)
on conflict do nothing;
