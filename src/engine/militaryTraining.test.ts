import { describe, expect, it } from 'vitest';
import { UNIT_TIERS, advanceDailyTraining, advanceGarrisonQuarter, advanceWorkshopDays, effectiveCombatMultiplier, promoteUnitTier, queueWorkshopOrder, reinforceWithRecruits, setWarzoneStipend, type Arsenal, type MilitaryBudget, type MilitaryUnit, type WorkshopOrder } from './militaryTraining';

const arsenal = (): Arsenal => ({ polearmsArmor: 1000, musketsPowder: 1000, heavyCannonsCarts: 1000, heavyCavalryHorses: 1000 });

describe('high-threshold military drill', () => {
  it('only improves slowly with camp, grain and pay; full pay under a famous general reaches the ceiling rate', () => {
    const regular: MilitaryUnit = { troops: 100, training: 0, tier: 'weisuo' };
    advanceDailyTraining(regular, { stipendRatio: .8, hasFamousGeneral: false, inCamp: true, hasGrain: true });
    expect(regular.training).toBeCloseTo(.18);
    advanceDailyTraining(regular, { stipendRatio: 1, hasFamousGeneral: true, inCamp: true, hasGrain: true });
    expect(regular.training).toBeCloseTo(.50);
    advanceDailyTraining(regular, { stipendRatio: .55, hasFamousGeneral: true, inCamp: true, hasGrain: true });
    expect(regular.training).toBeCloseTo(.40);
    advanceDailyTraining(regular, { stipendRatio: 1, hasFamousGeneral: true, inCamp: false, hasGrain: false });
    expect(regular.training).toBeCloseTo(.30);
  });

  it('requires the matching drill threshold and one arsenal set per man for all five formations', () => {
    const unit: MilitaryUnit = { troops: 100, training: 0, tier: 'weisuo' }; const stock = arsenal();
    expect(promoteUnitTier(unit, 'pikemen', stock)).toBe(false);
    unit.training = UNIT_TIERS.pikemen.minTraining; expect(promoteUnitTier(unit, 'pikemen', stock)).toBe(true); expect(stock.polearmsArmor).toBe(900);
    unit.training = UNIT_TIERS.musketeers.minTraining; expect(promoteUnitTier(unit, 'musketeers', stock)).toBe(true); expect(stock.musketsPowder).toBe(900);
    unit.training = UNIT_TIERS.artillery.minTraining; expect(promoteUnitTier(unit, 'artillery', stock)).toBe(true); expect(stock.heavyCannonsCarts).toBe(900);
    unit.training = UNIT_TIERS.elite_cavalry.minTraining; stock.heavyCavalryHorses = 99; expect(promoteUnitTier(unit, 'elite_cavalry', stock)).toBe(false); stock.heavyCavalryHorses = 100; expect(promoteUnitTier(unit, 'elite_cavalry', stock)).toBe(true);
  });

  it('dilutes veterans by the exact weighted formula and downgrades effective combat until retrained', () => {
    const cavalry: MilitaryUnit = { troops: 100, training: 92, tier: 'elite_cavalry' };
    reinforceWithRecruits(cavalry, 100); expect(cavalry.training).toBe(46); expect(cavalry.troops).toBe(200); expect(effectiveCombatMultiplier(cavalry)).toBe(1);
    reinforceWithRecruits(cavalry, 200); expect(cavalry.training).toBe(23); expect(effectiveCombatMultiplier(cavalry)).toBe(.35);
  });
  it('queues the four ministry workshops for 45..60 days and only releases supplied output', () => {
    const queue:WorkshopOrder[]=[];const stock=arsenal();stock.heavyCannonsCarts=0;
    const order=queueWorkshopOrder(queue,'heavyCannonsCarts',12,{taiyuanIron:true,teaHorseRoute:true,tiangongPrototype:false,ministerAbility:0});expect(order.daysRemaining).toBe(60);
    expect(advanceWorkshopDays(queue,stock,59,{taiyuanIron:true,teaHorseRoute:true,tiangongPrototype:false,ministerAbility:0})).toHaveLength(0);advanceWorkshopDays(queue,stock,1,{taiyuanIron:true,teaHorseRoute:true,tiangongPrototype:false,ministerAbility:0});expect(stock.heavyCannonsCarts).toBe(12);
  });
  it('keeps half-pay for interior emergencies and grows garrison grain after two quiet quarters', () => {
    const budget:MilitaryBudget={stipendRatio:1,demobilized:false,resettlementPaid:false,unrestRisk:0,garrisonQuarters:0,grainSelfSufficiency:10};expect(setWarzoneStipend(budget,.5,true)).toBe(false);expect(setWarzoneStipend(budget,.5,false)).toBe(true);budget.stipendRatio=1;advanceGarrisonQuarter(budget,false);advanceGarrisonQuarter(budget,false);expect(budget.grainSelfSufficiency).toBe(35);
  });
});
