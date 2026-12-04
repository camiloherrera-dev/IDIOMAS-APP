import { beforeEach, describe, expect, it } from 'vitest';
import { LingoDB } from '@/db';
import { claimMission, claimWeekly, getShields, markGoalMet, recordSimulacro, spendShield } from './actions';
import { dayKey } from './index';
import {
  MISSION_FULL_BONUS,
  MISSION_XP,
  WEEKLY_XP,
  dailyMissions,
  examScale,
  readiness,
  shieldNeeded,
  weekDays,
} from './missions';

const ctx = { langId: 'zh', hasListen: true, hasProduce: false, hasReadings: true, hasWeak: false };

describe('misiones del día', () => {
  it('son tres, estables durante el día y con al menos una de habilidad', () => {
    const a = dailyMissions(ctx, new Date(2026, 11, 4, 9));
    const b = dailyMissions(ctx, new Date(2026, 11, 4, 22));
    expect(a).toHaveLength(3);
    expect(a.map((m) => m.id)).toEqual(b.map((m) => m.id));
    expect(a.some((m) => m.skill)).toBe(true);
    expect(new Set(a.map((m) => m.id)).size).toBe(3);
  });

  it('cambian de un día a otro y respetan lo disponible', () => {
    const days = Array.from({ length: 10 }, (_, i) =>
      dailyMissions(ctx, new Date(2026, 11, 1 + i))
        .map((m) => m.id)
        .join(),
    );
    expect(new Set(days).size).toBeGreaterThan(1);
    const pt = dailyMissions({ ...ctx, langId: 'pt', hasListen: false, hasReadings: false }, new Date(2026, 11, 4));
    expect(pt.some((m) => ['stroke5', 'tone10', 'listen15', 'reading1', 'drill1'].includes(m.id))).toBe(false);
  });
});

describe('escudos y semana', () => {
  it('pide escudo solo si ayer se rompía la racha y el congelador no lo cubre', () => {
    const d = (n: number) => dayKey(new Date(2026, 11, n));
    // ayer (9) vacío pero el congelador de la semana lo cubre
    expect(shieldNeeded(new Set([d(7), d(8)]), new Date(2026, 11, 10, 12))).toBeUndefined();
    // ayer cumplido: nada que proteger
    expect(shieldNeeded(new Set([d(8), d(9)]), new Date(2026, 11, 10, 12))).toBeUndefined();
    // el congelador de la semana ya se gastó el martes 8: el viernes 11 necesita escudo
    expect(shieldNeeded(new Set([d(7), d(9), d(10)]), new Date(2026, 11, 12, 12))).toBe(d(11));
  });

  it('la semana va de lunes a hoy', () => {
    expect(weekDays(new Date(2026, 11, 4))).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
  });
});

describe('preparación y escala', () => {
  it('combina lecciones, palabras y simulacro', () => {
    const r = readiness({ done: 50, total: 100 }, { known: 25, total: 100 }, { score: 0.4, best: 0.8, at: 0 });
    expect(r.value).toBeCloseTo(0.35 * 0.5 + 0.4 * 0.25 + 0.25 * 0.8);
    expect(examScale('zh', 'HSK4')).toEqual({ max: 300, pass: 180 });
    expect(examScale('zh', 'HSK2')).toEqual({ max: 200, pass: 120 });
    expect(examScale('de', 'A1')).toBeUndefined();
  });
});

let db: LingoDB;
let n = 0;
beforeEach(() => {
  db = new LingoDB(`game-${n++}`);
});

describe('acciones', () => {
  it('reclamar misiones da XP una vez y el bono al completar las tres', async () => {
    const now = new Date(2026, 11, 4, 10);
    expect(await claimMission('zh', 'a', 3, now, db)).toBe(MISSION_XP);
    expect(await claimMission('zh', 'a', 3, now, db)).toBe(0);
    await claimMission('zh', 'b', 3, now, db);
    expect(await claimMission('zh', 'c', 3, now, db)).toBe(MISSION_XP + MISSION_FULL_BONUS);
    const row = await db.dailyStats.get(`${dayKey(now)}:zh`);
    expect(row?.xp).toBe(3 * MISSION_XP + MISSION_FULL_BONUS);
    expect(row?.missions).toEqual(['a', 'b', 'c']);
  });

  it('el reto semanal da XP y un escudo una vez por semana; el escudo se gasta', async () => {
    const now = new Date(2026, 11, 4, 10);
    expect(await claimWeekly('zh', now, db)).toBe(true);
    expect(await claimWeekly('zh', new Date(2026, 11, 6), db)).toBe(false);
    expect(await getShields(db)).toBe(1);
    expect((await db.dailyStats.get(`${dayKey(now)}:zh`))?.xp).toBe(WEEKLY_XP);
    expect(await spendShield('zh', '2026-12-03', db)).toBe(true);
    expect(await spendShield('zh', '2026-12-02', db)).toBe(false);
    expect((await db.dailyStats.get('2026-12-03:zh'))?.shielded).toBe(true);
  });

  it('guarda meta cumplida y simulacros', async () => {
    const now = new Date(2026, 11, 4, 10);
    await markGoalMet('zh', now, db);
    expect((await db.dailyStats.get(`${dayKey(now)}:zh`))?.goalMet).toBe(true);
    await recordSimulacro('zh', 'HSK4', 0.7, db);
    await recordSimulacro('zh', 'HSK4', 0.5, db);
    expect(await db.achievements.get('sim:zh:HSK4')).toMatchObject({ score: 0.5, best: 0.7 });
  });
});
