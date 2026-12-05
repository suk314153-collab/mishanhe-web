import { describe, expect, it } from 'vitest';
import { SandtableCampaignEngine } from '../src/core/sandtableEngine';
describe('SandtableCampaignEngine', () => {
  it('publishes the sixteen canonical city records and a CourtKnown-only summary', () => { const engine = new SandtableCampaignEngine(); const summary = engine.getTopLeftSummary(); expect(engine.cities).toHaveLength(16); expect(summary.lowestMoraleCities.slice(0, 2).map(city => city.cityId)).toEqual(['yanan', 'ningyuan']); expect(summary.taicangSilver).toBeGreaterThan(300000); });
  it('halts urge-courier when an archived report reaches court', () => { const engine = new SandtableCampaignEngine(); engine.issueKnownEdict('yanan', 'yanan_relief'); engine.urgeCourier(); expect(engine.speed).toBe('paused'); });
  it('turns the opening omen into a prepared grain triumph without exposing world state', () => {
    const engine = new SandtableCampaignEngine();
    expect(engine.getOmenWindow().daysRemaining).toBe(75);
    expect(engine.prepareOmen().ok).toBe(true);
    expect(engine.resolveOmenNow()).toMatchObject({ ok: true });
    expect(engine.getOmenWindow().triumph).toBe(true);
  });
  it('makes all four Tiangong lines immediately change their declared macro effects', () => {
    const engine = new SandtableCampaignEngine(); const before = engine.getTopLeftSummary();
    (['agri', 'craft', 'navy', 'artillery'] as const).forEach(track => expect(engine.upgradeTechnology(track).ok).toBe(true));
    const after = engine.getTopLeftSummary();
    expect(after.netSeasonTax).toBe(before.netSeasonTax + 58000);
    expect(after.borderDefenseAvg).toBe(before.borderDefenseAvg + 12);
    expect(after.totalGrain).toBe(before.totalGrain + 24000);
  });
  it('records per-city industry expansion as an immediate seasonal return', () => {
    const engine = new SandtableCampaignEngine(); const before = engine.getTopLeftSummary().netSeasonTax;
    expect(engine.upgradeIndustry('suzhou')).toMatchObject({ ok: true, level: 1, seasonTaxGain: 28000 });
    expect(engine.getTopLeftSummary().netSeasonTax).toBe(before + 28000);
  });
});
