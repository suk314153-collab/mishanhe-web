import { computeNationCapacity, type NationCapacity } from './foreignPowerCapacity';
import { cloneWorld53Graph, type NationId, type World53Graph } from './world53Graph';

export type WarPhase = 'SCRIPTED_CONTAINMENT' | 'TOTAL_WAR';
export interface TotalWarState { world: World53Graph; day: number; courtStability: number; playerInvadedForeign: boolean; jinSmugglingBonus?: number; warPhase: WarPhase; triggerReason?: string; }
export interface TotalWarReport { phase: WarPhase; triggerReason?: string; battles: Array<{ attacker: NationId; from: string; to: string; defender: NationId }>; capacities: Record<NationId, NationCapacity>; }
const foreignNations: NationId[] = ['jin', 'mongol', 'joseon', 'tibet', 'dai_viet'];

export function createTotalWarState(world: World53Graph, initial: Omit<TotalWarState, 'world' | 'warPhase' | 'triggerReason'>): TotalWarState { return { world: cloneWorld53Graph(world), ...initial, warPhase: 'SCRIPTED_CONTAINMENT' }; }
export function updateWarPhase(state: TotalWarState): WarPhase {
  if (state.warPhase === 'TOTAL_WAR') return state.warPhase;
  const lostMing = Object.values(state.world.cities).filter(city => city.initialNationId === 'ming' && city.nationId !== 'ming').length;
  const reason = state.day >= 1950 ? 'DAY_1950' : state.playerInvadedForeign ? 'PLAYER_INVADED_FOREIGN' : state.courtStability < 28 ? 'COURT_STABILITY' : lostMing >= 5 ? 'MING_LOST_FIVE_CITIES' : undefined;
  if (reason) { state.warPhase = 'TOTAL_WAR'; state.triggerReason = reason; }
  return state.warPhase;
}
const capacities = (state: TotalWarState) => Object.fromEntries((['ming', ...foreignNations] as NationId[]).map(nation => [nation, computeNationCapacity(state.world, nation, { jinSmugglingBonus: state.jinSmugglingBonus })])) as Record<NationId, NationCapacity>;
const neighbors = (world: World53Graph, id: string) => world.edges.filter(edge => edge.from === id).map(edge => world.cities[edge.to]);

/** One 90-day turn: containment does not attack; total war musters, then resolves border assaults. */
export function stepTotalWarQuarter(state: TotalWarState): TotalWarReport {
  updateWarPhase(state); let current = capacities(state);
  if (state.warPhase === 'SCRIPTED_CONTAINMENT') return { phase: state.warPhase, capacities: current, battles: [] };
  const battles: TotalWarReport['battles'] = [];
  for (const nation of foreignNations) {
    const held = Object.values(state.world.cities).filter(city => city.nationId === nation);
    const total = held.reduce((sum, city) => sum + city.troops, 0);
    let recruits = Math.min(current[nation].quarterlyReinforceQuota, Math.max(0, current[nation].maxTroopCap - total));
    for (const city of [...held].sort((a, b) => a.troops - b.troops)) { const share = Math.min(recruits, Math.ceil(current[nation].quarterlyReinforceQuota / Math.max(1, held.length))); city.troops += share; city.training = (city.training * (city.troops - share) + share * current[nation].baselineTraining) / city.troops; recruits -= share; }
    const candidates = held.flatMap(from => neighbors(state.world, from.id).filter(to => to.nationId !== nation).map(to => ({ from, to }))).sort((a, b) => (a.to.troops - b.to.troops) - (b.from.troops - a.from.troops));
    const target = candidates[0];
    if (!target) continue;
    const force = Math.floor(target.from.troops * 0.6);
    const strength = force * (0.55 + target.from.training / 200);
    if (force > 0 && strength >= target.to.troops) { const defender = target.to.nationId; target.from.troops -= force; target.to.nationId = nation; target.to.troops = Math.max(1, Math.floor(force * 0.7)); target.to.training = target.from.training; battles.push({ attacker: nation, from: target.from.id, to: target.to.id, defender }); current = capacities(state); }
  }
  return { phase: state.warPhase, triggerReason: state.triggerReason, capacities: current, battles };
}
