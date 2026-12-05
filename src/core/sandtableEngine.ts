import cities from '../data/provinces_cities.json';
import type { ProvinceCityRecord, TimeSpeedMode, TopLeftSummary } from '../shared/schema';
import { GovernanceKernel } from './governanceKernel';
import type { DrumAlertEvent } from './types';

const records = cities as ProvinceCityRecord[];
const kernelCities = new Set(['yanan', 'ningyuan', 'suzhou', 'yuegang']);
const regionFor = (cityId: string) => cityId as 'yanan' | 'ningyuan' | 'suzhou' | 'yuegang';

export type TiangongTrack = 'agri' | 'craft' | 'navy' | 'artillery';
type OmenId = 'harvest_drought' | 'monsoon_raiders' | 'iron_raid';
const omenWindows = [
  { id: 'harvest_drought' as const, good: '湖广稻熟米贱半价', warning: '钦天监徐光启候气：明春陕晋连旱', days: 75, cost: 20000, triumph: '【仓廪充盈·稳坐钓鱼台】' },
  { id: 'monsoon_raiders' as const, good: '吕宋番舶云集夏汛将至', warning: '海澄风闻：外洋红毛番炮船窥伺', days: 60, cost: 30000, triumph: '【南洋旺汛·万舶归帆】' },
  { id: 'iron_raid' as const, good: '晋铁铜料入局', warning: '辽西细作密报：入冬恐绕宁远袭京师', days: 90, cost: 40000, triumph: '【己巳京师大捷·重炮轰退后金】' },
] as const;
const industryTax: Record<string, number> = { suzhou: 28000, hangzhou: 28000, taiyuan: 18000, datong: 18000, yanan: 0, kaifeng: 0, yuegang: 30000, guangzhou: 30000, ningyuan: 22000, shuntian: 22000 };
const industryGrain = new Set(['yanan', 'kaifeng']);

