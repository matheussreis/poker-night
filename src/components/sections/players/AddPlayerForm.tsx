import { useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MAX_NAME_LENGTH } from '@/constants';
import { useLiveGame } from '@/hooks/use-live-game';

export default function AddPlayerForm() {
  const { addPlayer } = useLiveGame();
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addPlayer(name)) {
      setName('');
    }
    inputRef.current?.focus();
  }

  return (
    <form className="flex gap-2" autoComplete="off" onSubmit={handleSubmit}>
      <Input
        ref={inputRef}
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Player name (a nickname is fine)"
        aria-label="Player name"
        maxLength={MAX_NAME_LENGTH}
        className="flex-1"
      />
      <Button type="submit">Add</Button>
    </form>
  );
}
