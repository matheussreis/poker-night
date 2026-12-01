// Hand-written to match supabase/migrations, in the shape
// `supabase gen types typescript` produces. Keep it in sync with new migrations.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type GameStatus = 'live' | 'ended';
export type DbPayoutMode = 'wta' | 'split';
export type DbEventKind = 'buyin' | 'rebuy' | 'sale';
export type DbChipColor = 'black' | 'green' | 'red' | 'white' | 'blue';

export interface Database {
  public: {
    Tables: {
      owners: {
        Row: { user_id: string };
        Insert: { user_id: string };
        Update: { user_id?: string };
        Relationships: [];
      };
      games: {
        Row: {
          id: string;
          status: GameStatus;
          buy_in: number;
          payout_mode: DbPayoutMode;
          split_pct: number;
          first_player_id: string | null;
          second_player_id: string | null;
          started_at: string;
          ended_at: string | null;
          pot: number | null;
          created_by: string;
        };
        Insert: {
          id?: string;
          status?: GameStatus;
          buy_in?: number;
          payout_mode?: DbPayoutMode;
          split_pct?: number;
          first_player_id?: string | null;
          second_player_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          pot?: number | null;
          created_by?: string;
        };
        Update: {
          id?: string;
          status?: GameStatus;
          buy_in?: number;
          payout_mode?: DbPayoutMode;
          split_pct?: number;
          first_player_id?: string | null;
          second_player_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          pot?: number | null;
          created_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'games_first_player_fk';
            columns: ['first_player_id', 'id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id', 'game_id'];
          },
          {
            foreignKeyName: 'games_second_player_fk';
            columns: ['second_player_id', 'id'];
            isOneToOne: false;
            referencedRelation: 'players';
            referencedColumns: ['id', 'game_id'];
          },
        ];
      };
      players: {
        Row: {
          id: string;
          game_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id: string;
          game_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          game_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'players_game_id_fkey';
            columns: ['game_id'];
            isOneToOne: false;
            referencedRelation: 'games';
            referencedColumns: ['id'];
          },
        ];
      };
      events: {
        Row: {
          id: string;
          game_id: string;
          kind: DbEventKind;
          player_id: string;
          to_player_id: string | null;
          units: number;
          created_at: string;
        };
        Insert: {
          id: string;
          game_id: string;
          kind: DbEventKind;
          player_id: string;
          to_player_id?: string | null;
          units: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          game_id?: string;
          kind?: DbEventKind;
          player_id?: string;
          to_player_id?: string | null;
          units?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'events_game_id_fkey';
            columns: ['game_id'];
            isOneToOne: false;
            referencedRelation: 'games';
            referencedColumns: ['id'];
          },
        ];
      };
      game_settings_defaults: {
        Row: { id: boolean; buy_in: number };
        Insert: { id?: boolean; buy_in?: number };
        Update: { id?: boolean; buy_in?: number };
        Relationships: [];
      };
      chip_denomination_defaults: {
        Row: {
          id: string;
          color: DbChipColor;
          quantity: number;
          value: number;
        };
        Insert: {
          id?: string;
          color: DbChipColor;
          quantity?: number;
          value?: number;
        };
        Update: {
          id?: string;
          color?: DbChipColor;
          quantity?: number;
          value?: number;
        };
        Relationships: [];
      };
      game_chip_denominations: {
        Row: {
          id: string;
          game_id: string;
          color: DbChipColor;
          quantity: number;
          value: number;
        };
        Insert: {
          id?: string;
          game_id: string;
          color: DbChipColor;
          quantity?: number;
          value?: number;
        };
        Update: {
          id?: string;
          game_id?: string;
          color?: DbChipColor;
          quantity?: number;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'game_chip_denominations_game_id_fkey';
            columns: ['game_id'];
            isOneToOne: false;
            referencedRelation: 'games';
            referencedColumns: ['id'];
          },
        ];
      };
      game_results: {
        Row: {
          game_id: string;
          player_name: string;
          place: number | null;
          buy_ins: number;
          chips_sold: number;
          chips_bought: number;
          into_pot: number;
          sold_value: number;
          bought_value: number;
          payout: number;
          net: number;
        };
        Insert: {
          game_id: string;
          player_name: string;
          place?: number | null;
          buy_ins: number;
          chips_sold: number;
          chips_bought: number;
          into_pot: number;
          sold_value: number;
          bought_value: number;
          payout: number;
          net: number;
        };
        Update: {
          game_id?: string;
          player_name?: string;
          place?: number | null;
          buy_ins?: number;
          chips_sold?: number;
          chips_bought?: number;
          into_pot?: number;
          sold_value?: number;
          bought_value?: number;
          payout?: number;
          net?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'game_results_game_id_fkey';
            columns: ['game_id'];
            isOneToOne: false;
            referencedRelation: 'games';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      leaderboard: {
        Row: {
          key: string | null;
          name: string | null;
          games: number | null;
          wins: number | null;
          seconds: number | null;
          paid_in: number | null;
          net: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      is_owner: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_live_game: {
        Args: { p_game_id: string };
        Returns: boolean;
      };
      end_game: {
        Args: { p_game_id: string; p_results: Json };
        Returns: undefined;
      };
    };
    Enums: Record<PropertyKey, never>;
    CompositeTypes: Record<PropertyKey, never>;
  };
}

type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];
export type Views<T extends keyof PublicSchema['Views']> =
  PublicSchema['Views'][T]['Row'];
