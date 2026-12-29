import { useT } from '@/i18n/Tx';
import { SpeakerHigh, SpeakerSimpleSlash } from '@phosphor-icons/react';
import { useState } from 'react';
import { hasClip, speak, ttsSupported } from '@/core/audio';
import { useProfile } from '@/hooks/useProfile';
import { cn } from './ui/cn';

interface Props {
  text: string;
  locale: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
  /** velocidad relativa a la del perfil (p. ej. 0.7 para "lento") */
  slow?: boolean;
  /** lectura de la palabra, para los caracteres con varias (还 hái / huán) */
  reading?: string;
}

// sm es visualmente compacto pero su área táctil llega a 44px con el pseudo-elemento
const SIZES = { sm: "size-9 relative after:absolute after:-inset-1 after:content-['']", md: 'size-11', lg: 'size-16' } as const;
const ICON = { sm: 18, md: 22, lg: 30 } as const;

export function SpeakButton({ text, locale, size = 'md', className, label: given, slow, reading }: Props) {
  const tr = useT();
  const label = given ?? tr('Escuchar');
  const profile = useProfile();
  const [playing, setPlaying] = useState(false);
  // con audio pregrabado suena aunque el navegador no tenga voz
  const supported = ttsSupported() || hasClip(text, locale);

  return (
    <button
      type="button"
      aria-label={supported ? label : 'Audio no disponible en este navegador'}
      title={supported ? label : 'Audio no disponible en este navegador'}
      disabled={!supported}
      data-speak=""
      onClick={(e) => {
        e.stopPropagation();
        setPlaying(true);
        const rate = (profile?.voiceRate ?? 0.9) * (slow ? 0.7 : 1);
        speak(text, locale, { rate, reading, onEnd: () => setPlaying(false) });
      }}
      className={cn(
        'pressable inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent',
        'disabled:bg-sunken disabled:text-ink-3',
        playing && 'ring-2 ring-accent/40',
        SIZES[size],
        className,
      )}
    >
      {supported ? <SpeakerHigh size={ICON[size]} weight="fill" /> : <SpeakerSimpleSlash size={ICON[size]} />}
    </button>
  );
}
