import { CARD_H, CARD_W, SAFE_BOTTOM, SAFE_TOP, TEXT_MAX, cardTexts, type ShareCard } from './card';

/** Lo que el dibujo necesita de un contexto 2D (así las pruebas usan uno de mentira que registra el texto). */
export type Ctx = Pick<
  CanvasRenderingContext2D,
  | 'fillStyle'
  | 'strokeStyle'
  | 'lineWidth'
  | 'font'
  | 'textAlign'
  | 'textBaseline'
  | 'globalAlpha'
  | 'fillRect'
  | 'strokeRect'
  | 'fillText'
  | 'measureText'
  | 'drawImage'
  | 'save'
  | 'restore'
  | 'translate'
  | 'rotate'
  | 'setLineDash'
  | 'beginPath'
  | 'roundRect'
  | 'stroke'
  | 'fill'
> & { letterSpacing?: string };

export interface CardColors {
  bg: string;
  surface: string;
  line: string;
  ink: string;
  ink2: string;
  ink3: string;
  green: string;
  seal: string;
}

export interface CardAssets {
  /** estampado del rango (o el de Seki en la semanal) */
  imprint: CanvasImageSource;
  /** capas de la mascota del material, de abajo arriba (pies y cuerpo) */
  mascot: CanvasImageSource[];
  /** accesorio de la clase, dibujado con un margen de 20 % a cada lado para que no se corte */
  accessory?: CanvasImageSource;
  emblem: CanvasImageSource;
  wordmark: CanvasImageSource;
  /** ancho / alto de la palabra «Seki» */
  wordmarkRatio: number;
}

export const SERIF = "'Source Serif 4 Variable', 'Source Serif 4', Georgia, serif";
// con Noto Sans SC de respaldo: el nombre del idioma puede traer caracteres chinos («中文»)
export const SANS = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', 'Noto Sans SC', system-ui, sans-serif";
export const HAN = "'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";

const hasHan = (s: string) => /[\u3400-\u9fff]/.test(s);
const CX = CARD_W / 2;

interface TextStyle {
  size: number;
  min: number;
  weight: number | string;
  family: string;
  color: string;
  max?: number;
  spacing?: number;
}

/** Encoge la letra hasta que el texto quepa; si ni así, lo parte en dos renglones por un guion o un espacio. */
function layout(ctx: Ctx, text: string, o: TextStyle): { lines: string[]; size: number } {
  const max = o.max ?? TEXT_MAX;
  ctx.letterSpacing = `${o.spacing ?? 0}px`;
  const set = (s: number) => (ctx.font = `${o.weight} ${s}px ${o.family}`);
  let size = o.size;
  set(size);
  while (size > o.min && ctx.measureText(text).width > max) set((size -= 2));
  if (ctx.measureText(text).width <= max) return { lines: [text], size };
  // dos renglones: se corta lo más cerca posible de la mitad
  const cuts = [...text.matchAll(/[- ]/g)].map((m) => m.index + (m[0] === '-' ? 1 : 0));
  const mid = text.length / 2;
  const at = cuts.sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid))[0] ?? Math.ceil(mid);
  const lines = [text.slice(0, at).trim(), text.slice(at).trim()];
  size = Math.min(o.size, 76);
  set(size);
  while (size > 24 && lines.some((l) => ctx.measureText(l).width > max)) set((size -= 2));
  return { lines, size };
}

