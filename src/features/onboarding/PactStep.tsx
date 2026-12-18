import { useRef, useState } from 'react';
import { SealStamp, hankoAsset, type SealStampHandle, type StampPhase } from '@/components/hanko/SealStamp';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { RANKS } from '@/core/gamification/ranks';

export { STAMP_IMPACT_MS, STAMP_LIFT_MS, STAMP_TOTAL_MS } from '@/components/hanko/SealStamp';

const CLAUSES: { title: string; text: string }[] = [
  {
    title: 'Tú pones el esfuerzo',
    text: 'Hanko guía; el idioma lo aprendes tú. Toma notas en cada lección.',
  },
  { title: 'Ganas sellos y subes de rango', text: 'Un sello nuevo por cada nivel que apruebas.' },
  {
    title: 'La meta es el examen',
    text: 'Los niveles de los exámenes oficiales, con pruebas y simulacros.',
  },
];

/**
 * Último paso de la bienvenida: el pacto. La persona lo sella tocando la pantalla:
 * la mascota (que es un sello, con la base entintada) esconde los pies, salta a la zona, estampa la marca
 * roja de Hanko, vuelve a su sitio, le salen los pies y celebra. Solo entonces aparece el botón para entrar.
 */
export function PactStep({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<StampPhase>('idle');
  const stamp = useRef<SealStampHandle>(null);
  const seal = () => stamp.current?.seal();

  const done = phase === 'done';

  return (
    // tocar cualquier parte del pacto lo sella; el botón de la zona es el control accesible
    <div className="flex flex-1 flex-col" onClick={seal}>
      <h1 className="font-hk-serif text-[1.75rem] leading-tight font-bold tracking-tight">Antes de empezar</h1>

      <div className={cn('pact-card card relative mt-3 p-4', phase === 'stamping' && 'pact-shake')}>
        <ol className="grid gap-3">
          {CLAUSES.map((c, i) => (
            <li key={c.title} className="flex gap-3">
              <span
                aria-hidden
                className="font-hk-serif mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--hk-seal,#d63f2c)] text-sm font-bold text-white"
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="leading-snug font-bold">{c.title}</p>
                <p className="text-sm leading-snug text-ink-2">{c.text}</p>
                {i === 1 && (
                  <ul className="mt-2 flex gap-1 min-[400px]:gap-1.5" aria-label="Rangos: de Madera a Jade">
                    {RANKS.map((r) => (
                      <li
                        key={r.es}
                        title={r.es}
                        lang="zh"
                        className="flex size-7 items-center justify-center rounded-[0.55rem] border-2 font-[family-name:var(--font-han)] text-[0.85rem] font-bold min-[400px]:size-8 min-[400px]:rounded-[0.6rem] min-[400px]:text-[0.95rem]"
                        style={{ background: r.bg, borderColor: r.bd, color: r.fg }}
                      >
                        {r.zh}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>

        {/* zona de sellado: la mascota salta desde su sitio y estampa */}
        <SealStamp
          ref={stamp}
          className="mt-3 border-t border-dashed border-line pt-3"
          imprintSrc={hankoAsset('imprint.webp')}
          imprintAlt="Sello de Hanko"
          zoneLabel="Sellar el pacto"
          prompt={
            <>
              Toca aquí
              <br />
              para sellar
            </>
          }
          onPhase={setPhase}
        />
      </div>

      <p className="mt-3 text-center text-sm text-ink-2" aria-live="polite">
        {done ? (
          <>
            <strong className="text-ink">Sellado.</strong> Empiezas como Aprendiz de Madera.
          </>
        ) : (
          'Al sellar, te comprometes a estudiar un poco cada día.'
        )}
      </p>

      <div className="flex-1" />
      <div className="pt-3 pb-2" onClick={(e) => e.stopPropagation()}>
        <Button size="lg" onClick={onDone} disabled={!done} className={cn(!done && 'opacity-0')} aria-hidden={!done}>
          Empezar
        </Button>
      </div>
    </div>
  );
}