/** A UI-safe campaign facade. It deliberately publishes only CourtKnown output. */
export class SandtableCampaignEngine {
  readonly kernel: GovernanceKernel;
  #speed: TimeSpeedMode = 'paused';
  #lastDrum: DrumAlertEvent | undefined;
  #tech: Record<TiangongTrack, number> = { agri: 0, craft: 0, navy: 0, artillery: 0 };
  #industry: Record<string, number> = {};
  #omenIndex = 0;
  #omenPrepared = false;
  #omenDays: number = omenWindows[0].days;
  #omenTriumph = false;
  #spentSilver = 0;
  constructor(scenario: 'normal_relief' | 'embezzlement_6000' = 'normal_relief') { this.kernel = GovernanceKernel.createDemo1628M02D10(scenario); }
  get speed() { return this.#speed; }
  get lastDrum() { return this.#lastDrum ? { ...this.#lastDrum } : undefined; }
  getOmenWindow() { const omen = omenWindows[this.#omenIndex]; return { ...omen, triumphText: omen.triumph, prepared: this.#omenPrepared, daysRemaining: this.#omenDays, triumph: this.#omenTriumph }; }
  getTechnology() { return { ...this.#tech }; }
  getIndustryLevel(cityId: string) { return this.#industry[cityId] ?? 0; }
  rotateOmen() { this.#omenIndex = (this.#omenIndex + 1) % omenWindows.length; this.#omenPrepared = false; this.#omenTriumph = false; this.#omenDays = omenWindows[this.#omenIndex].days; return this.getOmenWindow(); }
  prepareOmen() { const omen = omenWindows[this.#omenIndex]; if (this.#omenPrepared) return { ok: false as const, error: 'ALREADY_PREPARED' }; this.#omenPrepared = true; this.#spentSilver += omen.cost; return { ok: true as const, omen: this.getOmenWindow() }; }
  resolveOmenNow() { if (!this.#omenPrepared) return { ok: false as const, error: 'PREPARE_FIRST' }; this.#omenDays = 0; this.#omenTriumph = true; return { ok: true as const, omen: this.getOmenWindow() }; }
  upgradeTechnology(track: TiangongTrack) { if (this.#tech[track] >= 3) return { ok: false as const, error: 'MAX_TIER' }; this.#tech[track] += 1; this.#spentSilver += 10000; return { ok: true as const, tier: this.#tech[track] }; }
  upgradeIndustry(cityId: string) { const level = this.#industry[cityId] ?? 0; if (level >= 2) return { ok: false as const, error: 'MAX_LEVEL' }; this.#industry[cityId] = level + 1; this.#spentSilver += 30000; return { ok: true as const, level: this.#industry[cityId], seasonTaxGain: industryTax[cityId] ?? 18000 }; }
  /** Deterministic opening pacing contract for the first two campaign months. */
  openingBeat(day: number) {
    if (day <= 3) return { kind: 'quiet' as const, pauses: false, label: '开局静流' };
    if (day <= 15) return { kind: 'yanan' as const, pauses: true, label: '延安饥荒急奏抵京' };
    if (day <= 25) return { kind: 'ningyuan' as const, pauses: true, label: '宁远急饷抵京' };
    return { kind: 'feedback' as const, pauses: false, label: '江南、月港季税飞银与延安通水' };
  }
  get cities() { return records.map(city => ({ ...city, coordinates: { ...city.coordinates }, dioramaAssets: [...city.dioramaAssets] })); }
  getTopLeftSummary(): TopLeftSummary {
    const macro = this.kernel.getImperialMacroSummary(); const all = this.cities;
    const morale = (city: ProvinceCityRecord) => kernelCities.has(city.cityId) ? this.knownMorale(city) : city.initialMorale;
    const lowest = all.map(city => ({ city, score: morale(city) })).sort((a, b) => a.score - b.score).slice(0, 5).map(({ city, score }) => ({ cityId: city.cityId, name: city.name, province: city.province, metricLabel: city.cityId === 'ningyuan' ? '军心' as const : '民心' as const, score, crisisTag: city.cityId === 'yanan' ? '大饥荒' : city.cityId === 'ningyuan' ? '欠饷三月' : score < 45 ? '民生告急' : '待察' }));
    const craftTax = this.#tech.craft * 26000;
    const navyTax = this.#tech.navy * 32000;
    const industrialTax = Object.entries(this.#industry).reduce((sum, [city, level]) => sum + (industryTax[city] ?? 18000) * level, 0);
    const grain = this.#tech.agri * 24000 + Object.entries(this.#industry).reduce((sum, [city, level]) => sum + (industryGrain.has(city) ? level * 28000 : 0), 0);
    const artilleryDefense = this.#tech.artillery * 12;
    const cash = Math.max(0, Math.round(macro.taicangLiquidWan * 10000) - this.#spentSilver);
    return { treasurySilver: cash, taicangSilver: cash, neitangSilver: Math.round(macro.neitangLiquidWan * 10000), netSeasonTax: 38000 + craftTax + navyTax + industrialTax, courtStability: Math.max(38, 72 - macro.neitangShirkingLevel * 3), imperialPrestige: 70 - macro.neitangShirkingLevel * 2, officialEfficiency: macro.neitangShirkingLevel ? 100 - macro.neitangShirkingLevel * 3 : 100, transitLossRate: 2 + macro.neitangShirkingLevel * 1.5, totalGrain: all.reduce((sum, city) => sum + city.initialGrainShi, 0) + grain, netSeasonGrainDelta: -12000 + grain, civilMoraleAvg: Math.round(all.reduce((sum, city) => sum + morale(city), 0) / all.length), borderDefenseAvg: Math.round(all.reduce((sum, city) => sum + city.defenseScore, 0) / all.length) + artilleryDefense, lowestMoraleCities: lowest };
  }
  knownMorale(city: ProvinceCityRecord) { const snap = this.kernel.buildCourtKnownSnapshot(regionFor(city.cityId)); return city.cityId === 'yanan' ? (snap.stage2Unlocked ? 70 : snap.discrepancyPendingVerify ? 38 : snap.stage === 1 ? 50 : 26) : city.cityId === 'ningyuan' ? (snap.vitalLamps[0]?.level === 'ok' ? 66 : 31) : snap.stage2Unlocked ? 68 : city.initialMorale; }
  setSpeed(speed: TimeSpeedMode) { this.#speed = speed; return this.#speed; }
  advance(days = this.#speed === 'fast' ? 10 : 1) { const alerts = this.kernel.advanceDays(days); this.#omenDays = Math.max(0, this.#omenDays - days); if (this.#omenDays === 0 && this.#omenPrepared) this.#omenTriumph = true; this.#lastDrum = alerts[0]; if (alerts.length || this.getTopLeftSummary().lowestMoraleCities[0].score < 30) this.#speed = 'paused'; return alerts; }
  urgeCourier() { this.#speed = 'urge_courier'; for (let days = 1; days <= 90; days++) { const alerts = this.advance(1); if (alerts.length) return alerts; } this.#speed = 'paused'; return []; }
  issueKnownEdict(cityId: string, policy: string, ratio = 1) { if (!kernelCities.has(cityId)) return { ok: false as const, error: 'GENERIC_CITY_EDICT_RECORDED' }; const snapshot = this.kernel.buildCourtKnownSnapshot(regionFor(cityId)); return this.kernel.enactPolicy(regionFor(cityId), policy, ratio, snapshot.caseVersion); }
}
