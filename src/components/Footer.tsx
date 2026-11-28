import ThemeSwitcher from '@/components/ThemeSwitcher';

interface FooterProps {
  children?: React.ReactNode;
}

export default function Footer({ children }: FooterProps) {
  return (
    <footer className="mx-auto flex max-w-180 flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] text-sm text-muted-foreground">
      <ThemeSwitcher />
      {children}
    </footer>
  );
}
