import { ChatsCircle, ClipboardText, LockSimple, Sparkle } from '@phosphor-icons/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import type { LanguageContent, LanguagePack } from '@/core/types';
import type { Profile } from '@/db';
import { UnlockSheet } from '@/features/trial/UnlockSheet';
import { buildTutorContext } from './tutorContext';
import { tutorPrompt } from './tutorPrompt';

const STEPS = [
  'Crea un Proyecto en Claude y pega el prompt del tutor en sus instrucciones. Se hace una sola vez.',
  'Antes de cada sesión, copia tu contexto de hoy y pégalo como primer mensaje.',
  'Al final, abre en Guías los puntos que te costaron y toca «Me cuesta».',
];

async function copy(text: string, ok: string, description: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(ok, { description });
  } catch {
    toast.error('No se pudo copiar. Inténtalo de nuevo.');
  }
}

/** tutor con IA: prompt por idioma y contexto de estudio. Solo con la versión completa. */
export function TutorCard({
  lang,
  content,
  profile,
  locked,
}: {
  lang: LanguagePack;
  content: LanguageContent | undefined;
  profile: Profile;
  locked: boolean;
}) {
  const [unlock, setUnlock] = useState(false);
  return (
    <section aria-labelledby="tutor-title" className="card px-4 py-4" data-testid="tutor-card">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            locked ? 'bg-sunken text-ink-3' : 'bg-accent-soft text-accent',
          )}
        >
          <ChatsCircle size={22} weight="fill" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 id="tutor-title" className="font-bold">
              Tu tutor con IA
            </h2>
            {locked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-ink-2">
                <LockSimple size={12} weight="fill" />
                Versión completa
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                <Sparkle size={12} weight="fill" />
                {lang.name}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-ink-2">
            Practica conversación con Claude sabiendo tu nivel, tus palabras y tus errores. La app no corrige textos libres: el
            tutor sí.
          </p>
        </div>
      </div>

      <ol className={cn('mt-3 grid gap-1.5 text-sm text-ink-2', locked && 'opacity-60')}>
        {STEPS.map((s, i) => (
          <li key={s} className="flex gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-bold tabular-nums">
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>

      {locked ? (
        <div className="mt-4">
          <Button className="w-full" onClick={() => setUnlock(true)}>
            <LockSimple size={16} weight="fill" />
            Tengo un código
          </Button>
          <p className="mt-2 text-center text-xs text-ink-3">El tutor está incluido en la versión completa.</p>
          <UnlockSheet open={unlock} onClose={() => setUnlock(false)} />
        </div>
      ) : (
        <div className="mt-4 grid gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              void copy(tutorPrompt(lang), 'Prompt copiado', 'Pégalo en las instrucciones de tu Proyecto en Claude.')
            }
          >
            <ClipboardText size={16} weight="bold" />
            Copiar prompt del tutor
          </Button>
          <Button
            disabled={!content}
            onClick={() => {
              if (!content) return;
              void buildTutorContext(lang, content, profile).then((text) =>
                copy(text, 'Contexto copiado', 'Pégalo al empezar la sesión con tu tutor.'),
              );
            }}
          >
            <ChatsCircle size={16} weight="fill" />
            Copiar contexto de hoy
          </Button>
        </div>
      )}
    </section>
  );
}
