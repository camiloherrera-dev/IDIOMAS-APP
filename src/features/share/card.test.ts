import { describe, expect, it } from 'vitest';
import { CLASSES, RANKS } from '@/core/gamification/ranks';
import { CARD_W, SAFE_BOTTOM, SAFE_TOP, TEXT_MAX, cardTexts, longDate, weekRange, type ShareCard, type WeekCard } from './card';
import { BRAND_TOP, drawCard, type CardAssets, type CardColors, type Ctx } from './draw';

const LANGS = [
  { id: 'zh', name: 'Chino mandarín', native: '中文', level: 'HSK 2' },
  { id: 'de', name: 'Alemán', native: 'Deutsch', level: 'A2' },
  { id: 'pt', name: 'Portugués', native: 'Português', level: 'A2' },
  { id: 'en', name: 'Inglés', native: 'English', level: 'A2' },
  { id: 'fr', name: 'Francés', native: 'Français', level: 'A2' },
];
const COLORS = Object.fromEntries(
  ['bg', 'surface', 'line', 'ink', 'ink2', 'ink3', 'green', 'seal'].map((k) => [k, '#000']),
) as unknown as CardColors;
const ASSETS = {
  imprint: {},
  mascot: [{}, {}],
  accessory: {},
  emblem: {},
  wordmark: {},
  wordmarkRatio: 2,
} as unknown as CardAssets;

/** contexto de mentira: mide el texto de forma pesimista (más ancho que las fuentes reales) y anota lo que se escribe */
function fakeCtx() {
  const texts: { text: string; x: number; y: number; width: number; size: number }[] = [];
  const images: { x: number; y: number; w: number; h: number }[] = [];
  let origin = { x: 0, y: 0 };
  const size = (font: string) => Number(/(\d+)px/.exec(font)?.[1] ?? 0);
  const width = (font: string, text: string, spacing: string) =>
    [...text].reduce((w, ch) => w + (/[\u3400-\u9fff]/.test(ch) ? 1.02 : /[A-ZÁÉÍÓÚÑ]/.test(ch) ? 0.72 : 0.6) * size(font), 0) +
    text.length * parseFloat(spacing || '0');
  const ctx = {
    font: '',
    letterSpacing: '0px',
    measureText(text: string) {
      return { width: width(ctx.font, text, ctx.letterSpacing) };
    },
    fillText(text: string, x: number, y: number) {
      texts.push({
        text,
        x: x + origin.x,
        y: y + origin.y,
        width: width(ctx.font, text, ctx.letterSpacing),
        size: size(ctx.font),
      });
    },
    drawImage(_i: unknown, x: number, y: number, w: number, h: number) {
      images.push({ x: x + origin.x, y: y + origin.y, w, h });
    },
    translate(x: number, y: number) {
      origin = { x: origin.x + x, y: origin.y + y };
    },
    save() {},
    restore() {
      origin = { x: 0, y: 0 };
    },
  };
  const noop = () => {};
  return {
    ctx: new Proxy(ctx, {
      get: (t, k) => (k in t ? t[k as keyof typeof t] : noop),
      set: (t, k, v) => ((t[k as keyof typeof t] = v as never), true),
    }) as unknown as Ctx,
    texts,
    images,
  };
}

function check(card: ShareCard, label: string) {
  const { ctx, texts, images } = fakeCtx();
  drawCard(ctx, card, ASSETS, COLORS);
  expect(texts.length, label).toBeGreaterThan(3);
  for (const t of texts) {
    // nada se corta: cada renglón cabe en el ancho de texto y queda dentro de la zona libre de Instagram
    expect(t.width, `${label}: «${t.text}» mide ${Math.round(t.width)}`).toBeLessThanOrEqual(TEXT_MAX + 1);
    expect(t.y - t.size, `${label}: «${t.text}» arriba`).toBeGreaterThanOrEqual(SAFE_TOP);
    expect(t.y, `${label}: «${t.text}» abajo`).toBeLessThanOrEqual(SAFE_BOTTOM);
    expect(t.size, `${label}: «${t.text}» letra`).toBeGreaterThanOrEqual(20);
  }
  // los renglones no se pisan, y el texto del logro termina antes del logo
  const rows = [...new Map(texts.map((t) => [t.y, t])).values()].sort((a, b) => a.y - b.y);
  for (let i = 1; i < rows.length; i++)
    expect(rows[i].y - rows[i].size * 0.78, `${label}: «${rows[i].text}» pisa a «${rows[i - 1].text}»`).toBeGreaterThanOrEqual(
      rows[i - 1].y,
    );
  const body = rows.filter((t) => t.y < 1560);
  expect(body[body.length - 1].y, `${label}: el pie pisa el logo`).toBeLessThanOrEqual(BRAND_TOP - 20);
  for (const i of images) {
    expect(i.x + Math.min(0, i.w), label).toBeGreaterThanOrEqual(-i.w); // las giradas se dibujan centradas
    expect(Math.abs(i.x) + i.w / 2, label).toBeLessThanOrEqual(CARD_W);
  }
  return texts;
}

