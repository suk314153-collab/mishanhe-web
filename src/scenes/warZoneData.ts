import { resolveAsset } from "../resolveAsset";
/**
 * 敌我战区大地图数据：节点位置按底图 map_base.webp（1376×768）宽高百分比给出。
 * 与 provinces_cities.json 的旧沙盘透视坐标无关；城市数值通过 recordId 关联。
 */
export const MAP_W = 1376;
export const MAP_H = 768;
export const MAP_BASE = resolveAsset("/assets/map/map_base.webp");
export const SPRITE_SHEET = resolveAsset("/assets/map/sprites_sheet.webp");

export type Realm = 'ming' | 'jin' | 'mongol';
export type NodeKind = 'fort' | 'city' | 'bridge' | 'steppe';
export type EdgeType = 'land' | 'pass' | 'sea';

export interface ZoneNode {
  id: string;
  name: string;
  realm: Realm;
  /** 占底图宽度百分比 */
  x: number;
  /** 占底图高度百分比 */
  y: number;
  kind: NodeKind;
  /** provinces_cities.json 里的 cityId，有则显示真实数值与景箱 */
  recordId?: string;
  /** 没有记录时的兜底数值 */
  fallback?: { province: string; morale: number; grainDays: number; seasonTax: number; defense: number };
  labelSide?: 'below' | 'above' | 'left' | 'right';
}

export interface ZoneEdge { a: string; b: string; type: EdgeType; name?: string }

export const REALM_INFO: Record<Realm, { name: string; color: string }> = {
  ming: { name: '大明', color: '#c96b5a' },
  jin: { name: '后金', color: '#5f6f8f' },
  mongol: { name: '蒙古', color: '#b89d68' },
};

/** 19 个大明战略节点 + 后金 4 格 + 蒙古 3 格 */
export const ZONE_NODES: ZoneNode[] = [
  { id: 'jingshi', name: '京师', realm: 'ming', x: 61.5, y: 30.8, kind: 'city', recordId: 'shuntian' },
  { id: 'xuanfu', name: '宣府', realm: 'ming', x: 52.0, y: 28.8, kind: 'fort', labelSide: 'left', fallback: { province: '北直隶 · 宣府镇', morale: 52, grainDays: 31, seasonTax: 800, defense: 60 } },
  { id: 'datong', name: '大同', realm: 'ming', x: 47.5, y: 32.5, kind: 'fort', recordId: 'datong' },
  { id: 'shanhai', name: '山海关', realm: 'ming', x: 66.8, y: 28.0, kind: 'fort', labelSide: 'left', fallback: { province: '北直隶 · 蓟辽', morale: 55, grainDays: 33, seasonTax: 500, defense: 72 } },
  { id: 'ningyuan', name: '宁远', realm: 'ming', x: 69.8, y: 24.5, kind: 'fort', recordId: 'ningyuan', labelSide: 'right' },
  { id: 'jinzhou', name: '锦州', realm: 'ming', x: 72.8, y: 21.5, kind: 'fort', labelSide: 'above', fallback: { province: '辽东 · 关宁锦防线', morale: 40, grainDays: 21, seasonTax: 300, defense: 58 } },
  { id: 'yanan', name: '延安', realm: 'ming', x: 41.8, y: 39.0, kind: 'city', recordId: 'yanan' },
  { id: 'xian', name: '西安', realm: 'ming', x: 39.2, y: 46.8, kind: 'city', recordId: 'xian' },
  { id: 'dengzhou', name: '登州', realm: 'ming', x: 68.6, y: 39.2, kind: 'city', recordId: 'denglai' },
  { id: 'jinan', name: '济南', realm: 'ming', x: 61.5, y: 41.5, kind: 'city', fallback: { province: '山东布政司', morale: 58, grainDays: 46, seasonTax: 3800, defense: 50 } },
  { id: 'kaifeng', name: '开封', realm: 'ming', x: 52.2, y: 45.2, kind: 'city', recordId: 'kaifeng' },
  { id: 'wuchang', name: '武昌', realm: 'ming', x: 53.6, y: 59.5, kind: 'bridge', recordId: 'wuchang' },
  { id: 'yingtian', name: '应天', realm: 'ming', x: 64.6, y: 55.6, kind: 'city', recordId: 'yingtian', labelSide: 'left' },
  { id: 'suzhou', name: '苏州', realm: 'ming', x: 69.2, y: 57.5, kind: 'bridge', recordId: 'suzhou', labelSide: 'right' },
  { id: 'hangzhou', name: '杭州', realm: 'ming', x: 67.6, y: 62.4, kind: 'bridge', recordId: 'hangzhou' },
  { id: 'nanchang', name: '南昌', realm: 'ming', x: 59.0, y: 66.5, kind: 'city', recordId: 'nanchang' },
  { id: 'yuegang', name: '月港', realm: 'ming', x: 66.8, y: 79.6, kind: 'bridge', recordId: 'yuegang' },
  { id: 'chengdu', name: '成都', realm: 'ming', x: 33.6, y: 58.2, kind: 'city', recordId: 'chengdu' },
  { id: 'guangzhou', name: '广州', realm: 'ming', x: 54.6, y: 86.4, kind: 'city', recordId: 'guangzhou' },
  { id: 'guangning', name: '广宁', realm: 'jin', x: 69.0, y: 17.5, kind: 'fort', labelSide: 'above' },
  { id: 'shengjing', name: '盛京', realm: 'jin', x: 80.0, y: 20.5, kind: 'city', labelSide: 'above' },
  { id: 'liaoyang', name: '辽阳', realm: 'jin', x: 79.2, y: 25.5, kind: 'city' },
  { id: 'lvshun', name: '旅顺', realm: 'jin', x: 73.2, y: 31.2, kind: 'fort' },
  { id: 'horqin', name: '科尔沁', realm: 'mongol', x: 63.0, y: 11.0, kind: 'steppe' },
  { id: 'chahar', name: '察哈尔', realm: 'mongol', x: 49.5, y: 18.5, kind: 'steppe' },
  { id: 'tumed', name: '土默特', realm: 'mongol', x: 38.0, y: 22.0, kind: 'steppe' },
];

