import { Button } from '@/components/ui/Button';
import { useLiveGame } from '@/hooks/use-live-game';

export default function StartGameButton() {
  const { startGame } = useLiveGame();
  return <Button onClick={startGame}>Start game</Button>;
}
