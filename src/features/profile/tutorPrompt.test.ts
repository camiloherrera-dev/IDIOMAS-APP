import { describe, expect, it } from 'vitest';
import { languages } from '@/languages';
import { tutorPrompt } from './tutorPrompt';

describe('prompt del tutor', () => {
  it('existe para cada idioma, nombra el idioma y trae el cierre', () => {
    expect(languages.length).toBeGreaterThan(0);
    for (const lang of languages) {
      const p = tutorPrompt(lang);
      expect(p).toContain(`tutor personal de ${lang.name.toLowerCase()}`);
      expect(p).toContain('Me costó');
      expect(p).toContain('contexto de estudio');
    }
  });

  it('es genérico: no trae datos personales de nadie', () => {
    for (const lang of languages) expect(tutorPrompt(lang)).not.toMatch(/Camilo|CSC|maestría/i);
  });
});
