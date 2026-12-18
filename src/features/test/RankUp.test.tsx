import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import zh from '@/languages/zh/language.config';
import { STAMP_TOTAL_MS } from '@/components/hanko/SealStamp';
import { RankUp } from './RankUp';

vi.mock('@/core/audio', () => ({ playStamp: vi.fn() }));

describe('pantalla de ascenso', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('la mascota estampa el sello del rango nuevo sola y luego aparecen el título y los botones', () => {
    const onProfile = vi.fn();
    render(
      <RankUp lang={zh} to={2} from={3} reason="Aprobaste la prueba de HSK 2 con 86 %" onProfile={onProfile} onToday={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: 'Sello de Piedra' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ver mi rango' }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByAltText('Sello de Piedra')).toBeNull();

    act(() => vi.advanceTimersByTime(700 + STAMP_TOTAL_MS + 50));

    const seal = screen.getByAltText('Sello de Piedra') as HTMLImageElement;
    expect(seal.src).toContain('imprint-rank-2.webp');
    expect(screen.getByText(/Aprobaste la prueba de HSK 2 con 86 %/)).toBeTruthy();
    const btn = screen.getByRole('button', { name: 'Ver mi rango' });
    expect(btn.hasAttribute('disabled')).toBe(false);
    fireEvent.click(btn);
    expect(onProfile).toHaveBeenCalled();
  });
});
