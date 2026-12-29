import { ArrowRight, Check, LockSimple } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { SekiEmblem } from '@/components/brand/SekiLogo';
import { Mascot } from '@/components/hanko/Mascot';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { Sheet } from '@/components/ui/Sheet';
import { computeStreak, streakDay } from '@/core/gamification';
import { CLASSES, RANKS, materialLabel, materialTarget, rankName, sealName } from '@/core/gamification/ranks';
import { Tx, useImmersionLang, useT } from '@/i18n/Tx';
import { render } from '@/i18n/strings';
import type { LanguagePack } from '@/core/types';
import { db } from '@/db';
import { ShareButton } from '@/features/share/ShareButton';
import { useRank } from '@/hooks/useRank';
import { getLanguage } from '@/languages';
import { useContentStore } from '@/stores/content';
import { hasExam } from '@/core/exams';

type Rank = NonNullable<ReturnType<typeof useRank>>;

/** «1.240»: separador de miles con punto también en números de 4 cifras */
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** nivel corto: «HSK 2», «A1» */
const shortLevel = (name: string) => name.split(' · ')[0];

/** el idioma de un texto para lectores de pantalla */
const LOCALE: Record<string, string> = { zh: 'zh-CN', de: 'de', pt: 'pt-BR', en: 'en-US', fr: 'fr-FR' };

/**
 * Cabecera del perfil de Hanko: selector de idioma, tarjeta con la mascota del material del rango,
 * el sello, el título (en español y en el idioma que se estudia), la barra de clase, «Tus sellos»
 * y las estadísticas del idioma. Todo cambia con el idioma elegido; el sello es siempre el mismo.
 */