/** Escribe centrado con `layout`; devuelve la línea base del último renglón. */
function fitText(ctx: Ctx, text: string, y: number, o: TextStyle): number {
  const { lines, size } = layout(ctx, text, o);
  ctx.fillStyle = o.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${o.spacing ?? 0}px`;
  ctx.font = `${o.weight} ${size}px ${o.family}`;
  lines.forEach((l, i) => ctx.fillText(l, CX, y + i * size * 1.08));
  ctx.letterSpacing = '0px';
  return y + (lines.length - 1) * size * 1.08;
}

function frame(ctx: Ctx, c: CardColors) {
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  // hoja de papel con doble filete, dentro de la zona que Instagram deja libre
  const x = 56;
  const y = SAFE_TOP + 16;
  const w = CARD_W - 2 * x;
  const h = SAFE_BOTTOM - SAFE_TOP - 32;
  ctx.fillStyle = c.surface;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.fill();
  ctx.strokeStyle = c.ink3;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.stroke();
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 16, y + 16, w - 32, h - 32, 16);
  ctx.stroke();
}

/** logo, eslogan y dirección: el pie de todas las tarjetas (de BRAND_TOP hacia abajo) */
export const BRAND_TOP = 1432;
function brand(ctx: Ctx, a: CardAssets, t: { host: string; slogan: string }, c: CardColors) {
  const e = 96;
  const wh = 58;
  const ww = wh * a.wordmarkRatio;
  const gap = 20;
  const x = CX - (e + gap + ww) / 2;
  ctx.drawImage(a.emblem, x, BRAND_TOP, e, e);
  ctx.drawImage(a.wordmark, x + e + gap, BRAND_TOP + (e - wh) / 2 - 4, ww, wh);
  fitText(ctx, t.slogan, 1576, { size: 32, min: 24, weight: 'italic 500', family: SERIF, color: c.ink2 });
  fitText(ctx, t.host, 1620, { size: 26, min: 20, weight: 500, family: SANS, color: c.ink3 });
}

function rotated(ctx: Ctx, img: CanvasImageSource, cx: number, cy: number, size: number, deg: number, alpha = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** Dibuja la tarjeta completa. No carga nada: fuentes e imágenes llegan listas (ver assets.ts). */
export function drawCard(ctx: Ctx, card: ShareCard, a: CardAssets, c: CardColors) {
  const t = cardTexts(card);
  frame(ctx, c);
  fitText(ctx, t.eyebrow, 372, { size: 30, min: 22, weight: 700, family: SANS, color: c.green, spacing: 6 });

  if (card.kind === 'week') {
    fitText(ctx, t.title, 520, { size: 132, min: 80, weight: 700, family: SERIF, color: c.ink });
    // siete casillas: las de los días estudiados llevan el sello
    const box = 112;
    const gap = 16;
    const x0 = CX - (7 * box + 6 * gap) / 2;
    const y0 = 600;
    card.days.slice(0, 7).forEach((on, i) => {
      const x = x0 + i * (box + gap);
      if (on) rotated(ctx, a.imprint, x + box / 2, y0 + box / 2, box + 10, [-6, 4, -3, 7, -5, 3, -8][i]);
      else {
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.roundRect(x + 4, y0 + 4, box - 8, box - 8, 18);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.font = `600 28px ${SANS}`;
      ctx.fillStyle = on ? c.ink2 : c.ink3;
      ctx.textAlign = 'center';
      ctx.fillText(DAYS[i], x + box / 2, y0 + box + 44);
    });
    // cifras en dos columnas
    const stats = t.stats ?? [];
    const colW = 400;
    stats.forEach((s, i) => {
      // la última, si queda sola en su renglón, va centrada
      const alone = stats.length % 2 === 1 && i === stats.length - 1;
      const cx = alone ? CX : CX + (i % 2 === 0 ? -colW / 2 : colW / 2);
      const y = 950 + Math.floor(i / 2) * 190;
      ctx.textAlign = 'center';
      ctx.fillStyle = c.ink;
      ctx.font = `700 96px ${SERIF}`;
      ctx.fillText(s.value, cx, y);
      ctx.fillStyle = c.ink2;
      ctx.font = `500 32px ${SANS}`;
      ctx.fillText(s.label, cx, y + 50);
    });
    ctx.fillStyle = c.seal;
    ctx.fillRect(CX - 60, 1262, 120, 5);
    fitText(ctx, t.line, 1332, { size: 44, min: 30, weight: 600, family: SANS, color: c.ink });
    fitText(ctx, t.footer, 1388, { size: 32, min: 24, weight: 500, family: SANS, color: c.ink3 });
    brand(ctx, a, t, c);
    return;
  }

  if (t.tag) fitText(ctx, t.tag, 424, { size: 26, min: 20, weight: 600, family: SANS, color: c.ink3, spacing: 5 });
  const han = hasHan(t.title);
  const style: TextStyle = {
    size: han ? 112 : 96,
    min: 60,
    weight: 700,
    family: han ? HAN : SERIF,
    color: c.ink,
    spacing: han ? 8 : 0,
  };
  // con el título en dos renglones todo sube y se aprieta un poco, para no pisar el logo
  const two = layout(ctx, t.title, style).lines.length > 1;
  const up = two ? 56 : 0;
  // el estampado manda; la mascota del material se asoma a su derecha
  rotated(ctx, a.imprint, CX - 50, 740 - up, (card.kind === 'class' ? 470 : 540) - (two ? 50 : 0), -6);
  const mw = two ? 220 : 250;
  const mx = CX + 170;
  const my = 760 - up - (two ? 10 : 0);
  // la ilustración mide 510 × 600 sobre un lienzo de 100 × 120: sobresale un 1 % a cada lado
  for (const layer of a.mascot) ctx.drawImage(layer, mx - mw * 0.01, my, mw * 1.02, mw * 1.2);
  if (a.accessory) ctx.drawImage(a.accessory, mx - mw * 0.2, my - mw * 0.2, mw * 1.4, mw * 1.6);
  const y = fitText(ctx, t.title, 1136 - up * 1.4, style);
  let next = y + (two ? 60 : 72);
  if (t.subtitle) {
    fitText(ctx, t.subtitle, next, { size: two ? 38 : 44, min: 28, weight: 500, family: SERIF, color: c.ink2 });
    next += two ? 52 : 62;
  }
  ctx.fillStyle = c.seal;
  ctx.fillRect(CX - 60, next - 18, 120, 5);
  fitText(ctx, t.line, next + (two ? 54 : 62), { size: two ? 42 : 48, min: 30, weight: 600, family: SANS, color: c.ink });
  fitText(ctx, t.footer, next + (two ? 102 : 118), { size: two ? 28 : 32, min: 24, weight: 500, family: SANS, color: c.ink3 });
  brand(ctx, a, t, c);
}
