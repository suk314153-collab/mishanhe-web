import { WORLD53 } from './world53Graph';

export interface CityDemographics {
  cityId: string;
  totalPopWan: number;
  youngLaborWan: number;
  dependentsWan: number;
  hiddenPopWan: number;
  fledPopWan: number;
  agriculture: number;
  mining: number;
  commerce: number;
  droughtSeverity: number; // 0 = normal, 1..3 = drought/famine level
  governorName?: string;
}

export interface CityYieldSummary {
  laborEfficiency: number; // 0.65 .. 1.20
  grainSeasonWanShi: number;
  mineralSeasonWanJin: number;
  commerceSeasonWanLiang: number;
  statusLabel: string;
  isWarning: boolean;
}

export type DemographicsState = Record<string, CityDemographics>;

const PRESET_STATS: Record<string, [number, number, number, number, number]> = {
  // [totalPopWan, hiddenRatioPct, agri, mining, commerce]
  shuntian: [96, 16, 62, 38, 78],
  nanjing: [112, 22, 74, 32, 90],
  suzhou: [138, 26, 80, 22, 96],
  hangzhou: [102, 21, 76, 26, 88],
  yangzhou: [86, 19, 72, 24, 89],
  jinan: [72, 16, 73, 40, 56],
  kaifeng: [88, 18, 75, 36, 54],
  luoyang: [64, 17, 68, 46, 50],
  xian: [76, 18, 62, 48, 52],
  yanan: [26, 12, 24, 30, 22],
  yulin: [21, 10, 28, 38, 24],
  guyuan: [23, 10, 32, 35, 22],
  taiyuan: [68, 17, 55, 82, 52],
  datong: [51, 14, 38, 84, 40],
  xuanfu: [28, 11, 39, 60, 33],
  shanhai: [18, 8, 36, 45, 38],
  ningyuan: [19, 8, 42, 48, 26],
  jinzhou: [18, 8, 40, 46, 28],
  tianjin: [48, 13, 56, 30, 74],
  dengzhou: [44, 13, 58, 38, 68],
  wuchang: [84, 17, 82, 44, 62],
  xiangyang: [56, 15, 74, 40, 48],
  nanchang: [66, 17, 78, 36, 54],
  changsha: [62, 16, 83, 42, 50],
  fuzhou: [64, 16, 62, 34, 82],
  yuegang: [36, 18, 52, 28, 94],
  guangzhou: [82, 18, 64, 46, 92],
  guilin: [41, 12, 60, 42, 40],
  chengdu: [92, 16, 86, 48, 56],
  chongqing: [58, 14, 72, 54, 52],
  guiyang: [29, 10, 48, 62, 30],
  kunming: [38, 12, 58, 80, 42],
  gansu: [24, 9, 36, 44, 34],
  penghu_tainan: [14, 10, 46, 20, 68],
  pidao: [11, 6, 26, 24, 45],
  // Foreign & tributary seats
  shengjing: [38, 6, 56, 64, 42],
  liaoyang: [32, 8, 58, 68, 38],
  guangning: [22, 8, 46, 48, 30],
  lvshun: [15, 6, 38, 34, 44],
  hetuala: [20, 5, 44, 52, 26],
  jilin_wula: [18, 5, 42, 46, 24],
  korchin: [24, 5, 48, 30, 28],
  chahar: [29, 5, 45, 34, 32],
  guihua: [26, 8, 50, 40, 46],
  ordos: [19, 6, 42, 36, 26],
  oirat: [22, 5, 40, 38, 24],
  hanseong: [54, 12, 68, 46, 60],
  pyongyang: [36, 10, 62, 50, 48],
  busan: [28, 10, 56, 36, 64],
  uiju: [19, 8, 48, 40, 44],
  lhasa: [25, 8, 46, 42, 40],
  chamdo: [16, 6, 38, 48, 28],
  shigatse: [18, 7, 44, 38, 32],
  thang_long: [58, 14, 76, 44, 62],
  lang_son: [21, 9, 54, 42, 40],
  thanh_hoa: [34, 12, 70, 38, 48],
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function createInitialDemographics(): DemographicsState {
  const out: DemographicsState = {};
  for (const city of Object.values(WORLD53.cities)) {
    const preset = PRESET_STATS[city.id] ?? [
      city.nationId === 'ming' ? 42 : 22,
      city.nationId === 'ming' ? 14 : 6,
      clamp(city.agriCap, 25, 85),
      clamp(city.ironCap, 25, 85),
      city.nationId === 'ming' ? 50 : 32,
    ];
    const [totalPop, hiddenPct, agri, mining, commerce] = preset;
    const initialFled = city.id === 'yanan' ? 2.4 : city.id === 'yulin' ? 1.2 : 0;
    const hidden = round1((totalPop * hiddenPct) / 100);
    const registered = Math.max(2, totalPop - hidden - initialFled);
    const young = round1(registered * 0.48);
    const dependents = round1(Math.max(1, registered - young));
    out[city.id] = {
      cityId: city.id,
      totalPopWan: round1(young + dependents + hidden + initialFled),
      youngLaborWan: young,
      dependentsWan: dependents,
      hiddenPopWan: hidden,
      fledPopWan: initialFled,
      agriculture: agri,
      mining,
      commerce,
      droughtSeverity: city.id === 'yanan' ? 2 : city.id === 'yulin' ? 1 : 0,
    };
  }
  return out;
}

export function computeCityYield(d: CityDemographics): CityYieldSummary {
  const expectedYoung = Math.max(2, d.totalPopWan * 0.39);
  const laborEfficiency = clamp(d.youngLaborWan / expectedYoung, 0.65, 1.2);
  const droughtPenalty = d.droughtSeverity > 0 ? Math.max(0.45, 1 - d.droughtSeverity * 0.22) : 1;
  const effAgri = d.agriculture * laborEfficiency * droughtPenalty;
  const effMine = d.mining * laborEfficiency;
  const effComm = d.commerce * (0.75 + laborEfficiency * 0.25);

  const grainSeasonWanShi = round1((effAgri * d.youngLaborWan) / 110);
  const mineralSeasonWanJin = round1((effMine * d.youngLaborWan) / 95);
  const commerceSeasonWanLiang = round1((effComm * (d.youngLaborWan + d.dependentsWan * 0.4)) / 520);

  const statusLabel =
    d.droughtSeverity >= 2
      ? '赤地连旱 · 急需施粥安民'
      : d.droughtSeverity === 1
        ? '春旱缺雨 · 宜兴修水车'
        : d.fledPopWan >= 2.5
          ? '流民聚野 · 防揭竿生变'
          : d.hiddenPopWan / Math.max(1, d.totalPopWan) > 0.21
            ? '豪右兼并 · 隐田诡寄严重'
            : laborEfficiency < 0.82
              ? '青壮抽调过甚 · 田矿缺丁'
              : '四民安业 · 赋役正常';

  return {
    laborEfficiency: round1(laborEfficiency * 100) / 100,
    grainSeasonWanShi,
    mineralSeasonWanJin,
    commerceSeasonWanLiang,
    statusLabel,
    isWarning: d.droughtSeverity > 0 || d.fledPopWan >= 2.5 || laborEfficiency < 0.82,
  };
}

/** Computes empire-wide Ming population, young labor, and industrial iron/copper supply ratio (0.55..1.25). */
export function computeEmpireDemographicsSummary(state: DemographicsState) {
  let totalPopWan = 0;
  let youngLaborWan = 0;
  let hiddenPopWan = 0;
  let fledPopWan = 0;
  let mineralSupply = 0;
  for (const [id, d] of Object.entries(state)) {
    if (WORLD53.cities[id]?.nationId !== 'ming') continue;
    totalPopWan += d.totalPopWan;
    youngLaborWan += d.youngLaborWan;
    hiddenPopWan += d.hiddenPopWan;
    fledPopWan += d.fledPopWan;
    mineralSupply += computeCityYield(d).mineralSeasonWanJin;
  }
  // Baseline Ming mineral supply around ~260..320 万斤 gives 100% factory material supply
  const materialSupplyRatio = clamp(Math.round((mineralSupply / 260) * 100) / 100, 0.55, 1.25);
  return {
    totalPopWan: round1(totalPopWan),
    youngLaborWan: round1(youngLaborWan),
    hiddenPopWan: round1(hiddenPopWan),
    fledPopWan: round1(fledPopWan),
    mineralSupplyWanJin: round1(mineralSupply),
    materialSupplyRatio,
  };
}

/** Draws recruits from major Ming prefectures' young labor pool (balanced: distributed so no single city collapses). */
export function draftLaborFromPrefectures(state: DemographicsState, recruitsCount: number): string[] {
  const totalDeductWan = recruitsCount / 10000; // e.g., 10,000 soldiers = 1.0 万青壮
  const poolIds = ['shuntian', 'jinan', 'kaifeng', 'xian', 'taiyuan', 'luoyang', 'wuchang', 'chengdu'].filter(id => state[id]);
  if (!poolIds.length) return [];
  const perCity = totalDeductWan / poolIds.length;
  for (const id of poolIds) {
    const c = state[id];
    const taken = Math.min(c.youngLaborWan * 0.25, perCity);
    c.youngLaborWan = round1(Math.max(1, c.youngLaborWan - taken));
    c.totalPopWan = round1(c.youngLaborWan + c.dependentsWan + c.hiddenPopWan + c.fledPopWan);
  }
  return ['顺天', '济南', '开封', '西安', '太原'];
}

/** Balanced daily tick: 25-day famine grace window before drought slowly turns labor into refugees; stable cities recover. */
export function advanceDemographicsDay(
  state: DemographicsState,
  day: number,
  taxPolicy: 'light' | 'standard' | 'surtax' = 'standard',
) {
  if (day % 5 !== 0) return; // Settle cleanly every 5 days (1st & 6th day of ten-day week)
  for (const [id, c] of Object.entries(state)) {
    if (WORLD53.cities[id]?.nationId !== 'ming') continue;
    if (c.droughtSeverity > 0 && day > 25 && !c.governorName) {
      // Gentle refugee drift after 25-day relief buffer window
      const drift = round1(0.08 * c.droughtSeverity);
      if (c.youngLaborWan > 3) {
        c.youngLaborWan = round1(c.youngLaborWan - drift);
        c.fledPopWan = round1(c.fledPopWan + drift);
      }
    } else if (c.droughtSeverity === 0 && c.fledPopWan > 0) {
      // Peaceful resettlement
      const settle = Math.min(c.fledPopWan, 0.15);
      c.fledPopWan = round1(c.fledPopWan - settle);
      c.youngLaborWan = round1(c.youngLaborWan + settle);
    }
    if (taxPolicy === 'surtax' && day % 15 === 0 && c.youngLaborWan > 4) {
      // Heavy Liao surtax pushes some smallholders into gentry tax-sheltering
      c.youngLaborWan = round1(c.youngLaborWan - 0.1);
      c.hiddenPopWan = round1(c.hiddenPopWan + 0.1);
    } else if (taxPolicy === 'light' && day % 15 === 0) {
      c.agriculture = clamp(c.agriculture + 1, 15, 98);
    }
    c.totalPopWan = round1(c.youngLaborWan + c.dependentsWan + c.hiddenPopWan + c.fledPopWan);
  }
}

/** Mutates city population & 3 sectors when player executes a local governance action. */
export function applyGovernanceToCityDemographics(
  state: DemographicsState,
  cityId: string,
  mode: 'long_term' | 'emergency',
  category: 'land_tax' | 'famine_water' | 'commerce_salt' | 'defense_mine' | 'foreign',
) {
  const c = state[cityId];
  if (!c) return;
  if (category === 'land_tax') {
    if (mode === 'long_term') {
      const recovered = round1(Math.min(c.hiddenPopWan, Math.max(0.8, c.hiddenPopWan * 0.28)));
      c.hiddenPopWan = round1(c.hiddenPopWan - recovered);
      c.youngLaborWan = round1(c.youngLaborWan + recovered);
      c.agriculture = clamp(c.agriculture + 3, 15, 99);
    } else {
      c.commerce = clamp(c.commerce - 2, 15, 99);
    }
  } else if (category === 'famine_water') {
    if (mode === 'long_term') {
      c.droughtSeverity = Math.max(0, c.droughtSeverity - 1);
      const settled = round1(Math.min(c.fledPopWan, 1.8));
      c.fledPopWan = round1(c.fledPopWan - settled);
      c.youngLaborWan = round1(c.youngLaborWan + settled);
      c.agriculture = clamp(c.agriculture + 6, 15, 99);
    } else {
      const settled = round1(Math.min(c.fledPopWan, 1.2));
      c.fledPopWan = round1(c.fledPopWan - settled);
      c.youngLaborWan = round1(c.youngLaborWan + settled);
    }
  } else if (category === 'commerce_salt') {
    if (mode === 'long_term') {
      c.commerce = clamp(c.commerce + 6, 15, 99);
    } else {
      c.commerce = clamp(c.commerce - 2, 15, 99);
    }
  } else if (category === 'defense_mine') {
    if (mode === 'long_term') {
      c.mining = clamp(c.mining + 6, 15, 99);
    } else {
      c.mining = clamp(c.mining + 2, 15, 99);
    }
  }
  c.totalPopWan = round1(c.youngLaborWan + c.dependentsWan + c.hiddenPopWan + c.fledPopWan);
}
