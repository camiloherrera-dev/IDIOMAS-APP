import { Tx, useImmersionLang, useT } from '@/i18n/Tx';
import { motion, MotionConfig } from 'motion/react';
import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import { ACCESSORY_NAMES, Mascot, MascotAccessory, mascotBody, mascotFeet } from '@/components/hanko/Mascot';
import { imagesReady, preloadImages } from '@/core/preload';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { useEscapeOnTop } from '@/components/ui/dialogStack';
import { CLASSES, RANKS, rankName, title } from '@/core/gamification/ranks';
import { ShareButton } from '@/features/share/ShareButton';
import { getLanguage } from '@/languages';

const LOCALE: Record<string, string> = { zh: 'zh-CN', de: 'de', pt: 'pt-BR', en: 'en-US', fr: 'fr-FR' };
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/**
 * Tiempos (s). El accesorio cae con aceleración, toca la mascota en LAND_AT, da un saltito y se queda quieto:
 * fotogramas fijos en vez de resorte, para que no tiemble medio píxel al asentarse.
 */
const DROP_AT = 0.45;
const DROP_S = 0.62;
/** fracción de DROP_S en la que toca (fin de la caída) y en la que llega arriba el saltito */
const HIT = 0.55;
const HOP = 0.78;
const LAND_AT = DROP_AT + DROP_S * HIT;
/** duración total hasta mostrar el texto y el botón (ms) */
export const CLASS_UP_TOTAL_MS = Math.round((DROP_AT + DROP_S) * 1000) + 200;

/**
 * Subida de clase: tarjeta sobre la pantalla con la mascota del perfil. El accesorio de la clase nueva cae
 * desde arriba y queda puesto con un pequeño rebote, con un destello del color de la paleta; luego aparecen
 * «Ahora eres Escriba de Bambú», el título en el idioma (竹印书吏) y el botón «Seguir».
 * Se anima siempre, también con «reducir movimiento», igual que el sello (ver SealStamp).
 */
export function ClassUp(props: ComponentProps<typeof ClassUpCard>) {
  // la mascota, lista antes de que caiga el accesorio (con mala red se espera un poco y se sigue)
  const [srcs] = useState(() => [mascotBody(props.rank), mascotFeet(props.rank)]);
  const [ready, setReady] = useState(() => {
    void preloadImages(srcs);
    return imagesReady(srcs);
  });
  useEffect(() => {
    if (ready) return;
    const go = () => setReady(true);
    const id = window.setTimeout(go, 1500);
    void preloadImages(srcs).then(go);
    return () => window.clearTimeout(id);
  }, [ready, srcs]);
  if (!ready) return null;
  return (
    <MotionConfig reducedMotion="never">
      <ClassUpCard {...props} />
    </MotionConfig>
  );
}

