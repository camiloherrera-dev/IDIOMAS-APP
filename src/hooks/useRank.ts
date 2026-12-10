import { useLiveQuery } from 'dexie-react-hooks';
import { dayKey } from '@/core/gamification';
import { RANKS, classOf, classThresholds, levelBase, rankMarkId, title } from '@/core/gamification/ranks';
import { flattenLessons, levelSize } from '@/core/lessons';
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
    const max = Math.min(lang.levels.length, RANKS.length - 1);
    let rank = 0;
    for (let n = 1; n <= max; n++) if (marks.some((m) => m.id === rankMarkId(lang.id, n))) rank = n;
    const since = rank > 0 ? marks.find((m) => m.id === rankMarkId(lang.id, rank))!.unlockedAt : 0;
    const sinceDay = since ? dayKey(new Date(since)) : '';
    const xp = stats.filter((s) => s.date >= sinceDay).reduce((a, s) => a + s.xp, 0);
    // los umbrales de clase salen del nivel que estudias en este rango
    const studying = lang.levels[Math.min(rank, lang.levels.length - 1)];
    const size = levelSize(content, studying.id, lang);
    const c = classOf(xp, classThresholds(levelBase(size.lessons, size.exercises)));

    // el siguiente ascenso: terminar las lecciones del nivel y aprobar su prueba
    const nextLevel = rank < max ? lang.levels[rank] : undefined;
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
      canAscend: !!nextLevel && lessons.length > 0 && lessonsDone === lessons.length,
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
          const lv = lang.levels[h.n - 1];
          const sz = levelSize(content, lv.id, lang);
          return { n: h.n, at: h.at, cls: classOf(xpThen, classThresholds(levelBase(sz.lessons, sz.exercises))).index };
        }),
    };
  }, [lang?.id, content]);
}
