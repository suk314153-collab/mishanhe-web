import { describe, expect, it } from 'vitest';
import {
  createInitialTheaters,
  executeCutSupplyManeuver,
  getTacticCounterMatch,
  getUnitCounterInfo,
  stepTacticalBattleRound,
} from './tacticalWarfare';

describe('Tactical Warfare: Unit Counters, Encirclement & General Tactics', () => {
  it('models Late-Ming unit counter relationships accurately (Wagon Muskets & Guanning Cavalry beat Eight Banners Heavy Cavalry; Weisuo loses)', () => {
    const weisuoVsJin = getUnitCounterInfo('weisuo', 'eight_banners_heavy');
    const musketVsJin = getUnitCounterInfo('musketeers', 'eight_banners_heavy');
    const cavVsJin = getUnitCounterInfo('elite_cavalry', 'eight_banners_heavy');
    const artVsSiege = getUnitCounterInfo('artillery', 'ujenchoha_artillery');

    expect(weisuoVsJin.mult).toBeLessThan(0.75);
    expect(musketVsJin.mult).toBeGreaterThan(1.25);
    expect(cavVsJin.mult).toBeGreaterThan(1.25);
    expect(artVsSiege.mult).toBeGreaterThan(1.30);
  });

  it('matches famous general tactics against hostile battlefield formations', () => {
    expect(getTacticCounterMatch('sun_wagon_fire', 'heavy_wedge_charge')).toBe(true);
    expect(getTacticCounterMatch('yuan_hongyi_thunder', 'shield_cart_siege')).toBe(true);
    expect(getTacticCounterMatch('qin_white_polearm', 'flank_horse_archery')).toBe(true);
    expect(getTacticCounterMatch('lu_tianxiong_charge', 'feigned_retreat_ambush')).toBe(true);
  });

  it('triggers complete encirclement wipeout and massive arsenal loot when enemy supply lines are severed', () => {
    let theater = createInitialTheaters()[0]; // Ning-Jin defense (flanked initially)
    theater = executeCutSupplyManeuver(theater);
    expect(theater.enemySupply).toBe('encircled');

    let finalLoot;
    let capturedCity;
    for (let i = 0; i < 5 && !theater.resolvedOutcome; i++) {
      const res = stepTacticalBattleRound(theater);
      theater = res.nextTheater;
      if (res.loot) finalLoot = res.loot;
      if (res.capturedCityId) capturedCity = res.capturedCityId;
    }

    expect(theater.resolvedOutcome).toBe('ming_encircled_wipeout');
    expect(theater.enemyTroops).toBe(0);
    expect(finalLoot?.heavyCavalryHorses).toBe(1800);
    expect(finalLoot?.heavyCannonsCarts).toBe(480);
    expect(capturedCity).toBe('ningyuan');
  });

  it('allows enemy remnants to retreat when supply lines remain open', () => {
    let theater = createInitialTheaters()[2]; // Guangning (enemySupply === 'supplied')
    for (let i = 0; i < 6 && !theater.resolvedOutcome; i++) {
      theater = stepTacticalBattleRound(theater).nextTheater;
    }
    expect(theater.resolvedOutcome).toBe('ming_victory_retreat');
    expect(theater.enemyTroops).toBeGreaterThan(0);
  });
});
