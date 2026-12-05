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
  mode: 'long_term' | 'emergency';
  demoCategory: 'land_tax' | 'famine_water' | 'commerce_salt' | 'defense_mine' | 'foreign';
  costWan: number;
  gainSilverWan?: number;
  gainNeitangWan?: number;
  moraleDelta?: number;
  cooldownDays: number;
  strategyBadge: string;
  tag: string;
  receipt: string;
}

type HistoricalPlan = {
  archetypes: Record<string, PlanTemplate>;
  cities: PlanCity[];
  historicalTimeline: HistoricalTimelineEvent[];
};

const historicalPlan = plan as HistoricalPlan;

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
export type CityPlan = PlanCity & PlanTemplate & { repoCityId: string; archetypeName: string };

export function getCityPlan(repoCityId: string): CityPlan | undefined {
  const normalized = normalizeCityId(repoCityId);
  const city = historicalPlan.cities.find(entry => entry.id === (legacyIdFor.get(normalized) ?? normalized));
  const template = city && historicalPlan.archetypes[city.type];
  return city && template && template.plaques.length === 3
    ? { ...template, ...city, archetypeName: template.name, repoCityId: normalized }
    : undefined;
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

/**
 * Distinct strategic trade-off specification for every action across all 53 cities:
 * Action 0 (治本长策) invests silver to build long-term population/agri/mining/commerce base;
 * Action 1 (救急权宜) extracts urgent silver/grain/arms or executes sharp disruption with clear trade-offs.
 */
export function getCityActionSpec(label: string, isForeign = false, actionIndex = 0): CityActionSpec {
  if (isForeign || /夜不收|潜探|反间|敕书|出塞|夹击/.test(label)) {
    if (/夜不收|潜探/.test(label)) {
      return {
        label, kind: 'foreign_scout', mode: 'long_term', demoCategory: 'foreign',
        costWan: 1.2, cooldownDays: 15, strategyBadge: '军情破雾',
        tag: '耗银 1.2 万两 · 破除敌境迷雾 30 日，探明真实驻军与粮草',
        receipt: '东厂与夜不收潜入敌境，已探明敌营虚实并绘成边情图呈送御前。',
      };
    }
    if (/反间|离间/.test(label)) {
      return {
        label, kind: 'foreign_embargo', mode: 'emergency', demoCategory: 'foreign',
        costWan: 1.8, cooldownDays: 22, strategyBadge: '奇计挫敌',
        tag: '耗银 1.8 万两 · 离间诸部贝勒，迟滞敌军集结并削弱其攻势',
        receipt: '反间密书散入汗廷诸旗，敌帅互生猜忌，南下锋芒暂挫。',
      };
    }
    if (/敕书|通贡/.test(label)) {
      return {
        label, kind: 'foreign_diplomacy', mode: 'long_term', demoCategory: 'foreign',
        costWan: 1.4, cooldownDays: 20, strategyBadge: '朝贡安边',
        tag: '耗银 1.4 万两 · 颁敕通贡稳住侧翼，天下烽烟紧张度缓释',
        receipt: '行人司赍诏宣慰藩部，藩王奉表称臣，北疆侧翼暂安。',
      };
    }
    if (/官市换马/.test(label)) {
      return {
        label, kind: 'foreign_diplomacy', mode: 'emergency', demoCategory: 'foreign',
        costWan: 1.6, cooldownDays: 18, strategyBadge: '茶马易骑',
        tag: '耗银 1.6 万两 · 以官茶布匹急购塞外良马 +1,600 匹入马政库',
        receipt: '边关官市交割完毕，千六百匹蒙古精骑战马已验烙归入工部马政库。',
      };
    }
    if (/严锁|不许出塞/.test(label)) {
      return {
        label, kind: 'foreign_embargo', mode: 'long_term', demoCategory: 'foreign',
        costWan: 1.0, gainSilverWan: 2.2, cooldownDays: 18, strategyBadge: '封关缉私',
        tag: '耗银 1.0 万两 · 锁关断绝铁锅硝磺资敌，查没走私货折银 +2.2 万两',
        receipt: '沿边关堡严锁盘查，截获私贩精铁硝磺车队，变价充入边饷。',
      };
    }
    return {
      label, kind: 'foreign_embargo', mode: 'emergency', demoCategory: 'foreign',
      costWan: 2.0, cooldownDays: 24, strategyBadge: '敌后袭扰',
      tag: '耗银 2.0 万两 · 联络东江/朝鲜水陆袭扰敌后屯粮，重创敌军补给',
      receipt: '东江奇兵乘夜焚毁敌后草场粮囤，后金前线粮道告急！',
    };
  }

  // Capital / Jiangnan / Central Land & Tax Pairs
  if (/隐田|庄田隐占/.test(label)) {
    return {
      label, kind: 'cadastre_tax', mode: 'long_term', demoCategory: 'land_tax',
      costWan: 1.5, moraleDelta: 4, cooldownDays: 18, strategyBadge: '治本清丈',
      tag: '耗银 1.5 万两 · 清出豪绅隐匿人口归入在册青壮，农业与长久税基 +3 · 民心 +4',
      receipt: '按鱼鳞图册履亩勘实诡寄田亩，数万隐匿丁口重归黄册当差，小户苏息！',
    };
  }
  if (/催解本季太仓金花正银|整饬勋贵霸占廊房/.test(label)) {
    return {
      label, kind: 'cadastre_tax', mode: 'emergency', demoCategory: 'land_tax',
      costWan: 0, gainSilverWan: 3.2, moraleDelta: -4, cooldownDays: 20, strategyBadge: '权宜急征',
      tag: '零成本火耗催征 · 立即追解太仓现银 +3.2 万两救急，但民心 -4 · 商业 -2',
      receipt: '严旨勒限州县火速起解本季正银三万二千两入库，然催科过急民间颇有怨言。',
    };
  }
  if (/捐输内帑/.test(label)) {
    return {
      label, kind: 'clan_levy', mode: 'emergency', demoCategory: 'land_tax',
      costWan: 0, gainNeitangWan: 3.4, moraleDelta: -2, cooldownDays: 25, strategyBadge: '皇权劝捐',
      tag: '奉旨勒捐 · 藩王勋戚立输内帑现银 +3.4 万两，宗室微怨（民心 -2）',
      receipt: '司礼监宣旨切责藩府与国同休，宗藩无奈输银三万四千两解入内帑。',
    };
  }

  // Famine, Refugees & Water Pairs
  if (/粥厂|放赈|平粜/.test(label)) {
    return {
      label, kind: 'famine_relief', mode: 'long_term', demoCategory: 'famine_water',
      costWan: 1.6, moraleDelta: 10, cooldownDays: 14, strategyBadge: '抚民固本',
      tag: '耗银 1.6 万两 · 开仓散粥收拢流民归入青壮劳力，旱情降级 · 民心 +10',
      receipt: '常平仓连设十座粥厂，城外逃荒流民纷纷领赈归耕，地方转危为安！',
    };
  }
  if (/驿卒入军屯|安抚夷汉|浮江济湖广/.test(label)) {
    return {
      label, kind: 'famine_relief', mode: 'emergency', demoCategory: 'famine_water',
      costWan: 0.9, moraleDelta: 5, cooldownDays: 16, strategyBadge: '以工安插',
      tag: '耗银 0.9 万两 · 编遣失地流民与裁撤驿卒入屯，遏止流寇揭竿 · 民心 +5',
      receipt: '失业驿卒与饥民编入官屯垦荒，东关啸聚之患立消。',
    };
  }
  if (/疏浚|石塘|水车|黄河大堤|都江堰|军屯麦田|漕粮交割/.test(label)) {
    return {
      label, kind: 'water_granary', mode: 'long_term', demoCategory: 'famine_water',
      costWan: 1.8, moraleDelta: 6, cooldownDays: 18, strategyBadge: '兴水重农',
      tag: '耗银 1.8 万两 · 动用青壮兴修水利河工，该城农业值永久 +6 · 抗旱保收',
      receipt: '塘浦堤堰与龙骨水车修筑告竣，引水灌田千顷，州府岁产粮石显著攀升！',
    };
  }
  if (/转运后方兵站军粮|协济皮岛/.test(label)) {
    return {
      label, kind: 'water_granary', mode: 'emergency', demoCategory: 'famine_water',
      costWan: 1.0, moraleDelta: 5, cooldownDays: 15, strategyBadge: '急运兵粮',
      tag: '耗银 1.0 万两 · 雇募车船抢运兵站军粮，边军士气 +5（补兵归朝廷兵部）',
      receipt: '粮车络绎抵关，戍卒饱餐欢呼，边镇营伍人心大定。',
    };
  }

  // Commerce, Maritime & Salt Pairs
  if (/裁撤税监|停办苛扰|督饷馆开洋|余盐开中/.test(label)) {
    return {
      label, kind: 'guild_trade', mode: 'long_term', demoCategory: 'commerce_salt',
      costWan: 1.2, gainSilverWan: 2.2, moraleDelta: 6, cooldownDays: 18, strategyBadge: '通商养税',
      tag: '耗银 1.2 万两 · 恤商立规使该城商业值永久 +6，太仓回流正课 +2.2 万两 · 民心 +6',
      receipt: '苛监既罢、官引畅行，千家机户与海商争相复业纳课，市井繁华倍增！',
    };
  }
  if (/白粮漕船|清剿沿海|私贩精铁/.test(label)) {
    return {
      label, kind: 'guild_trade', mode: 'emergency', demoCategory: 'commerce_salt',
      costWan: 0.6, gainSilverWan: 2.9, moraleDelta: -2, cooldownDays: 18, strategyBadge: '雷霆缉拿',
      tag: '耗银 0.6 万两 · 铁腕抄没私枭押船北上，立得现银 +2.9 万两 · 商路微震（商业 -2）',
      receipt: '官军突袭私枭船坞，抄没番银私货折银二万九千两火速解京！',
    };
  }

  // Defense, Mining & Arsenal Pairs
  if (/开采滇铜|洋铜入工部|易换蒙古战马|福船巡弋|红夷重炮|王恭厂火炮/.test(label)) {
    return {
      label, kind: 'arsenal_supply', mode: 'emergency', demoCategory: 'defense_mine',
      costWan: 1.8, moraleDelta: 4, cooldownDays: 18, strategyBadge: '军工采办',
      tag: '耗银 1.8 万两 · 矿冶精料与火炮战马直充工部四库（鸟铳+1,800 · 重炮+400）· 军心 +4',
      receipt: '上等洋铜滇铁与红夷火炮验收押运入库，工部军工产线原料充沛！',
    };
  }

  return {
    label,
    kind: 'fortify_defense',
    mode: actionIndex === 0 ? 'long_term' : 'emergency',
    demoCategory: 'defense_mine',
    costWan: 1.4,
    moraleDelta: 6,
    cooldownDays: 16,
    strategyBadge: '筑城固防',
    tag: '耗银 1.4 万两 · 征发匠役包砖加固城垣墩台，该城矿冶营造 +6 · 军民心 +6',
    receipt: '瓮城马面与烽火敌台包砖完固，凭城坚守可抵八旗重骑冲击（抽兵仍归兵部）。',
  };
}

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
