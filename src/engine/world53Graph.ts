export type NationId = 'ming' | 'jin' | 'mongol' | 'joseon' | 'tibet' | 'dai_viet';

export interface WorldCity {
  id: string; name: string; nationId: NationId; initialNationId: NationId;
  xPct: number; yPct: number; troops: number; training: number; agriCap: number; ironCap: number;
}
export interface WorldEdge { from: string; to: string; isSea: boolean; }
export interface World53Graph { cities: Record<string, WorldCity>; edges: WorldEdge[]; }

type CitySeed = [string, string, NationId, number, number, number, number, number, number];
const city = ([id, name, nationId, xPct, yPct, troops, training, agriCap, ironCap]: CitySeed): WorldCity =>
  ({ id, name, nationId, initialNationId: nationId, xPct, yPct, troops, training, agriCap, ironCap });

const seeds: CitySeed[] = [
  ['shuntian','京师','ming',61.5,30.8,24000,55,18,4],['tianjin','天津','ming',64.5,34,10000,48,12,2],['shanhai','山海关','ming',66.8,28,16000,62,7,3],['ningyuan','宁远','ming',69.8,24.5,12000,58,6,2],['jinzhou','锦州','ming',72.5,21.8,10000,55,7,3],['xuanfu','宣府','ming',52.8,28.5,12000,55,5,3],['datong','大同','ming',47.5,32.2,11000,52,6,5],['yulin','榆林','ming',41.2,33.8,9000,50,5,3],['yanan','延安','ming',41.8,39.2,7000,42,8,2],['guyuan','固原','ming',33.5,39.5,7000,48,5,3],['ganzhou','甘州','ming',24.5,35.5,8000,50,6,4],
  ['taiyuan','太原','ming',47.2,38.2,12000,50,10,5],['xian','西安','ming',39.2,46.8,15000,52,14,4],['luoyang','洛阳','ming',47,45.2,11000,48,13,2],['kaifeng','开封','ming',52.8,45.2,12000,50,15,2],['jinan','济南','ming',61.5,41.5,10000,48,14,2],['dengzhou','登州','ming',68.6,39.2,7000,45,7,1],
  ['yangzhou','扬州','ming',65.2,48.5,9000,46,13,1],['nanjing','应天','ming',64.5,53.8,18000,55,18,2],['suzhou','苏州','ming',69.5,56.8,12000,50,17,1],['hangzhou','杭州','ming',68.5,62.5,10000,50,15,1],['nanchang','南昌','ming',60.5,65.2,9000,46,15,2],['wuchang','武昌','ming',53.6,59.2,12000,50,16,3],['xiangyang','襄阳','ming',47.2,54.8,10000,50,12,3],['chengdu','成都','ming',33.5,58.5,14000,52,16,4],['chongqing','重庆','ming',39.5,63.5,10000,48,11,3],['kunming','昆明','ming',26.5,78.5,9000,46,9,4],['guilin','桂林','ming',45.5,79.5,8000,44,11,2],['guangzhou','广州','ming',54.5,83.8,12000,48,15,2],['yuegang','月港','ming',68.5,76.5,7000,45,8,1],['pidao','东江皮岛','ming',81.2,31.2,6000,55,3,1],['penghu_tainan','澎湖台南','ming',74.2,86.8,5000,44,7,1],
  ['guangning','广宁','jin',69,17.5,22000,84,18,3],['liaoyang','辽阳','jin',78.8,25.5,26000,88,15,25],['shengjing','盛京','jin',79.8,19.5,38000,90,12,8],['hetuala','赫图阿拉','jin',86.2,19.5,16000,86,7,5],['jilin_wula','吉林乌拉','jin',84.5,12.2,12000,82,6,4],['lvshun','旅顺','jin',73.2,31.2,12000,80,4,2],
  ['korchin','科尔沁','mongol',58.5,15.5,22000,76,10,3],['chahar','察哈尔','mongol',44.5,22,28000,78,12,4],['guihua','归化土默特','mongol',35.5,25.5,16000,74,9,3],['ordos','河套鄂尔多斯','mongol',27.5,26.5,15000,72,8,2],['oirat','漠西瓦剌','mongol',15,19.5,11000,70,7,3],
  ['uiju','义州','joseon',84.5,28.2,15000,65,9,1],['pyongyang','平壤','joseon',86.8,33,16000,62,12,1],['hanseong','汉城','joseon',90.2,38.8,19000,60,14,1],['busan','釜山','joseon',92.2,45.2,12000,55,8,1],
  ['qamdo','昌都','tibet',19.5,50.5,16000,65,8,3],['lhasa','拉萨','tibet',14.5,58.5,20000,60,11,2],['shigatse','日喀则','tibet',9,56,12000,55,7,2],
  ['lang_son','谅山','dai_viet',26.5,91.5,18000,65,9,2],['thang_long','升龙','dai_viet',21.5,94.5,24000,62,13,2],['thanh_hoa','清化','dai_viet',14.5,95.5,16000,55,9,1],
];

