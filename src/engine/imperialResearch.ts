import type { TechTrack } from '../scenes/campaign/stormDirector';

export type ResearchNodeId =
  | 'agri_sweet_potato' | 'agri_dragon_pump' | 'agri_jingfu_paddy'
  | 'craft_shanxi_blast' | 'craft_foshan_steel' | 'craft_water_loom'
  | 'navy_fuchuan_keel' | 'navy_compass_convoy' | 'navy_broadside_galleon'
  | 'art_banjiu_musket' | 'art_folangji_breech' | 'art_hongyi_heavy';

export interface ResearchNodeDef {
  id: ResearchNodeId;
  track: TechTrack;
  tier: 1 | 2 | 3;
  year: number;
  name: string;
  days: number;
  costWan: number;
  prerequisite?: ResearchNodeId;
  effect: string;
}

export interface ResearchSlot {
  slotId: 1 | 2 | 3;
  scholar: string;
  speedBonusPct: number;
  unlocked: boolean;
  unlockHint?: string;
  activeNodeId?: ResearchNodeId;
  daysRemaining: number;
  totalDays: number;
}

export interface ImperialResearchState {
  slots: ResearchSlot[];
  completed: ResearchNodeId[];
}

export const RESEARCH_NODES: Record<ResearchNodeId, ResearchNodeDef> = {
  agri_sweet_potato: {
    id: 'agri_sweet_potato', track: 'agri', tier: 1, year: 1628,
    name: '闽薯北引耐旱种法', days: 42, costWan: 1.0,
    effect: '天下存粮 +2.4 万石，陕北旱区农业 +6、灾损减缓',
  },
  agri_dragon_pump: {
    id: 'agri_dragon_pump', track: 'agri', tier: 2, year: 1630,
    name: '泰西龙尾水车营造', days: 55, costWan: 1.2, prerequisite: 'agri_sweet_potato',
    effect: '各府农业抗旱下限 +8，延安开封洛阳季产粮 +25%',
  },
  agri_jingfu_paddy: {
    id: 'agri_jingfu_paddy', track: 'agri', tier: 3, year: 1633,
    name: '畿辅京东水田屯政', days: 68, costWan: 1.5, prerequisite: 'agri_dragon_pump',
    effect: '京师天津永免断粮之虞，太仓岁省南粮漕耗 +6 万两',
  },
  craft_shanxi_blast: {
    id: 'craft_shanxi_blast', track: 'craft', tier: 1, year: 1628,
    name: '潞安高炉双风箱炼铁', days: 45, costWan: 1.0,
    effect: '全国矿冶精铁产出 +20%，季度净税 +2.6 万两',
  },
  craft_foshan_steel: {
    id: 'craft_foshan_steel', track: 'craft', tier: 2, year: 1630,
    name: '佛山熟铁冷锻绵甲', days: 58, costWan: 1.2, prerequisite: 'craft_shanxi_blast',
    effect: '甲仗库立增 +20,000，军工坊产线效率上限提速 +15%',
  },
  craft_water_loom: {
    id: 'craft_water_loom', track: 'craft', tier: 3, year: 1633,
    name: '江南水力大纺车新制', days: 70, costWan: 1.5, prerequisite: 'craft_foshan_steel',
    effect: '苏杭应天商业值 +8，太仓每季商税实增 +4.5 万两',
  },
  navy_fuchuan_keel: {
    id: 'navy_fuchuan_keel', track: 'navy', tier: 1, year: 1628,
    name: '尖底硬帆福船加固', days: 45, costWan: 1.0,
    effect: '海路运粮防风耗，月港广州番银季入 +3.2 万两',
  },
  navy_compass_convoy: {
    id: 'navy_compass_convoy', track: 'navy', tier: 2, year: 1631,
    name: '过洋牵星罗经护航阵', days: 60, costWan: 1.2, prerequisite: 'navy_fuchuan_keel',
    effect: '渤海与南洋航道通畅，跨海调兵登陆耗时缩短 20%',
  },
  navy_broadside_galleon: {
    id: 'navy_broadside_galleon', track: 'navy', tier: 3, year: 1634,
    name: '双层炮窗远洋战座船', days: 75, costWan: 1.6, prerequisite: 'navy_compass_convoy',
    effect: '登莱闽海水师战力大增，太仓市舶羡余立收 +6 万两',
  },
  art_banjiu_musket: {
    id: 'art_banjiu_musket', track: 'artillery', tier: 1, year: 1628,
    name: '毕懋康自生火斑鸠铳', days: 45, costWan: 1.0,
    effect: '风雨不熄火门，鸟铳火药 +15,000，明军攻防 +12%',
  },
  art_folangji_breech: {
    id: 'art_folangji_breech', track: 'artillery', tier: 2, year: 1630,
    name: '佛郎机子母铳偏厢车', days: 60, costWan: 1.4, prerequisite: 'art_banjiu_musket',
    effect: '野战拒马克制八旗铁骑冲击，边防 +12、车营减伤',
  },
  art_hongyi_heavy: {
    id: 'art_hongyi_heavy', track: 'artillery', tier: 3, year: 1633,
    name: '徐光启铁芯铜体红夷巨炮', days: 75, costWan: 1.8, prerequisite: 'art_folangji_breech',
    effect: '红夷炮车立增 +3,000，凭城轰击敌军组织度翻倍瓦解',
  },
};

