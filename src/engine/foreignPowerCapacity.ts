import type { NationId, World53Graph } from './world53Graph';

export interface NationCapacity { nationId: NationId; agriCap: number; ironCap: number; maxTroopCap: number; quarterlyReinforceQuota: number; musterDays: number; baselineTraining: number; }
export interface NationCapacityOptions { jinSmugglingBonus?: number; }

const baselineTraining: Record<NationId, number> = { ming: 50, jin: 80, mongol: 72, joseon: 58, tibet: 58, dai_viet: 58 };

/** Capacity is wholly tied to currently held cities; no off-map reinforcement reserve exists. */
export function computeNationCapacity(world: World53Graph, nationId: NationId, options: NationCapacityOptions = {}): NationCapacity {
  const holdings = Object.values(world.cities).filter(city => city.nationId === nationId);
  const agriCap = holdings.reduce((sum, city) => sum + city.agriCap, 0);
  const rawIron = holdings.reduce((sum, city) => sum + city.ironCap, 0);
  const ironCap = nationId === 'jin' ? rawIron * (1 + Math.max(0, options.jinSmugglingBonus ?? 0)) : rawIron;
  const maxTroopCap = Math.floor(agriCap * 1600 + ironCap * 1200);
  return { nationId, agriCap, ironCap, maxTroopCap, quarterlyReinforceQuota: Math.floor(maxTroopCap * 0.12), musterDays: nationId === 'ming' ? 90 : 30, baselineTraining: baselineTraining[nationId] };
}
