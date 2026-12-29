import { Tx, langWord, useImmersionLang, useT } from '@/i18n/Tx';
import { CaretRight } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { cn } from '@/components/ui/cn';
import { nextLesson } from '@/core/lessons';
import { courseProgress } from '@/core/lessons/progress';
import type { LanguageContent, LanguagePack } from '@/core/types';
import { db } from '@/db';

const short = (name: string) => name.split(' · ')[0];

/** cuánto del curso del idioma lleva el estudiante: una barra con un tramo por nivel */
export function CourseProgressCard({ lang, content }: { lang: LanguagePack; content: LanguageContent }) {
  const tr = useT();
  const immersion = useImmersionLang();
  const p = useLiveQuery(async () => {
    const progress = await db.lessonProgress.where('langId').equals(lang.id).toArray();
    const completed = new Set(progress.map((r) => r.lessonId));
    const last = progress.reduce<(typeof progress)[number] | undefined>(
      (a, b) => (!a || b.completedAt > a.completedAt ? b : a),
      undefined,
    );
    const next = nextLesson(content, completed, last?.lessonId);
    return courseProgress(content, completed, next?.lesson.level);
  }, [lang.id, content]);
  if (!p || !p.total) return null;

  const name = (id: string) => short(lang.levels.find((l) => l.id === id)?.name ?? id);
  const pct = Math.round((p.done / p.total) * 100);
  const finished = p.done >= p.total;
  return (
    <section className="card p-5" aria-labelledby="curso-h" data-testid="avance-curso">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="curso-h" className="font-bold tracking-tight">
          <Tx k="Tu avance en {n}" vars={{ n: langWord(lang, immersion) }} />
        </h2>
        <span className="text-[1.5rem] leading-none font-bold tracking-tight tabular-nums">
          {p.done > 0 && pct === 0 ? '<1' : pct} %
        </span>
      </div>
      <p className="mt-1 text-sm text-ink-2">
        {finished
          ? tr('Terminaste todas las lecciones del curso.')
          : p.leftInCurrent === 1
            ? tr('Te falta 1 lección para terminar {l}.', { l: name(p.current) })
            : tr('Vas en {l}: te faltan {n} lecciones para terminarlo.', { l: name(p.current), n: p.leftInCurrent })}
      </p>

      <div
        className="mt-4 flex gap-1"
        role="img"
        aria-label={`${p.done} de ${p.total} lecciones del curso. ${p.levels.map((l) => `${name(l.id)}: ${l.done} de ${l.total}`).join('; ')}.`}
      >
        {p.levels.map((l) => (
          <div key={l.id} className="min-w-0" style={{ flexGrow: l.total, flexBasis: 0 }}>
            <div className="h-3 overflow-hidden rounded-full bg-sunken">
              <div
                className={cn('h-full rounded-full', l.done >= l.total ? 'bg-ok' : 'bg-accent')}
                style={{ width: `${l.total ? (l.done / l.total) * 100 : 0}%` }}
              />
            </div>
            <p
              className={cn(
                'mt-1.5 truncate text-center text-xs tabular-nums',
                l.id === p.current && !finished ? 'font-semibold text-ink' : 'text-ink-3',
              )}
            >
              {name(l.id)}
            </p>
          </div>
        ))}
      </div>

      <Link
        to="/ruta"
        className="mt-3 -mx-2 flex items-center justify-between gap-3 rounded-[0.7rem] px-2 py-1 text-sm text-ink-2 pressable"
      >
        <span className="tabular-nums">
          <Tx k="{a} de {b} lecciones del curso" vars={{ a: p.done, b: p.total }} />
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-accent">
          <Tx k="Ver la ruta" /> <CaretRight size={12} weight="bold" />
        </span>
      </Link>
    </section>
  );
}
