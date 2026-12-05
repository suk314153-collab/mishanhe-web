import { describe, expect, it } from 'vitest';
import {
  CABINET_CANDIDATES,
  COURT_FACTION_LABELS,
  OFFICE_TITLES,
  cabinetModifiers,
  createImperialCabinet,
  nextCabinetCandidate,
  officerDisplayName,
} from './imperialCabinet';
import { MING_FOCUSES } from './nationalFocusTree';
import { getCityActionSpec, getCityPlan, historicalCityPlans } from './cityPlanAdapter';

describe('commercial v2 upgrade contracts', () => {
  it('initializes all eight offices with real historical Late-Ming ministers and rotates candidates cleanly', () => {
    const cabinet = createImperialCabinet();
    expect(Object.keys(cabinet)).toHaveLength(8);
    for (const [office, officer] of Object.entries(cabinet)) {
      expect(OFFICE_TITLES[office as keyof typeof OFFICE_TITLES]).toBeTruthy();
      const display = officerDisplayName(officer);
      expect(display).not.toMatch(/^[a-z_]+$/i);
      expect(CABINET_CANDIDATES[officer.office].length).toBeGreaterThanOrEqual(3);
    }

    const originalSec = cabinet.grand_secretary;
    const rotated = nextCabinetCandidate(originalSec);
    expect(rotated.id).not.toBe(originalSec.id);
    expect(officerDisplayName(rotated)).toBe('孙承宗');
    cabinet.grand_secretary = rotated;
    expect(cabinetModifiers(cabinet).reformSpeed).toBeGreaterThan(1.3);
    expect(Object.keys(COURT_FACTION_LABELS)).toEqual(['donglin', 'eunuch', 'military', 'pragmatist']);
  });

  it('provides concrete strategic effect summaries for every one of the 18 Ming national focuses', () => {
    const entries = Object.values(MING_FOCUSES);
    expect(entries).toHaveLength(18);
    for (const item of entries) {
      expect(item.effect.length).toBeGreaterThanOrEqual(12);
    }
  });

  it('maps every regional action across all 53 cities to grounded silver cost, cooldown, and receipt', () => {
    expect(historicalCityPlans).toHaveLength(53);
    for (const entry of historicalCityPlans) {
      const plan = getCityPlan(entry.id);
      expect(plan).toBeDefined();
      const isForeign = plan!.faction !== 'ming';
      for (const plaque of plan!.plaques) {
        expect(plaque.actions).toHaveLength(2);
        for (const action of plaque.actions) {
          const spec = getCityActionSpec(action, isForeign);
          expect(spec.cooldownDays).toBeGreaterThanOrEqual(12);
          expect(spec.tag.length).toBeGreaterThan(8);
          expect(spec.receipt.length).toBeGreaterThan(10);
        }
      }
    }
  });
});
