import { Tx, useImmersionLang, useT } from '@/i18n/Tx';
import { motion } from 'motion/react';
import { useState } from 'react';
import { SealStamp, hankoAsset, type StampPhase } from '@/components/hanko/SealStamp';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { CLASSES, RANKS, materialTarget, rankName, title } from '@/core/gamification/ranks';
import type { LanguagePack } from '@/core/types';
import { ShareButton } from '@/features/share/ShareButton';

/**
 * Pantalla de ascenso: la misma escena del pacto de la bienvenida, pero la mascota estampa el sello del rango nuevo
 * (木 竹 石 铜 银 金 玉) sola, sin tocar. Al terminar aparecen el título nuevo y los botones.
 */
export function RankUp({
  lang,
  to,
  from,
  reason,
  level,
  onProfile,
  onToday,
}: {
  lang: LanguagePack;
  /** rango al que se asciende */
  to: number;
  /** clase con la que se ascendió */
  from: number;
  /** «Aprobaste la prueba de HSK 2 con 86 %» o similar */
  reason: string;
  /** nivel aprobado («A2»), para la tarjeta de compartir; sin valor en los sellos de maestría */
  level?: string;
  onProfile: () => void;
  onToday: () => void;
}) {
  const tr = useT();
  const immersion = useImmersionLang();
  // como el sello: siempre animado, también con «reducir movimiento» (ver SealStamp)
  const reduce = false;
  const [phase, setPhase] = useState<StampPhase>('idle');
  // la fecha del ascenso, fija mientras dure la pantalla (si cambiara, la tarjeta se dibujaría otra vez)
  const [today] = useState(() => new Date());
  const done = phase === 'done';
  const r = RANKS[Math.min(to, RANKS.length - 1)];
  const t = title(to, 0, lang.id);
  const prev = title(to - 1, from, lang.id);
  const native = materialTarget(to, lang.id);
  /* con la inmersión, los títulos van en el idioma y el español queda de ayuda */ const say = (x: {
    es: string;
    target?: string;
  }) => (immersion && x.target) || x.es;
  // los textos ocupan su sitio desde el principio (invisibles): al aparecer no se mueve la escena
  const show = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, transform: 'translateY(10px)' },
          animate: done ? { opacity: 1, transform: 'translateY(0px)' } : { opacity: 0, transform: 'translateY(10px)' },
          transition: { duration: 0.35, delay: done ? delay : 0, ease: [0.23, 1, 0.32, 1] as const },
        };

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5 py-8">
      <p className="text-center text-sm font-semibold tracking-[0.2em] text-accent uppercase">
        <Tx k="Ascenso" />
      </p>
      <h1 className="font-hk-serif mt-2 text-center text-[2.25rem] leading-tight font-bold tracking-tight">
        {(immersion && native) || `Sello de ${r.es}`}
      </h1>
      {native && <p className="mt-0.5 text-center text-lg text-ink-3">{immersion ? `Sello de ${r.es}` : native}</p>}

      <div className={cn('card relative mt-6 p-4', phase === 'stamping' && 'pact-shake')}>
        <ul className="flex justify-center gap-1 min-[400px]:gap-1.5" aria-label={`Rangos: llegaste a ${r.es}`}>
          {RANKS.map((x, i) => (
            <li
              key={x.es}
              title={rankName(x, lang.id, Boolean(immersion))}
              lang="zh"
              aria-current={i === to ? 'step' : undefined}
              className={cn(
                'flex size-7 items-center justify-center rounded-[0.55rem] border-2 font-[family-name:var(--font-han)] text-[0.85rem] font-bold transition-[opacity,transform] duration-300 min-[400px]:size-8 min-[400px]:text-[0.95rem]',
                i > to && 'opacity-30',
                i === to && done && 'scale-110',
              )}
              style={{ background: x.bg, borderColor: x.bd, color: x.fg }}
            >
              {x.zh}
            </li>
          ))}
        </ul>
        <SealStamp
          className="mt-4 border-t border-dashed border-line pt-3"
          rank={to - 1}
          happyRank={to}
          imprintSrc={hankoAsset(`imprint-rank-${Math.min(to, RANKS.length - 1)}.webp`)}
          imprintAlt={`Sello de ${r.es}`}
          zoneLabel={`Sellar el ascenso al Sello de ${r.es}`}
          autoStartMs={700}
          onPhase={setPhase}
        />
      </div>

      <div aria-live="polite" aria-hidden={!done && !reduce}>
        <motion.p {...show(0)} className="mx-auto mt-6 max-w-[34ch] text-center text-ink-2">
          {reason}. {tr('Ascendiste como {t}. Queda guardado en tu perfil.', { t: say(prev) })}
        </motion.p>
        <motion.p {...show(0.08)} className="mx-auto mt-3 max-w-[34ch] text-center text-sm text-ink-3">
          <strong className="text-ink-2">{tr('Ahora eres {t}', { t: say(t) })}</strong>{' '}
          {t.target && <> ({immersion ? t.es : t.target})</>}.{' '}
          {tr('Nueva meta: {t}, con el XP que ganes en este rango.', { t: say(title(to, CLASSES.length - 1, lang.id)) })}
        </motion.p>
      </div>

      <div
        className={cn('mt-8 transition-opacity duration-300', done || reduce ? 'opacity-100' : 'pointer-events-none opacity-0')}
      >
        <Button size="lg" className="w-full" onClick={onProfile} disabled={!done && !reduce}>
          <Tx k="Ver mi rango" />
        </Button>
        <Button size="lg" variant="ghost" className="mt-2 w-full" onClick={onToday} disabled={!done && !reduce}>
          <Tx k="Ir a Hoy" />
        </Button>
        <ShareButton
          className="mt-2 w-full"
          eager={done}
          disabled={!done && !reduce}
          card={{
            kind: 'rank',
            langId: lang.id,
            langName: lang.name,
            langNative: lang.nativeName,
            rank: to,
            cls: 0,
            level,
            date: today,
          }}
        />
      </div>
    </div>
  );
}
