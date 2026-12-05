import type { Arsenal } from './militaryTraining';

export interface Army { id: string; nation: string; city: string; troops: number; org: number; training?: number; artillery?: number; commander?: number; equipment?: Partial<Arsenal>; }
export interface CombatModifiers { attackerCommander?: number; defenderCommander?: number; artillerySuppression?: number; fortress?: number; attackerSupply?: boolean; defenderSupply?: boolean; }
export interface CombatBubble { score: number; color: 'green' | 'yellow' | 'red'; durationDays: number; detail: { commander: number; artillery: number; fortress: number; organization: number }; }
export interface SupplyMap { capital: string; friendlyCities: string[]; ports?: string[]; landLinks: Record<string, string[]>; seaLinks?: Record<string, string[]>; }
export interface EncirclementResult { outcome: 'retreat' | 'destroyed' | 'holding'; loot?: { heavyCavalryHorses: number; musketsPowder: number; heavyCannonsCarts: number }; report?: string; }
export interface NavalInvasion { origin: 'dengzhou' | 'tianjin' | 'yuegang'; target: string; troops: number; daysRemaining: number; }
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export function resolveCombatBubble(attacker: Army, defender: Army, modifiers: CombatModifiers = {}): CombatBubble {
  const commander = (modifiers.attackerCommander ?? attacker.commander ?? 0) - (modifiers.defenderCommander ?? defender.commander ?? 0);
  const artillery = (attacker.artillery ?? 0) - (defender.artillery ?? 0) - (modifiers.artillerySuppression ?? 0);
  const fortress = modifiers.fortress ?? 0; const organization = attacker.org - defender.org;
  const supply = (modifiers.attackerSupply === false ? -18 : 0) - (modifiers.defenderSupply === false ? -18 : 0);
  const score = clamp(50 + commander + artillery + organization * .35 - fortress + supply, 0, 100);
  return { score, color: score > 60 ? 'green' : score < 40 ? 'red' : 'yellow', durationDays: clamp(Math.round(16 - Math.abs(score - 50) * .28), 8, 25), detail: { commander, artillery, fortress, organization } };
}
export function hasSupplyConnection(city: string, map: SupplyMap): boolean { const seen = new Set<string>(); const queue = [city]; const links = (place: string) => [...(map.landLinks[place] ?? []), ...(map.seaLinks?.[place] ?? [])]; while (queue.length) { const current = queue.shift()!; if (current === map.capital || map.ports?.includes(current)) return true; if (seen.has(current)) continue; seen.add(current); for (const next of links(current)) if (!seen.has(next)) queue.push(next); } return false; }
/** Supplies restore organization; isolated armies have their ceiling collapse and fight at 55% power. */
export function advanceArmyDay(army: Army, supplied: boolean): { combatMultiplier: number } { if (supplied) army.org = clamp(army.org + 2, 0, 100); else army.org = Math.max(0, army.org - 8); return { combatMultiplier: supplied ? 1 : .55 }; }
export function resolveOrgCollapse(army: Army, adjacentFriendlyCities: string[], arsenal: Arsenal): EncirclementResult { if (army.org > 0) return { outcome: 'holding' }; if (adjacentFriendlyCities.length) { army.city = adjacentFriendlyCities[0]; army.troops = Math.max(0, Math.floor(army.troops * .8)); army.org = 20; return { outcome: 'retreat' }; } const stock = army.equipment ?? {}; const loot = { heavyCavalryHorses: Math.floor((stock.heavyCavalryHorses ?? 0) * .3), musketsPowder: Math.floor((stock.musketsPowder ?? 0) * .3), heavyCannonsCarts: Math.floor((stock.heavyCannonsCarts ?? 0) * .3) }; arsenal.heavyCavalryHorses += loot.heavyCavalryHorses; arsenal.musketsPowder += loot.musketsPowder; arsenal.heavyCannonsCarts += loot.heavyCannonsCarts; army.troops = 0; return { outcome: 'destroyed', loot, report: '合围全歼：缴获敌军三成军械，已入工部武库。' }; }
export function startNavalInvasion(origin: NavalInvasion['origin'], target: string, troops: number, hasFleet: boolean, navalSupremacy: boolean, navyDoctrine = false): NavalInvasion | undefined { const cap = navyDoctrine ? 20000 : 10000; if (!hasFleet || !navalSupremacy || troops <= 0 || troops > cap) return undefined; return { origin, target, troops, daysRemaining: 35 }; }
export function advanceNavalInvasion(invasion: NavalInvasion, days: number): boolean { invasion.daysRemaining = Math.max(0, invasion.daysRemaining - Math.max(0, Math.floor(days))); return invasion.daysRemaining === 0; }