export function HankoHero({ name, langs, initial }: { name: string; langs: string[]; initial: string }) {
  const studied = langs.map((id) => getLanguage(id)).filter((l): l is LanguagePack => Boolean(l));
  const [langId, setLangId] = useState(initial);
  useEffect(() => setLangId(initial), [initial]);
  const lang = getLanguage(langId) ?? studied[0];
  const entry = useContentStore((s) => (lang ? s.byLang[lang.id] : undefined));
  const load = useContentStore((s) => s.load);
  useEffect(() => {
    if (lang) void load(lang.id);
  }, [lang, load]);
  const content = entry?.status === 'ready' ? entry.content : undefined;
  const rank = useRank(lang, content);
  const stats = useLangStats(lang?.id);
  const [routeOpen, setRouteOpen] = useState(false);
  // con la inmersión, los títulos y sellos van en el idioma del perfil que se mira
  const immersion = Boolean(useImmersionLang());

  if (!lang) return null;
  const ui = (k: string) => render(k, immersion ? lang.id : undefined).text;

  return (
    <div className="hanko">
      {studied.length > 1 && (
        <div role="group" aria-label="Idioma del perfil" className="flex gap-2 overflow-x-auto pb-3">
          {studied.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={l.id === lang.id}
              onClick={() => setLangId(l.id)}
              lang={LOCALE[l.id]}
              className={cn(
                'h-11 shrink-0 rounded-full border px-5 text-sm font-semibold transition-colors',
                l.id === lang.id
                  ? 'border-transparent bg-[var(--hk-accent)] text-[var(--hk-on-accent)]'
                  : 'border-[var(--hk-line)] bg-[var(--hk-surface)] text-[var(--hk-ink)] hover:bg-[var(--hk-soft)]',
              )}
            >
              {l.nativeName}
            </button>
          ))}
        </div>
      )}

      <section
        aria-label="Tu rango"
        className="rounded-[20px] border border-[var(--hk-line)] bg-[var(--hk-surface)] px-5 pt-6 pb-5 text-center"
      >
        {rank ? <Hero rank={rank} lang={lang} name={name} immersion={immersion} /> : <div className="h-[22rem]" aria-hidden />}
      </section>

      <section aria-labelledby="hk-sellos" className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 id="hk-sellos" className="font-hk-serif text-lg font-bold text-[var(--hk-ink)]">
            {ui('Tus sellos')}
          </h2>
          <button
            type="button"
            onClick={() => setRouteOpen(true)}
            className="-mr-2 min-h-11 px-2 text-sm font-semibold text-[var(--hk-link)] hover:underline"
          >
            {ui('Ver rangos')}
          </button>
        </div>
        <ol className="mt-1 grid grid-cols-7 gap-1">
          {RANKS.map((m, i) => {
            const cur = rank?.rank === i;
            const got = rank ? i <= rank.rank : i === 0;
            return (
              <li
                key={m.es}
                aria-current={cur ? 'step' : undefined}
                className={cn(
                  'flex flex-col items-center rounded-[14px] border py-1.5',
                  cur ? 'border-[var(--hk-accent)] bg-[var(--hk-surface)]' : 'border-transparent',
                )}
              >
                <Mascot rank={i} size={30} ghost={!got} />
                <span
                  className={cn(
                    'mt-0.5 text-[10.5px] leading-tight',
                    cur ? 'font-bold text-[var(--hk-ink)]' : got ? 'text-[var(--hk-ink)]' : 'text-[var(--hk-muted)]',
                  )}
                >
                  {rankName(m, lang.id, immersion)}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <dl className="mt-5 grid grid-cols-3 gap-2.5">
        <HkStat value={stats?.streak ?? 0} label={ui(stats?.streak === 1 ? 'día de racha' : 'días de racha')} />
        <HkStat value={stats?.lessons ?? 0} label={ui(stats?.lessons === 1 ? 'lección' : 'lecciones')} />
        <HkStat value={stats?.words ?? 0} label={ui('palabras')} />
      </dl>

      {rank && (
        <RanksSheet
          strict={Boolean(content && rank?.nextLevel && hasExam(content, rank.nextLevel.id))}
          open={routeOpen}
          onClose={() => setRouteOpen(false)}
          rank={rank}
          lang={lang}
          immersion={immersion}
        />
      )}
    </div>
  );
}

function Hero({ rank, lang, name, immersion }: { rank: Rank; lang: LanguagePack; name: string; immersion: boolean }) {
  const tr = useT();
  const m = RANKS[rank.rank];
  // con la inmersión manda el título en el idioma y el español queda debajo, como ayuda
  const swap = immersion && Boolean(rank.title.target);
  const main = swap ? rank.title.target! : rank.title.es;
  const target = swap ? rank.title.es : rank.title.target;
  const [mainLang, subLang] = swap ? [LOCALE[lang.id], 'es'] : ['es', LOCALE[lang.id]];
  const level = rank.nextLevel
    ? tr('{n} en curso', { n: shortLevel(rank.nextLevel.name) })
    : rank.nextRank
      ? tr('Maestría del curso')
      : tr('Nivel máximo');
  return (
    <>
      <div className="relative mx-auto w-fit">
        <Mascot rank={rank.rank} cls={rank.index} size={104} />
        {/* si la clase lleva algo en la mano derecha (pincel, cincel), el sello se corre para no taparlo */}
        <SekiEmblem
          size={74}
          className={cn('absolute bottom-1 -rotate-[10deg]', [1, 3, 4].includes(rank.index) ? '-right-[4.75rem]' : '-right-14')}
        />
      </div>
      <p
        className="mx-auto mt-4 w-fit rounded-full border px-3 py-1 text-xs font-semibold"
        style={{ background: m.bg, borderColor: m.bd, color: m.fg }}
      >
        {(immersion && materialTarget(rank.rank, lang.id)) || materialLabel(rank.rank, lang.id)}
      </p>
      <h2
        lang={mainLang}
        className={cn(
          'mt-3 text-[27px] leading-tight font-bold text-[var(--hk-ink)]',
          swap && lang.id === 'zh' ? 'font-hk-cjk' : 'font-hk-serif',
        )}
      >
        {main}
      </h2>
      {target && (
        <p lang={subLang} className={cn('mt-1 text-sm text-[var(--hk-muted)]', !swap && lang.id === 'zh' && 'font-hk-cjk')}>
          {target}
        </p>
      )}
      <p className="mt-2 text-[13px] text-[var(--hk-ink)]">
        {name} · {immersion ? lang.nativeName : lang.name} · {level}
      </p>

      <div className="mt-5 text-left">
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="text-[var(--hk-muted)]">
            {rank.next
              ? render('Hacia {n}', immersion ? lang.id : undefined, { n: rankName(rank.next, lang.id, immersion) }).text
              : tr('Hacia la prueba de ascenso')}
          </span>
          <span className="font-semibold text-[var(--hk-ink)] tabular-nums">
            {rank.next ? `${fmt(rank.xp - rank.cls.min)} / ${fmt(rank.next.min - rank.cls.min)} XP` : `${fmt(rank.xp)} XP`}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={rank.next ? `Avance hacia ${rank.next.es}` : 'Clase máxima'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(rank.progress * 100)}
          className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--hk-soft)]"
        >
          <div
            className="h-full rounded-full bg-[var(--hk-accent)] transition-[width] duration-500"
            style={{ width: `${Math.max(2, rank.progress * 100)}%` }}
          />
        </div>
      </div>
    </>
  );
}

function HkStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-[14px] border border-[var(--hk-line)] bg-[var(--hk-surface)] px-3.5 py-3">
      <dd className="font-hk-serif text-[22px] leading-none font-bold text-[var(--hk-ink)] tabular-nums">{fmt(value)}</dd>
      <dt className="mt-1.5 text-xs text-[var(--hk-muted)]">{label}</dt>
    </div>
  );
}

/** racha, lecciones y palabras de un idioma */
function useLangStats(langId: string | undefined) {
  return useLiveQuery(async () => {
    if (!langId) return undefined;
    const [days, lessons, cards] = await Promise.all([
      db.dailyStats.where('langId').equals(langId).toArray(),
      db.lessonProgress.where('langId').equals(langId).count(),
      db.cards.where('langId').equals(langId).toArray(),
    ]);
    const streak = computeStreak(days.filter(streakDay).map((d) => d.date)).current;
    const words = new Set(cards.filter((c) => c.kind !== 'hand').map((c) => c.termId)).size;
    return { streak, lessons, words };
  }, [langId]);
}

/** «Ver rangos»: la ruta de sellos del idioma, con lo que falta para el siguiente y las clases */
function RanksSheet({
  open,
  onClose,
  rank,
  lang,
  strict,
  immersion,
}: {
  open: boolean;
  onClose: () => void;
  rank: Rank;
  lang: LanguagePack;
  /** la prueba de ascenso es la exigente con banco (80 % y 65 % por parte) */
  strict?: boolean;
  immersion: boolean;
}) {
  const tr = useT();
  const navigate = useNavigate();
  const reached = new Map(rank.history.map((h) => [h.n, h]));
  // Madera no tiene fecha de ascenso: la tarjeta lleva la de hoy (fija, para no redibujarla en cada render)
  const [opened] = useState(() => Date.now());
  return (
    <Sheet open={open} onClose={onClose} title={`${tr('Rangos')} · ${immersion ? lang.nativeName : lang.name}`}>
      <div className="hanko px-2 pb-4">
        {rank.nextRank && rank.mastery && (
          <div className="mb-4 rounded-[14px] bg-[var(--hk-soft)] px-4 py-3.5">
            <p className="text-sm font-semibold text-[var(--hk-ink)]">
              {
                render('Siguiente sello: {n}', immersion ? lang.id : undefined, {
                  n: rankName(rank.nextRank, lang.id, immersion),
                }).text
              }{' '}
              (maestría)
            </p>
            <p className="mt-0.5 text-sm text-[var(--hk-muted)]">
              El curso no tiene más niveles: este sello se gana dominando lo que ya enseña.
            </p>
            <ul className="mt-2.5 grid gap-1.5">
              {rank.mastery.reqs.map((q) => (
                <li key={q.key} className="flex items-start gap-2 text-sm">
                  {q.done ? (
                    <Check size={16} weight="bold" className="mt-0.5 shrink-0 text-[var(--hk-accent)]" aria-label="Cumplido" />
                  ) : (
                    <span
                      aria-label="Pendiente"
                      className="mt-1 size-3.5 shrink-0 rounded-full border-2 border-[var(--hk-muted)]"
                    />
                  )}
                  <span className="min-w-0 flex-1 text-[var(--hk-ink)]">{q.label}</span>
                  <span className="shrink-0 text-xs text-[var(--hk-muted)] tabular-nums">{q.progress}</span>
                </li>
              ))}
            </ul>
            {rank.canAscend && (
              <Button className="mt-3 w-full" onClick={() => navigate('/ascenso')}>
                {sealName(rank.rank + 1, lang.id, immersion)} <ArrowRight size={18} weight="bold" />
              </Button>
            )}
          </div>
        )}
        {rank.nextRank && rank.nextLevel && (
          <div className="mb-4 rounded-[14px] bg-[var(--hk-soft)] px-4 py-3.5">
            <p className="text-sm font-semibold text-[var(--hk-ink)]">
              {
                render('Siguiente sello: {n}', immersion ? lang.id : undefined, {
                  n: rankName(rank.nextRank, lang.id, immersion),
                }).text
              }
            </p>
            <p className="mt-0.5 text-sm text-[var(--hk-muted)]">
              {rank.canAscend
                ? `Terminaste ${shortLevel(rank.nextLevel.name)}. Aprueba la prueba de ascenso con ${strict ? '80 % en total y 65 % en cada parte' : '70 % o más'}.`
                : tr('Termina las lecciones de {l} ({a} de {b}) y aprueba la prueba de ascenso.', {
                    l: shortLevel(rank.nextLevel.name),
                    a: rank.lessons.done,
                    b: rank.lessons.total,
                  })}
            </p>
            {rank.canAscend && (
              <Button className="mt-3 w-full" onClick={() => navigate('/ascenso')}>
                <Tx k="Hacer la prueba de ascenso" /> <ArrowRight size={18} weight="bold" />
              </Button>
            )}
          </div>
        )}

        <ol className="grid gap-1">
          {RANKS.map((m, i) => {
            const got = i <= rank.rank;
            const cur = i === rank.rank;
            const lv = i > 0 ? lang.levels[i - 1] : undefined;
            const h = reached.get(i);
            const t = materialTarget(i, lang.id);
            return (
              <li
                key={m.es}
                aria-current={cur ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-[14px] border px-3 py-2',
                  cur ? 'border-[var(--hk-accent)]' : 'border-transparent',
                )}
              >
                <Mascot rank={i} size={34} ghost={!got} />
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-[0.95rem] text-[var(--hk-ink)]', cur && 'font-bold')}>
                    {(immersion && t) || `Sello de ${m.es}`}{' '}
                    {t && (
                      <span
                        lang={immersion ? 'es' : LOCALE[lang.id]}
                        className="ml-1.5 text-sm font-normal text-[var(--hk-muted)]"
                      >
                        {immersion ? `Sello de ${m.es}` : t}
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-[var(--hk-muted)]">
                    {i === 0
                      ? tr('Rango inicial')
                      : lv
                        ? h
                          ? `Ascendiste como ${CLASSES[h.cls].es} · ${new Date(h.at).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}`
                          : tr('Al aprobar {n}', { n: shortLevel(lv.name) })
                        : h
                          ? `Ascendiste como ${CLASSES[h.cls].es} · ${new Date(h.at).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}`
                          : tr('Sello de maestría: dominar todo el curso')}
                  </span>
                </span>
                {got ? (
                  <>
                    <ShareButton
                      icon
                      className="-my-1.5 -mr-1"
                      card={{
                        kind: 'rank',
                        langId: lang.id,
                        langName: lang.name,
                        langNative: lang.nativeName,
                        rank: i,
                        cls: 0,
                        level: lv ? shortLevel(lv.name) : undefined,
                        date: new Date(h?.at ?? opened),
                      }}
                    />
                    <Check size={18} weight="bold" className="text-[var(--hk-accent)]" aria-label="Obtenido" />
                  </>
                ) : (
                  <LockSimple size={16} className="text-[var(--hk-muted)]" aria-label="Bloqueado" />
                )}
              </li>
            );
          })}
        </ol>

        <h3 className="font-hk-serif mt-5 px-1 text-base font-bold text-[var(--hk-ink)]">
          <Tx k="Clases en este rango" />
        </h3>
        <p className="px-1 text-sm text-[var(--hk-muted)]">
          Suben con el XP que ganas desde el último ascenso y vuelven a Aprendiz al ascender. Solo con lecciones llegas a
          Guardasellos; Maestro Sellador pide extras: misiones, metas y jefes de unidad.
        </p>
        <ul className="mt-2 grid grid-cols-2 gap-1.5">
          {CLASSES.map((c, i) => (
            <li
              key={c.es}
              className={cn(
                'rounded-[12px] border px-3 py-2 text-sm',
                i === rank.index
                  ? 'border-[var(--hk-accent)] font-semibold text-[var(--hk-ink)]'
                  : i < rank.index
                    ? 'border-[var(--hk-line)] text-[var(--hk-ink)]'
                    : 'border-[var(--hk-line)] text-[var(--hk-muted)]',
              )}
            >
              {rankName(c, lang.id, immersion)}{' '}
              <span lang={immersion ? 'es' : LOCALE[lang.id]} className="block text-xs font-normal text-[var(--hk-muted)]">
                {immersion ? c.es : c[lang.id as 'zh']}
              </span>{' '}
              <span className="block text-xs font-normal text-[var(--hk-muted)] tabular-nums">
                {tr('desde {n} XP', { n: fmt(rank.thresholds[i]) })}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}
