export type MapSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export const KEY_PASSES = ['shanhai', 'ningyuan', 'xuanfu', 'luoyang'] as const;
const passBoundaries: Array<{ pass: string; route: readonly [string, string] }> = [
  { pass: 'shanhai', route: ['shanhai', 'shuntian'] },
  { pass: 'ningyuan', route: ['ningyuan', 'jinzhou'] },
  { pass: 'xuanfu', route: ['xuanfu', 'taiyuan'] },
  { pass: 'luoyang', route: ['xian', 'luoyang'] },
  { pass: 'xian', route: ['xian', 'chengdu'] },
];

/** A pass held by Ming is a hard strategic boundary, not merely a combat modifier. */
export function canEnemyTraverseRoute(fromId: string, toId: string, mingControlledIds: Iterable<string>): boolean {
  const controlled = new Set(mingControlledIds);
  return !passBoundaries.some(({ pass, route: [a, b] }) =>
    controlled.has(pass) && ((fromId === a && toId === b) || (fromId === b && toId === a)));
}

export function getKeyPassFirepowerBonus(cellId: string): number {
  return KEY_PASSES.includes(cellId as typeof KEY_PASSES[number]) || cellId === 'xian' || cellId === 'chengdu' ? 1.5 : 1;
}

export function evaluateGrandCanal({ mingControlledIds, season, yellowRiverBreached }: { mingControlledIds: Iterable<string>; season: MapSeason; yellowRiverBreached: boolean }) {
  const controlled = new Set(mingControlledIds);
  const route = ['hangzhou', 'suzhou', 'yangzhou', 'jinan', 'tianjin', 'shuntian'] as const;
  const breakAt = ['yangzhou', 'jinan'].find(id => !controlled.has(id));
  const blocked = Boolean(breakAt || yellowRiverBreached);
  return { route, status: blocked ? 'blocked' as const : 'open' as const, speedMultiplier: blocked ? 0 : season === 'summer' ? 1.2 : 1, warning: yellowRiverBreached ? '黄河决口，漕船断航' : breakAt ? `${breakAt === 'yangzhou' ? '扬州' : '济南'}失守，漕运断航` : undefined };
}

export function evaluateBohaiSeaLane({ dengzhouHasNavy, season }: { dengzhouHasNavy: boolean; season: MapSeason }) {
  const route = ['tianjin', 'dengzhou', 'ningyuan', 'jinzhou', 'pidao'] as const;
  if (season === 'winter') return { route, status: 'frozen' as const, lossMultiplier: 1, costMultiplier: 1, warning: '渤海冰封，海道暂闭' };
  if (!dengzhouHasNavy) return { route, status: 'unavailable' as const, lossMultiplier: 1, costMultiplier: 1, warning: '登州无水师，海道未开' };
  return { route, status: 'open' as const, lossMultiplier: .5, costMultiplier: .5, warning: undefined };
}

export function checkConvoyAmbush(routeNodeIds: readonly string[], hostileUnguardedIds: Iterable<string>) {
  const hostile = new Set(hostileUnguardedIds);
  const ambushNodes = routeNodeIds.filter(id => hostile.has(id));
  return { ambushed: ambushNodes.length > 0, ambushNodes, lossMultiplier: ambushNodes.length ? .5 : 1, warning: ambushNodes.length ? `半途遭劫：${ambushNodes.join('、')}` : undefined };
}

export function computeBeaconAlerts({ enemyGatherDays, mingBorderIds }: { enemyGatherDays: number | Partial<Record<'ningyuan' | 'shanhai' | 'xuanfu' | 'datong' | 'yulin', number>>; mingBorderIds: Iterable<string> }) {
  const borders = ['ningyuan', 'shanhai', 'xuanfu', 'datong', 'yulin'] as const;
  const held = new Set(mingBorderIds);
  return borders.filter(id => {
    const days = typeof enemyGatherDays === 'number' ? enemyGatherDays : enemyGatherDays[id];
    return held.has(id) && days !== undefined && days >= 0 && days <= 30;
  }).map(id => ({ cellId: id, days: typeof enemyGatherDays === 'number' ? enemyGatherDays : enemyGatherDays[id]!, warning: '狼烟告急' }));
}
