import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';

const ARMED_MS = 3_500;

interface ConfirmButtonProps extends Omit<
  React.ComponentProps<typeof Button>,
  'onClick'
> {
  confirmLabel: string;
  onConfirm: () => void;
}

/** Two-tap confirm: the first tap arms it, a second tap within 3.5s runs it. */
export default function ConfirmButton({
  confirmLabel,
  onConfirm,
  children,
  variant = 'outline',
  disabled,
  ...props
}: ConfirmButtonProps) {
  const [isArmed, setIsArmed] = useState(false);

  useEffect(() => {
    if (!isArmed) {
      return;
    }
    const timer = window.setTimeout(() => setIsArmed(false), ARMED_MS);
    return () => window.clearTimeout(timer);
  }, [isArmed]);

  function handleClick() {
    if (!isArmed) {
      setIsArmed(true);
      return;
    }
    setIsArmed(false);
    onConfirm();
  }

  return (
    <Button
      {...props}
      variant={isArmed ? 'destructive' : variant}
      disabled={disabled}
      aria-live="polite"
      onClick={handleClick}
    >
      {isArmed ? confirmLabel : children}
    </Button>
  );
}
