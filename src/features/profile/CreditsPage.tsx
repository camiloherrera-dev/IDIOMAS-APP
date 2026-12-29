import { ArrowLeft } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { IconButton } from '@/components/ui/IconButton';

interface Credit {
  name: string;
  /** para qué se usa en Seki */
  use: string;
  author: string;
  license: string;
  url?: string;
}

const VOICES: Credit[] = [
  {
    name: 'Kokoro',
    use: 'Voces del chino, el portugués y el inglés; voz de respaldo del francés (ff_siwis)',
    author: 'hexgrad, ejecutado con sherpa-onnx (k2-fsa)',
    license: 'Apache 2.0',
    url: 'https://huggingface.co/hexgrad/Kokoro-82M',
  },
  {
    name: 'Piper · thorsten',
    use: 'Voz masculina del alemán',
    author: 'Thorsten Müller (Thorsten-Voice) y el proyecto Piper (Rhasspy)',
    license: 'CC0 1.0',
    url: 'https://www.thorsten-voice.de',
  },
  {
    name: 'Piper · kerstin',
    use: 'Voz femenina del alemán',
    author: 'dataset-voice-kerstin y el proyecto Piper (Rhasspy)',
    license: 'CC0 1.0',
    url: 'https://github.com/rhasspy/piper',
  },
  {
    name: 'Piper · karlsson y eva_k',
    use: 'Voces de respaldo del alemán',
    author: 'Entrenadas con el M-AILABS Speech Dataset',
    license: 'Licencia de M-AILABS (permite uso comercial; aviso abajo)',
    url: 'https://www.caito.de/2019/01/03/the-m-ailabs-speech-dataset/',
  },
  {
    name: 'Piper · siwis',
    use: 'Voz principal del francés',
    author:
      'Entrenada con la SIWIS French Speech Synthesis Database (P.-E. Honnet, A. Lazaridis, P. N. Garner y J. Yamagishi) y el proyecto Piper (Rhasspy)',
    license: 'CC BY 4.0',
    url: 'https://huggingface.co/rhasspy/piper-voices/tree/main/fr/fr_FR/siwis',
  },
  {
    name: 'NVIDIA Magpie TTS Multilingual',
    use: 'Voz masculina de los diálogos en francés',
    author: 'NVIDIA',
    license: 'NVIDIA Open Model License',
    url: 'https://huggingface.co/nvidia/magpie_tts_multilingual_357m',
  },
];

const OTHERS: Credit[] = [
  {
    name: 'Hanzi Writer',
    use: 'Animación y práctica de los trazos del chino',
    author: 'David Chanin',
    license: 'MIT',
    url: 'https://hanziwriter.org',
  },
  {
    name: 'Make Me a Hanzi',
    use: 'Datos de los trazos de cada carácter',
    author: 'Shaunak Kishore, a partir de fuentes de Arphic Technology',
    license: 'Arphic Public License',
    url: 'https://github.com/skishore/makemeahanzi',
  },
  {
    name: 'FSRS (ts-fsrs)',
    use: 'Cálculo del repaso espaciado',
    author: 'Open Spaced Repetition',
    license: 'MIT',
    url: 'https://github.com/open-spaced-repetition/ts-fsrs',
  },
  {
    name: 'CMU Pronouncing Dictionary',
    use: 'Pronunciación (AFI) de las palabras del inglés',
    author: 'Carnegie Mellon University',
    license: 'BSD de 2 cláusulas',
    url: 'https://github.com/cmusphinx/cmudict',
  },
  {
    name: 'NGSL 1.2 y NAWL 1.2',
    use: 'Guía para elegir el vocabulario del inglés',
    author: 'C. Browne, B. Culligan y J. Phillips',
    license: 'CC BY-SA 4.0',
    url: 'https://www.newgeneralservicelist.com',
  },
  {
    name: 'FrequencyWords',
    use: 'Consulta de frecuencia para elegir el vocabulario del portugués y del francés',
    author: 'Hermit Dave, a partir de OpenSubtitles',
    license: 'CC BY-SA 4.0',
    url: 'https://github.com/hermitdave/FrequencyWords',
  },
  { name: 'Plus Jakarta Sans', use: 'Tipografía de la app', author: 'Tokotype', license: 'SIL Open Font License 1.1' },
  { name: 'Source Serif 4', use: 'Títulos', author: 'Adobe', license: 'SIL Open Font License 1.1' },
  { name: 'Noto Sans SC', use: 'Caracteres chinos', author: 'Google', license: 'SIL Open Font License 1.1' },
  { name: 'Phosphor Icons', use: 'Iconos', author: 'Phosphor Icons', license: 'MIT', url: 'https://phosphoricons.com' },
  { name: 'Dexie', use: 'Guardado en el teléfono', author: 'David Fahlander', license: 'Apache 2.0', url: 'https://dexie.org' },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="mt-7">
      <h2 className="mb-2 px-1 text-sm font-semibold text-ink-3">{title}</h2>
      {children}
    </section>
  );
}

