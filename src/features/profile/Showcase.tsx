import { CalendarCheck, CaretDown, Crown, Exam, Fire, LockSimple, Target, Trophy } from '@phosphor-icons/react';
import { cn } from '@/components/ui/cn';
import { ACHIEVEMENTS, computeStreak } from '@/core/gamification';
import { examScale } from '@/core/gamification/missions';
import { firstSealImage } from '@/core/gamification/firstSeal';
import { hankoAsset } from '@/components/hanko/SealStamp';
import { ShareButton } from '@/features/share/ShareButton';
import { getLanguage } from '@/languages';
import { CLASSES, sealName, title } from '@/core/gamification/ranks';
import type { LanguageContent, LanguagePack } from '@/core/types';
import type { AchievementRow, DailyStatRow } from '@/db';
import { Tx, levelWord, useImmersionLang, useT } from '@/i18n/Tx';

const fmt = (t: number) => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });

function Highlight({ icon: Icon, value, label }: { icon: typeof Trophy; value: string; label: string }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-sunken px-2 py-3 text-center">
      <Icon size={22} weight="fill" className="mx-auto text-accent" />
      <p className="mt-1 text-lg leading-tight font-bold tabular-nums">{value}</p>
      <p className="text-[0.72rem] leading-tight text-ink-3">{label}</p>
    </div>
  );
}

