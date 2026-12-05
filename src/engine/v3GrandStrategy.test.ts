import { describe, expect, it } from 'vitest';
import {
  advanceDemographicsDay,
  applyGovernanceToCityDemographics,
  computeCityYield,
  computeEmpireDemographicsSummary,
  createInitialDemographics,
  draftLaborFromPrefectures,
} from './cityDemographics';
import {
  assignResearchSlot,
  advanceResearchDays,
  canStartResearchNode,
  createInitialResearchState,
} from './imperialResearch';
import {
  cabinetModifiers,
  createImperialCabinet,
  nextCabinetCandidate,
  officerStats,
  revealCabinetIntegrity,
  TAX_POLICY_INFO,
} from './imperialCabinet';
import { getCityActionSpec, getCityPlan } from './cityPlanAdapter';
import { WORLD53 } from './world53Graph';

describe('V3.0 Grand Strategy Systems', () => {
  it('initializes all 53 cities with structured population, young labor, and 3-sector yields', () => {
    const demo = createInitialDemographics();
    expect(Object.keys(demo)).toHaveLength(Object.keys(WORLD53.cities).length);
    const suzhou = demo.suzhou;
    expect(suzhou.totalPopWan).toBeGreaterThan(100);
    expect(suzhou.youngLaborWan).toBeGreaterThan(35);
    expect(suzhou.hiddenPopWan).toBeGreaterThan(20);
    const yieldInfo = computeCityYield(suzhou);
    expect(yieldInfo.grainSeasonWanShi).toBeGreaterThan(15);
    expect(yieldInfo.commerceSeasonWanLiang).toBeGreaterThan(5);

    const empire = computeEmpireDemographicsSummary(demo);
    expect(empire.youngLaborWan).toBeGreaterThan(500);
    expect(empire.materialSupplyRatio).toBeGreaterThanOrEqual(0.55);
  });

  it('couples War Ministry recruitment to prefecture young labor and buffers famine before day 25', () => {
    const demo = createInitialDemographics();
    const beforeShuntian = demo.shuntian.youngLaborWan;
    const drafted = draftLaborFromPrefectures(demo, 10000);
    expect(drafted.length).toBeGreaterThan(0);
    expect(demo.shuntian.youngLaborWan).toBeLessThan(beforeShuntian);

    const yananFledBefore = demo.yanan.fledPopWan;
    advanceDemographicsDay(demo, 15, 'standard'); // inside 25-day grace window
    expect(demo.yanan.fledPopWan).toBe(yananFledBefore);
    advanceDemographicsDay(demo, 30, 'standard'); // after 25-day grace window
    expect(demo.yanan.fledPopWan).toBeGreaterThan(yananFledBefore);
  });

  it('differentiates long-term reform vs emergency extraction in city governance actions', () => {
    const suzhouPlan = getCityPlan('suzhou');
    expect(suzhouPlan?.name).toBe('苏州');
    const taxPlaque = suzhouPlan!.plaques[0];
    const specLong = getCityActionSpec(taxPlaque.actions[0], false, 0);
    const specEmerg = getCityActionSpec(taxPlaque.actions[1], false, 1);
    expect(specLong.mode).toBe('long_term');
    expect(specEmerg.mode).toBe('emergency');
    expect(specLong.tag).not.toBe(specEmerg.tag);

    const demo = createInitialDemographics();
    const hiddenBefore = demo.suzhou.hiddenPopWan;
    const youngBefore = demo.suzhou.youngLaborWan;
    applyGovernanceToCityDemographics(demo, 'suzhou', 'long_term', 'land_tax');
    expect(demo.suzhou.hiddenPopWan).toBeLessThan(hiddenBefore);
    expect(demo.suzhou.youngLaborWan).toBeGreaterThan(youngBefore);
  });

  it('enforces HOI4-style 3-slot research prerequisites, scholar speed bonuses, and completion', () => {
    const res = createInitialResearchState();
    expect(res.slots).toHaveLength(3);
    expect(res.slots[0].unlocked).toBe(true);
    expect(res.slots[2].unlocked).toBe(false);

    // Tier 2 locked before Tier 1 completed
    expect(canStartResearchNode(res, 'art_folangji_breech').ok).toBe(false);
    expect(assignResearchSlot(res, 1, 'art_banjiu_musket', 98)).toBe(true);
    expect(res.slots[0].daysRemaining).toBeLessThan(45); // Xu Guangqi + wisdom bonus accelerates 45d

    const done = advanceResearchDays(res, 45);
    expect(done.map(d => d.id)).toContain('art_banjiu_musket');
    expect(canStartResearchNode(res, 'art_folangji_breech').ok).toBe(true);
  });

  it('supports Emperor Growth Plan 4-stat officers, hidden integrity reveal, and 3-tier tax policies', () => {
    const cab = createImperialCabinet();
    const worksStats = officerStats(cab.works);
    expect(worksStats.wisdom).toBeGreaterThanOrEqual(90);

    const nextSec = nextCabinetCandidate(cab.grand_secretary);
    expect(nextSec.id).not.toBe(cab.grand_secretary.id);

    const revealed = revealCabinetIntegrity(cab);
    expect(Object.values(revealed).every(o => o.integrityKnown === true)).toBe(true);

    const mods = cabinetModifiers(cab);
    expect(mods.researchBonusPct).toBeGreaterThan(15);
    expect(TAX_POLICY_INFO.light.quarterDeltaWan).toBeLessThan(0);
    expect(TAX_POLICY_INFO.surtax.quarterDeltaWan).toBeGreaterThan(0);
  });
});
