import type { LanguagePack } from '@/core/types';
import { cn } from './ui/cn';

/** marca «En preparación» para los idiomas publicados que todavía no tienen todos sus niveles */
export function PreparingTag({ lang, className }: { lang: Pick<LanguagePack, 'preparing'>; className?: string }) {
  if (!lang.preparing) return null;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-semibold text-ink-2 hairline',
        className,
      )}
    >
      En preparación
    </span>
  );
}
