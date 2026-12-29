import { useMemo, useState } from 'react';
import { SealStamp, hankoAsset, type StampPhase } from '@/components/hanko/SealStamp';
import { cn } from '@/components/ui/cn';
import { firstSealImage } from '@/core/gamification/firstSeal';
import { materialTarget } from '@/core/gamification/ranks';
import type { LanguagePack } from '@/core/types';
import { ShareButton } from '@/features/share/ShareButton';
import { Tx, useImmersionLang, useT } from '@/i18n/Tx';

/**
 * El primer sello de un idioma, dentro del resumen de su primera lección: la persona lo estampa con el dedo, como
 * en el pacto. El sello ya está guardado cuando esto aparece: si sigue de largo sin estamparlo, no lo pierde.
 */
export function FirstSeal({ lang }: { lang: LanguagePack }) {
  const t = useT();
  const immersion = useImmersionLang();
  const [phase, setPhase] = useState<StampPhase>('idle');
  const [today] = useState(() => new Date());
  const done = phase === 'done';
  const card = useMemo(
    () =>
      ({
        kind: 'first',
        langId: lang.id,
        langName: lang.name,
        langNative: lang.nativeName,
        rank: 0,
        cls: 0,
        date: today,
      }) as const,
    [lang, today],
  );

  return (
    <section className={cn('card pact-card p-4', phase === 'stamping' && 'pact-shake')} aria-label={t('Tu primer sello')}>
      <h2 className="font-hk-serif text-xl font-bold tracking-tight">
        <Tx k="Tu primer sello" />
      </h2>
      <SealStamp
        // papel claro bajo la tinta: en oscuro el rojo del anillo no se lee
        className="mt-2 [&_.pact-zone-inked]:bg-[#fbf7ee]"
        imprintSrc={hankoAsset(firstSealImage(lang.id))}
        imprintAlt={`${t('Tu primer sello')}: ${immersion ? lang.nativeName : lang.name}`}
        zoneLabel={t('Estampar mi primer sello')}
        prompt={<Tx k="Toca para sellar" />}
        onPhase={setPhase}
      />
      <p className="mt-3 text-sm text-ink-2" aria-live="polite">
        {done ? (
          <Tx
            k="Es tuyo y queda en tu perfil. El siguiente llega al aprobar {nivel}: {sello}."
            vars={{
              nivel: lang.levels[0].name.split(' · ')[0],
              sello: (immersion && materialTarget(1, immersion)) || 'Sello de Bambú',
            }}
          />
        ) : (
          <Tx k="Terminaste tu primera lección. Séllala." />
        )}
      </p>
      {done && <ShareButton card={card} eager size="md" variant="secondary" className="mt-3 w-full" />}
    </section>
  );
}
