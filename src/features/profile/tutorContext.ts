import { flattenLessons, levelsOf, nextLesson, termMap } from '@/core/lessons';
import { lessonPace, projectFinish, requiredUpTo } from '@/core/lessons/pace';
import { weakSkills } from '@/core/skills';
import { isCognate } from '@/core/cognates';
import { coverageOf, isKnown, kindOf, State, termsInDeck } from '@/core/srs';
import { mostFailed } from '@/core/srs/failed';
import type { LanguageContent, LanguagePack } from '@/core/types';
import { db, type Profile } from '@/db';

/**
 * Resumen del estado de estudio en Markdown, para pegarlo en una conversación con el
 * tutor (Claude): así la sesión parte del nivel, las palabras y los errores reales.
 */
export async function buildTutorContext(lang: LanguagePack, content: LanguageContent, profile: Profile): Promise<string> {
  const terms = termMap(content);
  const [deck, cards, progress, weak, stats, failed] = await Promise.all([
    termsInDeck(lang.id, content.legacy),
    db.cards.where('langId').equals(lang.id).toArray(),
    db.lessonProgress.where('langId').equals(lang.id).toArray(),
    weakSkills(lang.id),
    db.dailyStats.where('langId').equals(lang.id).toArray(),
    mostFailed(lang.id),
  ]);
  const completed = new Set(progress.map((p) => p.lessonId));
  const last = progress.reduce<(typeof progress)[number] | undefined>(
    (a, b) => (!a || b.completedAt > a.completedAt ? b : a),
    undefined,
  );
  const next = nextLesson(content, completed, last?.lessonId);
  const all = flattenLessons(content);
  const word = (termId: string) => terms.get(termId)?.term;

  const recog = cards.filter((c) => kindOf(c) === 'recog');
  const learning = recog
    .filter((c) => c.state !== State.New && !isKnown(c) && !c.suspended)
    .sort((a, b) => (b.last_review ?? 0) - (a.last_review ?? 0))
    .slice(0, 80)
    .flatMap((c) => word(c.termId) ?? []);
  // las apartadas por fallarlas demasiado y las mismas que muestra «Las que más fallas» en Repasar
  const apart = cards.filter((c) => c.suspended && !c.retired).sort((a, b) => b.lapses - a.lapses);
  const hard = [...new Set([...failed.map((f) => f.card), ...apart].flatMap((c) => word(c.termId) ?? []))].slice(0, 25);
  const list = (words: string[]) => words.join(lang.script === 'hanzi' ? '、' : ', ') || 'Ninguna.';
  const recent = recog
    .filter((c) => c.state !== State.New)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 30)
    .flatMap((c) => word(c.termId) ?? []);

  const week = [...stats].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  const sum = week.reduce(
    (a, s) => ({
      answered: a.answered + s.answered,
      correct: a.correct + s.correct,
      reviews: a.reviews + s.reviews,
      ms: a.ms + s.ms,
    }),
    {
      answered: 0,
      correct: 0,
      reviews: 0,
      ms: 0,
    },
  );

  const lines: string[] = [];
  lines.push(`# Contexto de estudio: ${lang.name} (${new Date().toLocaleDateString('es')})`);
  lines.push('');
  lines.push(`- Estudiante: ${profile.name || 'sin nombre'}`);
  if (next)
    lines.push(`- Lección actual en Seki: «${next.lesson.title}» (${next.lesson.level}, ${content.units[next.unitIndex].title})`);
  lines.push(`- Lecciones completadas: ${all.filter((r) => completed.has(r.lesson.id)).length} de ${all.length}`);
  const goal = profile.goals?.[lang.id];
  if (goal) lines.push(`- Meta: terminar ${goal.level} antes del ${goal.date}`);
  // los mismos números que Hoy, para que el tutor no calcule fechas con un ritmo supuesto
  const levels = levelsOf(content);
  const target = goal && levels.includes(goal.level) ? goal.level : next?.lesson.level;
  const perDay = lessonPace(progress);
  if (target && perDay > 0) {
    const left = requiredUpTo(all, levels, target).filter((r) => !completed.has(r.lesson.id)).length;
    const finish = projectFinish(left, perDay);
    lines.push(
      `- Ritmo real: ${perDay.toLocaleString('es', { maximumFractionDigits: 1 })} lecciones al día (últimos 14 días, con los días sin estudiar). Le faltan ${left} para terminar ${target}, sin contar las opcionales${
        left > 0 && finish ? `; a ese ritmo, el ${finish.toLocaleDateString('es', { dateStyle: 'long' })}` : ''
      }`,
    );
  }
  for (const c of lang.coverage ?? []) {
    const cov = coverageOf(
      content.vocab.filter((t) => t.level === c.level && !isCognate(t)).map((t) => t.id),
      deck,
    );
    if (cov.inDeck) lines.push(`- Vocabulario ${c.label}: ${cov.known} sabidas, ${cov.inDeck} en el mazo, de ${cov.total}`);
  }
  if (sum.answered || sum.reviews)
    lines.push(
      `- Últimos 7 días con actividad: ${Math.round(sum.ms / 60000)} min, ${sum.reviews} repasos, precisión ${
        sum.answered ? Math.round((sum.correct / sum.answered) * 100) : 0
      } %`,
    );
  lines.push('');
  lines.push('## Puntos débiles (errores recurrentes)');
  lines.push(
    weak.length
      ? weak.map((w) => `- ${content.guides.find((g) => g.id === w.skill)?.title ?? w.skill} (${w.wrong} fallos)`).join('\n')
      : '- Sin patrones registrados todavía.',
  );
  lines.push('');
  lines.push('## Palabras nuevas recientes');
  lines.push(list(recent));
  lines.push('');
  lines.push('## Palabras en aprendizaje (úsalas en el calentamiento y los juegos de rol)');
  lines.push(list(learning));
  lines.push('');
  lines.push('## Palabras que más falla');
  lines.push(list(hard));
  return lines.join('\n');
}
