import { create } from 'zustand';
import type { CategoryKey, GameResult } from './types';

type Phase = 'intro' | 'setup' | 'playing' | 'result';

interface SalaryGameState {
  phase: Phase;
  selectedCat: CategoryKey;
  slots: number[];
  presetIndex: number;
  queue: number[]; // 题目在 SALARY_DATA 中的 id
  qIndex: number;
  score: number;
  combo: number;
  maxCombo: number;
  hits: number;
  answered: number;
  lastFinish: GameResult | null;

  setPhase: (p: Phase) => void;
  setCat: (c: CategoryKey) => void;
  setSlots: (s: number[]) => void;
  setPreset: (i: number, values: number[]) => void;
  start: (ids: number[]) => void;
  recordAnswer: (points: number, hit: boolean) => void;
  advance: () => void;
  reset: () => void;
}

const initial = {
  phase: 'intro' as Phase,
  selectedCat: '工' as CategoryKey,
  slots: [8, 15, 25, 45],
  presetIndex: 1,
  queue: [] as number[],
  qIndex: 0,
  score: 0,
  combo: 0,
  maxCombo: 0,
  hits: 0,
  answered: 0,
  lastFinish: null as GameResult | null,
};

export const useSalaryGameStore = create<SalaryGameState>((set) => ({
  ...initial,
  setPhase: (phase) => set({ phase }),
  setCat: (selectedCat) => set({ selectedCat }),
  setSlots: (slots) => set({ slots, presetIndex: -1 }),
  setPreset: (presetIndex, values) => set({ presetIndex, slots: [...values] }),
  start: (queue) =>
    set({ queue, qIndex: 0, score: 0, combo: 0, maxCombo: 0, hits: 0, answered: 0, phase: 'playing', lastFinish: null }),
  recordAnswer: (points, hit) =>
    set((s) => {
      const combo = hit ? s.combo + 1 : 0;
      return {
        score: s.score + (hit ? points : 0),
        combo,
        maxCombo: Math.max(s.maxCombo, combo),
        hits: s.hits + (hit ? 1 : 0),
        answered: s.answered + 1,
      };
    }),
  advance: () => set((s) => ({ qIndex: s.qIndex + 1 })),
  reset: () => set({ ...initial }),
}));
