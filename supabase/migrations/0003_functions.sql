-- end_game: validates the night, freezes the results, closes the game. Atomic.
-- The client computes the rows (lib/game.ts); this re-checks them so a buggy
-- client can't save a broken night. The pot is recomputed from events.

create function public.end_game(p_game_id uuid, p_results jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_game     public.games%rowtype;
  v_pot      numeric(10, 2);
  v_players  int;
  v_rows     int;
  v_matched  int;
  v_net      numeric;
  v_payout   numeric;
  v_first    text;
  v_second   text;
begin
  if not public.is_owner() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select * into v_game from public.games where id = p_game_id for update;
  if not found then
    raise exception 'game not found' using errcode = 'P0002';
  end if;
  if v_game.status <> 'live' then
    raise exception 'game is not live';
  end if;

  select count(*) into v_players from public.players where game_id = p_game_id;
  if v_players < 2 then
    raise exception 'need at least two players';
  end if;
  if v_game.first_player_id is null then
    raise exception 'pick a winner';
  end if;
  if v_game.payout_mode = 'split'
     and (v_game.second_player_id is null
          or v_game.second_player_id = v_game.first_player_id) then
    raise exception 'pick a different second place';
  end if;
  if p_results is null or jsonb_typeof(p_results) <> 'array' then
    raise exception 'results must be an array';
  end if;

  select round(coalesce(sum(units), 0) * v_game.buy_in, 2) into v_pot
  from public.events
  where game_id = p_game_id and kind in ('buyin', 'rebuy');

  create temporary table pg_temp.end_game_rows on commit drop as
  select btrim(r.player_name) as player_name, r.place, r.buy_ins,
         r.chips_sold, r.chips_bought, r.into_pot, r.sold_value,
         r.bought_value, r.payout, r.net
  from jsonb_to_recordset(p_results) as r(
    player_name text, place int, buy_ins int, chips_sold int,
    chips_bought int, into_pot numeric, sold_value numeric,
    bought_value numeric, payout numeric, net numeric
  );

  select count(*), coalesce(sum(net), 0), coalesce(sum(payout), 0)
  into v_rows, v_net, v_payout
  from pg_temp.end_game_rows;

  select count(*) into v_matched
  from pg_temp.end_game_rows r
  join public.players p
    on p.game_id = p_game_id and lower(btrim(p.name)) = lower(r.player_name);

  if v_rows <> v_players or v_matched <> v_players then
    raise exception 'results must have one row per player';
  end if;
  if exists (
    select 1 from pg_temp.end_game_rows
    where abs(payout + sold_value - into_pot - bought_value - net) > 0.01
  ) then
    raise exception 'a player''s net does not add up';
  end if;
  if abs(v_net) > 0.01 then
    raise exception 'nets must sum to zero';
  end if;
  if abs(v_payout - v_pot) > 0.01 then
    raise exception 'payouts must sum to the pot';
  end if;

  select name into v_first from public.players where id = v_game.first_player_id;
  select name into v_second from public.players where id = v_game.second_player_id;
  if (select count(*) from pg_temp.end_game_rows where place = 1) <> 1
     or not exists (select 1 from pg_temp.end_game_rows
                    where place = 1 and lower(player_name) = lower(btrim(v_first)))
     or (v_game.payout_mode = 'split' and not exists (
           select 1 from pg_temp.end_game_rows
           where place = 2 and lower(player_name) = lower(btrim(v_second))))
     or (v_game.payout_mode = 'wta'
         and exists (select 1 from pg_temp.end_game_rows where place = 2)) then
    raise exception 'places do not match the payout';
  end if;

  insert into public.game_results (
    game_id, player_name, place, buy_ins, chips_sold, chips_bought,
    into_pot, sold_value, bought_value, payout, net
  )
  select p_game_id, player_name, place, buy_ins, chips_sold, chips_bought,
         into_pot, sold_value, bought_value, payout, net
  from pg_temp.end_game_rows;

  update public.games
  set status = 'ended', ended_at = now(), pot = v_pot
  where id = p_game_id;
end $$;

revoke execute on function public.end_game(uuid, jsonb) from public, anon;
grant execute on function public.end_game(uuid, jsonb) to authenticated;
