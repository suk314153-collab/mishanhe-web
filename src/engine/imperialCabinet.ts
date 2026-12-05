export type OfficeId =
  | 'grand_secretary'
  | 'eunuch_seal'
  | 'revenue'
  | 'war'
  | 'works'
  | 'personnel_censorate'
  | 'brocade_guard'
  | 'field_commander';

export type Faction = 'donglin' | 'eunuch' | 'frontier' | 'merchant' | 'neutral';

export interface ImperialOfficer {
  id: string;
  name?: string;
  title?: string;
  bio?: string;
  office: OfficeId;
  ability: number;
  faction: Faction;
  specialty: 'reform' | 'transport' | 'works' | 'artillery' | 'drill' | 'intelligence';
}

export interface CabinetModifiers {
  reformSpeed: number;
  transportLoss: number;
  constructionSpeed: number;
  artilleryOutput: number;
  drillEfficiency: number;
}

export interface FamilyState {
  liaoxiZuWu: number;
  jiangnanQianXu: number;
  minhaiZheng: number;
  shanxiFanWang: number;
  publicSupport: number;
}

export type ReformId = 'camp_audit' | 'land_hidden' | 'smuggle_pass' | 'court_clash';

export interface ReformState {
  id: ReformId;
  phase: 'preparing' | 'hearing' | 'enacting' | 'complete' | 'failed';
  days: number;
  savingsWan: number;
}

export interface ReformEvidence {
  kitchenLedger?: boolean;
  uprightCommissioner?: boolean;
  eightWanAllocated?: boolean;
  qianXuDossier?: boolean;
  governorRemoved?: boolean;
  spyArrest?: boolean;
  saltPermit?: boolean;
  civilMilitaryBalanced?: boolean;
}

export const OFFICE_TITLES: Record<OfficeId, string> = {
  grand_secretary: '内阁首辅',
  eunuch_seal: '司礼监掌印',
  revenue: '户部尚书',
  war: '兵部尚书',
  works: '工部尚书',
  personnel_censorate: '吏部兼都察院',
  brocade_guard: '锦衣卫指挥使',
  field_commander: '蓟辽前敌督师',
};

export const SPECIALTY_LABELS: Record<ImperialOfficer['specialty'], string> = {
  reform: '变法考成',
  transport: '度支漕挽',
  works: '河工营造',
  artillery: '火器格物',
  drill: '治军严整',
  intelligence: '缉访明察',
};

export const CABINET_FACTION_LABELS: Record<Faction, string> = {
  donglin: '东林清流',
  eunuch: '内廷司礼',
  frontier: '边镇实干',
  merchant: '东南通商',
  neutral: '实学纯臣',
};

export const COURT_FACTION_LABELS: Record<string, string> = {
  donglin: '东林清流',
  eunuch: '司礼内廷',
  military: '边镇勋武',
  pragmatist: '实学干臣',
};

