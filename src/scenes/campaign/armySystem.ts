/**
 * 第三步：军队行军与驻防（场景层；内核暂无军队）。
 * - 驻军分三种：步卒 foot / 骑兵 horse / 水师 navy。
 * - 行军沿驿道：陆路 5 日、关隘 4 日、海路 6 日；纯骑兵陆上 ×0.6；海路必须带水师（≥ 1000）。
 * - 到己方城（或已收复城、蒙古部落驻扎）并入驻军；到后金城攻城；到流寇占格剿匪。
 * - 交战结果按兵力与兵种加权、守城加成、红夷炮科技加成决定，交战本身在地图上演 2–3 天。
 */
import { ZONE_EDGES, nodeById, neighbors } from '../warZoneData';

export type UnitKind = 'foot' | 'horse' | 'navy';
export type Troops = Record<UnitKind, number>;

export const UNIT_NAME: Record<UnitKind, string> = { foot: '步卒', horse: '骑兵', navy: '水师' };
export const troops = (foot = 0, horse = 0, navy = 0): Troops => ({ foot, horse, navy });
export const total = (t?: Troops) => (t ? t.foot + t.horse + t.navy : 0);
export const addTroops = (a: Troops, b: Troops): Troops => ({ foot: a.foot + b.foot, horse: a.horse + b.horse, navy: a.navy + b.navy });
export const subTroops = (a: Troops, b: Troops): Troops => ({ foot: Math.max(0, a.foot - b.foot), horse: Math.max(0, a.horse - b.horse), navy: Math.max(0, a.navy - b.navy) });
export const scaleTroops = (a: Troops, k: number): Troops => ({ foot: Math.round(a.foot * k), horse: Math.round(a.horse * k), navy: Math.round(a.navy * k) });
export const dominant = (t: Troops): UnitKind => (t.navy >= t.horse && t.navy >= t.foot ? 'navy' : t.horse > t.foot ? 'horse' : 'foot');
export const troopsText = (t: Troops) => (['foot', 'horse', 'navy'] as UnitKind[]).filter(k => t[k] > 0).map(k => `${UNIT_NAME[k]} ${(t[k] / 10000).toFixed(t[k] % 10000 ? 1 : 0)}万`).join('　') || '无兵';

/** 开局驻军（游戏标定值，非史实精确数） */
export const INITIAL_GARRISON: Record<string, Troops> = {
  jingshi: troops(30000, 10000),
  xuanfu: troops(4000, 2000),
  datong: troops(6000, 3000),
  shanhai: troops(12000, 3000),
  ningyuan: troops(15000, 5000),
  jinzhou: troops(9000, 3000),
  yanan: troops(3000),
  xian: troops(6000, 2000),
  kaifeng: troops(5000),
  jinan: troops(4000),
  dengzhou: troops(3000, 0, 4000),
  wuchang: troops(4000),
  yingtian: troops(6000, 0, 2000),
  suzhou: troops(2000, 0, 1000),
  hangzhou: troops(2000),
  nanchang: troops(2000),
  yuegang: troops(1000, 0, 3000),
  chengdu: troops(4000),
  guangzhou: troops(3000, 0, 2000),
  guangning: troops(5000, 3000),
  shengjing: troops(10000, 20000),
  liaoyang: troops(6000, 4000),
  lvshun: troops(3000),
};

export const EDGE_DAYS = { land: 5, pass: 4, sea: 6 } as const;
export const MIN_FLEET = 1000;
export const BANDIT_STRENGTH = troops(5000);

export function edgeOf(a: string, b: string) {
  return ZONE_EDGES.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
}

export function edgeDaysFor(t: Troops | undefined, a: string, b: string) {
  const e = edgeOf(a, b);
  if (!e) return 99;
  if (e.type === 'sea' || !t) return EDGE_DAYS[e.type];
  const horseOnly = t.horse > 0 && t.foot === 0 && t.navy === 0;
  return horseOnly ? EDGE_DAYS[e.type] * 0.6 : EDGE_DAYS[e.type];
}

export function canUseEdge(t: Troops, a: string, b: string) {
  const e = edgeOf(a, b);
  if (!e) return false;
  return e.type !== 'sea' || t.navy >= MIN_FLEET;
}

export interface OwnershipView { lost: Set<string>; captured: Set<string> }

/** 某格当前归属 */
export function ownerOf(w: OwnershipView, id: string): 'ming' | 'jin' | 'mongol' {
  const n = nodeById(id);
  if (!n) return 'mongol';
  if (w.lost.has(id)) return 'jin';
  if (w.captured.has(id)) return 'ming';
  return n.realm;
}

/** 明军中途可经过：本方城、已收复城、不与后金结盟的蒙古部落（科尔沁为后金盟部，不可借道） */
export function mingPassable(w: OwnershipView, id: string) {
  const o = ownerOf(w, id);
  return o === 'ming' || (o === 'mongol' && id !== 'horqin');
}

/** 带兵种约束的寻路（海路要水师），终点不受“可经过”限制 */
export function planPath(w: OwnershipView, t: Troops, from: string, to: string): string[] {
  if (from === to) return [];
  const prev = new Map<string, string>([[from, '']]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) break;
    for (const next of neighbors(cur)) {
      if (prev.has(next) || !canUseEdge(t, cur, next)) continue;
      if (next !== to && !mingPassable(w, next)) continue;
      prev.set(next, cur);
      queue.push(next);
    }
  }
  if (!prev.has(to)) return [];
  const path: string[] = [];
  for (let p = to; p !== ''; p = prev.get(p)!) path.unshift(p);
  return path;
}

export function perEdgeDays(t: Troops, path: string[]) {
  const out: number[] = [];
  for (let i = 0; i < path.length - 1; i++) out.push(edgeDaysFor(t, path[i], path[i + 1]));
  return out;
}

/** 战力：骑兵 1.4、步卒 1.0、水师登岸 0.7；守城 ×1.4；明军红夷炮每级 +12% */
export function power(t: Troops, opts: { defending?: boolean; fort?: boolean; artilleryTier?: number } = {}) {
  let p = t.foot * 1 + t.horse * 1.4 + t.navy * 0.65;
  if (opts.defending) p *= opts.fort ? 1.4 : 1.15;
  if (opts.artilleryTier) p *= 1 + 0.12 * opts.artilleryTier;
  return p;
}

/** 确定性会战结果：返回双方战后兵力 */
export function resolveBattle(attacker: Troops, defender: Troops, ap: number, dp: number) {
  const win = ap > dp;
  const ratio = win ? dp / Math.max(1, ap) : ap / Math.max(1, dp);
  const winnerKeep = Math.max(0.35, 1 - ratio * 0.45);
  const loserKeep = 0.12;
  return {
    attackerWins: win,
    attacker: scaleTroops(attacker, win ? winnerKeep : loserKeep),
    defender: scaleTroops(defender, win ? loserKeep : winnerKeep),
  };
}
