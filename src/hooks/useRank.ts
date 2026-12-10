import { useLiveQuery } from 'dexie-react-hooks';
import { dayKey } from '@/core/gamification';
import { CLASSES, RANKS, classOf, classThresholds, levelBase, masteryGoal, rankMarkId, title } from '@/core/gamification/ranks';
import { flattenLessons, levelSize, termsOfLevel } from '@/core/lessons';
import { coverageOf, termsInDeck } from '@/core/srs';
import type { LanguageContent, LanguagePack } from '@/core/types';
import { db } from '@/db';

/** rango del idioma (por pruebas de ascenso), clase (XP desde el último ascenso) y qué falta para ascender */
export function useRank(lang: LanguagePack | undefined, content: LanguageContent | undefined) {
  return useLiveQuery(async () => {
    if (!lang || !content) return undefined;
    const [marks, stats, progress] = await Promise.all([
      db.achievements.where('id').startsWith(`rank:${lang.id}:`).toArray(),
      db.dailyStats.where('langId').equals(lang.id).toArray(),
      db.lessonProgress.where('langId').equals(lang.id).toArray(),
    ]);
    // niveles del curso: un sello por nivel; los demás hasta Jade son de maestría
    const levels = Math.min(lang.levels.length, RANKS.length - 1);
    const max = RANKS.length - 1;
    let rank = 0;
    for (let n = 1; n <= max; n++) if (marks.some((m) => m.id === rankMarkId(lang.id, n))) rank = n;
    const since = rank > 0 ? marks.find((m) => m.id === rankMarkId(lang.id, rank))!.unlockedAt : 0;
    const sinceDay = since ? dayKey(new Date(since)) : '';
    const xp = stats.filter((s) => s.date >= sinceDay).reduce((a, s) => a + s.xp, 0);
    // los umbrales de clase salen del nivel que estudias en este rango
    const studying = lang.levels[Math.min(rank, levels - 1)];
    const size = levelSize(content, studying.id, lang);
    const c = classOf(xp, classThresholds(levelBase(size.lessons, size.exercises)));

    // el siguiente ascenso: terminar las lecciones del nivel y aprobar su prueba
    const nextLevel = rank < levels ? lang.levels[rank] : undefined;
    const goal = masteryGoal(rank + 1, levels);
    const mastery = goal ? await masteryState(lang, content, goal, levels, c.index === CLASSES.length - 1) : undefined;
    const done = new Set(progress.map((p) => p.lessonId));
    const lessons = nextLevel ? flattenLessons(content).filter((r) => r.lesson.level === nextLevel.id) : [];
    const lessonsDone = lessons.filter((r) => done.has(r.lesson.id)).length;
    return {
      rank,
      rankInfo: RANKS[rank],
      nextRank: rank < max ? RANKS[rank + 1] : undefined,
      xp,
      ...c,
      title: title(rank, c.index, lang.id),
      nextLevel,
      lessons: { done: lessonsDone, total: lessons.length },
      canAscend: nextLevel ? lessons.length > 0 && lessonsDone === lessons.length : !!mastery?.ready,
      /** si el siguiente sello es de maestría: sus requisitos y cuánto llevas */
      mastery,
      history: marks
        .map((m) => ({ n: Number(m.id.split(':')[2]), at: m.unlockedAt, cls: m.cls }))
        .filter((h) => h.n >= 1 && h.n <= max)
        .sort((a, b) => a.n - b.n)
        .map((h, i, all) => {
          if (h.cls !== undefined) return { n: h.n, at: h.at, cls: h.cls };
          // ascensos de antes de guardar la clase: se calcula con el XP de ese rango y los umbrales de su nivel
          const from = i > 0 ? dayKey(new Date(all[i - 1].at)) : '';
          const to = dayKey(new Date(h.at));
          const xpThen = stats.filter((s) => s.date >= from && s.date <= to).reduce((a, s) => a + s.xp, 0);
          const lv = lang.levels[Math.min(h.n, levels) - 1];
          const sz = levelSize(content, lv.id, lang);
          return { n: h.n, at: h.at, cls: classOf(xpThen, classThresholds(levelBase(sz.lessons, sz.exercises))).index };
        }),
    };
  }, [lang?.id, content]);
}

const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export interface MasteryReq {
  key: 'vocab' | 'sim' | 'bosses' | 'class';
  label: string;
  /** texto corto de cuánto llevas, p. ej. «512 de 640» */
  progress: string;
  done: boolean;
}

/** requisitos de un sello de maestría y si ya se cumplen */
async function masteryState(
  lang: LanguagePack,
  content: LanguageContent,
  goal: NonNullable<ReturnType<typeof masteryGoal>>,
  levels: number,
  maxClass: boolean,
) {
  const course = lang.levels.slice(0, levels);
  const ids = [...new Set(course.flatMap((lv) => termsOfLevel(content, lv.id).map((t) => t.id)))];
  const deck = await termsInDeck(lang.id, content.legacy);
  const cov = coverageOf(ids, deck);
  const need = Math.ceil(cov.total * goal.vocab);
  const reqs: MasteryReq[] = [
    {
      key: 'vocab',
      label: `Sabes el ${Math.round(goal.vocab * 100)} % del vocabulario del curso`,
      progress: `${miles(cov.known)} de ${miles(need)}`,
      done: cov.total > 0 && cov.known >= need,
    },
  ];
  if (goal.sim !== undefined) {
    const last = course[course.length - 1];
    const sim = await db.achievements.get(`sim:${lang.id}:${last.id}`);
    const best = sim?.best ?? 0;
    reqs.push({
      key: 'sim',
      label: `Simulacro de ${last.name.split(' · ')[0]} con ${Math.round(goal.sim * 100)} % o más`,
      progress: sim ? `mejor: ${Math.round(best * 100)} %` : 'sin hacer',
      done: best >= goal.sim,
    });
  }
  if (goal.bosses) {
    const units = [
      ...new Set(
        flattenLessons(content)
          .filter((r) => course.some((lv) => lv.id === r.lesson.level))
          .map((r) => r.lesson.unit),
      ),
    ];
    const won = new Set((await db.achievements.where('id').startsWith('boss:').toArray()).map((a) => a.id.slice(5)));
    const beaten = units.filter((u) => won.has(u)).length;
    reqs.push({
      key: 'bosses',
      label: 'Vences a todos los jefes de unidad',
      progress: `${beaten} de ${units.length}`,
      done: units.length > 0 && beaten === units.length,
    });
  }
  if (goal.maxClass) {
    reqs.push({
      key: 'class',
      label: `Llegas a ${CLASSES[CLASSES.length - 1].es} en este rango`,
      progress: maxClass ? 'listo' : 'en camino',
      done: maxClass,
    });
  }
  return { reqs, ready: reqs.every((r) => r.done) };
}
