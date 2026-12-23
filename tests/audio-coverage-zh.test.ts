/**
 * Audio pregrabado del chino en la escucha: un diálogo solo suena con las voces grabadas si TODOS sus turnos
 * (y la pregunta) están en public/audio/zh/manifest.json; con que falte uno, la app lo lee entero con la voz
 * del navegador, que es la robótica. Aquí se exige que no falte ninguno.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clipKey } from '@/core/audio';

const DIR = 'src/languages/zh/content/units';
const PITCH = { F: 1.15, M: 0.85, N: 1 } as const;
const manifest = JSON.parse(readFileSync('public/audio/zh/manifest.json', 'utf8')) as Record<string, string>;

interface Turn {
  s: keyof typeof PITCH;
  text: string;
}
interface Dialogue {
  type: 'dialogue';
  turns: Turn[];
  question: string;
  questionFirst?: boolean;
}

function dialogues(o: unknown, out: Dialogue[] = []): Dialogue[] {
  if (Array.isArray(o)) o.forEach((x) => dialogues(x, out));
  else if (o && typeof o === 'object') {
    if ((o as Dialogue).type === 'dialogue' && Array.isArray((o as Dialogue).turns)) out.push(o as Dialogue);
    Object.values(o).forEach((x) => dialogues(x, out));
  }
  return out;
}

describe('audio pregrabado del chino', () => {
  it('todos los diálogos de escucha tienen grabados todos sus turnos y la pregunta', () => {
    const missing: string[] = [];
    let total = 0;
    for (const f of readdirSync(DIR).filter((n) => n.endsWith('.json'))) {
      for (const d of dialogues(JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')))) {
        total++;
        const parts = [
          ...d.turns.map((t) => ({ text: t.text, pitch: PITCH[t.s] })),
          ...(d.questionFirst ? [] : [{ text: d.question, pitch: 1 }]),
        ];
        for (const p of parts) {
          const k = clipKey(p.text, 'zh-CN');
          if (!manifest[p.pitch === 1 ? k : `${k}|p${p.pitch}`]) missing.push(`${f}: ${p.text.slice(0, 30)}`);
        }
      }
    }
    expect(total).toBeGreaterThan(200);
    expect(missing).toEqual([]);
  });
});
