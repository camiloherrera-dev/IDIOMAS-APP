import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sheet } from '@/components/ui/Sheet';
import { CLASS_UP_TOTAL_MS, ClassUp } from './ClassUp';

describe('animación de subida de clase', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('cae el accesorio y luego aparecen el título nuevo y «Seguir»', () => {
    const onClose = vi.fn();
    render(<ClassUp langId="zh" rank={1} cls={2} from={1} onClose={onClose} />);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Ahora eres Escriba de Bambú' })).toBeTruthy();
    expect(screen.getByText('竹印书吏')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Seguir' }).hasAttribute('disabled')).toBe(true);

    act(() => vi.advanceTimersByTime(CLASS_UP_TOTAL_MS + 50));

    const btn = screen.getByRole('button', { name: 'Seguir' });
    expect(btn.hasAttribute('disabled')).toBe(false);
    expect(screen.getByText(/rollo de papel/)).toBeTruthy();
    fireEvent.click(btn);
    expect(onClose).toHaveBeenCalled();
  });

  it('en la clase más alta lo dice', () => {
    render(<ClassUp langId="de" rank={2} cls={6} from={5} onClose={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Ahora eres Maestro Sellador de Piedra' })).toBeTruthy();
    expect(screen.getByText('Stein-Siegelmeister')).toBeTruthy();
    expect(screen.getByText(/clase más alta/)).toBeTruthy();
  });

  it('Escape cierra primero la hoja de compartir y después la subida de clase', () => {
    const onClose = vi.fn();
    const onSheet = vi.fn();
    const ui = (open: boolean) => (
      <>
        <ClassUp langId="de" rank={1} cls={2} from={1} onClose={onClose} />
        <Sheet open={open} onClose={onSheet} title="Compartir sello">
          x
        </Sheet>
      </>
    );
    const { rerender } = render(ui(false));
    rerender(ui(true));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onSheet).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    rerender(ui(false));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onSheet).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
