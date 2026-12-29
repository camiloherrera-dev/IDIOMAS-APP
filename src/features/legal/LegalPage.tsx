import { ArrowLeft, CaretRight, Warning } from '@phosphor-icons/react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { IconButton } from '@/components/ui/IconButton';
import { LEGAL_READY, LEGAL_VERSION } from '@/core/legal';
import { useScrollTop } from '@/hooks/useScrollTop';
import { legalDocs } from './docs';

const date = new Date(`${LEGAL_VERSION}T12:00:00`).toLocaleDateString('es-CO', { dateStyle: 'long' });

/** documentos legales. Son públicos: se pueden leer sin cuenta y sin pasar por la bienvenida */
export function LegalPage() {
  const { doc: id } = useParams();
  const navigate = useNavigate();
  const docs = legalDocs();
  const doc = docs.find((d) => d.id === id);
  useScrollTop(id ?? '');
  if (id && !doc) return <Navigate to="/legal" replace />;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-2xl pb-12">
      <header className="pt-safe flex items-center gap-1 px-3 pb-1">
        <IconButton label="Volver" onClick={() => (window.history.state?.idx ? navigate(-1) : navigate(id ? '/legal' : '/'))}>
          <ArrowLeft size={22} weight="bold" />
        </IconButton>
      </header>
      <main className="px-5">
        <h1 className="font-hk-serif text-[2rem] leading-tight font-bold tracking-tight">{doc?.title ?? 'Legal'}</h1>
        <p className="mt-2 text-ink-2">
          {doc?.summary ?? 'Los documentos que explican cómo funciona Seki y cómo cuida tus datos.'}
        </p>
        <p className="mt-1 text-sm text-ink-3">
          {LEGAL_READY ? 'Vigente desde el' : 'Versión del'} {date}
        </p>
        {!LEGAL_READY && (
          <p className="mt-4 flex gap-2 rounded-[var(--radius-control)] bg-warn-soft px-4 py-3 text-sm" role="note">
            <Warning size={18} weight="fill" className="mt-0.5 shrink-0 text-warn" />
            Borrador: faltan los datos del responsable, así que todavía no está vigente.
          </p>
        )}

        {doc ? (
          <article>
            {doc.sections.map((s) => (
              <section key={s.title} className="mt-7">
                <h2 className="text-lg font-bold tracking-tight">{s.title}</h2>
                {s.body.map((b, i) =>
                  typeof b === 'string' ? (
                    <p key={i} className="mt-2 leading-relaxed break-words text-ink-2">
                      {b}
                    </p>
                  ) : (
                    <ul key={i} className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed break-words text-ink-2">
                      {b.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  ),
                )}
              </section>
            ))}
          </article>
        ) : (
          <ul className="card mt-6 divide-y divide-line overflow-hidden">
            {docs.map((d) => (
              <li key={d.id}>
                <Link to={`/legal/${d.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-sunken">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{d.title}</span>
                    <span className="block text-sm text-ink-3">{d.summary}</span>
                  </span>
                  <CaretRight size={18} weight="bold" className="shrink-0 text-ink-3" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