export const ZONE_EDGES: ZoneEdge[] = [
  { a: 'jingshi', b: 'xuanfu', type: 'pass', name: '居庸关' },
  { a: 'xuanfu', b: 'datong', type: 'land' },
  { a: 'datong', b: 'tumed', type: 'pass', name: '杀虎口' },
  { a: 'xuanfu', b: 'chahar', type: 'pass', name: '张家口' },
  { a: 'datong', b: 'yanan', type: 'land' },
  { a: 'yanan', b: 'xian', type: 'land' },
  { a: 'xian', b: 'kaifeng', type: 'pass', name: '潼关' },
  { a: 'xian', b: 'chengdu', type: 'pass', name: '剑门' },
  { a: 'kaifeng', b: 'jingshi', type: 'land' },
  { a: 'kaifeng', b: 'jinan', type: 'land' },
  { a: 'jinan', b: 'jingshi', type: 'land' },
  { a: 'jinan', b: 'dengzhou', type: 'land' },
  { a: 'jingshi', b: 'shanhai', type: 'land' },
  { a: 'shanhai', b: 'ningyuan', type: 'pass', name: '山海关' },
  { a: 'ningyuan', b: 'jinzhou', type: 'land' },
  { a: 'jinzhou', b: 'guangning', type: 'land' },
  { a: 'guangning', b: 'shengjing', type: 'land' },
  { a: 'shengjing', b: 'liaoyang', type: 'land' },
  { a: 'liaoyang', b: 'lvshun', type: 'land' },
  { a: 'dengzhou', b: 'lvshun', type: 'sea', name: '渡渤海' },
  { a: 'shengjing', b: 'horqin', type: 'land' },
  { a: 'horqin', b: 'chahar', type: 'land' },
  { a: 'chahar', b: 'tumed', type: 'land' },
  { a: 'kaifeng', b: 'wuchang', type: 'land' },
  { a: 'chengdu', b: 'wuchang', type: 'land' },
  { a: 'wuchang', b: 'yingtian', type: 'land' },
  { a: 'jinan', b: 'yingtian', type: 'land' },
  { a: 'yingtian', b: 'suzhou', type: 'land' },
  { a: 'suzhou', b: 'hangzhou', type: 'land' },
  { a: 'hangzhou', b: 'nanchang', type: 'land' },
  { a: 'nanchang', b: 'wuchang', type: 'land' },
  { a: 'nanchang', b: 'guangzhou', type: 'pass', name: '梅岭' },
  { a: 'hangzhou', b: 'yuegang', type: 'land' },
  { a: 'yuegang', b: 'guangzhou', type: 'land' },
  { a: 'suzhou', b: 'yuegang', type: 'sea' },
  { a: 'suzhou', b: 'dengzhou', type: 'sea', name: '漕海运' },
];