/** vitrina del perfil: logros con fecha, medallas de jefe por nivel, retos semanales, récords y simulacros */
export function Showcase({
  lang,
  content,
  marks,
  stats,
  bestStreak,
  ascents = [],
}: {
  lang: LanguagePack;
  content?: LanguageContent;
  marks: AchievementRow[];
  stats: DailyStatRow[];
  bestStreak: number;
  /** ascensos de rango con la clase que se tenía al ascender */
  ascents?: { n: number; cls: number }[];
}) {
  const immersion = Boolean(useImmersionLang());
  const tr = useT();
  const byId = new Map(marks.map((m) => [m.id, m]));
  const earned = ACHIEVEMENTS.filter((a) => byId.has(a.id)).sort(
    (a, b) => byId.get(b.id)!.unlockedAt - byId.get(a.id)!.unlockedAt,
  );
  const locked = ACHIEVEMENTS.filter((a) => !byId.has(a.id));

  const bosses = new Set(marks.filter((m) => m.id.startsWith('boss:')).map((m) => m.id.slice(5)));
  const units = (content?.units ?? []).filter((u) => u.boss);
  const levels = lang.levels
    .map((l) => ({ ...l, units: units.filter((u) => u.level === l.id) }))
    .filter((l) => l.units.length > 0);
  const bossTotal = units.length;
  const bossWon = units.filter((u) => bosses.has(u.id)).length;

  const weeks = stats.filter((s) => s.weekly).length;
  const goalBest = computeStreak(
    stats.filter((s) => s.goalMet || s.shielded).map((s) => s.date),
    new Date(),
  ).best;
  const sims = lang.levels
    .map((l) => ({ level: l, sim: byId.get(`sim:${lang.id}:${l.id}`) }))
    .filter((x): x is { level: (typeof lang.levels)[number]; sim: AchievementRow } => Boolean(x.sim));

  const firstSeals = marks
    .filter((m) => m.id.startsWith('seal:'))
    .map((m) => ({ lang: getLanguage(m.id.slice(5)), at: m.unlockedAt }))
    .filter((x): x is { lang: LanguagePack; at: number } => Boolean(x.lang))
    .sort((a, b) => a.at - b.at);

  return (
    <section className="card p-5" aria-labelledby="vitrina-h">
      <h2 id="vitrina-h" className="font-bold tracking-tight">
        <Tx k="Vitrina" />
      </h2>
      <p className="text-sm text-ink-3">
        <Tx k="Todo lo que has ganado, en un solo lugar." />
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Highlight icon={Trophy} value={`${earned.length}/${ACHIEVEMENTS.length}`} label={tr('estampillas')} />
        <Highlight icon={Crown} value={`${bossWon}/${bossTotal}`} label={tr('medallas de jefe')} />
        <Highlight icon={CalendarCheck} value={String(weeks)} label={tr(weeks === 1 ? 'reto semanal' : 'retos semanales')} />
      </div>

      {firstSeals.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-bold">
            <Tx k="Primeros sellos" />
          </h3>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {firstSeals.map(({ lang: l, at }) => (
              <li key={l.id} className="flex flex-col items-center rounded-[var(--radius-control)] bg-sunken p-3 text-center">
                {/* papel claro siempre: la tinta roja no se lee sobre fondo oscuro */}
                <span className="rounded-[1rem] bg-[#fbf7ee] p-1.5">
                  <img src={hankoAsset(firstSealImage(l.id))} alt="" width={80} height={80} className="size-20 -rotate-6" />
                </span>
                <p className="mt-2 text-sm font-semibold">{l.name}</p>
                <p className="text-xs text-ink-3">{fmt(at)}</p>
                <ShareButton
                  icon
                  className="mt-1"
                  card={{
                    kind: 'first',
                    langId: l.id,
                    langName: l.name,
                    langNative: l.nativeName,
                    rank: 0,
                    cls: 0,
                    date: new Date(at),
                  }}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <h3 className="mt-5 text-sm font-bold">
        <Tx k="Récords" />
      </h3>
      <ul className="mt-2 grid gap-1.5">
        <li className="flex items-center gap-2.5 text-sm">
          <Fire size={18} weight="fill" className="text-accent" />
          <span className="flex-1">
            <Tx k="Mejor racha" />
          </span>
          <span className="font-semibold tabular-nums">{tr(bestStreak === 1 ? '1 día' : '{n} días', { n: bestStreak })}</span>
        </li>
        <li className="flex items-center gap-2.5 text-sm">
          <Target size={18} weight="fill" className="text-accent" />
          <span className="flex-1">
            <Tx k="Mejor racha de meta" />
          </span>
          <span className="font-semibold tabular-nums">{tr(goalBest === 1 ? '1 día' : '{n} días', { n: goalBest })}</span>
        </li>
        {ascents.map((a) => (
          <li key={a.n} className="flex items-center gap-2.5 text-sm">
            <Crown size={18} weight="fill" className="text-accent" />
            <span className="flex-1">{sealName(a.n, lang.id, immersion)}</span>
            <span className="font-semibold">
              {immersion ? title(a.n - 1, a.cls, lang.id).target : `como ${CLASSES[a.cls].es}`}
            </span>
          </li>
        ))}
        {sims.map(({ level, sim }) => {
          const scale = examScale(lang.id, level.id);
          const best = sim.best ?? 0;
          return (
            <li key={level.id} className="flex items-center gap-2.5 text-sm">
              <Exam size={18} weight="fill" className="text-accent" />
              <span className="flex-1">
                <Tx k="Mejor simulacro" /> {levelWord(level.name, immersion)}
              </span>
              <span className="font-semibold tabular-nums">
                {scale ? `${Math.round(best * scale.max)}/${scale.max}` : `${Math.round(best * 100)} %`}
              </span>
            </li>
          );
        })}
      </ul>

      {levels.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-bold">
            <Tx k="Medallas de unidad" />
          </h3>
          <ul className="mt-2 grid gap-3">
            {levels.map((l) => {
              const won = l.units.filter((u) => bosses.has(u.id)).length;
              return (
                <li key={l.id}>
                  <p className="flex justify-between text-xs text-ink-3">
                    <span className="font-semibold text-ink-2">{levelWord(l.name, immersion)}</span>
                    <span className="tabular-nums">
                      {won}/{l.units.length}
                    </span>
                  </p>
                  <ul className="mt-1 flex flex-wrap gap-1" aria-label={`Medallas de ${l.name}`}>
                    {l.units.map((u) => {
                      const has = bosses.has(u.id);
                      return (
                        <li
                          key={u.id}
                          title={`${u.title}${has ? ' · ganada' : ''}`}
                          aria-label={`${u.title}: ${has ? 'medalla ganada' : 'sin medalla'}`}
                          className={cn(
                            'flex size-7 items-center justify-center rounded-full',
                            has ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink-3/60',
                          )}
                        >
                          <Crown size={15} weight={has ? 'fill' : 'regular'} />
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <h3 className="mt-5 text-sm font-bold">
        <Tx k="Estampillas ganadas" />
      </h3>
      {earned.length === 0 ? (
        <p className="mt-1 text-sm text-ink-3">
          <Tx k="Aún ninguna. La primera llega al completar una lección." />
        </p>
      ) : (
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {earned.map((a) => (
            <li key={a.id} className="rounded-[var(--radius-control)] bg-accent-soft p-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-ink">
                <Trophy size={18} weight="fill" />
              </span>
              <p className="mt-2 text-sm font-semibold">
                <Tx k={a.title} />
              </p>
              <p className="text-xs leading-snug text-ink-3">{a.description}</p>
              <p className="mt-1 text-[0.7rem] font-medium text-accent">{fmt(byId.get(a.id)!.unlockedAt)}</p>
            </li>
          ))}
        </ul>
      )}

      {locked.length > 0 && (
        <details className="group mt-4">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-ink-2">
            <Tx k="Por ganar" /> ({locked.length})
            <CaretDown size={14} weight="bold" className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {locked.map((a) => (
              <li key={a.id} className="rounded-[var(--radius-control)] bg-sunken p-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-surface text-ink-3">
                  <LockSimple size={16} weight="fill" />
                </span>
                <p className="mt-2 text-sm font-semibold text-ink-2">
                  <Tx k={a.title} />
                </p>
                <p className="text-xs leading-snug text-ink-3">{a.description}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
