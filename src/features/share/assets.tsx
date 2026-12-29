import { renderToStaticMarkup } from 'react-dom/server';
import { SekiEmblem, SekiWordmark } from '@/components/brand/SekiLogo';
import { hankoAsset } from '@/components/hanko/SealStamp';
import { MascotAccessory, mascotBody, mascotFeet } from '@/components/hanko/Mascot';
import { oklchToHex } from '@/core/color';
import { firstSealImage } from '@/core/gamification/firstSeal';
import { RANKS } from '@/core/gamification/ranks';
import { getPalette } from '@/core/palettes';
import { CARD_H, CARD_W, cardTexts, type ShareCard } from './card';
import { HAN, SANS, SERIF, drawCard, type CardAssets, type CardColors } from './draw';

/** La tarjeta usa siempre la identidad de Seki en claro, tenga la persona la paleta que tenga: es publicidad de la marca. */
export function cardColors(): CardColors {
  const p = getPalette('seki')!.light;
  const hex = (k: keyof typeof p) => oklchToHex(p[k] as string);
  return {
    bg: hex('bg'),
    surface: hex('surface'),
    line: hex('line'),
    ink: hex('ink'),
    ink2: hex('ink2'),
    ink3: hex('ink3'),
    green: hex('accent'),
    seal: '#D63F2C',
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${src.slice(0, 60)}`));
    img.src = src;
  });
}

/** un componente SVG de la app convertido en imagen para el lienzo (mismos trazos que en pantalla) */
function svgImage(node: React.ReactElement, px: number, color?: string, viewBox?: string): Promise<HTMLImageElement> {
  let svg = renderToStaticMarkup(node).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  if (color) svg = svg.replaceAll('currentColor', color);
  if (viewBox) svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${viewBox}"`);
  // tamaño grande para que no se vea borroso al ampliarlo
  svg = svg.replace(/ width="[^"]*"/, ` width="${px}"`).replace(/ height="[^"]*"/, '');
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

/** Espera las fuentes que usa la tarjeta (con el texto real, para que bajen los trozos de Noto Sans SC que hagan falta). */
async function loadFonts(card: ShareCard) {
  if (typeof document === 'undefined' || !document.fonts) return;
  const t = cardTexts(card);
  const all = [t.eyebrow, t.title, t.subtitle, t.line, t.footer, t.host, t.slogan].filter(Boolean).join(' ');
  await Promise.allSettled([
    document.fonts.load(`700 96px ${SERIF}`, all),
    document.fonts.load(`500 44px ${SERIF}`, all),
    document.fonts.load(`italic 500 32px ${SERIF}`, t.slogan),
    document.fonts.load(`700 30px ${SANS}`, all),
    document.fonts.load(`600 48px ${SANS}`, all),
    document.fonts.load(`500 32px ${SANS}`, all),
    document.fonts.load(`700 112px ${HAN}`, `${t.title}${t.eyebrow}`),
  ]);
}

export async function loadCardAssets(card: ShareCard, colors: CardColors): Promise<CardAssets> {
  const rank = Math.max(0, Math.min(card.rank, RANKS.length - 1));
  const cls = card.kind === 'week' ? 0 : card.cls;
  const [imprint, feet, body, accessory, emblem, wordmark] = await Promise.all([
    loadImage(
      hankoAsset(
        card.kind === 'week' ? 'imprint.webp' : card.kind === 'first' ? firstSealImage(card.langId) : `imprint-rank-${rank}.webp`,
      ),
    ),
    loadImage(mascotFeet(rank)),
    loadImage(mascotBody(rank)),
    // el accesorio es un SVG de trazos; se amplía el lienzo para que el gorro o el pincel no se corten
    cls > 0 ? svgImage(<MascotAccessory cls={cls} size={500} />, 700, undefined, '-20 -20 140 160') : undefined,
    svgImage(<SekiEmblem size={400} title="" />, 400),
    svgImage(<SekiWordmark height={300} title="" />, 600, colors.ink),
    loadFonts(card),
  ]);
  return {
    imprint,
    mascot: [feet, body],
    accessory,
    emblem,
    wordmark,
    wordmarkRatio: wordmark.naturalWidth / wordmark.naturalHeight,
  };
}

/** Dibuja la tarjeta en un lienzo nuevo de 1080 × 1920. */
export async function renderCard(card: ShareCard): Promise<HTMLCanvasElement> {
  const colors = cardColors();
  const assets = await loadCardAssets(card, colors);
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  drawCard(canvas.getContext('2d')!, card, assets, colors);
  return canvas;
}

export const cardBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/png'),
  );
