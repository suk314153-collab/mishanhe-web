import plan from '../data/historical_53cities_plan.json';
import { livingWorldDate } from './livingWorldClock';

type Plaque = { id: string; title: string; subtitle: string; actions: string[] };
type PlanCity = { id: string; name: string; faction: string; type: string; histRole: string };
type PlanTemplate = { name: string; sceneImage: string; plaques: Plaque[] };

export type HistoricalTimelineEvent = {
  year: number;
  season: string;
  dayTrigger: number;
  focusCities: string[];
  title: string;
  planHint: string;
};

export type CityActionKind =
  | 'cadastre_tax'
  | 'famine_relief'
  | 'water_granary'
  | 'fortify_defense'
  | 'guild_trade'
  | 'clan_levy'
  | 'arsenal_supply'
  | 'foreign_scout'
  | 'foreign_diplomacy'
  | 'foreign_embargo';

export interface CityActionSpec {
  label: string;
  kind: CityActionKind;
  costWan: number;
  gainSilverWan?: number;
  gainNeitangWan?: number;
  moraleDelta?: number;
  cooldownDays: number;
  tag: string;
  receipt: string;
}

type HistoricalPlan = {
  archetypes: Record<string, PlanTemplate>;
  cities: PlanCity[];
  historicalTimeline: HistoricalTimelineEvent[];
};

const historicalPlan = plan as HistoricalPlan;

/** Editorial data IDs normalized into the strategic graph's 53 playable IDs. */
export const CITY_ID_ALIASES: Record<string, string> = {
  jingshi: 'shuntian',
  yingtian: 'nanjing',
  shanhaiguan: 'shanhai',
  penghu: 'penghu_tainan',
  jilin: 'jilin_wula',
  khorchin: 'korchin',
  tumet: 'guihua',
  langson: 'lang_son',
  thanglong: 'thang_long',
  thanhhoa: 'thanh_hoa',
};

export const FACTION_BADGE_LABELS: Record<string, string> = {
  ming: '大明疆土',
  jin: '后金汗廷',
  mongol: '漠南藩部',
  joseon: '朝鲜藩属',
  tibet: '乌思藏都司',
  dai_viet: '安南藩属',
};

const legacyIdFor = new Map(Object.entries(CITY_ID_ALIASES).map(([legacy, current]) => [current, legacy]));
export function normalizeCityId(cityId: string): string { return CITY_ID_ALIASES[cityId] ?? cityId; }
export type CityPlan = PlanCity & PlanTemplate & { repoCityId: string };

export function getCityPlan(repoCityId: string): CityPlan | undefined {
  const normalized = normalizeCityId(repoCityId);
  const city = historicalPlan.cities.find(entry => entry.id === (legacyIdFor.get(normalized) ?? normalized));
  const template = city && historicalPlan.archetypes[city.type];
  return city && template && template.plaques.length === 3 ? { ...template, ...city, repoCityId: normalized } : undefined;
}

export const historicalTimeline: HistoricalTimelineEvent[] = historicalPlan.historicalTimeline.map(event => ({
  ...event,
  focusCities: event.focusCities.map(normalizeCityId),
}));

export const historicalCityPlans = historicalPlan.cities;

export function getCityPlanByName(name: string): CityPlan | undefined {
  const city = historicalPlan.cities.find(entry => entry.name === name);
  return city ? getCityPlan(city.id) : undefined;
}

export function getCityNameByRepoId(repoCityId: string): string {
  return getCityPlan(repoCityId)?.name ?? repoCityId;
}