const links: Array<[string, string, boolean?]> = [
  ['shuntian','tianjin'],['shuntian','shanhai'],['shuntian','xuanfu'],['tianjin','jinan'],['tianjin','dengzhou',true],['shanhai','ningyuan'],['shanhai','pidao',true],['ningyuan','jinzhou'],['ningyuan','guangning'],['jinzhou','guangning'],['jinzhou','liaoyang'],['xuanfu','datong'],['xuanfu','taiyuan'],['datong','yulin'],['datong','taiyuan'],['yulin','yanan'],['yulin','ordos'],['yanan','taiyuan'],['yanan','xian'],['yanan','guyuan'],['guyuan','ganzhou'],['guyuan','xian'],['ganzhou','ordos'],['taiyuan','luoyang'],['taiyuan','jinan'],['xian','luoyang'],['xian','xiangyang'],['xian','chengdu'],['luoyang','kaifeng'],['luoyang','xiangyang'],['kaifeng','jinan'],['kaifeng','yangzhou'],['jinan','dengzhou'],['jinan','yangzhou'],['dengzhou','pidao',true],['yangzhou','nanjing'],['yangzhou','suzhou'],['nanjing','suzhou'],['nanjing','wuchang'],['suzhou','hangzhou'],['hangzhou','nanchang'],['hangzhou','yuegang',true],['nanchang','wuchang'],['nanchang','guilin'],['wuchang','xiangyang'],['wuchang','chongqing'],['xiangyang','chengdu'],['chengdu','chongqing'],['chengdu','qamdo'],['chongqing','kunming'],['chongqing','guilin'],['kunming','guilin'],['kunming','lang_son'],['guilin','guangzhou'],['guilin','lang_son'],['guangzhou','yuegang',true],['yuegang','penghu_tainan',true],
  ['guangning','shengjing'],['liaoyang','shengjing'],['liaoyang','lvshun'],['shengjing','hetuala'],['shengjing','jilin_wula'],['hetuala','jilin_wula'],['lvshun','uiju',true],['pidao','uiju',true],['korchin','shengjing'],['korchin','chahar'],['chahar','guihua'],['chahar','xuanfu'],['guihua','ordos'],['ordos','oirat'],['uiju','pyongyang'],['pyongyang','hanseong'],['hanseong','busan'],['qamdo','lhasa'],['qamdo','chengdu'],['lhasa','shigatse'],['shigatse','oirat'],['lang_son','thang_long'],['thang_long','thanh_hoa'],
];

export function createWorld53Graph(): World53Graph {
  return { cities: Object.fromEntries(seeds.map(seed => { const entry = city(seed); return [entry.id, entry]; })), edges: links.flatMap(([from, to, isSea = false]) => [{ from, to, isSea }, { from: to, to: from, isSea }]) };
}

export function cloneWorld53Graph(world: World53Graph): World53Graph { return { cities: Object.fromEntries(Object.entries(world.cities).map(([id, value]) => [id, { ...value }])), edges: world.edges.map(edge => ({ ...edge })) }; }

export function validateWorld53Graph(world: World53Graph = createWorld53Graph()): string[] {
  const errors: string[] = []; const ids = Object.keys(world.cities);
  if (ids.length !== 53) errors.push(`expected 53 cities, got ${ids.length}`);
  const declaredIds = Object.values(world.cities).map(entry => entry.id);
  if (new Set(declaredIds).size !== declaredIds.length) errors.push('duplicate city id');
  for (const [id, entry] of Object.entries(world.cities)) {
    if (entry.id !== id) errors.push(`city key/id mismatch: ${id}`);
    if (entry.xPct < 0 || entry.xPct > 100 || entry.yPct < 0 || entry.yPct > 100) errors.push(`out-of-bounds coordinate: ${id}`);
  }
  const adjacency = new Map(ids.map(id => [id, new Set<string>()]));
  for (const edge of world.edges) {
    if (!world.cities[edge.from] || !world.cities[edge.to]) errors.push(`invalid edge: ${edge.from}-${edge.to}`);
    else { adjacency.get(edge.from)!.add(edge.to); if (!world.edges.some(reverse => reverse.from === edge.to && reverse.to === edge.from && reverse.isSea === edge.isSea)) errors.push(`missing reverse edge: ${edge.from}-${edge.to}`); }
  }
  if (ids.length) { const seen = new Set<string>([ids[0]]); const queue = [ids[0]]; while (queue.length) for (const next of adjacency.get(queue.shift()!)!) if (!seen.has(next)) { seen.add(next); queue.push(next); } if (seen.size !== ids.length) errors.push(`graph has ${ids.length - seen.size} isolated/disconnected cities`); }
  return errors;
}

export const WORLD53 = createWorld53Graph();