export const CABINET_CANDIDATES: Record<OfficeId, ImperialOfficer[]> = {
  grand_secretary: [
    { id: 'zhou_daodeng', name: '周道登', title: '内阁首辅', office: 'grand_secretary', ability: 62, faction: 'donglin', specialty: 'reform', bio: '吴江老臣，持重守旧，票拟稳妥而锐气稍逊' },
    { id: 'sun_chengzong', name: '孙承宗', title: '太傅入阁督枢', office: 'grand_secretary', ability: 92, faction: 'frontier', specialty: 'reform', bio: '帝师硕辅，兼通朝局与关宁车营方略' },
    { id: 'fan_jingwen', name: '范景文', title: '东阁大学士', office: 'grand_secretary', ability: 85, faction: 'donglin', specialty: 'reform', bio: '清正刚介，严核京营冒饷、不徇私门' },
    { id: 'wen_tiren', name: '温体仁', title: '建极殿大学士', office: 'grand_secretary', ability: 76, faction: 'neutral', specialty: 'intelligence', bio: '精擅纠弹制衡清流，然偏于揣摩上意' },
  ],
  eunuch_seal: [
    { id: 'cao_huachun', name: '曹化淳', title: '司礼监掌印', office: 'eunuch_seal', ability: 74, faction: 'eunuch', specialty: 'intelligence', bio: '信邸旧侍，清理魏党逆案与京营缉访得力' },
    { id: 'wang_chengen', name: '王承恩', title: '司礼监秉笔', office: 'eunuch_seal', ability: 84, faction: 'eunuch', specialty: 'drill', bio: '忠谨孤直，监护京营火器、死节不渝' },
    { id: 'gao_qiqian', name: '高起潜', title: '总监关宁太监', office: 'eunuch_seal', ability: 58, faction: 'eunuch', specialty: 'transport', bio: '善催解内帑急饷，然临阵掣肘武将' },
  ],
  revenue: [
    { id: 'bi_ziyan', name: '毕自严', title: '户部尚书', office: 'revenue', ability: 88, faction: 'neutral', specialty: 'transport', bio: '晚明第一计臣，综核太仓考成、大减漕运折耗' },
    { id: 'ni_yuanlu', name: '倪元璐', title: '户部尚书兼翰林', office: 'revenue', ability: 83, faction: 'donglin', specialty: 'transport', bio: '主开洋市、通盐引，筹措新饷兼顾民力' },
    { id: 'hou_xun', name: '侯恂', title: '户部尚书督饷', office: 'revenue', ability: 78, faction: 'donglin', specialty: 'transport', bio: '熟谙秦晋粮道转输，善抚边镇饥军' },
  ],
  war: [
    { id: 'wang_qia', name: '王洽', title: '兵部尚书', office: 'war', ability: 64, faction: 'donglin', specialty: 'drill', bio: '清誉素著而乏临阵调度之才，遇急稍滞' },
    { id: 'lu_xiangsheng', name: '卢象升', title: '兵部尚书总督天下援兵', office: 'war', ability: 93, faction: 'frontier', specialty: 'drill', bio: '天雄军统帅，身先士卒、治军如山' },
    { id: 'liang_tingdong', name: '梁廷栋', title: '兵部尚书', office: 'war', ability: 80, faction: 'frontier', specialty: 'drill', bio: '久历边塞，力主严核九边空额与实练' },
    { id: 'yang_sichang', name: '杨嗣昌', title: '兵部尚书定四正六隅', office: 'war', ability: 82, faction: 'neutral', specialty: 'transport', bio: '精算兵马钱粮，长于全局合围调度' },
  ],
  works: [
    { id: 'xu_guangqi', name: '徐光启', title: '工部协理历局实学', office: 'works', ability: 91, faction: 'neutral', specialty: 'works', bio: '督造泰西红夷重炮、推广龙尾水车与屯政' },
    { id: 'bi_maokang', name: '毕懋康', title: '工部右侍郎掌军器', office: 'works', ability: 86, faction: 'neutral', specialty: 'artillery', bio: '创制自生火铳与偏厢炮车，精核武库' },
    { id: 'liu_zunxian', name: '刘遵宪', title: '工部尚书督修京城', office: 'works', ability: 77, faction: 'neutral', specialty: 'works', bio: '主持京师九门城垣包砖与河道疏浚' },
  ],
  personnel_censorate: [
    { id: 'cao_yubian', name: '曹于汴', title: '左都御史署吏部', office: 'personnel_censorate', ability: 79, faction: 'donglin', specialty: 'reform', bio: '主持崇祯初年京察与钦定逆案，澄汰冗官' },
    { id: 'liu_zongzhou', name: '刘宗周', title: '左都御史', office: 'personnel_censorate', ability: 87, faction: 'donglin', specialty: 'reform', bio: '铁面纠弹勋戚贪墨，直言敢谏振肃百僚' },
    { id: 'huang_daozhou', name: '黄道周', title: '少詹事兼宪台', office: 'personnel_censorate', ability: 84, faction: 'donglin', specialty: 'reform', bio: '清流翘楚，严查地方欺隐与酷吏害民' },
  ],
  brocade_guard: [
    { id: 'luo_yangxing', name: '骆养性', title: '锦衣卫指挥使', office: 'brocade_guard', ability: 81, faction: 'neutral', specialty: 'intelligence', bio: '掌北镇抚司缇骑，侦缉晋商私通与勋贵藏银' },
    { id: 'wu_mengming', name: '吴孟明', title: '锦衣卫都指挥使', office: 'brocade_guard', ability: 76, faction: 'neutral', specialty: 'intelligence', bio: '审慎核实三证冤狱，不妄兴株连大狱' },
    { id: 'wang_shisheng', name: '王世盛', title: '锦衣卫掌卫事', office: 'brocade_guard', ability: 68, faction: 'eunuch', specialty: 'intelligence', bio: '专司京畿巡缉与关外夜不收密报递送' },
  ],
  field_commander: [
    { id: 'yuan_chonghuan', name: '袁崇焕', title: '蓟辽督师', office: 'field_commander', ability: 89, faction: 'frontier', specialty: 'drill', bio: '宁远大捷统帅，主筑锦宁防线凭红夷大炮固守' },
    { id: 'sun_chuanting', name: '孙传庭', title: '秦督兼剿虏总督', office: 'field_commander', ability: 94, faction: 'frontier', specialty: 'drill', bio: '编练秦兵火器车营，清屯核饷、文武全才' },
    { id: 'qin_liangyu', name: '秦良玉', title: '都督佥事统白杆兵', office: 'field_commander', ability: 90, faction: 'frontier', specialty: 'drill', bio: '万里勤王忠贞之师，山地攻坚与守城俱佳' },
    { id: 'man_gui', name: '满桂', title: '大同总兵武经略', office: 'field_commander', ability: 85, faction: 'frontier', specialty: 'drill', bio: '身经百战骁勇善战，善统边骑正面挫锋' },
  ],
};