describe('tarjeta para compartir', () => {
  it('cabe en 1080 × 1920 con todos los títulos, en los cinco idiomas', () => {
    for (const l of LANGS)
      for (let rank = 0; rank < RANKS.length; rank++)
        for (let cls = 0; cls < CLASSES.length; cls++)
          for (const kind of ['rank', 'class', 'first'] as const)
            check(
              {
                kind,
                langId: l.id,
                langName: l.name,
                langNative: l.native,
                rank,
                cls,
                level: rank > 0 && rank < 5 ? l.level : undefined,
                date: new Date(2026, 11, 23),
                name: 'María Fernanda',
              },
              `${l.id} ${kind} ${rank}/${cls}`,
            );
  });

  it('dice algo que se entiende sin conocer la app, sin «certificado» ni «oficial»', () => {
    const base = { langId: 'de', langName: 'Alemán', langNative: 'Deutsch', date: new Date(2026, 11, 23) };
    expect(cardTexts({ ...base, kind: 'rank', rank: 2, cls: 0, level: 'A2' }).line).toBe('Aprobé A2 de alemán');
    expect(cardTexts({ ...base, kind: 'rank', rank: 5, cls: 0 }).line).toBe('Gané el Sello de Oro en alemán');
    expect(cardTexts({ ...base, kind: 'rank', rank: 0, cls: 0 }).line).toBe('Empecé a aprender alemán');
    expect(cardTexts({ ...base, kind: 'class', rank: 1, cls: 5 }).line).toBe('Subí a Guardasellos en alemán');
    expect(cardTexts({ ...base, kind: 'first', rank: 0, cls: 0 }).line).toBe('Empecé a aprender alemán');
    const t = cardTexts({ ...base, kind: 'class', rank: 1, cls: 5 });
    expect(t.title).toBe('Bambus-Siegelbewahrer');
    expect(t.subtitle).toBe('Guardasellos de Bambú');
    for (const v of Object.values(t)) if (typeof v === 'string') expect(v).not.toMatch(/certificad|oficial/i);
  });

  it('el nombre solo sale si se pide, y nunca hay un correo', () => {
    const base = {
      kind: 'rank',
      langId: 'zh',
      langName: 'Chino mandarín',
      langNative: '中文',
      rank: 1,
      cls: 0,
      date: new Date(2026, 0, 5),
    } as const;
    expect(cardTexts(base).footer).toBe('5 de enero de 2026');
    expect(cardTexts({ ...base, name: ' Camilo ' }).footer).toBe('Camilo · 5 de enero de 2026');
  });

  it('la semanal no se llena de ceros y cabe', () => {
    const week: WeekCard = {
      kind: 'week',
      from: new Date(2026, 11, 14),
      date: new Date(2026, 11, 20),
      days: [true, false, false, false, false, false, false],
      minutes: 7,
      lessons: 1,
      words: 0,
      reviews: 0,
      langs: ['Chino mandarín'],
      rank: 0,
    };
    const t = cardTexts(week);
    expect(t.title).toBe('1 de 7 días');
    expect(t.stats).toEqual([
      { value: '7', label: 'minutos' },
      { value: '1', label: 'lección' },
    ]);
    expect(t.line).toBe('Estudié chino un día');
    check(week, 'semana corta');
    check(
      {
        ...week,
        days: Array(7).fill(true),
        minutes: 1240,
        lessons: 48,
        words: 365,
        reviews: 2100,
        langs: ['Chino mandarín', 'Alemán', 'Portugués', 'Inglés', 'Francés'],
      },
      'semana llena',
    );
  });

  it('las fechas cruzan bien el mes y el año', () => {
    expect(longDate(new Date(2026, 11, 31))).toBe('31 de diciembre de 2026');
    expect(weekRange(new Date(2026, 11, 14))).toBe('14 – 20 de diciembre');
    expect(weekRange(new Date(2026, 10, 30))).toBe('30 de noviembre – 6 de diciembre');
    expect(weekRange(new Date(2026, 11, 28))).toBe('28 de diciembre – 3 de enero');
  });
});
