/** A failed Supabase call. `code` is the Postgres/PostgREST error code. */
export class ApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export type GameErrorCode =
  | 'no-live-game'
  | 'name-taken'
  | 'name-empty'
  | 'too-few-players'
  | 'no-winner'
  | 'no-second';

export class GameError extends Error {
  readonly code: GameErrorCode;

  constructor(code: GameErrorCode) {
    super(code);
    this.name = 'GameError';
    this.code = code;
  }
}

const GAME_MESSAGES: Record<GameErrorCode, string> = {
  'no-live-game': 'No game is running. Start a game first.',
  'name-taken': 'That name is already at the table. Pick another.',
  'name-empty': 'Type a name first.',
  'too-few-players': 'Add at least two players before ending the game.',
  'no-winner': 'Pick a winner before ending the game.',
  'no-second': 'Pick a different player for second place.',
};

// Messages raised by end_game (supabase/migrations/0003_functions.sql).
const END_GAME_MESSAGES: Record<string, string> = {
  'game is not live': 'This game has already ended. Reload to see it.',
  'need at least two players': GAME_MESSAGES['too-few-players'],
  'pick a winner': GAME_MESSAGES['no-winner'],
  'pick a different second place': GAME_MESSAGES['no-second'],
};

function isNetworkFailure(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }
  return (
    error instanceof ApiError &&
    /fetch|network|load failed/i.test(error.message)
  );
}

export function toUserMessage(error: unknown): string {
  if (error instanceof GameError) {
    return GAME_MESSAGES[error.code];
  }
  if (isNetworkFailure(error)) {
    return 'Could not reach the server. Check your connection, then retry.';
  }
  if (error instanceof ApiError) {
    const endGameMessage = END_GAME_MESSAGES[error.message];
    if (endGameMessage) {
      return endGameMessage;
    }
    if (/token has expired or is invalid/i.test(error.message)) {
      return 'That code is wrong or expired. Request a new one.';
    }
    if (/security purposes.*after \d+ seconds/i.test(error.message)) {
      return 'Wait a moment before requesting another code.';
    }
    if (error.message.includes('one_live_game')) {
      return 'A game is already running. Reload to see it.';
    }
    if (error.code === '23505') {
      return GAME_MESSAGES['name-taken'];
    }
    if (error.code === '42501' || error.code === 'PGRST301') {
      return 'Only the owner can change the game. Log in again to keep editing.';
    }
    if (error.code === '23514') {
      return 'The server rejected that value. Check the amount and try again.';
    }
    if (error.code === 'P0001') {
      return `The server refused to end the game: ${error.message}.`;
    }
  }
  return 'The server did not accept the change. Reload the page and try again.';
}
