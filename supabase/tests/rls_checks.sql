-- Database / RLS acceptance checks (plan §10).
--
-- Paste into the Supabase SQL editor and run. Everything runs in one
-- transaction that is rolled back at the end, so nothing is left behind.
-- Each check prints a NOTICE "ok: …"; the first failure aborts with "FAIL: …".
-- Needs the owner's row in public.owners (migration 0005).

begin;

do $checks$
declare
  v_owner     uuid := (select user_id from public.owners limit 1);
  v_stranger  uuid := gen_random_uuid();
  v_game      uuid;
  v_ana       uuid := gen_random_uuid();
  v_bruno     uuid := gen_random_uuid();
  v_count     int;
  v_results   jsonb;
  v_table     text;
begin
  if v_owner is null then
    raise exception 'FAIL: no owner in public.owners (run migration 0005 first)';
  end if;

  -- Park any real live game so the checks can start their own.
  update public.games set status = 'ended', ended_at = now() where status = 'live';

  ---------------------------------------------------------------- anon
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;

  perform count(*) from public.games;
  perform count(*) from public.players;
  perform count(*) from public.events;
  perform count(*) from public.game_results;
  perform count(*) from public.leaderboard;
  perform count(*) from public.chip_denomination_defaults;
  perform count(*) from public.game_chip_denominations;
  perform count(*) from public.game_settings_defaults;
  raise notice 'ok: anon can select games, players, events, game_results, leaderboard, chip denominations, default buy-in';

  begin
    update public.chip_denomination_defaults set quantity = 0;
    get diagnostics v_count = row_count;
    if v_count <> 0 then
      raise exception 'FAIL: anon updated % chip defaults', v_count;
    end if;
  exception when insufficient_privilege then null;
  end;
  begin
    update public.game_settings_defaults set buy_in = 1;
    get diagnostics v_count = row_count;
    if v_count <> 0 then
      raise exception 'FAIL: anon updated % default buy-in rows', v_count;
    end if;
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: anon cannot update chip defaults or default buy-in';

  begin
    insert into public.games default values;
    raise exception using errcode = 'PT001', message = 'FAIL: anon inserted a game';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.owners values (gen_random_uuid());
    raise exception using errcode = 'PT001', message = 'FAIL: anon inserted an owner';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.game_results (game_id, player_name, buy_ins, chips_sold,
      chips_bought, into_pot, sold_value, bought_value, payout, net)
    values (gen_random_uuid(), 'x', 1, 0, 0, 15, 0, 0, 0, -15);
    raise exception using errcode = 'PT001', message = 'FAIL: anon inserted a result';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.players (id, game_id, name) values (gen_random_uuid(), gen_random_uuid(), 'x');
    raise exception using errcode = 'PT001', message = 'FAIL: anon inserted a player';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.events (id, game_id, kind, player_id, units)
    values (gen_random_uuid(), gen_random_uuid(), 'rebuy', gen_random_uuid(), 1);
    raise exception using errcode = 'PT001', message = 'FAIL: anon inserted an event';
  exception when insufficient_privilege then null;
  end;
  -- A write either has no privilege (error) or matches no rows under RLS.
  foreach v_table in array array['games', 'players', 'events', 'game_results', 'owners'] loop
    begin
      execute format('delete from public.%I', v_table);
      get diagnostics v_count = row_count;
      if v_count <> 0 then
        raise exception 'FAIL: anon deleted % rows from %', v_count, v_table;
      end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    update public.games set buy_in = 99;
    get diagnostics v_count = row_count;
    if v_count <> 0 then
      raise exception 'FAIL: anon updated % games', v_count;
    end if;
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.end_game(gen_random_uuid(), '[]'::jsonb);
    raise exception using errcode = 'PT001', message = 'FAIL: anon called end_game';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: anon insert/update/delete and end_game all fail';

  reset role;

  ---------------------------------------------------------------- owner
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  set local role authenticated;

  insert into public.games (buy_in) values (15) returning id into v_game;
  raise notice 'ok: owner starts a game';

  if (select count(*) from public.game_chip_denominations where game_id = v_game)
     <> (select count(*) from public.chip_denomination_defaults) then
    raise exception 'FAIL: new game was not seeded with the current chip defaults';
  end if;
  raise notice 'ok: a new game is seeded from the chip defaults';

  update public.game_chip_denominations set quantity = quantity + 1 where game_id = v_game;
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'FAIL: owner could not edit this game''s chip denominations';
  end if;
  raise notice 'ok: owner edits this game''s chip denominations';

  update public.game_settings_defaults set buy_in = 20;
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'FAIL: owner could not edit the default buy-in';
  end if;
  raise notice 'ok: owner edits the default buy-in';

  begin
    insert into public.games (buy_in) values (15);
    raise exception using errcode = 'PT001', message = 'FAIL: a second live game was allowed';
  exception when unique_violation then null;
  end;
  raise notice 'ok: a second live game fails';

  insert into public.players (id, game_id, name) values
    (v_ana, v_game, 'Ana'), (v_bruno, v_game, 'Bruno');
  insert into public.events (id, game_id, kind, player_id, units) values
    (gen_random_uuid(), v_game, 'buyin', v_ana, 1),
    (gen_random_uuid(), v_game, 'buyin', v_bruno, 1),
    (gen_random_uuid(), v_game, 'rebuy', v_bruno, 1);
  raise notice 'ok: owner adds players and events';

  begin
    insert into public.players (id, game_id, name) values (gen_random_uuid(), v_game, ' ana ');
    raise exception using errcode = 'PT001', message = 'FAIL: duplicate name allowed';
  exception when unique_violation then null;
  end;
  begin
    insert into public.events (id, game_id, kind, player_id, units)
    values (gen_random_uuid(), v_game, 'rebuy', v_ana, 0);
    raise exception using errcode = 'PT001', message = 'FAIL: units = 0 allowed';
  exception when check_violation then null;
  end;
  begin
    insert into public.events (id, game_id, kind, player_id, units)
    values (gen_random_uuid(), v_game, 'rebuy', v_ana, 21);
    raise exception using errcode = 'PT001', message = 'FAIL: units = 21 allowed';
  exception when check_violation then null;
  end;
  begin
    insert into public.events (id, game_id, kind, player_id, to_player_id, units)
    values (gen_random_uuid(), v_game, 'sale', v_ana, v_ana, 1);
    raise exception using errcode = 'PT001', message = 'FAIL: sale to self allowed';
  exception when check_violation then null;
  end;
  raise notice 'ok: duplicate name, units 0/21 and sale to self fail';

  update public.games
  set payout_mode = 'wta', first_player_id = v_ana
  where id = v_game;

  -- Pot is 3 × 15 = 45. Ana wins: +30. Bruno paid 30: −30.
  v_results := jsonb_build_array(
    jsonb_build_object('player_name', 'Ana', 'place', 1, 'buy_ins', 1,
      'chips_sold', 0, 'chips_bought', 0, 'into_pot', 15, 'sold_value', 0,
      'bought_value', 0, 'payout', 45, 'net', 30),
    jsonb_build_object('player_name', 'Bruno', 'place', null, 'buy_ins', 2,
      'chips_sold', 0, 'chips_bought', 0, 'into_pot', 30, 'sold_value', 0,
      'bought_value', 0, 'payout', 0, 'net', -20)
  );
  begin
    perform public.end_game(v_game, v_results);
    raise exception using errcode = 'PT001', message = 'FAIL: end_game accepted nets that do not sum to 0';
  exception when raise_exception then null;
  end;
  raise notice 'ok: end_game rejects nets that do not sum to 0';

  v_results := jsonb_set(v_results, '{1,net}', '-30');
  perform public.end_game(v_game, v_results);
  if (select status from public.games where id = v_game) <> 'ended'
     or (select pot from public.games where id = v_game) <> 45
     or (select count(*) from public.game_results where game_id = v_game) <> 2 then
    raise exception 'FAIL: end_game did not close the game';
  end if;
  raise notice 'ok: end_game saves results and closes the game';

  begin
    perform public.end_game(v_game, v_results);
    raise exception using errcode = 'PT001', message = 'FAIL: end_game ran twice';
  exception when raise_exception then null;
  end;
  raise notice 'ok: end_game cannot run twice';

  begin
    insert into public.players (id, game_id, name) values (gen_random_uuid(), v_game, 'Late');
    raise exception using errcode = 'PT001', message = 'FAIL: player added to an ended game';
  exception when insufficient_privilege then null;
  end;
  update public.game_chip_denominations set quantity = quantity + 1 where game_id = v_game;
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: edited % chip denominations on an ended game', v_count;
  end if;
  raise notice 'ok: an ended game is frozen (players and chip denominations too)';

  reset role;

  ---------------------------------------------------- non-owner user
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_stranger, 'role', 'authenticated')::text, true);
  set local role authenticated;

  begin
    insert into public.games default values;
    raise exception using errcode = 'PT001', message = 'FAIL: non-owner inserted a game';
  exception when insufficient_privilege then null;
  end;
  foreach v_table in array array['games', 'players', 'events', 'game_results'] loop
    begin
      execute format('delete from public.%I', v_table);
      get diagnostics v_count = row_count;
      if v_count <> 0 then
        raise exception 'FAIL: non-owner deleted % rows from %', v_count, v_table;
      end if;
    exception when insufficient_privilege then null;
    end;
  end loop;
  update public.games set buy_in = 99;
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: non-owner updated % games', v_count;
  end if;
  begin
    perform public.end_game(gen_random_uuid(), '[]'::jsonb);
    raise exception using errcode = 'PT001', message = 'FAIL: non-owner called end_game';
  exception when insufficient_privilege then null;
  end;
  update public.chip_denomination_defaults set quantity = 0;
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: non-owner updated % chip defaults', v_count;
  end if;
  update public.game_chip_denominations set quantity = 0;
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: non-owner updated % game chip denominations', v_count;
  end if;
  update public.game_settings_defaults set buy_in = 1;
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL: non-owner updated % default buy-in rows', v_count;
  end if;
  raise notice 'ok: an authenticated non-owner cannot write';

  reset role;
  raise notice 'all checks passed';
end
$checks$;

rollback;
