import { cn } from '@/lib/utils';

interface SectionProps {
  id: string;
  title: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export default function Section({
  id,
  title,
  hint,
  action,
  className,
  children,
}: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section
      aria-labelledby={headingId}
      className={cn('flex flex-col gap-3', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id={headingId} className="text-lg font-bold tracking-wide">
          {title}
        </h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        {action}
      </div>
      {children}
    </section>
  );
}
