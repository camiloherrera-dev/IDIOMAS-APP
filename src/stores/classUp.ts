import { create } from 'zustand';
import type { ClassUp } from '@/core/gamification/classUp';

/** subida de clase pendiente de mostrar (una a la vez; si llegan dos seguidas, queda la más alta) */
interface ClassUpState {
  pending: ClassUp | null;
  show: (up: ClassUp) => void;
  dismiss: () => void;
}

export const useClassUp = create<ClassUpState>((set) => ({
  pending: null,
  show: (up) =>
    set((s) => ({
      pending: s.pending && s.pending.langId === up.langId && s.pending.rank === up.rank ? { ...up, from: s.pending.from } : up,
    })),
  dismiss: () => set({ pending: null }),
}));