function CreditList({ items }: { items: Credit[] }) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {items.map((c) => (
        <li key={c.name} className="px-4 py-3.5">
          <p className="font-semibold">
            {c.url ? (
              <a href={c.url} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-2">
                {c.name}
              </a>
            ) : (
              c.name
            )}
          </p>
          <p className="text-sm text-ink-2">{c.use}</p>
          <p className="mt-0.5 text-sm text-ink-3">
            {c.author} · {c.license}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** créditos de terceros, avisos que piden sus licencias y aclaración sobre los exámenes */
export function CreditsPage() {
  const navigate = useNavigate();
  return (
    <div className="pb-10">
      <header className="pt-safe flex items-center gap-1 px-3 pb-1">
        <IconButton label="Volver" onClick={() => navigate(-1)}>
          <ArrowLeft size={22} weight="bold" />
        </IconButton>
      </header>
      <div className="mx-auto max-w-2xl px-5">
        <h1 className="font-hk-serif text-[2rem] leading-tight font-bold tracking-tight">Créditos y licencias</h1>
        <p className="mt-2 text-ink-2">
          Seki se apoya en trabajo de otras personas. Aquí está lo que usa, quién lo hizo y con qué licencia.
        </p>

        <Section title="Voces grabadas">
          <CreditList items={VOICES} />
          <p className="mt-2 px-1 text-sm text-ink-3">
            Son voces sintéticas. Los pocos textos sin audio grabado se leen con la voz de tu navegador o de tu teléfono. Los
            audios de las voces con licencia CC BY se recortaron y se ajustó su volumen.
          </p>
        </Section>

        <Section title="Caracteres, diccionarios, repaso, tipografías e iconos">
          <CreditList items={OTHERS} />
        </Section>

        <Section title="Avisos de licencia">
          <div className="card space-y-4 px-4 py-4 text-sm text-ink-2">
            <div>
              <p className="font-semibold text-ink">M-AILABS Speech Dataset (voces karlsson y eva_k)</p>
              <blockquote lang="en" className="mt-1.5 border-l-2 border-line pl-3 text-ink-3">
                Copyright (c) 2017-2019 by the original creators @ M-AILABS. Copyright (c) 2020 I. Celeste Aurora Solak
                (github.com/i-celeste-aurora). Redistribution and use in any form, including any commercial use, with or without
                modification are permitted. THIS DATA IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS".
              </blockquote>
            </div>
            <div>
              <p className="font-semibold text-ink">Make Me a Hanzi (datos de trazos)</p>
              <p className="mt-1.5 text-ink-3">
                Los datos de trazos derivan de las fuentes AR PL KaitiM GB y AR PL UKai, de Arphic Technology Co., Ltd., y se
                distribuyen bajo la{' '}
                <a
                  href="https://github.com/skishore/makemeahanzi/blob/master/APL/english/ARPHICPL.TXT"
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  Arphic Public License
                </a>
                .
              </p>
            </div>
            <div>
              <p className="font-semibold text-ink">CMU Pronouncing Dictionary (pronunciación del inglés)</p>
              <p className="mt-1.5 text-ink-3" lang="en">
                Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved.
              </p>
            </div>
            <a
              href={`${import.meta.env.BASE_URL}licencias.txt`}
              target="_blank"
              rel="noreferrer"
              className="block font-semibold text-accent underline underline-offset-2"
            >
              Ver el texto completo de todas las licencias
            </a>
          </div>
        </Section>

        <Section title="Sobre los exámenes">
          <div className="card px-4 py-4 text-sm leading-relaxed text-ink-2">
            Seki no está afiliada, patrocinada ni respaldada por los organizadores de ningún examen. HSK, Goethe-Zertifikat,
            Cambridge English, TOEFL, IELTS, DELE, DELF y Celpe-Bras son marcas de sus respectivos dueños. Los nombres se usan
            solo para indicar el nivel al que apunta cada parte del curso, que sigue el Marco Común Europeo de Referencia (MCER) y
            las listas públicas de cada examen. Los simulacros son preparación propia, no exámenes oficiales.
          </div>
        </Section>

        <p className="mt-7 px-1 text-sm text-ink-3">
          El curso, los ejercicios, las ilustraciones y la mascota son de Seki. Las traducciones y los textos todavía no los ha
          revisado un hablante nativo de cada idioma.
        </p>
      </div>
    </div>
  );
}
