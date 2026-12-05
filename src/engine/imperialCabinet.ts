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
export type TaxRatePolicy = 'light' | 'standard' | 'surtax';

export interface ImperialOfficer {
  id: string;
  name?: string;
  title?: string;
  bio?: string;
  office: OfficeId;
  ability: number;
  politics?: number;   // 治政
  command?: number;    // 统兵
  wisdom?: number;     // 智略
  integrity?: number;  // 清廉
  integrityKnown?: boolean;
  faction: Faction;
  specialty: 'reform' | 'transport' | 'works' | 'artillery' | 'drill' | 'intelligence';
}

export interface CabinetModifiers {
  reformSpeed: number;
  transportLoss: number;
  constructionSpeed: number;
  artilleryOutput: number;
  drillEfficiency: number;
  researchBonusPct: number;
  corruptionDeltaPct: number;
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

export const OFFICE_POWERS: Record<OfficeId, string> = {
  grand_secretary: '票拟六十日国策 · 调停党争 · 颁罪己诏',
  eunuch_seal: '掌管内帑体己银 · 批红制衡外朝',
  revenue: '钦定全国三档税制 · 江南清丈 · 调拨漕粮',
  war: '州府青壮抽丁 · 京边实练 · 500人拨丁补额',
  works: '钦天三槽科研 · 军工坊产线 · 河工岁修',
  personnel_censorate: '廷推任免百官 · 京察纠贪 · 外放救灾抚臣',
  brocade_guard: '飞鱼服暗查百官清廉 · 诏狱追赃 · 塞外侦敌',
  field_commander: '统辖关宁秦军野战 · 提振前线组织与操练',
};

export const TAX_POLICY_INFO: Record<TaxRatePolicy, { label: string; badge: string; desc: string; quarterDeltaWan: number }> = {
  light: {
    label: '轻徭薄赋（八五折征）',
    badge: '养民固本',
    desc: '每季太仓少收 6.5 万两，但各府农业逐旬恢复、流民归耕、民心稳步回升',
    quarterDeltaWan: -6.5,
  },
  standard: {
    label: '万历常制（十税一正供）',
    badge: '岁入常经',
    desc: '维持户部定额岁入与民间休养平衡，不额外激化民变',
    quarterDeltaWan: 0,
  },
  surtax: {
    label: '辽饷加派（每亩加征九厘）',
    badge: '竭泽救急',
    desc: '每季太仓强征现银 +11.5 万两救急边饷，但小户投献豪绅隐匿增加、民心承压',
    quarterDeltaWan: 11.5,
  },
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
    { id: 'zhou_daodeng', name: '周道登', title: '内阁首辅', office: 'grand_secretary', ability: 62, politics: 66, command: 38, wisdom: 60, integrity: 72, integrityKnown: true, faction: 'donglin', specialty: 'reform', bio: '吴江老臣，持重守成，票拟稳妥而少破局锋芒' },
    { id: 'sun_chengzong', name: '孙承宗', title: '太傅入阁督枢', office: 'grand_secretary', ability: 92, politics: 89, command: 93, wisdom: 94, integrity: 96, integrityKnown: true, faction: 'frontier', specialty: 'reform', bio: '帝师硕辅，文武兼资，大振国策与关宁车营' },
    { id: 'fan_jingwen', name: '范景文', title: '东阁大学士', office: 'grand_secretary', ability: 85, politics: 86, command: 68, wisdom: 84, integrity: 95, integrityKnown: false, faction: 'donglin', specialty: 'reform', bio: '清正刚介，严核京营冒饷、绝不徇私门' },
    { id: 'wen_tiren', name: '温体仁', title: '建极殿大学士', office: 'grand_secretary', ability: 76, politics: 82, command: 42, wisdom: 88, integrity: 48, integrityKnown: false, faction: 'neutral', specialty: 'intelligence', bio: '善伺上意、压制东林党争极狠，然暗结私党排挤边才' },
  ],
  eunuch_seal: [
    { id: 'cao_huachun', name: '曹化淳', title: '司礼监掌印', office: 'eunuch_seal', ability: 74, politics: 75, command: 62, wisdom: 76, integrity: 70, integrityKnown: true, faction: 'eunuch', specialty: 'intelligence', bio: '信邸旧侍，清理逆案与整顿京营缉访得力' },
    { id: 'wang_chengen', name: '王承恩', title: '司礼监秉笔', office: 'eunuch_seal', ability: 84, politics: 78, command: 76, wisdom: 80, integrity: 97, integrityKnown: true, faction: 'eunuch', specialty: 'drill', bio: '忠谨孤直，监护京营火器，煤山死节之臣' },
    { id: 'gao_qiqian', name: '高起潜', title: '总监关宁太监', office: 'eunuch_seal', ability: 58, politics: 64, command: 48, wisdom: 65, integrity: 36, integrityKnown: false, faction: 'eunuch', specialty: 'transport', bio: '催解内帑急饷颇勤，然贪功纳贿、临阵掣肘武将' },
  ],
  revenue: [
    { id: 'bi_ziyan', name: '毕自严', title: '户部尚书', office: 'revenue', ability: 88, politics: 94, command: 55, wisdom: 86, integrity: 91, integrityKnown: true, faction: 'neutral', specialty: 'transport', bio: '晚明第一计臣，精核天下黄册赋入、大减漕运折耗' },
    { id: 'ni_yuanlu', name: '倪元璐', title: '户部尚书兼翰林', office: 'revenue', ability: 83, politics: 85, command: 52, wisdom: 88, integrity: 93, integrityKnown: false, faction: 'donglin', specialty: 'transport', bio: '主开洋市、通盐引钞法，筹措新饷兼顾民力' },
    { id: 'hou_xun', name: '侯恂', title: '户部尚书督饷', office: 'revenue', ability: 78, politics: 82, command: 64, wisdom: 79, integrity: 74, integrityKnown: false, faction: 'donglin', specialty: 'transport', bio: '熟谙秦晋粮道转输，善抚边镇饥军' },
  ],
  war: [
    { id: 'wang_qia', name: '王洽', title: '兵部尚书', office: 'war', ability: 64, politics: 68, command: 56, wisdom: 62, integrity: 75, integrityKnown: true, faction: 'donglin', specialty: 'drill', bio: '清誉素著而疏于戎机，边关急调稍显迟滞' },
    { id: 'lu_xiangsheng', name: '卢象升', title: '兵部尚书总督援兵', office: 'war', ability: 93, politics: 84, command: 96, wisdom: 88, integrity: 97, integrityKnown: true, faction: 'frontier', specialty: 'drill', bio: '天雄军统帅，身先士卒、军纪严明如山' },
    { id: 'liang_tingdong', name: '梁廷栋', title: '兵部尚书', office: 'war', ability: 80, politics: 78, command: 82, wisdom: 79, integrity: 62, integrityKnown: false, faction: 'frontier', specialty: 'drill', bio: '久历边塞，力主严核九边空额与实练' },
    { id: 'yang_sichang', name: '杨嗣昌', title: '兵部尚书定四正六隅', office: 'war', ability: 82, politics: 86, command: 79, wisdom: 87, integrity: 68, integrityKnown: false, faction: 'neutral', specialty: 'transport', bio: '精算天下兵马钱粮，长于全局大兵团合围调度' },
  ],
  works: [
    { id: 'xu_guangqi', name: '徐光启', title: '工部协理历局实学', office: 'works', ability: 91, politics: 86, command: 58, wisdom: 98, integrity: 95, integrityKnown: true, faction: 'neutral', specialty: 'works', bio: '通晓泰西历算火器与龙尾水车，科研速率大幅提升' },
    { id: 'bi_maokang', name: '毕懋康', title: '工部侍郎掌军器局', office: 'works', ability: 86, politics: 80, command: 64, wisdom: 92, integrity: 88, integrityKnown: true, faction: 'neutral', specialty: 'artillery', bio: '创制自生火斑鸠铳与偏厢炮车，军工产线增效显著' },
    { id: 'song_yingxing', name: '宋应星', title: '工部主事征辟实学', office: 'works', ability: 88, politics: 82, command: 45, wisdom: 96, integrity: 92, integrityKnown: false, faction: 'neutral', specialty: 'works', bio: '遍考百工冶铸农桑舟车之术，矿冶与匠作效率倍增' },
  ],
  personnel_censorate: [
    { id: 'cao_yubian', name: '曹于汴', title: '左都御史署吏部', office: 'personnel_censorate', ability: 79, politics: 81, command: 46, wisdom: 78, integrity: 92, integrityKnown: true, faction: 'donglin', specialty: 'reform', bio: '主持崇祯初年京察与钦定逆案，澄汰冗官' },
    { id: 'liu_zongzhou', name: '刘宗周', title: '左都御史掌宪台', office: 'personnel_censorate', ability: 87, politics: 84, command: 50, wisdom: 85, integrity: 99, integrityKnown: true, faction: 'donglin', specialty: 'reform', bio: '铁面御史，纠弹勋戚贪墨毫不容情，大减国库漏卮' },
    { id: 'wang_yongguang', name: '王永光', title: '吏部尚书', office: 'personnel_censorate', ability: 77, politics: 84, command: 54, wisdom: 80, integrity: 54, integrityKnown: false, faction: 'neutral', specialty: 'reform', bio: '久历铨政善制东林，然门生故吏颇受苞苴之讥' },
  ],
  brocade_guard: [
    { id: 'luo_yangxing', name: '骆养性', title: '锦衣卫指挥使', office: 'brocade_guard', ability: 81, politics: 72, command: 78, wisdom: 84, integrity: 66, integrityKnown: true, faction: 'neutral', specialty: 'intelligence', bio: '掌北镇抚司缇骑，侦缉晋商私通与暗查百官极敏' },
    { id: 'wu_mengming', name: '吴孟明', title: '锦衣卫都指挥使', office: 'brocade_guard', ability: 76, politics: 74, command: 70, wisdom: 78, integrity: 84, integrityKnown: false, faction: 'neutral', specialty: 'intelligence', bio: '审慎核实三证冤狱，不妄兴株连大狱' },
    { id: 'wang_shisheng', name: '王世盛', title: '锦衣卫掌卫事', office: 'brocade_guard', ability: 68, politics: 62, command: 72, wisdom: 74, integrity: 60, integrityKnown: false, faction: 'eunuch', specialty: 'intelligence', bio: '专司京畿巡缉与关外夜不收密报递送' },
  ],
  field_commander: [
    { id: 'yuan_chonghuan', name: '袁崇焕', title: '蓟辽督师', office: 'field_commander', ability: 89, politics: 74, command: 92, wisdom: 86, integrity: 85, integrityKnown: true, faction: 'frontier', specialty: 'drill', bio: '宁远大捷统帅，主筑锦宁防线凭红夷大炮固守' },
    { id: 'sun_chuanting', name: '孙传庭', title: '秦督兼剿虏总督', office: 'field_commander', ability: 94, politics: 91, command: 95, wisdom: 93, integrity: 92, integrityKnown: true, faction: 'frontier', specialty: 'drill', bio: '编练秦兵火器车营，清屯核饷、文武全才' },
    { id: 'qin_liangyu', name: '秦良玉', title: '都督佥事统白杆兵', office: 'field_commander', ability: 90, politics: 78, command: 93, wisdom: 85, integrity: 98, integrityKnown: true, faction: 'frontier', specialty: 'drill', bio: '万里勤王忠贞之师，山地攻坚与守城俱佳' },
    { id: 'man_gui', name: '满桂', title: '大同总兵武经略', office: 'field_commander', ability: 85, politics: 58, command: 91, wisdom: 72, integrity: 90, integrityKnown: false, faction: 'frontier', specialty: 'drill', bio: '身经百战骁勇善战，善统边骑正面挫锋' },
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

export function officerStats(o: ImperialOfficer) {
  const base = o.ability;
  return {
    politics: o.politics ?? base,
    command: o.command ?? Math.max(40, base - 10),
    wisdom: o.wisdom ?? base,
    integrity: o.integrity ?? 75,
    integrityKnown: o.integrityKnown ?? true,
  };
}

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

export function revealCabinetIntegrity(c: Record<OfficeId, ImperialOfficer>): Record<OfficeId, ImperialOfficer> {
  const out = { ...c };
  for (const k of offices) {
    out[k] = { ...out[k], integrityKnown: true };
  }
  return out;
}

export function cabinetModifiers(c: Record<OfficeId, ImperialOfficer>): CabinetModifiers {
  const a = (o: OfficeId) => c[o].ability / 100;
  const revPol = officerStats(c.revenue).politics / 100;
  const worksWis = officerStats(c.works).wisdom / 100;
  const avgIntegrity = offices.reduce((s, k) => s + officerStats(c[k]).integrity, 0) / offices.length;
  return {
    reformSpeed: 1 + a('grand_secretary') * 0.25 + a('brocade_guard') * 0.15,
    transportLoss: Math.max(0.02, 0.2 - revPol * 0.11),
    constructionSpeed: 1 + a('works') * 0.4,
    artilleryOutput: 1 + a('works') * 0.3,
    drillEfficiency: 1 + a('field_commander') * 0.3,
    researchBonusPct: Math.round(worksWis * 25),
    corruptionDeltaPct: Math.round((78 - avgIntegrity) * 0.25 * 10) / 10,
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
