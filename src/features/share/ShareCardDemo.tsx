import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { renderCard } from './assets';
import type { ShareCard } from './card';

const D = new Date(2026, 11, 23);
const CASES: Record<string, ShareCard> = {
  zh: { kind: 'rank', langId: 'zh', langName: 'Chino mandarín', langNative: '中文', rank: 2, cls: 0, level: 'HSK 2', date: D },
  de: { kind: 'class', langId: 'de', langName: 'Alemán', langNative: 'Deutsch', rank: 1, cls: 5, date: D, name: 'Camilo' },
  fr: { kind: 'class', langId: 'fr', langName: 'Francés', langNative: 'Français', rank: 1, cls: 5, date: D },
  en: { kind: 'rank', langId: 'en', langName: 'Inglés', langNative: 'English', rank: 4, cls: 0, level: 'B2', date: D },
  pt: { kind: 'rank', langId: 'pt', langName: 'Portugués', langNative: 'Português', rank: 5, cls: 0, date: D },
  primero: { kind: 'first', langId: 'de', langName: 'Alemán', langNative: 'Deutsch', rank: 0, cls: 0, date: D },
  semana: {
    kind: 'week',
    from: new Date(2026, 11, 14),
    date: new Date(2026, 11, 20),
    days: [true, true, false, true, true, false, true],
    minutes: 96,
    lessons: 11,
    words: 74,
    reviews: 312,
    langs: ['Chino mandarín', 'Alemán'],
    rank: 2,
  },
};

/** solo en desarrollo (ver App.tsx): la tarjeta para compartir con datos de ejemplo; /_demo/tarjeta?caso=zh|de|fr|en|pt|semana */
export function ShareCardDemo() {
  const [params] = useSearchParams();
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const caso = params.get('caso') ?? 'zh';
  useEffect(() => {
    let alive = true;
    void renderCard(CASES[caso] ?? CASES.zh).then((canvas) => {
      if (!alive || !host.current) return;
      canvas.id = 'tarjeta';
      canvas.style.width = '360px';
      host.current.replaceChildren(canvas);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [caso]);
  return <div ref={host} data-ready={ready} className="flex min-h-dvh items-center justify-center bg-sunken p-4" />;
}
