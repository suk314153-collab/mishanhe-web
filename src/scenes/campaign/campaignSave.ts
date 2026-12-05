import { SandtableCampaignEngine, type TiangongTrack } from '../../core/sandtableEngine';
import { restoreGovernanceSave, type GovernanceSave } from '../../core/governanceSave';
import type { YananScenario } from '../../core/governanceKernel';
import { StormDirector, type World } from './stormDirector';
import type { CourtState } from './courtPolitics';
import type { EconomySave } from './economySystem';
import type { StorySave } from '../../engine/storyDirector';
import type { FiscalReforms, FiscalState } from '../../engine/mingFiscalModel';
import type { Arsenal, MilitaryUnit } from '../../engine/militaryTraining';
import type { TotalWarState } from '../../engine/totalWarDirector';
import type { ImperialOfficer, OfficeId } from '../../engine/imperialCabinet';
import type { WorkshopOrder } from '../../engine/militaryTraining';
import type { FocusTreeState } from '../../engine/nationalFocusTree';
import type { ProductionState } from '../../engine/productionLines';
import type { DiplomacyState } from '../../engine/worldTensionDiplomacy';
import type { Army, NavalInvasion } from '../../engine/frontlineCombat';

export const CAMPAIGN_SAVE_KEY = 'mishanhe_warzone_save_v1';
type PlainWorld = Omit<World, 'captured' | 'flags' | 'lost'> & { captured: string[]; flags: string[]; lost: string[] };
type SavedEvent = Record<string, unknown> & { id: string; phase: string };
export interface CampaignStorySave { story: StorySave; fiscal: FiscalState; reforms: FiscalReforms; lastSettledDay: number }
export interface War53Save { totalWar: TotalWarState; training: Record<string, MilitaryUnit>; arsenal: Arsenal; lastQuarter: number }
export interface PhaseTwoSave { cabinet: Record<OfficeId, ImperialOfficer>; arsenalQueue: WorkshopOrder[]; prologueDone: boolean }
export interface StageFiveSave { focusTree: FocusTreeState; productionLines: ProductionState; tensionDiplomacy: DiplomacyState; frontlineCombat?: { attacker: Army; defender: Army }; navalInvasion?: NavalInvasion; sandboxEndlessMode: boolean }
export interface CampaignSave { version: 1; scenario: YananScenario; governance: GovernanceSave; tech: Record<TiangongTrack, number>; industry: Record<string, number>; director: { day: number; frac: number; speed: number; world: PlainWorld; court?: CourtState; economy?: EconomySave; events: SavedEvent[]; rumors: StormDirector['rumors']; log: StormDirector['log'] }; story?: CampaignStorySave; war53?: War53Save; phase2?: PhaseTwoSave; stage5?: StageFiveSave }

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export function hasCampaignSave() { try { return !!localStorage.getItem(CAMPAIGN_SAVE_KEY); } catch { return false; } }
export function clearCampaignSave() { try { localStorage.removeItem(CAMPAIGN_SAVE_KEY); } catch { /* storage is optional */ } }
export function saveCampaign(director: StormDirector, _legacyScenario?: YananScenario, story?: CampaignStorySave, war53?: War53Save, phase2?: PhaseTwoSave, stage5?: StageFiveSave): CampaignSave {
  const w = director.world;
  const world: PlainWorld = { ...clone({ ...w, captured: [], flags: [], lost: [] }), captured: [...w.captured], flags: [...w.flags], lost: [...w.lost] };
  const tech = director.engine.getTechnology();
  const industry: Record<string, number> = {};
  for (const city of director.engine.cities) { const level = director.engine.getIndustryLevel(city.cityId); if (level) industry[city.cityId] = level; }
  const events = director.events.map(event => clone(event) as unknown as SavedEvent);
  // The kernel is the only authority for the hidden opening case. Callers used
  // to infer it from the URL/default, which could save the wrong replay case.
  const scenario = director.engine.kernel.getSave().scenario;
  const save: CampaignSave = { version: 1, scenario, governance: director.engine.kernel.getSave(), tech, industry, director: { day: director.day, frac: director.frac, speed: director.speed, world, court: clone(director.court), economy: director.economy.save(), events, rumors: clone(director.rumors), log: clone(director.log) }, ...(story ? { story: clone(story) } : {}), ...(war53 ? { war53: clone(war53) } : {}), ...(phase2 ? { phase2: clone(phase2) } : {}), ...(stage5 ? { stage5: clone(stage5) } : {}) };
  localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(save));
  return save;
}
export function loadCampaignSave(): CampaignSave | null { try { const raw = localStorage.getItem(CAMPAIGN_SAVE_KEY); const save = raw ? JSON.parse(raw) as CampaignSave : null; return save?.version === 1 ? save : null; } catch { return null; } }
export function restoreCampaign(save: CampaignSave): StormDirector {
  const engine = new SandtableCampaignEngine(save.scenario);
  // The facade deliberately exposes no setter; restoring its read-only kernel keeps the safe facade intact.
  Reflect.set(engine, 'kernel', restoreGovernanceSave(save.governance, save.scenario));
  for (const [track, tier] of Object.entries(save.tech) as [TiangongTrack, number][]) for (let i = 0; i < tier; i++) engine.upgradeTechnology(track);
  for (const [city, level] of Object.entries(save.industry)) for (let i = 0; i < level; i++) engine.upgradeIndustry(city);
  const director = new StormDirector(engine, undefined, save.director.economy);
  const sw = save.director.world; Object.assign(director.world, clone(sw), { captured: new Set(sw.captured), flags: new Set(sw.flags), lost: new Set(sw.lost) });
  // 账本以晚明财政模型为准：旧档里的 sceneSpend 是相对内核国库的累计数，不能再过账
  director.world.sceneSpend = 0;
  if (save.story) { director.fiscal = clone(save.story.fiscal); director.fiscalReforms = clone(save.story.reforms ?? {}); director.lastSettledDay = save.story.lastSettledDay ?? 0; }
  director.world.battlesWon ??= 0; director.world.battlesLost ??= 0; director.world.totalTaxCollected ??= 0; director.world.deficitDays ??= 0;
  director.day = save.director.day; director.frac = save.director.frac; director.speed = save.director.speed as 0 | 1 | 2 | 3 | 4;
  if (save.director.court) director.court = clone(save.director.court);
  director.rumors = clone(save.director.rumors); director.log = clone(save.director.log);
  for (const saved of save.director.events) { const event = director.events.find(e => e.id === saved.id); if (event) Object.assign(event, clone(saved)); }
  return director;
}
