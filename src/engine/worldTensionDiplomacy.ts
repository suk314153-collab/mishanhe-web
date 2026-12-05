export type ForeignPower = 'korea' | 'annam' | 'tibet' | 'mongols';
export type DiplomaticStatus = 'independent' | 'tributary' | 'annexed';
export interface WarJustification { target: ForeignPower; daysRemaining: number; }
export interface DiplomacyState { worldTension: number; totalWar: boolean; justification?: WarJustification; relations: Record<ForeignPower, DiplomaticStatus>; sandboxEndlessMode: boolean; chronicleIssued: boolean; }
export function createDiplomacyState(): DiplomacyState { return { worldTension: 22, totalWar: false, relations: { korea: 'independent', annam: 'independent', tibet: 'independent', mongols: 'independent' }, sandboxEndlessMode: false, chronicleIssued: false }; }
export function addWorldTension(state: DiplomacyState, amount: number, greatPowerWar = false): number { state.worldTension = Math.max(0, Math.min(100, state.worldTension + Math.max(0, amount))); if (greatPowerWar || state.worldTension >= 65) state.totalWar = true; return state.worldTension; }
export function registerAiAggression(state: DiplomacyState, focuses = 1): number { return addWorldTension(state, Math.max(0, focuses) * 5); }
export function startJustifyWar(state: DiplomacyState, target: ForeignPower): boolean { if (state.justification || state.relations[target] === 'annexed') return false; state.justification = { target, daysRemaining: 60 }; addWorldTension(state, 3); return true; }
export function advanceDiplomacyDays(state: DiplomacyState, days: number): boolean { if (!state.justification) return false; state.justification.daysRemaining -= Math.max(0, Math.floor(days)); return state.justification.daysRemaining <= 0; }
export function declareWar(state: DiplomacyState, target: ForeignPower): boolean { if (!state.justification || state.justification.target !== target || state.justification.daysRemaining > 0) return false; state.justification = undefined; addWorldTension(state, 10, true); return true; }
export function establishTributary(state: DiplomacyState, target: ForeignPower): boolean { if (state.relations[target] !== 'independent') return false; state.relations[target] = 'tributary'; return true; }
export function annexPower(state: DiplomacyState, target: ForeignPower): boolean { if (state.relations[target] === 'annexed') return false; state.relations[target] = 'annexed'; return true; }
export function reachJiashenDay(state: DiplomacyState, day: number): boolean { if (day < 5923) return false; state.chronicleIssued = true; return true; }
export function enableEndlessSandbox(state: DiplomacyState): boolean { if (!state.chronicleIssued) return false; state.sandboxEndlessMode = true; return true; }