function ClassUpCard({
  langId,
  rank,
  cls,
  from,
  onClose,
}: {
  langId: string;
  rank: number;
  /** clase nueva */
  cls: number;
  /** clase anterior (su accesorio se desvanece) */
  from: number;
  onClose: () => void;
}) {
  const tr = useT();
  const immersion = useImmersionLang();
  const [done, setDone] = useState(false);
  const lang = getLanguage(langId);
  const [today] = useState(() => new Date());
  const btn = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const r = Math.min(rank, RANKS.length - 1);
  const t = title(r, cls, langId);
  const next = CLASSES[cls + 1];
  /* con la inmersión, el título va en el idioma y el español queda de ayuda */ const say = (x: {
    es: string;
    target?: string;
  }) => (immersion && x.target) || x.es;
  const gift = ACCESSORY_NAMES[cls];

  useEffect(() => {
    const id = window.setTimeout(() => setDone(true), CLASS_UP_TOTAL_MS);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (done) btn.current?.focus();
  }, [done]);
  useEscapeOnTop(true, onClose);

  // los textos ocupan su sitio desde el principio (invisibles): al aparecer no se mueve la tarjeta
  const show = (delay = 0) => ({
    initial: { opacity: 0, transform: 'translateY(8px)' },
    animate: done ? { opacity: 1, transform: 'translateY(0px)' } : { opacity: 0, transform: 'translateY(8px)' },
    transition: { duration: 0.32, delay: done ? delay : 0, ease: EASE_OUT },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5" role="presentation">
      <motion.div
        className="absolute inset-0 bg-[oklch(0.2_0.01_60/0.45)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        onClick={done ? onClose : undefined}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="card relative w-full max-w-sm overflow-hidden px-5 pt-6 pb-5 text-center"
        initial={{ opacity: 0, transform: 'scale(0.94)' }}
        animate={{ opacity: 1, transform: 'scale(1)', transitionEnd: { transform: 'none' } }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
      >
        <p className="text-sm font-semibold tracking-[0.2em] text-accent uppercase">
          <Tx k="Nueva clase" />
        </p>

        <div className="relative mx-auto mt-6 w-fit" data-testid="class-up-mascot">
          {/* destello al quedar puesto el accesorio */}
          <motion.span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: 'radial-gradient(circle, var(--c-accent) 0%, transparent 65%)' }}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: [0, 0.55, 0], scale: [0.3, 1, 1.35] }}
            transition={{ duration: 0.6, delay: LAND_AT, times: [0, 0.2, 1], ease: 'easeOut' }}
          />
          {/* la mascota se aplasta un poco cuando le cae el accesorio; los accesorios van dentro para aplastarse con ella */}
          <motion.div
            className="relative"
            style={{ transformOrigin: '50% 100%' }}
            animate={{ scaleY: [1, 0.93, 1.02, 1], scaleX: [1, 1.04, 0.99, 1] }}
            transition={{ duration: 0.4, delay: LAND_AT, times: [0, 0.3, 0.65, 1], ease: 'easeOut' }}
          >
            <Mascot rank={r} size={136} />
            {from > 0 && (
              <motion.div
                className="absolute inset-0"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.3, delay: 0.15 }}
              >
                <MascotAccessory cls={from} size={136} />
              </motion.div>
            )}
            <motion.div
              className="absolute inset-0"
              data-testid="class-up-accessory"
              initial={{ opacity: 0, y: -150, rotate: -14 }}
              animate={{ opacity: 1, y: [-150, 0, -6, 0], rotate: [-14, 2, -1, 0] }}
              transition={{
                // cada propiedad lleva su propio retraso: el de fuera no se hereda
                y: {
                  duration: DROP_S,
                  delay: DROP_AT,
                  times: [0, HIT, HOP, 1],
                  ease: ['easeIn', 'easeOut', 'easeIn'],
                },
                rotate: { duration: DROP_S, delay: DROP_AT, times: [0, HIT, HOP, 1], ease: 'easeOut' },
                opacity: { duration: 0.1, delay: DROP_AT },
              }}
            >
              <MascotAccessory cls={cls} size={136} />
            </motion.div>
          </motion.div>
        </div>

        <div aria-live="polite">
          <motion.h2
            id={titleId}
            {...show(0)}
            className="font-hk-serif mt-4 text-[1.6rem] leading-tight font-bold tracking-tight text-ink"
          >
            {tr('Ahora eres {t}', { t: say(t) })}
          </motion.h2>
          {t.target && (
            <motion.p
              {...show(0.05)}
              lang={immersion ? 'es' : LOCALE[langId]}
              className={cn('mt-1 text-lg text-ink-3', !immersion && langId === 'zh' && 'font-hk-cjk')}
            >
              {immersion ? t.es : t.target}
            </motion.p>
          )}
          <motion.p {...show(0.1)} className="mx-auto mt-3 max-w-[30ch] text-sm text-ink-2">
            {gift && !immersion ? <>Tu mascota estrena {gift}. </> : null}
            {next ? (
              tr('Sigue sumando XP en este rango para llegar a {n}.', { n: rankName(next, langId, Boolean(immersion)) })
            ) : (
              <>
                <Tx k="Es la clase más alta de este rango." />
              </>
            )}
          </motion.p>
        </div>

        <div className={cn('mt-6 transition-opacity duration-300', done ? 'opacity-100' : 'pointer-events-none opacity-0')}>
          <Button ref={btn} size="lg" className="w-full" onClick={onClose} disabled={!done}>
            <Tx k="Seguir" />
          </Button>
          {lang && (
            <ShareButton
              size="sm"
              className="mx-auto mt-1 flex"
              eager={done}
              disabled={!done}
              card={{ kind: 'class', langId, langName: lang.name, langNative: lang.nativeName, rank, cls, date: today }}
            />
          )}
        </div>
      </motion.div>
    </div>
  );
}
