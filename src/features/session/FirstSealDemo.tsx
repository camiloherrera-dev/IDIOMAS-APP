import { useSearchParams } from 'react-router';
import { getLanguage, languages } from '@/languages';
import { FirstSeal } from './FirstSeal';
import { SessionSummaryView } from './SessionSummaryView';

/** solo en desarrollo (ver App.tsx): el resumen de la primera lección con su sello; /_demo/primer-sello?idioma=de */
export function FirstSealDemo() {
  const [params] = useSearchParams();
  const lang = getLanguage(params.get('idioma') ?? 'zh') ?? languages[0];
  return (
    <SessionSummaryView
      title="Lección completada"
      subtitle={lang.name}
      summary={{ xp: 120, answered: 14, correctFirstTry: 12, ms: 240_000 } as never}
      newWords={8}
      celebration={<FirstSeal key={lang.id} lang={lang} />}
      primary={{ label: 'Siguiente lección', onClick: () => undefined }}
      secondary={{ label: 'Ir a Hoy', onClick: () => undefined }}
    />
  );
}