/** 国名与邻国标签（底图上已有粗国界，这里只写名字） */
export const REALM_LABELS: Array<{ name: string; x: number; y: number; tone: string; size: number }> = [
  { name: '大 明', x: 47.0, y: 52.0, tone: '#7e2e22', size: 30 },
  { name: '后 金', x: 87.5, y: 13.5, tone: '#2d3a57', size: 24 },
  { name: '蒙 古', x: 30.0, y: 9.0, tone: '#6d5730', size: 26 },
  { name: '朝 鲜', x: 92.0, y: 36.0, tone: '#5a4360', size: 20 },
  { name: '乌 思 藏', x: 11.0, y: 40.0, tone: '#4f5d63', size: 20 },
  { name: '安 南', x: 31.0, y: 95.0, tone: '#3f5a3c', size: 18 },
  { name: '大员 · 荷兰据', x: 73.8, y: 89.2, tone: '#2b1d12', size: 13.5 },
  { name: '鸡笼 · 西班牙据', x: 78.6, y: 80.5, tone: '#2b1d12', size: 13.5 },
];

export const nodeById = (id: string) => ZONE_NODES.find(node => node.id === id);
export const neighbors = (id: string) => ZONE_EDGES.flatMap(edge => edge.a === id ? [edge.b] : edge.b === id ? [edge.a] : []);

/** 广度优先：passable 决定中途能否经过（终点不受限） */
export function findPath(from: string, to: string, passable: (id: string) => boolean): string[] {
  const prev = new Map<string, string>([[from, '']]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) break;
    for (const next of neighbors(cur)) {
      if (prev.has(next) || (next !== to && !passable(next))) continue;
      prev.set(next, cur);
      queue.push(next);
    }
  }
  if (!prev.has(to)) return [];
  const path: string[] = [];
  for (let p = to; p !== ''; p = prev.get(p)!) path.unshift(p);
  return path;
}

/** 弧线控制点（向上方鼓出线长 12%） */
function arcControl(ax: number, ay: number, bx: number, by: number) {
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  let nx = -(by - ay), ny = bx - ax;
  const len = Math.hypot(nx, ny) || 1;
  nx /= len; ny /= len;
  if (ny > 0) { nx = -nx; ny = -ny; }
  const bulge = Math.hypot(bx - ax, by - ay) * 0.12;
  return { x: mx + nx * bulge, y: my + ny * bulge };
}

/** 两点间的柔和弧线 */
export function arcPath(ax: number, ay: number, bx: number, by: number) {
  const c = arcControl(ax, ay, bx, by);
  return `M ${ax} ${ay} Q ${c.x} ${c.y} ${bx} ${by}`;
}

/** 两个节点之间弧线上 k（0..1）处的点，军队、银车沿驿道走用 */
export function arcPoint(fromId: string, toId: string, k: number) {
  const a = toWorld(nodeById(fromId)!), b = toWorld(nodeById(toId)!);
  if (fromId === toId) return a;
  const c = arcControl(a.x, a.y, b.x, b.y);
  const u = 1 - k;
  return { x: u * u * a.x + 2 * u * k * c.x + k * k * b.x, y: u * u * a.y + 2 * u * k * c.y + k * k * b.y };
}

/** 一条路径上从第 i 段起的弧线 d 属性（行军前方虚线） */
export function pathArcs(path: string[], fromIndex = 0) {
  const parts: string[] = [];
  for (let i = fromIndex; i < path.length - 1; i++) {
    const a = toWorld(nodeById(path[i])!), b = toWorld(nodeById(path[i + 1])!);
    parts.push(arcPath(a.x, a.y, b.x, b.y));
  }
  return parts.join(' ');
}

export const toWorld = (node: ZoneNode) => ({ x: node.x / 100 * MAP_W, y: node.y / 100 * MAP_H });