const offices: OfficeId[] = [
  'grand_secretary',
  'eunuch_seal',
  'revenue',
  'war',
  'works',
  'personnel_censorate',
  'brocade_guard',
  'field_commander',
];

export function officerDisplayName(officer: ImperialOfficer): string {
  if (officer.name) return officer.name;
  const matched = CABINET_CANDIDATES[officer.office]?.find(item => item.id === officer.id);
  if (matched?.name) return matched.name;
  const initial = CABINET_CANDIDATES[officer.office]?.[0];
  if (officer.id === officer.office && initial?.name) return initial.name;
  return OFFICE_TITLES[officer.office];
}

export function createImperialCabinet(): Record<OfficeId, ImperialOfficer> {
  return Object.fromEntries(
    offices.map(office => [office, { ...CABINET_CANDIDATES[office][0] }]),
  ) as Record<OfficeId, ImperialOfficer>;
}

export function appoint(c: Record<OfficeId, ImperialOfficer>, o: ImperialOfficer) {
  c[o.office] = o;
}

export function nextCabinetCandidate(current: ImperialOfficer): ImperialOfficer {
  const pool = CABINET_CANDIDATES[current.office] ?? [current];
  const idx = pool.findIndex(item => item.id === current.id || item.name === current.name);
  const next = pool[(idx + 1) % pool.length] ?? pool[0];
  return { ...next };
}

export function cabinetModifiers(c: Record<OfficeId, ImperialOfficer>): CabinetModifiers {
  const a = (o: OfficeId) => c[o].ability / 100;
  return {
    reformSpeed: 1 + a('grand_secretary') * 0.25 + a('brocade_guard') * 0.15,
    transportLoss: Math.max(0.02, 0.2 - a('revenue') * 0.1),
    constructionSpeed: 1 + a('works') * 0.4,
    artilleryOutput: 1 + a('works') * 0.3,
    drillEfficiency: 1 + a('field_commander') * 0.3,
  };
}

export function startReform(id: ReformId): ReformState {
  return { id, phase: 'preparing', days: 0, savingsWan: 0 };
}

export function advanceReform(
  r: ReformState,
  e: ReformEvidence,
  c: Record<OfficeId, ImperialOfficer>,
  days: number,
): ReformState {
  r.days += days;
  if (r.id === 'camp_audit') {
    if (r.phase === 'preparing' && r.days >= 20 && e.kitchenLedger) r.phase = 'hearing';
    if (r.phase === 'hearing' && e.uprightCommissioner && e.eightWanAllocated) r.phase = 'enacting';
    else if (r.phase === 'hearing' && r.days > 20) r.phase = 'failed';
    if (r.phase === 'enacting') {
      r.savingsWan = Math.min(40, r.savingsWan + (40 / 90) * days * cabinetModifiers(c).reformSpeed);
    }
    if (r.days >= 110 && r.phase === 'enacting') r.phase = 'complete';
  } else if (r.id === 'land_hidden') {
    if (e.qianXuDossier && e.governorRemoved) r.phase = 'enacting';
    if (r.phase === 'enacting') r.savingsWan = Math.min(37.5, r.savingsWan + (37.5 / 120) * days);
  } else if (r.id === 'smuggle_pass') {
    if (c.brocade_guard.ability >= 50 && e.spyArrest && e.saltPermit) r.phase = 'enacting';
    if (r.phase === 'enacting') r.savingsWan = Math.min(15, r.savingsWan + (15 / 60) * days);
  } else if (e.civilMilitaryBalanced) {
    r.phase = 'complete';
  }
  return r;
}

export function applyReformRelapse(r: ReformState, eastForestShare: number, halfPay: boolean) {
  if (r.id === 'camp_audit' && halfPay) r.savingsWan = Math.max(0, r.savingsWan - 2.5);
  if (r.id === 'land_hidden' && eastForestShare > 50) r.savingsWan = Math.max(0, r.savingsWan - 1.125);
}

export function publicSupportOutcome(
  f: FamilyState,
  act: 'self_reproach_edict' | 'execute_cruel_official',
) {
  f.publicSupport = Math.min(100, f.publicSupport + (act === 'self_reproach_edict' ? 12 : 6));
  return f.publicSupport >= 70 ? 'white_clad_volunteers' : 'restless';
}