export const RESEARCH_TRACK_TITLES: Record<TechTrack, string> = {
  agri: '农水荒政系',
  craft: '矿冶百工系',
  navy: '舟师海贸系',
  artillery: '西洋火器系',
};

export function createInitialResearchState(): ImperialResearchState {
  return {
    slots: [
      { slotId: 1, scholar: '徐光启 · 钦天历局', speedBonusPct: 25, unlocked: true, daysRemaining: 0, totalDays: 0 },
      { slotId: 2, scholar: '毕懋康 · 军器火药局', speedBonusPct: 12, unlocked: true, daysRemaining: 0, totalDays: 0 },
      { slotId: 3, scholar: '宋应星 · 实学征辟席', speedBonusPct: 18, unlocked: false, unlockHint: '颁行国策「君臣同心·实学入阁」或「佛山与王恭厂扩产」解锁第 3 研发槽', daysRemaining: 0, totalDays: 0 },
    ],
    completed: [],
  };
}

export function canStartResearchNode(state: ImperialResearchState, nodeId: ResearchNodeId): { ok: boolean; reason?: string } {
  const def = RESEARCH_NODES[nodeId];
  if (state.completed.includes(nodeId)) return { ok: false, reason: '已研发列装' };
  if (state.slots.some(s => s.activeNodeId === nodeId)) return { ok: false, reason: '另一格物槽正在攻关此项' };
  if (def.prerequisite && !state.completed.includes(def.prerequisite)) {
    return { ok: false, reason: `需先完成「${RESEARCH_NODES[def.prerequisite].name}」` };
  }
  return { ok: true };
}

export function assignResearchSlot(
  state: ImperialResearchState,
  slotId: 1 | 2 | 3,
  nodeId: ResearchNodeId,
  worksMinisterWisdom = 85,
): boolean {
  const slot = state.slots.find(s => s.slotId === slotId);
  if (!slot || !slot.unlocked) return false;
  if (!canStartResearchNode(state, nodeId).ok) return false;
  const def = RESEARCH_NODES[nodeId];
  const speedMult = 1 + slot.speedBonusPct / 100 + Math.max(0, worksMinisterWisdom - 70) * 0.004;
  const effDays = Math.max(20, Math.round(def.days / speedMult));
  slot.activeNodeId = nodeId;
  slot.daysRemaining = effDays;
  slot.totalDays = effDays;
  return true;
}

export function advanceResearchDays(state: ImperialResearchState, days: number): ResearchNodeDef[] {
  const finished: ResearchNodeDef[] = [];
  for (const slot of state.slots) {
    if (!slot.unlocked || !slot.activeNodeId) continue;
    slot.daysRemaining -= days;
    if (slot.daysRemaining <= 0) {
      const doneId = slot.activeNodeId;
      slot.activeNodeId = undefined;
      slot.daysRemaining = 0;
      slot.totalDays = 0;
      if (!state.completed.includes(doneId)) {
        state.completed.push(doneId);
        finished.push(RESEARCH_NODES[doneId]);
      }
    }
  }
  return finished;
}