/** Grounded cost, cooldown, and outcome specification for every regional action across all 53 cities. */
export function getCityActionSpec(label: string, isForeign = false): CityActionSpec {
  if (isForeign || /夜不收|潜探|侦缉/.test(label)) {
    if (/夜不收|潜探/.test(label)) {
      return {
        label,
        kind: 'foreign_scout',
        costWan: 1.2,
        cooldownDays: 15,
        tag: '耗银 1.2 万两 · 破除敌境迷雾 30 日，探明真实驻军',
        receipt: '东厂与夜不收潜入敌境，已探明营垒虚实并呈送兵部堂上。',
      };
    }
    if (/反间|离间|夹击/.test(label)) {
      return {
        label,
        kind: 'foreign_embargo',
        costWan: 1.8,
        cooldownDays: 20,
        tag: '耗银 1.8 万两 · 迟滞敌军集结，挫动诸部合谋',
        receipt: '反间密信已散入诸部帐幕，敌营猜忌骤起，边塞警报暂缓。',
      };
    }
    if (/敕书|通贡|官市换马/.test(label)) {
      return {
        label,
        kind: 'foreign_diplomacy',
        costWan: 1.5,
        cooldownDays: 20,
        tag: '耗银 1.5 万两 · 羁縻藩属侧翼，工部战马 +1,200',
        receipt: '行人司赍敕通市，藩部遣使奉表，边市良马已解入马政库。',
      };
    }
    return {
      label,
      kind: 'foreign_embargo',
      costWan: 1.0,
      gainSilverWan: 2.2,
      cooldownDays: 18,
      tag: '耗银 1.0 万两 · 封关缉私，查没资敌铁硝折银 +2.2 万',
      receipt: '沿边关口严锁，缉获私出塞外铁锅硝磺数十大车，变价充饷。',
    };
  }

  if (/隐田|清丈|金花正银|庄田隐占|整饬勋贵/.test(label)) {
    return {
      label,
      kind: 'cadastre_tax',
      costWan: 1.0,
      gainSilverWan: 2.6,
      moraleDelta: 3,
      cooldownDays: 16,
      tag: '耗银 1.0 万两 · 履亩核实诡寄，太仓实收 +2.6 万两 · 民心 +3',
      receipt: '按鱼鳞图册履亩勘实豪右隐田，追缴正银解入太仓，小户赋役得宽。',
    };
  }

  if (/捐输内帑|藩王捐输/.test(label)) {
    return {
      label,
      kind: 'clan_levy',
      costWan: 0,
      gainNeitangWan: 3.0,
      moraleDelta: 2,
      cooldownDays: 25,
      tag: '奉旨劝捐 · 宗藩助饷内帑 +3.0 万两 · 民心 +2',
      receipt: '司礼监宣旨劝谕藩府共纾国难，宗藩输银三万两解入内帑。',
    };
  }

  if (/督饷馆|抽十税一|漕粮交割|白粮漕船|余盐开中|私枭|奸商/.test(label)) {
    return {
      label,
      kind: 'guild_trade',
      costWan: 0.8,
      gainSilverWan: 2.8,
      moraleDelta: 2,
      cooldownDays: 18,
      tag: '耗银 0.8 万两 · 疏通官引钞关，太仓商盐正银 +2.8 万两',
      receipt: '官引验放、私枭敛迹，本季船引盐课与漕粮折色如数起解京师。',
    };
  }

  if (/裁撤税监|宽恤|停办苛扰|平粜/.test(label)) {
    return {
      label,
      kind: 'famine_relief',
      costWan: 1.2,
      moraleDelta: 8,
      cooldownDays: 15,
      tag: '耗银 1.2 万两 · 罢苛税安机户，地方民心 +8',
      receipt: '苛扰既除，坊市织机与商旅复业，民间欢声载道。',
    };
  }

  if (/粥厂|放赈|安插|驿卒|安抚夷汉/.test(label)) {
    return {
      label,
      kind: 'famine_relief',
      costWan: 1.5,
      moraleDelta: 10,
      cooldownDays: 14,
      tag: '耗银 1.5 万两 · 设厂施粥安插流民，民心 +10（遏止流寇）',
      receipt: '常平仓开厂散粥、收编失业驿卒屯垦，城外流民渐归田亩。',
    };
  }

  if (/疏浚|石塘|水车|黄河大堤|都江堰|军屯|兵站军粮|余粮|海上粮道/.test(label)) {
    return {
      label,
      kind: 'water_granary',
      costWan: 1.6,
      moraleDelta: 6,
      cooldownDays: 18,
      tag: '耗银 1.6 万两 · 兴修水利充实仓廒，民心 +6 · 抗旱保收',
      receipt: '河渠堤堰与军屯水车竣工，水旱有备，地方仓廒储粮稳固。',
    };
  }

  if (/红夷|火炮|洋铜|滇铜|福船|战马/.test(label)) {
    return {
      label,
      kind: 'arsenal_supply',
      costWan: 1.8,
      moraleDelta: 4,
      cooldownDays: 18,
      tag: '耗银 1.8 万两 · 采办军工铜铁战马，充入工部四库 · 军心 +4',
      receipt: '精铜火器与战马船料已验收押运入库，边海防务大振。',
    };
  }

  return {
    label,
    kind: 'fortify_defense',
    costWan: 1.4,
    moraleDelta: 6,
    cooldownDays: 16,
    tag: '耗银 1.4 万两 · 包砖修缮城垣墩台，守御稳固 · 军民心 +6',
    receipt: '瓮城敌台与烽燧修葺完固，守城器械齐备（兵员抽调仍归朝廷兵部）。',
  };
}

/** Single-source historical alert derived strictly from livingWorldClock day (no separate clock). */
export function getActiveHistoricalAlert(day: number): {
  event: HistoricalTimelineEvent;
  status: 'upcoming' | 'active';
  daysUntil: number;
} {
  const clockDay = livingWorldDate(day).day;
  const sorted = [...historicalTimeline].sort((a, b) => a.dayTrigger - b.dayTrigger);
  const upcomingSoon = sorted.find(item => item.dayTrigger > clockDay && item.dayTrigger - clockDay <= 90);
  if (upcomingSoon) return { event: upcomingSoon, status: 'upcoming', daysUntil: upcomingSoon.dayTrigger - clockDay };
  const active = [...sorted].reverse().find(item => item.dayTrigger <= clockDay);
  if (active) return { event: active, status: 'active', daysUntil: 0 };
  const first = sorted[0];
  return { event: first, status: 'upcoming', daysUntil: Math.max(0, first.dayTrigger - clockDay) };
}
