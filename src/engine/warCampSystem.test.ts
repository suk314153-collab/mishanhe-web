import { describe, expect, it } from 'vitest';
import { PUBLIC_WORKS, TRAINING_GROUNDS, WORKSHOP_GOODS, advanceCampConstruction, advancePublicWorksMonth, advanceWorkshopOrders, createWarCampState, formMusketeerUnit, recruitToCamp, startCampUpgrade, startPublicWork, startWorkshopOrder, trainCamp } from './warCampSystem';

describe('war camp system', () => {
  it('starts the four national camps at their mandated levels and locks level one at 45', () => {
    const state = createWarCampState();
    expect([state.camps.shuntian.level, state.camps.ningyuan.level, state.camps.xian.level, state.camps.dengzhou.level]).toEqual([2, 3, 1, 1]);
    expect(TRAINING_GROUNDS[1]).toMatchObject({ maxTraining: 45, rateMult: 1 });
    expect(TRAINING_GROUNDS[2]).toMatchObject({ maxTraining: 85, rateMult: 1.45, cost: 220000, days: 75 });
    expect(TRAINING_GROUNDS[3]).toMatchObject({ maxTraining: 100, rateMult: 1.85, dilutionReduction: .25, cost: 380000, days: 100 });
    expect(trainCamp(state, 'xian', 999)).toBe(45);
    expect(formMusketeerUnit(state, 'xian')).toEqual({ ok: false, reason: 'TRAINING_LOCKED' });
  });

  it('requires a completed second-level field and actual arsenal stock before a musketeer unit can form', () => {
    const state = createWarCampState();
    expect(startCampUpgrade(state, 'xian')).toEqual({ ok: true, spent: 220000 });
    advanceCampConstruction(state, 74); expect(state.camps.xian.level).toBe(1);
    advanceCampConstruction(state, 1); expect(state.camps.xian.level).toBe(2);
    trainCamp(state, 'xian', 94); expect(state.camps.xian.training).toBeGreaterThanOrEqual(68);
    expect(formMusketeerUnit(state, 'xian')).toEqual({ ok: false, reason: 'NO_ARSENAL' });
    state.arsenal.musketsPowder = state.camps.xian.troops;
    expect(formMusketeerUnit(state, 'xian')).toEqual({ ok: true });
    expect(state.arsenal.musketsPowder).toBe(0);
  });

  it('applies third-level dilution protection and exact workshop/public-work contracts', () => {
    const state = createWarCampState(); state.camps.ningyuan.training = 80; state.camps.ningyuan.troops = 5000;
    expect(recruitToCamp(state, 'ningyuan', 5000)).toBe(50); // raw 40, 25% of the lost 40 is retained
    expect(WORKSHOP_GOODS.musketsPowder).toMatchObject({ cost: 140000, days: 45, supply: 5000 });
    expect(startWorkshopOrder(state, 'musketsPowder', true)).toEqual({ ok: true, spent: 140000 });
    advanceWorkshopOrders(state, 31); expect(state.arsenal.musketsPowder).toBe(0);
    advanceWorkshopOrders(state, 1); expect(state.arsenal.musketsPowder).toBe(5000);
    expect(PUBLIC_WORKS.grand_canal).toMatchObject({ cost: 280000, days: 75 });
    const before = state.silver; expect(startPublicWork(state, 'grand_canal')).toMatchObject({ ok: true, charged: 93334 });
    advancePublicWorksMonth(state); advancePublicWorksMonth(state); expect(before - state.silver).toBe(280000);
  });
});
