import { useParams } from 'react-router';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { RankUp } from './RankUp';

/** solo en desarrollo (ver App.tsx): la pantalla de ascenso sin pasar la prueba */
export function RankUpDemo() {
  const { to = '1' } = useParams();
  const { lang } = useActiveLanguage();
  if (!lang) return <ScreenSkeleton />;
  const n = Math.max(1, Math.min(6, Number(to) || 1));
  return (
    <RankUp
      lang={lang}
      to={n}
      from={4}
      reason={`Aprobaste la prueba de ${lang.levels[n - 1]?.name ?? 'nivel'} con 86 %`}
      level={lang.levels[n - 1]?.name.split(' · ')[0]}
      onProfile={() => {}}
      onToday={() => {}}
    />
  );
}
