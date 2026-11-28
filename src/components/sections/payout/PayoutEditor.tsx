import { useState } from 'react';

import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/ToggleGroup';
import { SPLIT_PRESETS } from '@/constants';
import { useLiveGame } from '@/hooks/use-live-game';
import { payouts } from '@/lib/game';
import type { LiveGame, PayoutConfig, PayoutMode, Player } from '@/types';

import { payoutProblemText } from './copy';

interface PayoutEditorProps {
  game: LiveGame;
}

function isPayoutMode(value: string): value is PayoutMode {
  return value === 'wta' || value === 'split';
}

export default function PayoutEditor({ game }: PayoutEditorProps) {
  const { setPayout } = useLiveGame();
  const { payout } = game;
  const isSplit = payout.mode === 'split';
  const result = payouts(game);
  const [pctDraft, setPctDraft] = useState<string | null>(null);

  function update(patch: Partial<PayoutConfig>) {
    setPayout({ ...payout, ...patch });
  }

  function commitPct() {
    if (pctDraft === null) {
      return;
    }
    const value = Math.round(Number(pctDraft));
    setPctDraft(null);
    if (value >= 1 && value <= 99) {
      update({ pct: value });
    }
  }

  return (
    <>
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="Payout type"
        value={payout.mode}
        onValueChange={(value) => {
          if (isPayoutMode(value)) {
            update({ mode: value });
          }
        }}
        className="flex-wrap"
      >
        <ToggleGroupItem value="wta" className="px-3">
          Winner takes all
        </ToggleGroupItem>
        <ToggleGroupItem value="split" className="px-3">
          Split top two
        </ToggleGroupItem>
      </ToggleGroup>

      <div className="flex flex-wrap gap-3">
        <PlayerSelect
          id="payout-first"
          label={isSplit ? 'Winner' : 'Winner (takes the pot)'}
          players={game.players}
          value={payout.firstId}
          onChange={(firstId) =>
            update({
              firstId,
              secondId: payout.secondId === firstId ? null : payout.secondId,
            })
          }
        />
        {isSplit && (
          <PlayerSelect
            id="payout-second"
            label="Second place"
            players={game.players.filter(
              (player) => player.id !== payout.firstId,
            )}
            value={payout.secondId}
            onChange={(secondId) => update({ secondId })}
          />
        )}
      </div>

      {isSplit && (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-muted-foreground">
            Split (winner / second)
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              aria-label="Split presets"
              value={String(payout.pct)}
              onValueChange={(value) => {
                if (value) {
                  update({ pct: Number(value) });
                }
              }}
            >
              {SPLIT_PRESETS.map((pct) => (
                <ToggleGroupItem key={pct} value={String(pct)} className="px-3">
                  {pct} / {100 - pct}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <div className="flex items-center gap-1.5">
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                step={1}
                aria-label="Winner percentage"
                className="w-20"
                value={pctDraft ?? String(payout.pct)}
                onChange={(event) => setPctDraft(event.target.value)}
                onBlur={commitPct}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    commitPct();
                  }
                }}
              />
              <span className="text-sm">% to winner</span>
            </div>
          </div>
        </div>
      )}

      {!result.ok && (
        <p className="text-sm text-chip">
          {payoutProblemText(result.reason, true)}
        </p>
      )}
    </>
  );
}

interface PlayerSelectProps {
  id: string;
  label: string;
  players: Player[];
  value: string | null;
  onChange: (playerId: string) => void;
}

function PlayerSelect({
  id,
  label,
  players,
  value,
  onChange,
}: PlayerSelectProps) {
  const isKnown = players.some((player) => player.id === value);
  return (
    <div className="flex min-w-40 flex-1 flex-col gap-1">
      <Label htmlFor={id} className="text-muted-foreground">
        {label}
      </Label>
      <Select value={isKnown && value ? value : ''} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Choose player" />
        </SelectTrigger>
        <SelectContent>
          {players.map((player) => (
            <SelectItem key={player.id} value={player.id}>
              {player.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
