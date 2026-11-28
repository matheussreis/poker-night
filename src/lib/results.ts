import type { GameResultInput, LiveGame } from '@/types';

import { resultRows } from './game';

/** The rows `end_game` freezes into `game_results`. */
export function buildResults(game: LiveGame): GameResultInput[] {
  return resultRows(game).map((row) => ({
    player_name: row.player.name.trim(),
    place: row.place,
    buy_ins: row.buyIns,
    chips_sold: row.chipsSold,
    chips_bought: row.chipsBought,
    into_pot: row.intoPot,
    sold_value: row.soldValue,
    bought_value: row.boughtValue,
    payout: row.payout,
    net: row.net,
  }));
}
