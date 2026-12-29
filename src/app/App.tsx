import { ImmersionProvider } from '@/i18n/Tx';
import { IconContext } from '@phosphor-icons/react';
import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router';
import { Toaster } from 'sonner';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { TodayPage } from '@/features/today/TodayPage';
import { TrialGate } from '@/features/trial/TrialGate';
import { useLegal } from '@/core/account/legal';
import { useAccount } from '@/core/account/store';
import { screenChanged } from '@/core/refresh';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useApplyTheme } from '@/hooks/useTheme';
import { ClassUpOverlay } from '@/features/classup/ClassUpOverlay';
import { AppShell } from './AppShell';

// la pantalla Hoy va en el bundle inicial; el resto se carga al navegar
const DictionaryPage = lazy(() =>
  import('@/features/dictionary/DictionaryPage').then((m) => ({
    default: m.DictionaryPage,
  })),
);
const GuidePage = lazy(() => import('@/features/guides/GuidePage').then((m) => ({ default: m.GuidePage })));
const GuidesPage = lazy(() =>
  import('@/features/guides/GuidesPage').then((m) => ({
    default: m.GuidesPage,
  })),
);
const ToolPage = lazy(() => import('@/features/guides/ToolPage').then((m) => ({ default: m.ToolPage })));
const LessonPage = lazy(() =>
  import('@/features/lesson/LessonPage').then((m) => ({
    default: m.LessonPage,
  })),
);
const OnboardingPage = lazy(() =>
  import('@/features/onboarding/OnboardingPage').then((m) => ({
    default: m.OnboardingPage,
  })),
);
const PathPage = lazy(() => import('@/features/path/PathPage').then((m) => ({ default: m.PathPage })));
const AlbumPage = lazy(() => import('@/features/album/AlbumPage').then((m) => ({ default: m.AlbumPage })));
const ReadingsPage = lazy(() => import('@/features/reading/ReadingsPage').then((m) => ({ default: m.ReadingsPage })));
const ReadingSessionPage = lazy(() => import('@/features/reading/ReadingsPage').then((m) => ({ default: m.ReadingSessionPage })));
const PracticePage = lazy(() =>
  import('@/features/practice/PracticePage').then((m) => ({
    default: m.PracticePage,
  })),
);
const HandwritingPage = lazy(() =>
  import('@/features/handwriting/HandwritingPage').then((m) => ({ default: m.HandwritingPage })),
);
const AscensionPage = lazy(() => import('@/features/test/AscensionPage').then((m) => ({ default: m.AscensionPage })));
const BossPage = lazy(() => import('@/features/test/BossPage').then((m) => ({ default: m.BossPage })));
const LevelTestPage = lazy(() => import('@/features/test/LevelTestPage').then((m) => ({ default: m.LevelTestPage })));
const SweepPage = lazy(() => import('@/features/test/SweepPage').then((m) => ({ default: m.SweepPage })));
const IeltsHome = lazy(() => import('@/features/ielts/IeltsHome').then((m) => ({ default: m.IeltsHome })));
const IeltsExamPage = lazy(() => import('@/features/ielts/IeltsExamPage').then((m) => ({ default: m.IeltsExamPage })));
const PlacementPage = lazy(() => import('@/features/test/PlacementPage').then((m) => ({ default: m.PlacementPage })));
const SkillPage = lazy(() => import('@/features/practice/SkillPage').then((m) => ({ default: m.SkillPage })));
const ProfilePage = lazy(() =>
  import('@/features/profile/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  })),
);
const ReviewHome = lazy(() =>
  import('@/features/review/ReviewHome').then((m) => ({
    default: m.ReviewHome,
  })),
);
const ReviewSession = lazy(() =>
  import('@/features/review/ReviewSession').then((m) => ({
    default: m.ReviewSession,
  })),
);
const AccountPage = lazy(() => import('@/features/account/AccountPage').then((m) => ({ default: m.AccountPage })));
const ResetPasswordPage = lazy(() =>
  import('@/features/account/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const LegalPage = lazy(() => import('@/features/legal/LegalPage').then((m) => ({ default: m.LegalPage })));
const LegalConsent = lazy(() => import('@/features/legal/LegalConsent').then((m) => ({ default: m.LegalConsent })));
const AccountConflict = lazy(() => import('@/features/account/AccountConflict').then((m) => ({ default: m.AccountConflict })));
// solo en desarrollo: ver la pantalla de ascenso sin pasar la prueba (/_demo/ascenso/2)
const RankUpDemo = import.meta.env.DEV
  ? lazy(() => import('@/features/test/RankUpDemo').then((m) => ({ default: m.RankUpDemo })))
  : null;
// solo en desarrollo: ver la subida de clase (/_demo/clase/2?rango=1)
const ClassUpDemo = import.meta.env.DEV
  ? lazy(() => import('@/features/classup/ClassUpDemo').then((m) => ({ default: m.ClassUpDemo })))
  : null;
// solo en desarrollo: la tarjeta para compartir con datos de ejemplo (/_demo/tarjeta?caso=de)
const ShareCardDemo = import.meta.env.DEV
  ? lazy(() => import('@/features/share/ShareCardDemo').then((m) => ({ default: m.ShareCardDemo })))
  : null;
// solo en desarrollo: el primer sello sin hacer una lección (/_demo/primer-sello?idioma=de)
const FirstSealDemo = import.meta.env.DEV
  ? lazy(() => import('@/features/session/FirstSealDemo').then((m) => ({ default: m.FirstSealDemo })))
  : null;
const WeekPage = lazy(() => import('@/features/week/WeekPage').then((m) => ({ default: m.WeekPage })));
const CreditsPage = lazy(() => import('@/features/profile/CreditsPage').then((m) => ({ default: m.CreditsPage })));
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);

/** sin onboarding completado, todo redirige a la bienvenida */
function RequireOnboarding() {
  const { profile } = useActiveLanguage();
  const location = useLocation();
  if (!profile) return <ScreenSkeleton />;
  if (!profile.onboarded) return <Navigate to="/bienvenida" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** remonta la lección al pasar a la siguiente */
function LessonRoute() {
  const { lessonId } = useParams();
  return <LessonPage key={lessonId} />;
}

export function App() {
  const { profile, lang } = useActiveLanguage();
  const accountStatus = useAccount((s) => s.status);
  const legalPending = useLegal((s) => s.pending);
  const location = useLocation();
  useEffect(() => screenChanged(location.pathname), [location.pathname]);
  useApplyTheme(profile?.theme, lang, profile ? (profile.palette ?? 'auto') : undefined);

  return (
    <MotionConfig reducedMotion="user">
      <ImmersionProvider>
        <IconContext.Provider value={{ size: 22, weight: 'regular', mirrored: false }}>
          <Suspense fallback={<ScreenSkeleton />}>
            <Routes>
              <Route path="/bienvenida" element={<OnboardingPage />} />
              <Route path="/cuenta" element={<AccountPage />} />
              <Route path="/restablecer" element={<ResetPasswordPage />} />
              <Route path="/legal" element={<LegalPage />} />
              <Route path="/legal/:doc" element={<LegalPage />} />
              <Route element={<RequireOnboarding />}>
                <Route element={<AppShell />}>
                  <Route index element={<TodayPage />} />
                  <Route path="ruta" element={<PathPage />} />
                  <Route path="repasar" element={<ReviewHome />} />
                  <Route path="guias" element={<GuidesPage />} />
                  <Route path="guias/:guideId" element={<GuidePage />} />
                  <Route path="herramientas/:toolId" element={<ToolPage />} />
                  <Route path="perfil" element={<ProfilePage />} />
                  <Route path="palabras" element={<DictionaryPage />} />
                  <Route path="ajustes" element={<SettingsPage />} />
                  <Route path="creditos" element={<CreditsPage />} />
                  <Route path="lecturas" element={<ReadingsPage />} />
                  <Route
                    path="caracteres"
                    element={
                      <TrialGate rule="feature" feature="caracteres">
                        <AlbumPage />
                      </TrialGate>
                    }
                  />
                </Route>
                <Route
                  path="leccion/:lessonId"
                  element={
                    <TrialGate rule="lesson">
                      <LessonRoute />
                    </TrialGate>
                  }
                />
                <Route path="repasar/sesion" element={<ReviewSession />} />
                <Route path="repasar/libre" element={<ReviewSession free />} />
                <Route path="repasar/fallos" element={<ReviewSession free failed />} />
                <Route path="practica" element={<PracticePage />} />
                <Route
                  path="ielts"
                  element={
                    <TrialGate rule="feature" feature="simulacro">
                      <IeltsHome />
                    </TrialGate>
                  }
                />
                <Route
                  path="ielts/:exam/:skill"
                  element={
                    <TrialGate rule="feature" feature="simulacro">
                      <IeltsExamPage />
                    </TrialGate>
                  }
                />
                <Route
                  path="lecturas/:id"
                  element={
                    <TrialGate rule="reading">
                      <ReadingSessionPage />
                    </TrialGate>
                  }
                />
                <Route
                  path="prueba/:level"
                  element={
                    <TrialGate rule="level">
                      <LevelTestPage />
                    </TrialGate>
                  }
                />
                <Route
                  path="ubicacion"
                  element={
                    <TrialGate rule="feature" feature="ubicacion">
                      <PlacementPage />
                    </TrialGate>
                  }
                />
                <Route
                  path="barrido/:level"
                  element={
                    <TrialGate rule="level">
                      <SweepPage />
                    </TrialGate>
                  }
                />
                <Route
                  path="jefe/:unitId"
                  element={
                    <TrialGate rule="unit">
                      <BossPage />
                    </TrialGate>
                  }
                />
                <Route
                  path="ascenso"
                  element={
                    <TrialGate rule="feature" feature="ascenso">
                      <AscensionPage />
                    </TrialGate>
                  }
                />
                <Route
                  path="escritura"
                  element={
                    <TrialGate rule="feature" feature="escritura">
                      <HandwritingPage />
                    </TrialGate>
                  }
                />
                <Route path="semana" element={<WeekPage />} />
                <Route path="refuerzo/:skill" element={<SkillPage />} />
                {RankUpDemo && <Route path="_demo/ascenso/:to" element={<RankUpDemo />} />}
                {ClassUpDemo && <Route path="_demo/clase/:cls" element={<ClassUpDemo />} />}
                {FirstSealDemo && <Route path="_demo/primer-sello" element={<FirstSealDemo />} />}
                {ShareCardDemo && <Route path="_demo/tarjeta" element={<ShareCardDemo />} />}
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            {accountStatus === 'signedIn' && legalPending && !location.pathname.startsWith('/legal') && <LegalConsent />}
            {accountStatus === 'conflict' && location.pathname !== '/cuenta' && <AccountConflict />}
            <ClassUpOverlay />
          </Suspense>
          <Toaster
            position="top-center"
            offset="calc(env(safe-area-inset-top, 0px) + 12px)"
            toastOptions={{
              style: {
                background: 'var(--c-surface)',
                color: 'var(--c-ink)',
                border: '1px solid var(--c-line)',
                borderRadius: '1rem',
                fontFamily: 'var(--font-sans)',
              },
            }}
          />
        </IconContext.Provider>
      </ImmersionProvider>
    </MotionConfig>
  );
}
