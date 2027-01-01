import { MagnifyingGlass, Warning } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { SpeakButton } from '@/components/SpeakButton';
import { cn } from '@/components/ui/cn';
import { Segmented } from '@/components/ui/Segmented';
import type { LanguagePack } from '@/core/types';
import { useContentStore } from '@/stores/content';
import {
  agreement,
  auxiliary,
  auxiliaryNote,
  COMMON_VERBS,
  conjugateAll,
  FR_PERSONS,
  isImpersonal,
  isIrregular,
  isReliable,
  listedVerbs,
  participle,
  presentParticiple,
  resolveVerb,
  TENSE_GROUPS,
  TENSE_LABELS,
  TENSE_TRIGGERS,
  withSubject,
  withTrigger,
  type FrTense,
} from '../utils/conjugate';

const VERB_RE = /^(se |s'|s’)?[a-zà-ÿœ]+(er|ir|ïr|re|oir)$/;

export default function ConjugationTool({ lang }: { lang: LanguagePack }) {
  const [verb, setVerb] = useState('être');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(TENSE_GROUPS[0].id);
  const [tense, setTense] = useState<FrTense>('present');
  const trigger = TENSE_TRIGGERS[tense];
  const pickGroup = (id: string) => {
    setGroup(id);
    setTense(TENSE_GROUPS.find((g) => g.id === id)!.tenses[0]);
  };

  // «etre» o «s'appeler» encuentran el verbo de la lista o del curso, con sus tildes
  const course = useContentStore((s) => s.byLang[lang.id]);
  const known = useMemo(() => {
    const own = course?.status === 'ready' ? course.content.vocab.filter((t) => t.pos === 'verbo').map((t) => t.term) : [];
    return [...COMMON_VERBS.map((v) => v.verb), ...own.filter((t) => !/^(?!se |s['’])\S+ /.test(t)), ...listedVerbs()];
  }, [course]);
  const typed = query.trim().toLowerCase();
  const q = typed ? resolveVerb(typed, known) : '';
  const suggestions = useMemo(
    () =>
      typed ? COMMON_VERBS.filter((v) => v.verb === q || v.verb.startsWith(typed) || v.meaning.includes(typed)) : COMMON_VERBS,
    [q, typed],
  );
  const forms = conjugateAll(verb, tense);
  const rows = FR_PERSONS.map((p, i) => ({ p, i, form: forms?.[i] ?? '-' })).filter((r) => r.form && r.form !== '-');
  const shown = (i: number, form: string) => {
    if (tense === 'imperatif') return form;
    return withTrigger(withSubject(i, form, verb), tense);
  };
  const meaning = COMMON_VERBS.find((v) => v.verb === verb)?.meaning;
  const canUseQuery = VERB_RE.test(q) && q !== verb && !COMMON_VERBS.some((v) => v.verb === q);

  const choose = (v: string) => {
    setVerb(v);
    setQuery('');
  };

  return (
    <div className="flex flex-col gap-5">
      <label className="relative block">
        <span className="sr-only">Buscar verbo</span>
        <MagnifyingGlass size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && VERB_RE.test(q)) choose(q);
          }}
          placeholder="Busca o escribe un verbo (voyager)"
          autoCapitalize="off"
          autoCorrect="off"
          className="h-12 w-full rounded-[var(--radius-control)] bg-surface pr-4 pl-11 text-ink outline-none hairline placeholder:text-ink-3 focus:shadow-[inset_0_0_0_2px_var(--c-accent)]"
        />
      </label>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {canUseQuery && (
          <button
            type="button"
            onClick={() => choose(q)}
            className="pressable min-h-11 shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink"
          >
            Conjugar «{q}»
          </button>
        )}
        {suggestions.map((v) => (
          <button
            key={v.verb}
            type="button"
            onClick={() => choose(v.verb)}
            className={cn(
              'pressable min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-semibold',
              v.verb === verb ? 'bg-accent text-accent-ink' : 'bg-surface text-ink hairline',
            )}
          >
            {v.verb}
          </button>
        ))}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 lang="fr-FR" className="text-3xl font-bold tracking-tight">
            {verb}
          </h2>
          <p className="flex flex-wrap items-center gap-2 text-ink-2">
            {meaning ?? 'Verbo'}
            {isIrregular(verb) && (
              <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-ink">irregular</span>
            )}
            <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold text-ink">{auxiliaryNote(verb)}</span>
          </p>
        </div>
        <SpeakButton text={verb} locale={lang.locale} />
      </div>

      <Segmented
        label="Modo"
        value={group}
        onChange={pickGroup}
        options={TENSE_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
      />

      <div role="radiogroup" aria-label="Tiempo verbal" className="no-scrollbar -mx-5 -mt-2 flex gap-2 overflow-x-auto px-5">
        {TENSE_GROUPS.find((g) => g.id === group)!.tenses.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={t === tense}
            onClick={() => setTense(t)}
            className={cn(
              'pressable min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap',
              t === tense ? 'bg-ink text-surface' : 'bg-surface text-ink-2 hairline',
            )}
          >
            {TENSE_LABELS[t]}
          </button>
        ))}
      </div>

      {trigger && <p className="-mt-1 text-sm text-ink-2">{trigger.hint}</p>}

      {forms && rows.length ? (
        <ul className="card divide-y divide-line overflow-hidden">
          {rows.map(({ p, i, form }) => (
            <li key={p} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-24 shrink-0 text-sm text-ink-3">{i === 2 && isImpersonal(verb) ? 'il' : p}</span>
              <span lang="fr-FR" className="flex-1 text-lg font-semibold">
                {shown(i, form)}
              </span>
              <SpeakButton text={shown(i, form)} locale={lang.locale} size="sm" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-2">No se pudo conjugar este verbo en este tiempo.</p>
      )}

      {forms && (
        <p className="text-sm text-ink-2">
          Participio presente:{' '}
          <span lang="fr-FR" className="font-semibold text-ink">
            {presentParticiple(verb) ?? '—'}
          </span>{' '}
          · Participio pasado:{' '}
          <span lang="fr-FR" className="font-semibold text-ink">
            {participle(verb) ?? '—'}
          </span>
          {auxiliary(verb) === 'être' && ` (concuerda con el sujeto: ${agreement(verb).join(', ')})`}
        </p>
      )}

      {!isReliable(verb) && (
        <p className="flex gap-2 rounded-[var(--radius-control)] bg-warn-soft p-3 text-sm text-ink">
          <Warning size={18} className="mt-0.5 shrink-0 text-warn" weight="fill" />
          Conjugación calculada con las reglas generales. Si el verbo es irregular y no está en la lista, alguna forma puede no
          ser correcta.
        </p>
      )}
    </div>
  );
}
