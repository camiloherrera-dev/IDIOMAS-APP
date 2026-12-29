import { CaretRight, Check } from '@phosphor-icons/react';
import { useState, type CSSProperties } from 'react';
import { cn } from '@/components/ui/cn';
import { Sheet } from '@/components/ui/Sheet';
import { AUTO_PALETTE, BASE_TONES, DEFAULT_PALETTE, getPalette, PALETTE_GROUPS, PALETTES, type Palette } from '@/core/palettes';
import type { LanguagePack } from '@/core/types';
import { updateProfile } from '@/db';

/** variables de la muestra: --sl-* en claro y --sd-* en oscuro (ver .palette-swatch en index.css) */
function swatchStyle(p: Palette | undefined, lang: LanguagePack): CSSProperties {
  const l = p?.light ?? { ...BASE_TONES.light, accent: lang.theme.accent, secondary: lang.theme.secondary };
  const d = p?.dark ?? { ...BASE_TONES.dark, accent: lang.theme.accentDark, secondary: lang.theme.secondary };
  const v: Record<string, string> = {};
  for (const [k, light, dark] of [
    ['bg', l.bg, d.bg],
    ['surface', l.surface, d.surface],
    ['line', l.line, d.line],
    ['ink', l.ink, d.ink],
    ['ink3', l.ink3, d.ink3],
    ['accent', l.accent, d.accent],
    ['secondary', l.secondary, d.secondary],
  ] as const) {
    v[`--sl-${k}`] = light;
    v[`--sd-${k}`] = dark;
  }
  if (p?.light.edge) v['--sl-edge'] = p.light.edge;
  if (p?.dark.edge) v['--sd-edge'] = p.dark.edge;
  return v as CSSProperties;
}

/** miniatura: fondo, una tarjeta con un botón de acento y un punto del color secundario */
function Swatch({ p, lang, glyph, small }: { p: Palette | undefined; lang: LanguagePack; glyph: string; small?: boolean }) {
  return (
    <span
      aria-hidden
      style={swatchStyle(p, lang)}
      className={cn(
        'palette-swatch flex shrink-0 items-end overflow-hidden rounded-[0.85rem] bg-[var(--s-bg)] shadow-[inset_0_0_0_1px_var(--s-line)]',
        small ? 'size-10 p-1.5' : 'h-[4.5rem] w-full p-2',
      )}
    >
      <span className="flex w-full items-center gap-1.5 rounded-[0.6rem] bg-[var(--s-surface)] p-1.5 shadow-[inset_0_0_0_1px_var(--s-edge),0_1px_2px_oklch(0_0_0/0.08)]">
        {!small && (
          <span
            lang={p?.group === 'zh' ? 'zh' : undefined}
            className="text-[0.8rem] leading-none font-bold text-[var(--s-accent)]"
          >
            {glyph}
          </span>
        )}
        <span className={cn('rounded-full bg-[var(--s-accent)]', small ? 'h-2 flex-1' : 'ml-auto h-2.5 w-8')} />
        <span className={cn('rounded-full bg-[var(--s-secondary)]', small ? 'size-2' : 'size-2.5')} />
      </span>
    </span>
  );
}

const GLYPH: Record<string, string> = { zh: '字', pt: 'Aa', de: 'Ää', en: 'Aa', fr: 'Éé' };

/**
 * Rejilla de paletas (radiogroup): «Automática» y las de cada idioma, primero las del idioma que estudias.
 * La usan la hoja de Ajustes y la bienvenida.
 */
export function PaletteGrid({
  value,
  lang,
  onChange,
}: {
  value: string | undefined;
  lang: LanguagePack;
  onChange: (id: string) => void;
}) {
  const selected = getPalette(value)?.id ?? AUTO_PALETTE;
  const groups = [...PALETTE_GROUPS].sort((a, b) => Number(b.id === lang.id) - Number(a.id === lang.id));

  const Option = ({
    id,
    p,
    title,
    subtitle,
    glyph,
  }: {
    id: string;
    p: Palette | undefined;
    title: string;
    subtitle: string;
    glyph: string;
  }) => {
    const active = selected === id;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={active}
        aria-label={`${title}. ${subtitle}`}
        onClick={() => onChange(id)}
        className={cn(
          'pressable relative flex min-h-11 flex-col gap-2 rounded-[var(--radius-control)] p-2 text-left',
          active ? 'bg-accent-soft shadow-[inset_0_0_0_2px_var(--c-accent)]' : 'bg-sunken/60 hover:bg-sunken',
        )}
      >
        <Swatch p={p} lang={lang} glyph={glyph} />
        <span className="min-w-0 px-0.5">
          <span className="block truncate text-sm font-semibold text-ink">{title}</span>
          <span className="block truncate text-xs text-ink-3">{subtitle}</span>
        </span>
        {active && (
          <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-accent text-accent-ink">
            <Check size={12} weight="bold" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div role="radiogroup" aria-label="Paleta de colores" className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-2.5">
        {PALETTES.filter((p) => p.group === null).map((p) => (
          <Option
            key={p.id}
            id={p.id}
            p={p}
            title={p.name}
            subtitle={p.id === DEFAULT_PALETTE ? 'La de Seki' : 'Verde de bosque'}
            glyph={GLYPH[lang.id] ?? 'Aa'}
          />
        ))}
        <Option
          id={AUTO_PALETTE}
          p={undefined}
          title="Automática"
          subtitle="El color de cada idioma"
          glyph={GLYPH[lang.id] ?? 'Aa'}
        />
      </div>
      {groups.map((g) => (
        <section key={g.id} aria-label={g.title}>
          <h3 className="mb-2 px-1 text-sm font-semibold text-ink-3">{g.title}</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {PALETTES.filter((p) => p.group === g.id).map((p) => (
              <Option key={p.id} id={p.id} p={p} title={p.name} subtitle={p.native} glyph={GLYPH[g.id ?? ''] ?? 'Aa'} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** fila de Ajustes que abre el selector de paletas */
export function PalettePicker({ value, lang }: { value: string | undefined; lang: LanguagePack }) {
  const [open, setOpen] = useState(false);
  const current = getPalette(value);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pressable flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sunken/60"
      >
        <Swatch p={current} lang={lang} glyph="" small />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Paleta de colores</span>
          <span className="block truncate text-sm text-ink-3">
            {current ? `${current.name} · ${current.native}` : `Automática · el color de ${lang.name.toLowerCase()}`}
          </span>
        </span>
        <CaretRight size={18} weight="bold" className="text-ink-3" />
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Paleta de colores">
        <p className="px-2 pb-4 text-sm text-ink-2">
          Cambia el fondo, las tarjetas y el color de acento. Cualquiera sirve con cualquier idioma, en modo claro y oscuro.
        </p>
        <div className="pb-4">
          <PaletteGrid value={value} lang={lang} onChange={(id) => void updateProfile({ palette: id })} />
        </div>
      </Sheet>
    </>
  );
}
