import { describe, expect, it } from 'vitest';
import { computeNationCapacity } from './foreignPowerCapacity';
import { createTotalWarState, stepTotalWarQuarter, updateWarPhase } from './totalWarDirector';
import { createWorld53Graph, validateWorld53Graph, type NationId } from './world53Graph';

const total = (nationId: NationId) => Object.values(createWorld53Graph().cities).filter(city => city.nationId === nationId).reduce((sum, city) => sum + city.troops, 0);

describe('53-city world and total-war director', () => {
  it('has the exact political split, foreign opening armies, and a fully valid connected graph', () => {
    const world = createWorld53Graph(); const count = (nation: NationId) => Object.values(world.cities).filter(city => city.nationId === nation).length;
    expect(Object.keys(world.cities)).toHaveLength(53); expect(count('ming')).toBe(32); expect(count('jin')).toBe(6); expect(count('mongol')).toBe(5); expect(count('joseon')).toBe(4); expect(count('tibet')).toBe(3); expect(count('dai_viet')).toBe(3);
    expect(total('jin')).toBe(126000); expect(total('mongol')).toBe(92000); expect(total('joseon')).toBe(62000); expect(total('tibet')).toBe(48000); expect(total('dai_viet')).toBe(58000);
    expect(validateWorld53Graph(world)).toEqual([]);
  });

  it('makes Jin capacity immediately collapse when smuggling, Liaoyang iron, and Guangning grain are removed', () => {
    const world = createWorld53Graph(); const supplied = computeNationCapacity(world, 'jin', { jinSmugglingBonus: .25 }); const blocked = computeNationCapacity(world, 'jin');
    world.cities.liaoyang.nationId = 'ming'; world.cities.guangning.nationId = 'ming'; const cut = computeNationCapacity(world, 'jin');
    expect(blocked.maxTroopCap).toBeLessThan(supplied.maxTroopCap); expect(cut.maxTroopCap).toBeLessThan(blocked.maxTroopCap * .6); expect(cut.quarterlyReinforceQuota).toBeLessThan(blocked.quarterlyReinforceQuota * .6);
  });

  it('holds all foreign armies inside their borders during scripted containment', () => {
    const world = createWorld53Graph(); const state = createTotalWarState(world, { day: 100, courtStability: 50, playerInvadedForeign: false });
    const report = stepTotalWarQuarter(state); expect(report.phase).toBe('SCRIPTED_CONTAINMENT'); expect(report.battles).toEqual([]); expect(state.world.cities.jinzhou.nationId).toBe('ming');
  });

  it('enters total war for each of the three designated trigger classes', () => {
    const byDate = createTotalWarState(createWorld53Graph(), { day: 1950, courtStability: 50, playerInvadedForeign: false }); updateWarPhase(byDate); expect(byDate.triggerReason).toBe('DAY_1950');
    const invasion = createTotalWarState(createWorld53Graph(), { day: 1, courtStability: 50, playerInvadedForeign: true }); updateWarPhase(invasion); expect(invasion.triggerReason).toBe('PLAYER_INVADED_FOREIGN');
    const collapse = createTotalWarState(createWorld53Graph(), { day: 1, courtStability: 27, playerInvadedForeign: false }); updateWarPhase(collapse); expect(collapse.triggerReason).toBe('COURT_STABILITY');
    const lost = createTotalWarState(createWorld53Graph(), { day: 1, courtStability: 50, playerInvadedForeign: false }); for (const id of ['jinzhou','ningyuan','shanhai','xuanfu','yulin']) lost.world.cities[id].nationId = 'jin'; updateWarPhase(lost); expect(lost.triggerReason).toBe('MING_LOST_FIVE_CITIES');
  });

  it('mustsers and resolves a real border conquest, transferring its production to the victor', () => {
    const world = createWorld53Graph(); world.cities.guangning.troops = 100000; world.cities.guangning.training = 90; world.cities.jinzhou.troops = 1;
    const beforeMing = computeNationCapacity(world, 'ming').maxTroopCap; const beforeJin = computeNationCapacity(world, 'jin').maxTroopCap;
    const state = createTotalWarState(world, { day: 1950, courtStability: 50, playerInvadedForeign: false }); const report = stepTotalWarQuarter(state);
    expect(report.battles.some(battle => battle.attacker === 'jin' && battle.to === 'jinzhou')).toBe(true); expect(state.world.cities.jinzhou.nationId).toBe('jin');
    expect(computeNationCapacity(state.world, 'ming').maxTroopCap).toBeLessThan(beforeMing); expect(computeNationCapacity(state.world, 'jin').maxTroopCap).toBeGreaterThan(beforeJin);
  });
});
