import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ShareCard } from './card';
import { ShareButton } from './ShareButton';
import * as prepare from './prepare';

vi.mock('@/hooks/useProfile', () => ({ useProfile: () => ({ name: 'Camilo', immersion: false, activeLang: 'de' }) }));

const card: ShareCard = {
  kind: 'rank',
  langId: 'de',
  langName: 'Alemán',
  langNative: 'Deutsch',
  rank: 2,
  cls: 0,
  level: 'A2',
  date: new Date(2026, 11, 23),
};
const file = new File(['x'], 'seki-sello-de.png', { type: 'image/png' });

describe('botón de compartir', () => {
  let prepared: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    prepared = vi.spyOn(prepare, 'prepareCard').mockResolvedValue({ file, url: 'blob:tarjeta' });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
  });

  it('prepara la imagen antes del toque y abre el menú del teléfono con el archivo', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share, canShare: () => true });
    render(<ShareButton card={card} eager />);
    // con `eager` se dibuja sin esperar a que se abra la hoja
    expect(prepared).toHaveBeenCalledWith(card);
    fireEvent.click(screen.getByRole('button', { name: 'Compartir' }));
    await waitFor(() => expect(screen.getByRole('img', { name: 'Compartir sello' })).toBeTruthy());
    const go = screen.getAllByRole('button', { name: 'Compartir' });
    expect(go).toHaveLength(2);
    fireEvent.click(go[go.length - 1]);
    expect(share).toHaveBeenCalledWith({ files: [file] });
    expect(screen.getByText('Elige Instagram y luego «Historia».')).toBeTruthy();
  });

  it('sin menú de compartir, descarga la imagen y explica cómo subirla', async () => {
    const download = vi.spyOn(prepare, 'downloadFile').mockImplementation(() => {});
    render(<ShareButton card={card} />);
    expect(prepared).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Compartir' }));
    await waitFor(() => expect(screen.getByRole('img', { name: 'Compartir sello' })).toBeTruthy());
    expect(screen.queryAllByRole('button', { name: 'Compartir' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Guardar imagen' }));
    expect(download).toHaveBeenCalled();
    expect(screen.getByText('La imagen se guardó. Súbela a tu historia desde la galería.')).toBeTruthy();
  });

  it('el nombre no va por defecto; la casilla lo agrega', async () => {
    render(<ShareButton card={card} />);
    fireEvent.click(screen.getByRole('button', { name: 'Compartir' }));
    await waitFor(() => expect(prepared).toHaveBeenLastCalledWith(card));
    fireEvent.click(screen.getByRole('checkbox', { name: /Agregar mi nombre/ }));
    await waitFor(() => expect(prepared).toHaveBeenLastCalledWith({ ...card, name: 'Camilo' }));
  });
});
