/**
 * 三拍叙事调度器（第二步）：起风前兆 → 压境拍板 → 落地回响。
 * - 时间按天连续流淌；WarZone 的三档实时时长为 3200 / 1600 / 900ms，没有任何跳天接口。
 * - 前兆出现不暂停，只把 2x 降回 1x；急奏（压境）与回奏折展开时堂鼓暂候（时间停）。
 * - 右侧一次只展开一份奏折，其余排队挂在地图边上；急奏排在回奏折前面。
 * - 延安、宁远两件走内核（拨银、驿递、解银、回奏、差额待核 → 三证查贪）；
 *   后金绕道宣府走场景层行军（内核暂无军队）。
 * 纯 TS，不依赖 React，便于单测。
 */
import type { SandtableCampaignEngine, TiangongTrack } from '../../core/sandtableEngine';
import type { CourtKnownSnapshot, DrumAlertEvent } from '../../core/types';
import { formatMingDate, fromGregorianIso } from '../../core/mingCalendar';
import { findPath, neighbors, nodeById, ZONE_EDGES, ZONE_NODES } from '../warZoneData';
import { BANDIT_STRENGTH, INITIAL_GARRISON, addTroops, ownerOf, perEdgeDays, planPath, power, resolveBattle, scaleTroops, subTroops, total, troops, troopsText, type Troops } from './armySystem';
import { advanceCourtDay, applyWeiStance, auditGraft, blackmail, checkFaction, computeCourtMetrics, createCourtState, curbFaction, infiltrate, imprison, promoteFaction, spyEnemy, urgentTax, type CourtState, type FactionId, type SpyTarget, type WeiStance } from './courtPolitics';
import { EconomySystem, type EconomySave } from './economySystem';
import { advanceFiscalDays, createMingFiscalState, drawNeitang, postTaicang, settleQuarterBooks, settleQuarterFiscal, type FiscalReforms, type FiscalState } from '../../engine/mingFiscalModel';

/** 内核开局季度净税（sandtableEngine 的 38000 两基数）。基础税收已计入财政模型季度岁入，月入只收科技 / 扩产带来的增量。 */
export const BASE_SEASON_TAX = 38000;

const ZONE_NODES_IDS = () => ZONE_NODES.map(n => n.id);

/**
 * 游戏时间与史实等长（用户 2026-12-03 定）：一局从崇祯元年二月初十开局，
 * 走到崇祯十七年三月十九（1644-04-25，甲申之变之日）才结算。
 * 开局 = 内核第 39 日；director.day 0 对应开局。
 */
export const CAMPAIGN_START_KERNEL_DAY = 39;
export const FINAL_KERNEL_DAY = fromGregorianIso('1644-04-25');
export const FINAL_DAY = FINAL_KERNEL_DAY - CAMPAIGN_START_KERNEL_DAY;
export const FINAL_DATE_TEXT = formatMingDate(FINAL_KERNEL_DAY, false);
/** 宣府连续失陷多少天判北线溃决 */
export const NORTH_COLLAPSE_DAYS = 90;

export type TechTrack = TiangongTrack;
/** 内核里每级天工格物耗银 1 万两、每级扩产 3 万两（见 sandtableEngine） */
export const TECH_COST = 10000;
export const INDUSTRY_COST = 30000;
/** One 500-man reinforcement detachment consumes 2 万石 from the capital granary ledger. */
export const REINFORCEMENT_FOOD_COST = 2;
export const TECH_INFO: Record<TechTrack, { name: string; effect: string; sprite: 'techAgri' | 'techCraft' | 'techNavy' | 'techArtillery' }> = {
  agri: { name: '龙尾水车 · 番薯抗旱', effect: '每级天下存粮 +2.4 万石；延安旱情减轻、民心 +4', sprite: 'techAgri' },
  craft: { name: '水力织机 · 晋铁高炉', effect: '每级季度净收入 +2.6 万两', sprite: 'techCraft' },
  navy: { name: '远洋大福船 · 番银', effect: '每级季度净收入 +3.2 万两', sprite: 'techNavy' },
  artillery: { name: '西洋红夷重炮', effect: '每级边防 +12；明军攻守战力 +12%', sprite: 'techArtillery' },
};
/** 可扩产的城（内核 industryTax 的城），以及对应的产业 */
export const INDUSTRY: Record<string, { label: string; track: TechTrack; sprite: 'techAgri' | 'techCraft' | 'techNavy' | 'techArtillery' }> = {
  suzhou: { label: '织造', track: 'craft', sprite: 'techCraft' }, hangzhou: { label: '织造', track: 'craft', sprite: 'techCraft' }, datong: { label: '铁冶', track: 'craft', sprite: 'techCraft' },
  yuegang: { label: '番舶', track: 'navy', sprite: 'techNavy' }, guangzhou: { label: '番舶', track: 'navy', sprite: 'techNavy' },
  yanan: { label: '屯田水车', track: 'agri', sprite: 'techAgri' }, kaifeng: { label: '屯田水车', track: 'agri', sprite: 'techAgri' },
  ningyuan: { label: '铸炮', track: 'artillery', sprite: 'techArtillery' }, shuntian: { label: '铸炮', track: 'artillery', sprite: 'techArtillery' },
};

/** 保留给场景/测试的内部时间单位；WarZone 会换算到玩家可见的慢速节拍。 */
export const SECONDS_PER_DAY = 1.2;
export type Speed = 0 | 1 | 2 | 3 | 4;
export const SPEEDS: Speed[] = [0, 1, 2, 3, 4];

export type Phase = 'idle' | 'omen' | 'crisisPending' | 'crisis' | 'echo' | 'reportPending' | 'report' | 'done';

export interface MemorialOption { id: string; label: string; hint?: string }
export interface Memorial {
  eventId: string;
  kind: 'crisis' | 'report';
  eyebrow: string;
  title: string;
  paragraphs: string[];
  options: MemorialOption[];
  /** 三证查贪折的三份证据 */
  evidence?: Array<{ label: string; text: string }>;
  cell: string;
}

export type EffectKind = 'drought' | 'muster' | 'unrest' | 'bandit' | 'relief';
export interface Effect { cell: string; kind: EffectKind; strength: number }
export interface Army { id: string; side: 'ming' | 'jin'; troops: Troops; path: string[]; departDay: number; arrived: boolean; perEdge?: number[]; kind?: 'reinforcement' }
export interface Cart { id: string; kind: 'silver' | 'grain'; path: string[]; startDay: number; endDay: number }
export interface Clash { cell: string; startDay: number; endDay: number; ming: [number, number]; enemy: [number, number] }
/** 攻城 / 剿匪：交锋演出结束时结算 */
export interface Siege { armyId: string; cell: string; kind: 'siege' | 'bandit'; side?: 'ming' | 'jin'; endDay: number; win: boolean; after: Troops; defenderAfter: Troops }
export interface Rumor { id: number; text: string; day: number; cell?: string }
export interface PrepAction { eventId: string; cell: string; id: string; label: string; cost: number; note: string }
export interface SilverBurst { id: number; cell: string; count: number; day: number }

export interface World {
  garrison: Record<string, Troops>;
  /** 已收复的后金城 */
  captured: Set<string>;
  sieges: Siege[];
  armies: Army[];
  carts: Cart[];
  clashes: Clash[];
  effects: Effect[];
  /** 场景层花费（如增戍、犒军），从国库显示值里扣除；单位：两 */
  sceneSpend: number;
  flags: Set<string>;
  moraleShift: Record<string, number>;
  lost: Set<string>;
  /** 地图层播放用；不参与输入或任何判定。 */
  silverBursts: SilverBurst[];
  battlesWon: number;
  battlesLost: number;
  totalTaxCollected: number;
  deficitDays: number;
  /** 宣府连续失陷天数（北线溃决判定） */
  northLostDays?: number;
  /** 途中里程碑 → 达成日（不结束游戏） */
  milestones?: Record<string, number>;
  /** 兵部候补新丁与右栏补额军令；均为场景层可见账，不触及 WorldTruth。 */
  reinforcementPool?: number;
  reinforcementTraining?: Record<string, number>;
  nextArmyOrder?: number;
}

export interface CampaignOutcome {
  status: 'victory' | 'defeat'; title: string; reason: string; day: number;
  stats: { silverNow: number; netSeasonTax: number; totalTaxCollected: number; battlesWon: number; battlesLost: number; capturedCount: number; banditCount: number; avgMorale: number; techTiers: number; industryLevels: number };
}
export interface ThreatCell { cell: string; from?: string; level: 'high' | 'warn'; label: string }
interface DynamicMemorial { memorial: Memorial; choose: (optionId: string) => void }

export const EDGE_DAYS = { land: 5, pass: 4, sea: 6 } as const;

export function edgeDays(a: string, b: string) {
  const e = ZONE_EDGES.find(edge => (edge.a === a && edge.b === b) || (edge.a === b && edge.b === a));
  return e ? EDGE_DAYS[e.type] : 99;
}

/** 军队 / 车队在 t 时刻（相对天数，可带小数）所在位置：[当前边起点, 终点, 0..1] */
export function pathPosition(path: string[], departDay: number, t: number, perEdge?: number[]): { from: string; to: string; k: number; done: boolean } {
  let left = t - departDay;
  if (left <= 0) return { from: path[0], to: path[Math.min(1, path.length - 1)], k: 0, done: false };
  for (let i = 0; i < path.length - 1; i++) {
    const need = perEdge?.[i] ?? edgeDays(path[i], path[i + 1]);
    if (left < need) return { from: path[i], to: path[i + 1], k: left / need, done: false };
    left -= need;
  }
  const last = path[path.length - 1];
  return { from: last, to: last, k: 1, done: true };
}

export function arrivalDay(path: string[], departDay: number, perEdge?: number[]) {
  let d = departDay;
  for (let i = 0; i < path.length - 1; i++) d += perEdge?.[i] ?? edgeDays(path[i], path[i + 1]);
  return d;
}

export interface Ctx {
  engine: SandtableCampaignEngine;
  world: World;
  /** 相对开局的天数（整数） */
  day: number;
  /** 今天内核报来的事件 */
  alerts: DrumAlertEvent[];
  rumor: (text: string, cell?: string) => void;
}

export interface StormEvent {
  id: string;
  title: string;
  region: string;
  priority: number;
  phase: Phase;
  omenDay: number;
  onOmen(ctx: Ctx): void;
  onDay(ctx: Ctx): void;
  crisisReady(ctx: Ctx): boolean;
  crisis(ctx: Ctx): Memorial;
  prepActions(ctx: Ctx): PrepAction[];
  prepare(ctx: Ctx, actionId: string): boolean;
  choose(ctx: Ctx, optionId: string): void;
  echoDone(ctx: Ctx): boolean;
  report(ctx: Ctx): Memorial;
  /** 返回 'again' 表示事件回到行军（如截击失利后虏骑继续南下） */
  closeReport(ctx: Ctx, optionId: string): void | 'again';
}

const money = (n: number) => n.toLocaleString('en-US');
const wan = (n: number) => (n / 10000).toFixed(n % 10000 === 0 ? 0 : 1);

/** 从内核取当前案卷版本，便于 enactPolicy */
function snap(ctx: Ctx, region: 'yanan' | 'ningyuan'): CourtKnownSnapshot {
  return ctx.engine.kernel.buildCourtKnownSnapshot(region);
}

/** 内核里的实银在途 → 地图上的银车 */
function trackSilverCart(ctx: Ctx, orderId: string | undefined, to: string, cartId: string) {
  if (!orderId || ctx.world.carts.some(c => c.id === cartId)) return;
  const order = ctx.engine.kernel.getActiveOrders().find(o => o.orderId === orderId);
  if (order?.phase === 'SILVER_IN_TRANSIT') {
    const path = findPath('jingshi', to, id => nodeById(id)?.realm === 'ming');
    const rel = ctx.day - ctx.engine.kernel.currentDay;
    ctx.world.carts.push({ id: cartId, kind: 'silver', path, startDay: ctx.day, endDay: order.etaNextPhaseDay + rel });
  }
}

// ---------------------------------------------------------------------------
// 一、延安饥荒（内核：yanan_relief / yanan_canal；差额 → 三证查贪）
// ---------------------------------------------------------------------------
export class YananFamine implements StormEvent {
  id = 'yanan_famine';
  title = '延安大饥';
  region = 'yanan';
  priority = 5;
  phase: Phase = 'idle';
  omenDay = 2;
  crisisDay = 12;
  orderId?: string;
  choice = '';
  echoEnd = 0;

  onOmen(ctx: Ctx) {
    ctx.world.effects.push({ cell: 'yanan', kind: 'drought', strength: 0.35 });
    ctx.rumor('陕西风闻：延安、庆阳入春不雨，塬上麦苗枯焦，斗米渐贵。', 'yanan');
  }
  onDay(ctx: Ctx) {
    const e = ctx.world.effects.find(x => x.cell === 'yanan' && x.kind === 'drought');
    if (e && this.phase === 'omen') e.strength = Math.min(1, 0.35 + (ctx.day - this.omenDay) * 0.07);
    if (this.phase === 'echo') trackSilverCart(ctx, this.orderId, 'yanan', this.id + '_cart');
    for (const a of ctx.alerts) if (a.regionId === 'yanan' && a.severity === 'info' && a.title.includes('开工')) ctx.rumor('延安塘报：' + a.detail + '。', 'yanan');
  }
  crisisReady(ctx: Ctx) { return ctx.day >= this.crisisDay; }
  prepActions(ctx: Ctx): PrepAction[] {
    if (this.phase !== 'omen' || ctx.world.flags.has('yanan_prep')) return [];
    return [{ eventId: this.id, cell: 'yanan', id: 'xian_grain', label: '预调西安仓粮', cost: 5000, note: '先把西安府仓粮食调到延安附近，压境时可就近散粮。' }];
  }
  prepare(ctx: Ctx, actionId: string) {
    if (actionId !== 'xian_grain' || ctx.world.flags.has('yanan_prep')) return false;
    ctx.world.flags.add('yanan_prep');
    ctx.world.sceneSpend += 5000;
    ctx.world.carts.push({ id: 'yanan_prep_cart', kind: 'grain', path: ['xian', 'yanan'], startDay: ctx.day, endDay: ctx.day + 5 });
    ctx.rumor('户部奉旨：西安府仓粮先发延安近境，候旨散放。', 'xian');
    return true;
  }
  crisis(ctx: Ctx): Memorial {
    const k = ctx.engine.kernel;
    const relief = k.previewPolicy('yanan', 'yanan_relief', 1);
    const half = k.previewPolicy('yanan', 'yanan_relief', 0.5);
    const canal = k.previewPolicy('yanan', 'yanan_canal', 1);
    const prepped = ctx.world.flags.has('yanan_prep');
    const options: MemorialOption[] = [];
    if (prepped) options.push({ id: 'xian_grain', label: '开西安预籴之仓，就近散粮', hint: '不动太仓；粮车五日内到东关' });
    options.push(
      { id: 'relief_full', label: '急赈施粥复驿（全拨）', hint: relief.summaryLine },
      { id: 'relief_half', label: '先救东关（减半拨银）', hint: half.summaryLine },
      { id: 'canal', label: '疏浚引延支渠，以工代赈', hint: canal.summaryLine },
    );
    if (!prepped) options.push({ id: 'local', label: '着地方自筹，朝廷暂不拨银', hint: '省银，饥民恐聚而为盗' });
    return {
      eventId: this.id, kind: 'crisis', cell: 'yanan', eyebrow: '巡按御史急参 · 延安实灾', title: '延安大饥 · 巡抚匿灾与东关聚啸',
      paragraphs: [
        '巡按御史密揭：陕西巡抚胡廷宴此前粉饰太平、谎称「春雨调匀」，实则延安赤地千里、斗米七钱！饥民剥榆皮而食，米脂、安塞裁撤驿卒已聚于东关，声言再无赈粮便砸仓起事。',
        prepped
          ? '户部毕自严奏：幸陛下前日已预调西安仓粮至近境，此刻开仓散放可立救东关；左都御史曹于汴请旨：无论拨银几何，须令锦衣卫与巡按三证对勘，严防贪墨！'
          : '户部毕自严急奏：府仓存粮仅支旬日，然太仓现银须兼顾辽东宁远！左都御史曹于汴伏谏：若听任饥民聚啸，陕北星火恐成燎原之势，请圣心立断！',
      ],
      options: options.slice(0, 4),
    };
  }
  choose(ctx: Ctx, optionId: string) {
    this.choice = optionId;
    const k = ctx.engine.kernel;
    const enact = (policy: string, ratio: number) => {
      const r = k.enactPolicy('yanan', policy, ratio, snap(ctx, 'yanan').caseVersion);
      if (r.ok) this.orderId = r.orderId;
    };
    if (optionId === 'relief_full') enact('yanan_relief', 1);
    else if (optionId === 'relief_half') enact('yanan_relief', 0.5);
    else if (optionId === 'canal') enact('yanan_canal', 1);
    else if (optionId === 'xian_grain') {
      this.echoEnd = ctx.day + 5;
      ctx.world.carts.push({ id: this.id + '_grain', kind: 'grain', path: ['xian', 'yanan'], startDay: ctx.day, endDay: ctx.day + 5 });
    } else {
      this.echoEnd = ctx.day + 6;
    }
  }
  echoDone(ctx: Ctx) {
    if (this.orderId) return ctx.alerts.some(a => a.regionId === 'yanan' && (a.title === '回奏入档' || a.title === '差额待核'));
    if (ctx.day >= this.echoEnd) {
      const drought = ctx.world.effects.find(x => x.cell === 'yanan' && x.kind === 'drought');
      if (this.choice === 'xian_grain') {
        ctx.world.moraleShift.yanan = (ctx.world.moraleShift.yanan ?? 0) + 24;
        if (drought) drought.strength = 0.4;
        ctx.world.effects.push({ cell: 'yanan', kind: 'relief', strength: 0.8 });
      } else {
        ctx.world.moraleShift.yanan = (ctx.world.moraleShift.yanan ?? 0) - 12;
        ctx.world.effects.push({ cell: 'yanan', kind: 'bandit', strength: 0.9 });
      }
      return true;
    }
    return false;
  }
  report(ctx: Ctx): Memorial {
    const s = snap(ctx, 'yanan');
    if (this.orderId && s.discrepancyPendingVerify && s.discrepancyCase) {
      const c = s.discrepancyCase;
      return {
        eventId: this.id, kind: 'report', cell: 'yanan', eyebrow: '都察院 · 差额待核', title: '延安赈银实收不符 · 请核三证',
        paragraphs: [`原拨 ${money(c.grossAppropriated)} 两，府仓报收 ${money(c.reportedReceived)} 两，尚差 ${money(c.shortfallAmount)} 两。`, '东关粥厂未见如数散放，府仓存粮仍紧。'],
        evidence: [
          { label: '抚臣奏销', text: c.governorReport },
          { label: '巡按踏勘', text: c.censorMemorial },
          { label: '驿递解册', text: c.transitLedger },
        ],
        options: [
          { id: 'verify', label: '三证对勘，按律追赃', hint: `查实则追回 ${money(c.shortfallAmount)} 两` },
          { id: 'shelve', label: '暂且留中', hint: '不追究；差额作罢' },
        ],
      };
    }
    if (this.orderId) {
      return {
        eventId: this.id, kind: 'report', cell: 'yanan', eyebrow: '延安府回奏', title: '赈事办竣 · 请旨抚恤',
        paragraphs: [s.memorialLine1, s.memorialLine2].filter(Boolean),
        options: [
          { id: 'commend', label: '温旨嘉奖，并恤死者', hint: '另发抚恤，民心再稳' },
          { id: 'archive', label: '依例存档', hint: '' },
        ],
      };
    }
    if (this.choice === 'xian_grain') {
      return {
        eventId: this.id, kind: 'report', cell: 'yanan', eyebrow: '延安府回奏', title: '西安仓粮到东关 · 饥民稍安',
        paragraphs: ['西安预调之粮五日到东关，设厂散粥，饥民就抚者十之七八。', '太仓未动分毫，然旱情未解，来岁可虑。'],
        options: [{ id: 'commend', label: '嘉奖西安、延安有司', hint: '' }, { id: 'archive', label: '依例存档', hint: '' }],
      };
    }
    return {
      eventId: this.id, kind: 'report', cell: 'yanan', eyebrow: '延绥塘报', title: '延安饥民啸聚 · 渐成流寇',
      paragraphs: ['朝廷未拨赈银，地方无力自筹。东关饥民焚掠乡堡，聚众数千，已有流寇之势。'],
      options: [{ id: 'relief_late', label: '亡羊补牢，补发赈银', hint: '照全拨急赈办理' }, { id: 'archive', label: '存档，再看', hint: '流寇或蔓延' }],
    };
  }
  closeReport(ctx: Ctx, optionId: string) {
    const k = ctx.engine.kernel;
    if (optionId === 'verify') {
      const v = k.verifyDiscrepancyReport('yanan');
      if (v.ok) {
        k.executeAntiCorruptionClawback('yanan');
        ctx.rumor(`都察院：三证对勘，追回延安赈银 ${money(v.verifiedShortfall)} 两。`, 'yanan');
        ctx.world.moraleShift.yanan = (ctx.world.moraleShift.yanan ?? 0) + 10;
        ctx.world.silverBursts.push({ id: Date.now(), cell: 'yanan', count: 4, day: ctx.day });
      }
    }
    if (optionId === 'commend') ctx.world.moraleShift.yanan = (ctx.world.moraleShift.yanan ?? 0) + 6;
    if (optionId === 'relief_late') {
      const r = k.enactPolicy('yanan', 'yanan_relief', 1, snap(ctx, 'yanan').caseVersion);
      if (r.ok) ctx.rumor('补发延安赈银，驿马出京。', 'jingshi');
    }
    const drought = ctx.world.effects.find(x => x.cell === 'yanan' && x.kind === 'drought');
    if (drought && this.orderId) drought.strength = 0.25;
  }
}

// ---------------------------------------------------------------------------
// 二、宁远欠饷（内核：ningyuan_pay_arrears / ningyuan_fortify_towers）
// ---------------------------------------------------------------------------
export class NingyuanArrears implements StormEvent {
  id = 'ningyuan_arrears';
  title = '宁远欠饷';
  region = 'ningyuan';
  priority = 6;
  phase: Phase = 'idle';
  omenDay = 6;
  crisisDay = 22;
  orderId?: string;
  choice = '';
  echoEnd = 0;

  onOmen(ctx: Ctx) {
    ctx.world.effects.push({ cell: 'ningyuan', kind: 'unrest', strength: 0.45 });
    ctx.rumor('辽东风闻：宁远诸营缺饷四月，营伍汹汹，夜有鼓噪。', 'ningyuan');
  }
  onDay(ctx: Ctx) {
    const e = ctx.world.effects.find(x => x.cell === 'ningyuan' && x.kind === 'unrest');
    if (e && this.phase === 'omen') e.strength = Math.min(1, (ctx.world.flags.has('ningyuan_prep') ? 0.3 : 0.45) + (ctx.day - this.omenDay) * 0.03);
    if (this.phase === 'echo') trackSilverCart(ctx, this.orderId, 'ningyuan', this.id + '_cart');
  }
  crisisReady(ctx: Ctx) { return ctx.day >= this.crisisDay; }
  prepActions(ctx: Ctx): PrepAction[] {
    if (this.phase !== 'omen' || ctx.world.flags.has('ningyuan_prep')) return [];
    return [{ eventId: this.id, cell: 'ningyuan', id: 'reward', label: '先发犒赏，稳住营伍', cost: 5000, note: '先以小额犒赏安抚，压境时可只发半饷。' }];
  }
  prepare(ctx: Ctx, actionId: string) {
    if (actionId !== 'reward' || ctx.world.flags.has('ningyuan_prep')) return false;
    ctx.world.flags.add('ningyuan_prep');
    ctx.world.sceneSpend += 5000;
    ctx.rumor('内监赍犒赏银出关，宁远诸营稍定。', 'ningyuan');
    return true;
  }
  crisis(ctx: Ctx): Memorial {
    const k = ctx.engine.kernel;
    const pay = k.previewPolicy('ningyuan', 'ningyuan_pay_arrears', 1);
    const half = k.previewPolicy('ningyuan', 'ningyuan_pay_arrears', 0.5);
    const towers = k.previewPolicy('ningyuan', 'ningyuan_fortify_towers', 1);
    const prepped = ctx.world.flags.has('ningyuan_prep');
    const options: MemorialOption[] = [{ id: 'pay', label: '急拨京饷，唱筹安营', hint: pay.summaryLine }];
    if (prepped) options.push({ id: 'half', label: '前已犒赏，先发半饷', hint: half.summaryLine });
    options.push({ id: 'towers', label: '饷且缓发，先修空心敌台', hint: towers.summaryLine });
    if (!prepped) options.push({ id: 'suppress', label: '严旨弹压，枭首为首者', hint: '不费银；恐激成哗变' });
    return {
      eventId: this.id, kind: 'crisis', cell: 'ningyuan', eyebrow: '辽东八百里加急 · 平台急议', title: '宁远兵变 · 毕自肃被缚与关宁告急',
      paragraphs: [
        '宁远前线急递：川湖诸营欠饷逾四月，戍卒夜噪破署，竟将巡抚毕自肃、总兵朱梅绑于鼓楼前索饷！袁崇焕平台奏对：「臣敢以五年复辽自任，然无饷无粮，巧妇难为无米之炊！」',
        prepped
          ? '兵部王洽奏：幸陛下先发犒赏银稳住营心，此刻补发半饷即可平息鼓噪；若延宕生变，皇太极必乘虚借道科尔沁绕叩宣府！'
          : '兵部王洽急奏：若京饷不即刻启运，宁远一旦哗变，关宁锦防线尽毁，后金铁骑更将绕道蒙古直逼宣府京畿！',
      ],
      options,
    };
  }
  choose(ctx: Ctx, optionId: string) {
    this.choice = optionId;
    const k = ctx.engine.kernel;
    const enact = (policy: string, ratio: number) => {
      const r = k.enactPolicy('ningyuan', policy, ratio, snap(ctx, 'ningyuan').caseVersion);
      if (r.ok) this.orderId = r.orderId;
    };
    if (optionId === 'pay') enact('ningyuan_pay_arrears', 1);
    else if (optionId === 'half') enact('ningyuan_pay_arrears', 0.5);
    else if (optionId === 'towers') enact('ningyuan_fortify_towers', 1);
    else this.echoEnd = ctx.day + 4;
  }
  echoDone(ctx: Ctx) {
    if (this.orderId) return ctx.alerts.some(a => a.regionId === 'ningyuan' && a.title === '回奏入档');
    if (ctx.day >= this.echoEnd) {
      ctx.world.moraleShift.ningyuan = (ctx.world.moraleShift.ningyuan ?? 0) - 15;
      const e = ctx.world.effects.find(x => x.cell === 'ningyuan' && x.kind === 'unrest');
      if (e) e.strength = 1;
      return true;
    }
    return false;
  }
  report(ctx: Ctx): Memorial {
    const s = snap(ctx, 'ningyuan');
    if (this.orderId) {
      const paid = this.choice !== 'towers';
      return {
        eventId: this.id, kind: 'report', cell: 'ningyuan', eyebrow: '宁远回奏', title: paid ? '唱筹散饷 · 军心渐定' : '敌台工竣 · 营中仍怨',
        paragraphs: [s.memorialLine1, paid ? s.memorialLine2 : '然欠饷未发，兵士仍有怨言。'].filter(Boolean),
        options: paid
          ? [{ id: 'commend', label: '论功：嘉奖毕自肃、朱梅', hint: '' }, { id: 'archive', label: '依例存档', hint: '' }]
          : [{ id: 'pay_late', label: '补发京饷', hint: '照急拨京饷办理' }, { id: 'archive', label: '存档', hint: '' }],
      };
    }
    return {
      eventId: this.id, kind: 'report', cell: 'ningyuan', eyebrow: '蓟辽塘报', title: '宁远鼓噪 · 枭首数人',
      paragraphs: ['奉旨弹压，枭首为首者数人，营中暂息，然怨声未绝，逃兵日多。'],
      options: [{ id: 'console', label: '抚恤军户，补发半饷', hint: '照半饷办理' }, { id: 'archive', label: '存档', hint: '军心或再变' }],
    };
  }
  closeReport(ctx: Ctx, optionId: string) {
    const k = ctx.engine.kernel;
    if (optionId === 'commend') ctx.world.moraleShift.ningyuan = (ctx.world.moraleShift.ningyuan ?? 0) + 5;
    if (optionId === 'pay_late' || optionId === 'console') {
      const r = k.enactPolicy('ningyuan', 'ningyuan_pay_arrears', optionId === 'console' ? 0.5 : 1, snap(ctx, 'ningyuan').caseVersion);
      if (r.ok) ctx.rumor('京饷补发出关。', 'jingshi');
    }
    const e = ctx.world.effects.find(x => x.cell === 'ningyuan' && x.kind === 'unrest');
    if (e && this.orderId && this.choice !== 'towers') e.strength = 0.1;
  }
}

// ---------------------------------------------------------------------------
// 三、后金绕道蒙古叩宣府（场景层行军；可在察哈尔等途经格驻兵截击）
// ---------------------------------------------------------------------------
export const JIN_DETOUR = ['shengjing', 'horqin', 'chahar', 'xuanfu'];
const JIN_RAID = troops(5000, 15000);

export class JinDetour implements StormEvent {
  id = 'jin_detour';
  title = '虏绕蒙古叩宣府';
  region = 'xuanfu';
  priority = 10;
  phase: Phase = 'idle';
  omenDay = 4;
  marchDay = 8;
  enemy = total(JIN_RAID);
  choice = '';
  prepAtCrisis = '';
  echoEnd = 0;
  win = false;
  /** 被截在途经格（不是宣府）时记下格名 */
  intercepted = '';
  /** 截击失利后虏骑继续南下 */
  resumed = false;
  cooldownUntilDay = 0;
  mingAfter: Troops = troops();

  army(ctx: Ctx) { return ctx.world.armies.find(a => a.id === this.id); }
  onOmen(ctx: Ctx) {
    ctx.world.effects.push({ cell: 'shengjing', kind: 'muster', strength: 0.6 });
    ctx.rumor('侦得盛京后金往科尔沁集结粮马，其锋所向未明，恐西出蒙古绕关。', 'shengjing');
  }
  onDay(ctx: Ctx) {
    if (ctx.day < this.cooldownUntilDay) return;
    if (this.phase === 'omen' && ctx.day >= this.marchDay && !this.army(ctx)) {
      ctx.world.armies.push({ id: this.id, side: 'jin', troops: { ...JIN_RAID }, path: [...JIN_DETOUR], departDay: this.marchDay, arrived: false });
      ctx.world.garrison.shengjing = subTroops(ctx.world.garrison.shengjing ?? troops(), JIN_RAID);
      const m = ctx.world.effects.find(x => x.cell === 'shengjing' && x.kind === 'muster');
      if (m) m.strength = 0.25;
      ctx.rumor('塘报：虏骑出盛京，北入科尔沁。', 'shengjing');
    }
    const a = this.army(ctx);
    if (a && !a.arrived) {
      const pos = pathPosition(a.path, a.departDay, ctx.day, a.perEdge);
      if (pos.k === 0 && pos.from !== a.path[0] && !pos.done) {
        // 途经格有我军驻扎 → 被截住
        if (total(ctx.world.garrison[pos.from]) >= 1000 && pos.from !== a.path[a.path.length - 1]) {
          this.intercepted = pos.from;
          this.region = pos.from;
          this.priority = 25;
          a.path = a.path.slice(0, a.path.indexOf(pos.from) + 1);
          a.perEdge = a.perEdge?.slice(0, a.path.length - 1);
          a.arrived = true;
          ctx.rumor(`塘报：虏骑行至${nodeById(pos.from)?.name}，为我军所阻。`, pos.from);
        } else {
          ctx.rumor(`塘报：虏骑已过${nodeById(pos.from)?.name}，仍向西南行。`, pos.from);
        }
      }
    }
  }
  crisisReady(ctx: Ctx) {
    const a = this.army(ctx);
    if (!a) return false;
    if (a.arrived) return true;
    if (ctx.day >= arrivalDay(a.path, a.departDay, a.perEdge)) { a.arrived = true; return true; }
    return false;
  }
  prepActions(ctx: Ctx): PrepAction[] {
    if (this.phase !== 'omen' || ctx.world.flags.has('xuanfu_prep')) return [];
    return [{ eventId: this.id, cell: 'xuanfu', id: 'garrison', label: '增戍宣府（京营步卒一万五千）', cost: 20000, note: '边饷二万两。压境时宣府可据城坚守、可出城迎击。' }];
  }
  prepare(ctx: Ctx, actionId: string) {
    if (actionId !== 'garrison' || ctx.world.flags.has('xuanfu_prep')) return false;
    const sent = troops(Math.min(15000, ctx.world.garrison.jingshi?.foot ?? 0));
    if (!sent.foot) return false;
    ctx.world.flags.add('xuanfu_prep');
    ctx.world.sceneSpend += 20000;
    ctx.world.garrison.jingshi = subTroops(ctx.world.garrison.jingshi, sent);
    const path = ['jingshi', 'xuanfu'];
    ctx.world.armies.push({ id: 'xuanfu_reinforce', side: 'ming', troops: sent, path, perEdge: perEdgeDays(sent, path), departDay: ctx.day, arrived: false });
    ctx.rumor('兵部：京营一万五千西出居庸关，增戍宣府。', 'jingshi');
    return true;
  }
  cell() { return this.intercepted || 'xuanfu'; }
  crisis(ctx: Ctx): Memorial {
    const cell = this.cell();
    const name = nodeById(cell)?.name ?? '';
    const garrison = total(ctx.world.garrison[cell]);
    const enRoute = ctx.world.armies.some(a => a.side === 'ming' && !a.arrived && a.path[a.path.length - 1] === 'xuanfu');
    if (this.intercepted) {
      this.prepAtCrisis = 'intercept';
      return {
        eventId: this.id, kind: 'crisis', cell, eyebrow: '边将飞报', title: `截虏于${name}`,
        paragraphs: [`虏酋率八旗并科尔沁兵约 ${wan(this.enemy)} 万绕道南下，行至${name}，为我驻军所阻。`, `我军在${name}凡 ${money(garrison)} 人（${troopsText(ctx.world.garrison[cell])}），去宣府尚有一程。`],
        options: [
          { id: 'engage', label: '迎头邀击，断其归路', hint: '胜则虏不得近边墙；败则虏骑继续南下' },
          { id: 'hold', label: '据营固守，挫其锐气', hint: '守营加成；稳妥' },
        ],
      };
    }
    this.prepAtCrisis = garrison >= 14000 ? 'reinforced' : enRoute ? 'en_route' : 'alone';
    const head = `宣府巡抚急奏：虏酋率八旗并科尔沁兵约 ${wan(this.enemy)} 万，自察哈尔故地南下，已薄张家口，旦夕叩城。`;
    const options: MemorialOption[] = this.prepAtCrisis === 'reinforced'
      ? [{ id: 'hold', label: '据城坚守，以逸待劳', hint: '稳妥；我军伤亡少' }, { id: 'sortie', label: '开城迎击，追亡逐北', hint: '兵力相当；胜则大功，伤亡亦重' }]
      : [{ id: 'hold', label: '宣府孤城死守', hint: '兵寡，恐难支' }, { id: 'datong', label: '檄大同总兵驰援', hint: '大同抽兵一万二，大同空虚' }, { id: 'abandon', label: '收兵退保居庸关', hint: '宣府城外任虏焚掠' }];
    return {
      eventId: this.id, kind: 'crisis', cell: 'xuanfu', eyebrow: '宣府巡抚急奏', title: '虏骑叩宣府',
      paragraphs: [head, this.prepAtCrisis === 'reinforced' ? `幸前日京营西援，今城中兵 ${money(garrison)}，将士请战。` : this.prepAtCrisis === 'en_route' ? `京营援兵尚在居庸关道上，城中兵仅 ${money(garrison)}。` : `城中兵仅 ${money(garrison)}，京营未动，孤城无援。`],
      options,
    };
  }
  choose(ctx: Ctx, optionId: string) {
    this.choice = optionId;
    const cell = this.cell();
    const enemyArmy = this.army(ctx);
    const enemyTroops = enemyArmy?.troops ?? { ...JIN_RAID };
    let ming: Troops = { ...(ctx.world.garrison[cell] ?? troops()) };
    if (optionId === 'abandon') {
      this.win = false;
      this.echoEnd = ctx.day + 2;
      ctx.world.garrison.jingshi = addTroops(ctx.world.garrison.jingshi ?? troops(), ming);
      ctx.world.garrison[cell] = troops();
      ctx.world.clashes.push({ cell, startDay: ctx.day, endDay: this.echoEnd, ming: [0, 0], enemy: [this.enemy, this.enemy] });
      return;
    }
    if (optionId === 'datong') {
      const aid = troops(Math.min(9000, ctx.world.garrison.datong?.foot ?? 0), Math.min(3000, ctx.world.garrison.datong?.horse ?? 0));
      ctx.world.garrison.datong = subTroops(ctx.world.garrison.datong ?? troops(), aid);
      ming = addTroops(ming, aid);
    }
    if (this.prepAtCrisis === 'en_route') {
      for (const a of ctx.world.armies.filter(x => x.side === 'ming' && !x.arrived && x.path[x.path.length - 1] === 'xuanfu')) {
        ming = addTroops(ming, scaleTroops(a.troops, 0.6)); // 援兵半途赶到
        a.troops = scaleTroops(a.troops, 0.4);
      }
    }
    const tier = ctx.engine.getTechnology().artillery;
    const defending = optionId !== 'sortie' && optionId !== 'engage';
    const fort = nodeById(cell)?.kind === 'fort';
    const mp = power(ming, { defending, fort, artilleryTier: tier });
    const ep = power(enemyTroops);
    const r = resolveBattle(enemyTroops, ming, ep, mp);
    this.win = !r.attackerWins;
    this.mingAfter = r.defender;
    if (enemyArmy) enemyArmy.troops = r.attacker;
    this.echoEnd = ctx.day + 3;
    ctx.world.clashes.push({ cell, startDay: ctx.day, endDay: this.echoEnd, ming: [total(ming), total(r.defender)], enemy: [total(enemyTroops), total(r.attacker)] });
  }
  echoDone(ctx: Ctx) {
    if (ctx.day < this.echoEnd) return false;
    const cell = this.cell();
    ctx.world.clashes = ctx.world.clashes.filter(c => c.cell !== cell);
    if (this.choice === 'abandon') {
      ctx.world.armies = ctx.world.armies.filter(a => a.id !== this.id);
      ctx.world.sceneSpend += 150000;
      ctx.world.moraleShift.xuanfu = (ctx.world.moraleShift.xuanfu ?? 0) - 20;
      return true;
    }
    ctx.world.garrison[cell] = this.mingAfter;
    if (this.win) {
      // 虏骑败退回盛京
      const a = this.army(ctx);
      ctx.world.armies = ctx.world.armies.filter(x => x.id !== this.id);
      if (a) ctx.world.garrison.shengjing = addTroops(ctx.world.garrison.shengjing ?? troops(), a.troops);
      this.cooldownUntilDay = ctx.day + 6;
    } else if (!this.intercepted) {
      ctx.world.armies = ctx.world.armies.filter(a => a.id !== this.id);
      ctx.world.lost.add('xuanfu');
      ctx.world.garrison.xuanfu = troops(0, 12000);
      ctx.world.effects.push({ cell: 'xuanfu', kind: 'bandit', strength: 1 });
    }
    return true;
  }
  report(ctx: Ctx): Memorial {
    const cell = this.cell();
    const name = nodeById(cell)?.name ?? '';
    if (this.choice === 'abandon') {
      return { eventId: this.id, kind: 'report', cell, eyebrow: '居庸关奏报', title: '虏焚掠宣府而去',
        paragraphs: ['宣府守军退保居庸关。虏于城外焚掠两日，掠人畜万计而去。户部报耗银十五万两。'],
        options: [{ id: 'console', label: '发帑抚恤宣府军民', hint: '民心稍复' }, { id: 'punish', label: '巡抚革职听勘', hint: '' }] };
    }
    if (this.win) {
      return { eventId: this.id, kind: 'report', cell, eyebrow: this.intercepted ? '边将捷报' : '宣府捷报',
        title: this.intercepted ? `${name}截击得胜 · 虏骑北遁` : '宣府城下鏖战三日 · 虏解围北遁',
        paragraphs: [`我军战后尚存 ${money(total(this.mingAfter))}，虏骑折损过半，退回盛京。请旨叙功，并恤阵亡。`],
        options: [{ id: 'reward', label: '论功：发帑重赏将士', hint: '边饷一万两' }, { id: 'console', label: '依例叙功，抚恤阵亡', hint: '' }] };
    }
    if (this.intercepted) {
      return { eventId: this.id, kind: 'report', cell, eyebrow: '边将请罪疏', title: `${name}截击失利 · 虏骑南下`,
        paragraphs: [`我军于${name}不敌，残兵 ${money(total(this.mingAfter))} 退守营垒。虏骑整队，仍向宣府而来。`],
        options: [{ id: 'console', label: '抚恤溃卒，速备宣府', hint: '虏将再叩宣府' }] };
    }
    return { eventId: this.id, kind: 'report', cell: 'xuanfu', eyebrow: '宣府请罪疏', title: '宣府失陷',
      paragraphs: ['宣府城破，守军溃散。虏据宣府，京师西北门户洞开。宣府巡抚上疏请罪。'],
      options: [{ id: 'console', label: '抚恤溃卒，戴罪守居庸', hint: '' }, { id: 'punish', label: '逮问巡抚，下狱论罪', hint: '朝野震动' }] };
  }
  closeReport(ctx: Ctx, optionId: string): void | 'again' {
    if (optionId === 'reward') ctx.world.sceneSpend += 10000;
    if (optionId === 'console') ctx.world.moraleShift.xuanfu = (ctx.world.moraleShift.xuanfu ?? 0) + 6;
    // 截击失利：虏骑从截击处继续走向宣府，事件回到第一拍之后的行军
    if (this.intercepted && !this.win && !this.resumed) {
      const from = this.intercepted;
      const a = this.army(ctx);
      if (a) {
        const rest = JIN_DETOUR.slice(JIN_DETOUR.indexOf(from));
        a.path = rest;
        a.perEdge = undefined;
        a.departDay = ctx.day;
        a.arrived = false;
      }
      this.resumed = true;
      this.intercepted = '';
      this.region = 'xuanfu';
      this.choice = '';
      return 'again';
    }
  }
}

// ---------------------------------------------------------------------------
// 开局三案后续的两件大事：不触碰 Day 1–24 的既定节奏。
class SuzhouTaxResistance implements StormEvent {
  id = 'suzhou_tax'; title = '苏松豪右抗税'; region = 'suzhou'; priority = 4; phase: Phase = 'idle'; omenDay = 26; crisisDay = 35; choice = ''; echoEnd = 0;
  onOmen(ctx: Ctx) { ctx.world.effects.push({ cell: 'suzhou', kind: 'unrest', strength: .35 }); ctx.rumor('江南风闻：苏松豪右诡寄田粮，织户罢机鼓噪，夏税恐迟。', 'suzhou'); }
  onDay() {} crisisReady(ctx: Ctx) { return ctx.day >= this.crisisDay; }
  prepActions(ctx: Ctx) { return this.phase === 'omen' && !ctx.world.flags.has('suzhou_prep') ? [{ eventId: this.id, cell: 'suzhou', id: 'audit_prep', label: '先遣户部司官核册', cost: 5000, note: '核验诡寄田粮与织户名册。' }] : []; }
  prepare(ctx: Ctx, id: string) { if (id !== 'audit_prep' || ctx.world.flags.has('suzhou_prep')) return false; ctx.world.flags.add('suzhou_prep'); ctx.world.sceneSpend += 5000; ctx.rumor('户部司官持册南下苏松，先核诡寄田亩。', 'suzhou'); return true; }
  crisis(): Memorial { return { eventId: this.id, kind: 'crisis', cell: 'suzhou', eyebrow: '户部尚书毕自严急奏', title: '苏松豪右抗税', paragraphs: ['豪右诡寄田粮，织户又因火耗罢机；夏税若迟，京师军饷无着。'], options: [{ id: 'audit', label: '清丈诡寄，严追火耗', hint: '六日后覆奏；入太仓三万两。' }, { id: 'ease', label: '宽免织户，缓征半税' }, { id: 'force', label: '严旨催科', hint: '催解较快，苏州民心受损。' }] }; }
  choose(ctx: Ctx, id: string) { this.choice = id; this.echoEnd = ctx.day + 6; if (id === 'force') ctx.world.moraleShift.suzhou = (ctx.world.moraleShift.suzhou ?? 0) - 10; if (id === 'ease') ctx.world.moraleShift.suzhou = (ctx.world.moraleShift.suzhou ?? 0) + 5; }
  echoDone(ctx: Ctx) { if (ctx.day < this.echoEnd) return false; if (this.choice === 'audit') ctx.world.moraleShift.suzhou = (ctx.world.moraleShift.suzhou ?? 0) + 12; return true; }
  report(): Memorial { return { eventId: this.id, kind: 'report', cell: 'suzhou', eyebrow: '苏松清丈覆奏', title: this.choice === 'audit' ? '清丈田亩，火耗归正' : '苏松税案覆奏', paragraphs: [this.choice === 'audit' ? '诡寄田亩已清，追正火耗三万两，请解太仓。' : '苏松按所奉新例处置，织户与田亩俱已登册。'], options: [{ id: 'treasury', label: '归入太仓岁入' }, { id: 'archive', label: '依例存档' }] }; }
  closeReport(ctx: Ctx, id: string) { if (id === 'treasury' && this.choice === 'audit') { ctx.world.sceneSpend -= 30000; ctx.world.silverBursts.push({ id: Date.now(), cell: 'suzhou', count: 4, day: ctx.day }); ctx.rumor('苏松清丈银三万两解入太仓。', 'suzhou'); } }
}

class YuegangDutchProbe implements StormEvent {
  id = 'yuegang_fleet'; title = '红毛夷船窥伺月港'; region = 'yuegang'; priority = 7; phase: Phase = 'idle'; omenDay = 30; crisisDay = 42; choice = ''; echoEnd = 0; win = false;
  onOmen(ctx: Ctx) { ctx.rumor('闽海风闻：吕宋银船夏汛将至，澎湖外洋见红毛夷夹板炮船窥伺。', 'yuegang'); }
  onDay() {} crisisReady(ctx: Ctx) { return ctx.day >= this.crisisDay; }
  prepActions(ctx: Ctx) { return this.phase === 'omen' && !ctx.world.flags.has('yuegang_prep') ? [{ eventId: this.id, cell: 'yuegang', id: 'escort_prep', label: '整饬海澄水师护航', cost: 8000, note: '整饬战船火器，水师增二千。' }] : []; }
  prepare(ctx: Ctx, id: string) { if (id !== 'escort_prep' || ctx.world.flags.has('yuegang_prep')) return false; ctx.world.flags.add('yuegang_prep'); ctx.world.sceneSpend += 8000; ctx.world.garrison.yuegang = addTroops(ctx.world.garrison.yuegang ?? troops(), troops(0, 0, 2000)); ctx.rumor('海澄水师整饬毕，出港护航。', 'yuegang'); return true; }
  crisis(ctx: Ctx): Memorial { const navy = ctx.world.garrison.yuegang?.navy ?? 0, premier = navy >= 4000 || ctx.engine.getTechnology().navy >= 1; return { eventId: this.id, kind: 'crisis', cell: 'yuegang', eyebrow: '福建巡抚熊文灿急奏', title: '红毛夷船窥伺月港', paragraphs: ['红毛夷夹板炮船徘徊澎湖外洋，吕宋银船将至，海澄港请旨。'], options: [...(premier ? [{ id: 'engage', label: '发大福船水师迎击护航', hint: '水师三日交锋，保银船入港。' }] : []), { id: 'hold', label: '凭险守港，许商船改泊' }, { id: 'close', label: '暂闭海澄港避锋' }] }; }
  choose(ctx: Ctx, id: string) { this.choice = id; this.win = id === 'engage'; this.echoEnd = ctx.day + 3; if (id === 'close') ctx.world.moraleShift.yuegang = (ctx.world.moraleShift.yuegang ?? 0) - 5; }
  echoDone(ctx: Ctx) { return ctx.day >= this.echoEnd; }
  report(): Memorial { return { eventId: this.id, kind: 'report', cell: 'yuegang', eyebrow: this.win ? '海澄督饷馆捷报' : '海澄督饷馆覆奏', title: this.win ? '大福船护航，银船无虞' : '月港商船改泊覆奏', paragraphs: [this.win ? '水师迎击护航，商船全数入港，番银六万两请解太仓。' : '商船已依险泊港，海面仍须戒备。'], options: [{ id: 'reward', label: this.win ? '论功赏水师' : '依例存档' }, { id: 'archive', label: '依例存档' }] }; }
  closeReport(ctx: Ctx, id: string) { if (id === 'reward' && this.win) { ctx.world.sceneSpend -= 60000; ctx.world.silverBursts.push({ id: Date.now(), cell: 'yuegang', count: 5, day: ctx.day }); ctx.rumor('番银六万两随护航商船解入太仓。', 'yuegang'); } }
}

// 调度器
// ---------------------------------------------------------------------------
export class StormDirector {
  court: CourtState = createCourtState();
  /** Player-facing yellow-register economy; intentionally separate from core WorldTruth. */
  economy: EconomySystem;
  readonly world: World = {
    garrison: Object.fromEntries(Object.entries(INITIAL_GARRISON).map(([k, v]) => [k, { ...v }])),
    captured: new Set(), sieges: [],
    armies: [], carts: [], clashes: [], effects: [], sceneSpend: 0, flags: new Set(), moraleShift: {}, lost: new Set(), silverBursts: [],
    battlesWon: 0, battlesLost: 0, totalTaxCollected: 0, deficitDays: 0,
    reinforcementPool: 10000, reinforcementTraining: {}, nextArmyOrder: 1,
  };
  readonly events: StormEvent[];
  /** 相对开局的整天数 */
  day = 0;
  /** 当日已流过的比例 0..1，供画面插值 */
  frac = 0;
  speed: Speed = 1;
  queue: StormEvent[] = [];
  slot: StormEvent | null = null;
  memorial: Memorial | null = null;
  outcome: CampaignOutcome | null = null;
  dynamicQueue: DynamicMemorial[] = [];
  #dynamicSlot: DynamicMemorial | null = null;
  #lastJinProbe = -99;
  #industryBuiltDay?: number;
  rumors: Rumor[] = [];
  log: Array<[string, Phase, number]> = [];
  version = 0;
  #rumorId = 1;
  #burstId = 1;
  #resumeSpeed: Speed = 1;
  #listeners = new Set<() => void>();
  #alerts: DrumAlertEvent[] = [];
  /**
   * 唯一的账本：晚明财政模型（用户 2026-12-03 定）。单位万两。
   * 内核与场景层的银两变动都在 #syncLedger 里过到这里；内核国库只作内部记账。
   */
  fiscal: FiscalState = createMingFiscalState();
  fiscalReforms: FiscalReforms = {};
  lastSettledDay = 0;
  #kernelSeen = 0;

  constructor(readonly engine: SandtableCampaignEngine, events?: StormEvent[], economy?: EconomySave) {
    this.events = events ?? [new YananFamine(), new NingyuanArrears(), new JinDetour(), new SuzhouTaxResistance(), new YuegangDutchProbe()];
    this.economy = new EconomySystem(economy);
    this.#kernelSeen = this.engine.getTopLeftSummary().treasurySilver;
  }

  /** 把内核国库变动与场景层花费（sceneSpend）过到财政模型的太仓 */
  #syncLedger() {
    const kernel = this.engine.getTopLeftSummary().treasurySilver;
    const delta = kernel - this.#kernelSeen - this.world.sceneSpend;
    this.#kernelSeen = kernel;
    this.world.sceneSpend = 0;
    if (delta) postTaicang(this.fiscal, delta / 10000);
  }
  /** 试算下一季财政净额（两），含科技 / 扩产带来的增量税 */
  quarterNet() {
    const projected = settleQuarterFiscal(JSON.parse(JSON.stringify(this.fiscal)) as FiscalState, JSON.parse(JSON.stringify(this.fiscalReforms)) as FiscalReforms).netWan;
    return Math.round(projected * 10000 + Math.max(0, this.seasonTax() - BASE_SEASON_TAX));
  }

  subscribe(fn: () => void) { this.#listeners.add(fn); return () => { this.#listeners.delete(fn); }; }
  #emit() { this.#syncLedger(); this.version++; for (const fn of this.#listeners) fn(); }

  ctx(): Ctx {
    return { engine: this.engine, world: this.world, day: this.day, alerts: this.#alerts, rumor: (text, cell) => this.rumors.push({ id: this.#rumorId++, text, day: this.day, cell }) };
  }

  /** 有奏折展开或排队时，堂鼓暂候 */
  get blocked() { return this.slot !== null || this.queue.length > 0 || this.#dynamicSlot !== null || this.dynamicQueue.length > 0; }
  /** 画面用的连续时间 */
  get t() { return this.day + this.frac; }
  get kernelDay() { return this.engine.kernel.currentDay; }

  setSpeed(s: Speed) {
    if (this.blocked && s > 0) return false;
    if (s > 0) this.#resumeSpeed = s;
    this.speed = s;
    this.#emit();
    return true;
  }

  /** 空格：瞬停 / 恢复 */
  toggleSpace() { return this.speed === 0 ? this.setSpeed(this.#resumeSpeed) : this.setSpeed(0); }

  /** 按现实时间推进 */
  update(realDt: number) {
    if (this.speed === 0 || this.blocked) return;
    this.frac += realDt * this.speed / SECONDS_PER_DAY;
    while (this.frac >= 1 && !this.blocked) {
      this.frac -= 1;
      const before = this.speed;
      this.stepDay();
      // 前兆降速：这一帧里剩下的时间按新速度折算
      if (this.speed > 0 && this.speed < before) this.frac *= this.speed / before;
    }
    if (this.blocked) this.frac = 0;
  }

  /** 过一整天：内核推进一天 → 各事件逐日结算 */
  stepDay() {
    this.#alerts = this.engine.kernel.advanceDays(1);
    this.day += 1;
    advanceCourtDay(this.court, this.day);
    this.economy.advanceDay();
    const ctx = this.ctx();
    this.#stepGuildEconomy(ctx);
    if (this.day % 30 === 0) {
      const courtMetrics = computeCourtMetrics(this.court, this.day);
      // The default balanced opening deliberately retains its established economy.
      const courtTaxFactor = (courtMetrics.executionEfficiency / 100) * (1 - courtMetrics.graftLeakRate / 100) * (1 + courtMetrics.taxBonus / 100);
      // 基础税收已在财政模型季度岁入里；这里只收科技 / 扩产 / 协同带来的增量
      const gain = Math.round(Math.max(0, this.seasonTax() - BASE_SEASON_TAX) / 3 * courtTaxFactor);
      this.world.sceneSpend -= gain;
      this.world.totalTaxCollected += gain;
      const cells = new Set<string>(['suzhou', 'yuegang']);
      for (const n of ZONE_NODES) if (n.recordId && this.engine.getIndustryLevel(n.recordId) > 0) cells.add(n.id);
      for (const cell of cells) this.world.silverBursts.push({ id: ++this.#burstId, cell, count: 2 + (this.day + cell.length) % 4, day: this.day });
      if (this.court.weiStance === 'retained_balance' && this.court.lastQuarterChecked !== this.day) {
        this.court.lastQuarterChecked = this.day;
        this.court.factions.eunuch = Math.min(100, this.court.factions.eunuch + 4);
        this.court.stabilityDelta -= 2;
        if (this.court.factions.eunuch >= 65) this.#enqueueDynamic({ eventId: 'eunuch_resurgence', kind: 'crisis', cell: 'jingshi', eyebrow: '厂卫急奏', title: '阉党复炽·弹章如雪', paragraphs: ['厂卫督催渐成掣肘，言官弹章纷至。须以朝堂手段重新制衡。'], options: [{ id: 'record', label: '记入起居注，留待制衡' }] }, () => undefined);
      }
      if (gain > 0) ctx.rumor(`户部：织造、番舶、铁冶新增之税解京入太仓，计 ${money(gain)} 两。`, 'suzhou');
    }
    // 财政模型逐日推进（改革倒计时），季末结账
    advanceFiscalDays(this.fiscal, this.fiscalReforms, 1);
    this.#syncLedger();
    if (this.day % 90 === 0 && this.day > this.lastSettledDay) {
      this.lastSettledDay = this.day;
      const q = settleQuarterBooks(this.fiscal);
      ctx.rumor(`户部季结：岁入 ${q.revenueWan.toFixed(1)} 万，九边军费 ${q.expenditureWan.toFixed(1)} 万${q.paidFromNeitangWan ? `，动内帑 ${q.paidFromNeitangWan.toFixed(1)} 万` : ''}${q.newArrearsWan ? `，新欠饷 ${q.newArrearsWan.toFixed(1)} 万` : ''}。`, 'jingshi');
    }
    this.#stepArmies(ctx);
    this.#stepBanditSpillover(ctx);
    this.#stepDynamicJin(ctx);
    this.#stepCausalEvents(ctx);
    for (const ev of this.events) {
      if (ev.phase === 'idle' && this.day >= ev.omenDay) {
        this.#set(ev, 'omen');
        ev.onOmen(ctx);
        if (this.speed > 1) this.speed = 1; // 前兆：自动降回 1x，不暂停
      }
      if (ev.phase === 'omen' || ev.phase === 'echo') ev.onDay(ctx);
    }
    const ready: StormEvent[] = [];
    for (const ev of this.events) {
      if (ev.phase === 'omen' && ev.crisisReady(ctx)) { this.#set(ev, 'crisisPending'); ready.push(ev); }
      else if (ev.phase === 'echo' && ev.echoDone(ctx)) { this.#set(ev, 'reportPending'); ready.push(ev); }
    }
    if (ready.length) this.#enqueue(...ready);
    this.#checkOutcome();
    this.#emit();
  }

  #enqueue(...evs: StormEvent[]) {
    this.queue.push(...evs);
    this.queue.sort((a, b) => {
      const ca = a.phase === 'crisisPending' ? 1 : 0, cb = b.phase === 'crisisPending' ? 1 : 0;
      return ca !== cb ? cb - ca : b.priority - a.priority;
    });
    if (this.speed > 0) this.#resumeSpeed = this.speed;
    this.speed = 0;
    this.#openNext();
  }

  #openNext() {
    if (this.slot || !this.queue.length) return;
    const ev = this.queue.shift()!;
    this.slot = ev;
    const ctx = this.ctx();
    if (ev.phase === 'crisisPending') { this.#set(ev, 'crisis'); this.memorial = ev.crisis(ctx); }
    else { this.#set(ev, 'report'); this.memorial = ev.report(ctx); }
  }

  #enqueueDynamic(memorial: Memorial, choose: (optionId: string) => void) {
    this.dynamicQueue.push({ memorial, choose });
    if (this.speed > 0) this.#resumeSpeed = this.speed;
    this.speed = 0;
    this.#openDynamic();
  }
  #openDynamic() {
    if (this.slot || this.#dynamicSlot || !this.dynamicQueue.length) return;
    this.#dynamicSlot = this.dynamicQueue.shift()!;
    this.memorial = this.#dynamicSlot.memorial;
  }

  /** 玩家在奏折上拍板（盖「皇帝行寶」） */
  decide(optionId: string) {
    if (this.#dynamicSlot && this.memorial?.options.some(o => o.id === optionId)) {
      this.#dynamicSlot.choose(optionId);
      this.#dynamicSlot = null;
      this.memorial = null;
      this.#openNext(); this.#openDynamic();
      if (!this.blocked && !this.outcome) this.speed = this.#resumeSpeed || 1;
      this.#emit();
      return true;
    }
    const ev = this.slot;
    if (!ev || !this.memorial?.options.some(o => o.id === optionId)) return false;
    const ctx = this.ctx();
    if (ev.phase === 'crisis') { ev.choose(ctx, optionId); this.#set(ev, 'echo'); }
    else { this.#set(ev, ev.closeReport(ctx, optionId) === 'again' ? 'omen' : 'done'); }
    this.slot = null;
    this.memorial = null;
    this.#openNext();
    this.#openDynamic();
    if (!this.blocked) this.speed = this.#resumeSpeed || 1; // 盖印后自动恢复流淌
    this.#emit();
    return true;
  }

  /** 第一拍的准备动作（城市小卷里点） */
  prepActions(cell?: string) {
    const ctx = this.ctx();
    return this.events.flatMap(ev => ev.prepActions(ctx)).filter(p => !cell || p.cell === cell);
  }
  prepare(eventId: string, actionId: string) {
    const ev = this.events.find(e => e.id === eventId);
    const ok = !!ev && ev.prepare(this.ctx(), actionId);
    if (ok) this.#emit();
    return ok;
  }

  // ---------------- 第三步：行军驻防 ----------------

  #armySeq = 1;

  moraleOf(cell: string) {
    const node = nodeById(cell);
    const record = node?.recordId;
    const base = record && ['yanan', 'ningyuan', 'suzhou', 'yuegang'].includes(record) ? this.engine.cities.find(c => c.cityId === record) : undefined;
    return Math.max(0, Math.min(100, (base ? this.engine.knownMorale(base) : node?.fallback?.morale ?? 50) + (this.world.moraleShift[cell] ?? 0)));
  }
  #banditCells() { return this.world.effects.filter(e => e.kind === 'bandit' && !this.world.lost.has(e.cell)).map(e => e.cell); }
  #avgMingMorale() {
    const cells = ZONE_NODES.filter(n => ownerOf(this.world, n.id) === 'ming');
    return cells.length ? Math.round(cells.reduce((sum, n) => sum + this.moraleOf(n.id), 0) / cells.length) : 0;
  }
  #checkOutcome() {
    if (this.outcome) return;
    const w = this.world, bandits = this.#banditCells(), morale = this.#avgMingMorale();
    if (this.cash() <= 0 && this.fiscal.neitangSilver <= 0) w.deficitDays++; else w.deficitDays = 0;
    let status: CampaignOutcome['status'] | undefined, title = '', reason = '';
    if (w.lost.has('jingshi')) { status = 'defeat'; title = '京师陷落'; reason = '国都失守，山河暂付风尘。'; }
    else if (w.deficitDays >= 15) { status = 'defeat'; title = '国库赤字崩盘'; reason = '太仓与内帑皆竭，军政无以为继。'; }
    else if (this.day > 20 && (bandits.length >= 3 || morale < 28)) { status = 'defeat'; title = '流寇席卷天下'; reason = '民心溃散，地方已难自守。'; }
    else if ((w.northLostDays = w.lost.has('xuanfu') ? (w.northLostDays ?? 0) + 1 : 0) >= NORTH_COLLAPSE_DAYS) { status = 'defeat'; title = '北线溃决'; reason = '宣府陷敌已逾一季，京畿北门洞开；纵有税入亦难挽边局。'; }
    else {
      const jinDone = this.events.find(e => e.id === 'jin_detour')?.phase === 'done';
      // 途中里程碑：只记风闻与日期，不结束游戏（游戏要走满史实的十七年）
      w.milestones ??= {};
      const milestone = (id: string, text: string) => { if (w.milestones![id] === undefined) { w.milestones![id] = this.day; this.rumors.push({ id: this.#rumorId++, text, day: this.day }); } };
      if (this.day >= 65 && !w.lost.has('jingshi') && !w.lost.has('xuanfu') && bandits.length === 0 && w.captured.has('lvshun') && jinDone) milestone('zhongxing', '中兴之兆：旅顺克复，流寇尽清，北境暂安。');
      if (this.day >= 90 && !w.lost.has('jingshi') && !w.lost.has('xuanfu') && morale >= 45 && w.deficitDays < 15) milestone('yuannian', '撑过元年大考：京师与宣府无恙，民心尚可重整。');
      if (this.day >= FINAL_DAY) { status = 'victory'; title = '甲申无变 · 山河犹在'; reason = `时至${FINAL_DATE_TEXT}，京师无恙，大明国祚得延。`; }
    }
    if (!status) return;
    const techTiers = Object.values(this.engine.getTechnology()).reduce((s, v) => s + v, 0);
    const industryLevels = Object.keys(INDUSTRY).reduce((s, id) => s + this.engine.getIndustryLevel(id), 0);
    this.outcome = { status, title, reason, day: this.day, stats: { silverNow: this.cash(), netSeasonTax: this.seasonTax(), totalTaxCollected: w.totalTaxCollected, battlesWon: w.battlesWon, battlesLost: w.battlesLost, capturedCount: w.captured.size, banditCount: bandits.length, avgMorale: morale, techTiers, industryLevels } };
    this.speed = 0;
  }
  #stepBanditSpillover(ctx: Ctx) {
    if (this.day % 6) return;
    for (const cell of this.#banditCells()) for (const nb of neighbors(cell)) {
      if (ownerOf(this.world, nb) !== 'ming' || this.#banditCells().includes(nb) || this.moraleOf(nb) >= 40 || total(this.world.garrison[nb]) >= 3000) continue;
      this.world.effects.push({ cell: nb, kind: 'bandit', strength: .85 });
      this.world.moraleShift[nb] = (this.world.moraleShift[nb] ?? 0) - 8;
      ctx.rumor(`塘报：${nodeById(cell)?.name ?? cell}流寇乘虚外溢${nodeById(nb)?.name ?? nb}，地方告急！`, nb);
    }
  }
  #stepDynamicJin(ctx: Ctx) {
    if (this.day <= 14 || this.day - this.#lastJinProbe < 14) return;
    const hasTarget = (cell: string) => this.world.armies.some(a => a.side === 'jin' && !a.arrived && a.path.at(-1) === cell);
    if (this.world.captured.has('lvshun') && total(this.world.garrison.lvshun) < 4000 && total(this.world.garrison.liaoyang) >= 4000 && !hasTarget('lvshun')) {
      const force = troops(3000, 2000); this.world.garrison.liaoyang = subTroops(this.world.garrison.liaoyang, force);
      this.world.armies.push({ id: `jin_probe_lvshun_${this.day}`, side: 'jin', troops: force, path: ['liaoyang', 'lvshun'], departDay: this.day, arrived: false });
      this.#lastJinProbe = this.day; ctx.rumor('塘报：后金见旅顺守备空虚，自辽阳发兵反扑！', 'lvshun'); return;
    }
    if (total(this.world.garrison.ningyuan) + total(this.world.garrison.shanhai) < 10000 && total(this.world.garrison.guangning) >= 4000 && !hasTarget('ningyuan') && !hasTarget('jinzhou')) {
      const force = troops(3000, 2000); this.world.garrison.guangning = subTroops(this.world.garrison.guangning, force);
      this.world.armies.push({ id: `jin_probe_frontier_${this.day}`, side: 'jin', troops: force, path: ['guangning', 'jinzhou', 'ningyuan'], departDay: this.day, arrived: false });
      this.#lastJinProbe = this.day; ctx.rumor('急报：关宁抽调过甚，后金自广宁发骑试探关外！', 'ningyuan');
    }
  }
  #stepCausalEvents(ctx: Ctx) {
    if (this.day === 48 && !this.world.flags.has('yanan_second_drought')) {
      this.world.flags.add('yanan_second_drought');
      if (this.engine.getTechnology().agri >= 1) { this.world.moraleShift.yanan = (this.world.moraleShift.yanan ?? 0) + 8; ctx.rumor('工部喜报：龙尾水车与耐旱良种奏效，延安秋旱无虞！', 'yanan'); }
      else if (this.moraleOf('yanan') < 65) this.#enqueueDynamic({ eventId: 'yanan_second_drought', kind: 'crisis', cell: 'yanan', eyebrow: '延绥急奏', title: '延安复旱急奏', paragraphs: ['未兴龙尾水车与耐旱良种，延庆秋旱复炽。'], options: [{ id: 'record', label: '记入灾情，速议水利' }] }, () => { ctx.rumor('延安复旱已入档，民间盼早兴农水。', 'yanan'); });
    }
    if (this.#industryBuiltDay !== undefined && this.day >= this.#industryBuiltDay + 10 && !this.world.flags.has('industry_gentry_echo')) {
      this.world.flags.add('industry_gentry_echo');
      this.#enqueueDynamic({ eventId: 'industry_gentry_echo', kind: 'crisis', cell: 'suzhou', eyebrow: '地方呈报', title: '扩产回响 · 地方豪强隐田争利', paragraphs: ['扩产见利，豪强隐田争利，请旨定夺。'], options: [{ id: 'audit', label: '清丈立规，稳民心保长税' }, { id: 'levy', label: '借势急征，立充边饷' }] }, id => { if (id === 'audit') this.world.moraleShift.suzhou = (this.world.moraleShift.suzhou ?? 0) + 6; else { this.world.sceneSpend -= 35000; this.world.moraleShift.suzhou = (this.world.moraleShift.suzhou ?? 0) - 8; this.world.silverBursts.push({ id: ++this.#burstId, cell: 'suzhou', count: 3, day: this.day }); } });
    }
  }
  #stepGuildEconomy(ctx: Ctx) {
    const shanxi = this.economy.guilds.shanxi;
    // 留出开局三拍的叙事窗口；晋铁急奏只在第 26 日后、商帮离心且未被临时截断时出现。
    if (this.day < 26 || shanxi.affinity >= 40 || shanxi.smugglingPausedUntil > this.day || this.world.flags.has('shanxi_iron_smuggling')) return;
    this.world.flags.add('shanxi_iron_smuggling');
    this.#enqueueDynamic({ eventId: 'shanxi_iron_smuggling', kind: 'crisis', cell: 'datong', eyebrow: '北线急奏', title: '晋铁私销，疑有资敌', paragraphs: ['山陕票号与铁商暗通关外，北线调兵费与军械价同日浮涨。'], options: [{ id: 'record', label: '记入密档，待查盐铁' }] }, () => ctx.rumor('晋铁走私线已记入密档；未绝其源，北线仍须戒备。', 'datong'));
  }
  threatCells(): ThreatCell[] {
    const out = new Map<string, ThreatCell>();
    for (const a of this.world.armies) if (a.side === 'jin' && !a.arrived) { const cell = a.path.at(-1)!; out.set(cell, { cell, from: a.path[0], level: 'high', label: '后金来袭' }); }
    for (const cell of this.#banditCells()) for (const nb of neighbors(cell)) if (ownerOf(this.world, nb) === 'ming' && this.moraleOf(nb) < 45 && !out.has(nb)) out.set(nb, { cell: nb, from: cell, level: 'warn', label: '流寇外溢之虞' });
    if (this.world.captured.has('lvshun') && total(this.world.garrison.lvshun) < 4000 && !out.has('lvshun')) out.set('lvshun', { cell: 'lvshun', level: 'warn', label: '旅顺守备空虚' });
    if (total(this.world.garrison.ningyuan) + total(this.world.garrison.shanhai) < 10000 && !out.has('ningyuan')) out.set('ningyuan', { cell: 'ningyuan', level: 'warn', label: '关宁防线空虚' });
    return [...out.values()];
  }

  /** 明军到达：并入驻军 / 攻城 / 剿匪；交锋演出结束时结算 */
  #stepArmies(ctx: Ctx) {
    const w = this.world, day = this.day;
    const tier = this.engine.getTechnology().artillery;
    for (const a of [...w.armies]) {
      if (a.arrived || day < arrivalDay(a.path, a.departDay, a.perEdge)) continue;
      a.arrived = true;
      const dest = a.path[a.path.length - 1];
      const name = nodeById(dest)?.name ?? dest;
      if (a.side === 'jin') {
        const def = w.garrison[dest] ?? troops();
        const r = resolveBattle(a.troops, def, power(a.troops), power(def, { defending: true, fort: nodeById(dest)?.kind === 'fort', artilleryTier: tier }));
        w.sieges.push({ armyId: a.id, cell: dest, kind: 'siege', side: 'jin', endDay: day + 2, win: r.attackerWins, after: r.attacker, defenderAfter: r.defender });
        w.clashes.push({ cell: dest, startDay: day, endDay: day + 2, ming: [total(def), total(r.defender)], enemy: [total(a.troops), total(r.attacker)] });
        ctx.rumor(`后金兵临${name}，守军告急！`, dest);
        continue;
      }
      const bandit = w.effects.some(e => e.cell === dest && e.kind === 'bandit') && !w.lost.has(dest);
      if (bandit) {
        const r = resolveBattle(a.troops, BANDIT_STRENGTH, power(a.troops, { artilleryTier: tier }), power(BANDIT_STRENGTH, { defending: true }));
        w.sieges.push({ armyId: a.id, cell: dest, kind: 'bandit', endDay: day + 2, win: r.attackerWins, after: r.attacker, defenderAfter: r.defender });
        w.clashes.push({ cell: dest, startDay: day, endDay: day + 2, ming: [total(a.troops), total(r.attacker)], enemy: [total(BANDIT_STRENGTH), total(r.defender)] });
        ctx.rumor(`官军抵${name}，进剿流寇。`, dest);
      } else if (ownerOf(w, dest) === 'jin') {
        const def = w.garrison[dest] ?? troops();
        const r = resolveBattle(a.troops, def, power(a.troops, { artilleryTier: tier }), power(def, { defending: true, fort: true }));
        w.sieges.push({ armyId: a.id, cell: dest, kind: 'siege', side: 'ming', endDay: day + 3, win: r.attackerWins, after: r.attacker, defenderAfter: r.defender });
        w.clashes.push({ cell: dest, startDay: day, endDay: day + 3, ming: [total(a.troops), total(r.attacker)], enemy: [total(def), total(r.defender)] });
        ctx.rumor(`我军兵临${name}城下。`, dest);
      } else {
        w.garrison[dest] = addTroops(w.garrison[dest] ?? troops(), a.troops);
        if (a.kind === 'reinforcement') {
          const before = Math.max(0, total(w.garrison[dest]) - total(a.troops));
          const oldTraining = w.reinforcementTraining?.[dest] ?? 50;
          const added = total(a.troops);
          (w.reinforcementTraining ??= {})[dest] = (oldTraining * before + 25 * added) / Math.max(1, before + added);
        }
        w.armies = w.armies.filter(x => x !== a);
        if (!a.id.startsWith('xuanfu_reinforce')) ctx.rumor(`兵部：援军 ${(total(a.troops) / 10000).toFixed(1)} 万已入${name}。`, dest);
      }
    }
    for (const s of [...w.sieges]) {
      if (day < s.endDay) continue;
      w.sieges = w.sieges.filter(x => x !== s);
      w.clashes = w.clashes.filter(c => !(c.cell === s.cell && c.endDay === s.endDay));
      w.armies = w.armies.filter(x => x.id !== s.armyId);
      const name = nodeById(s.cell)?.name ?? s.cell;
      if (s.kind === 'bandit') {
        w.garrison[s.cell] = addTroops(w.garrison[s.cell] ?? troops(), s.after);
        if (s.win) {
          w.battlesWon++;
          w.effects = w.effects.filter(e => !(e.cell === s.cell && e.kind === 'bandit'));
          w.moraleShift[s.cell] = (w.moraleShift[s.cell] ?? 0) + 8;
          ctx.rumor(`${name}流寇剿平，余众解散归农。`, s.cell);
        } else ctx.rumor(`${name}剿寇失利，官军退守城中。`, s.cell);
      } else if (s.win) {
        w.battlesWon++;
        if (s.side === 'jin') { w.lost.add(s.cell); w.captured.delete(s.cell); }
        else if (w.lost.has(s.cell)) w.lost.delete(s.cell); else w.captured.add(s.cell);
        w.effects = w.effects.filter(e => !(e.cell === s.cell && e.kind === 'bandit'));
        w.garrison[s.cell] = s.after;
        if (s.side !== 'jin' && s.cell === 'lvshun' && !w.flags.has('dongjiang_flank')) {
          w.flags.add('dongjiang_flank');
          const detour = w.armies.find(a => a.id === 'jin_detour' && !a.arrived);
          if (detour) detour.troops = scaleTroops(detour.troops, .75);
          ctx.rumor('捷报：登莱水师克复旅顺，东江遥相牵制，后金被迫分兵回防辽阳！', 'lvshun');
        }
        ctx.rumor(`捷报：克复${name}！`, s.cell);
      } else {
        w.battlesLost++;
        w.garrison[s.cell] = s.defenderAfter;
        ctx.rumor(`${name}久攻不下，我军折损而还。`, s.cell);
      }
    }
  }

  /** 某格当前可调动的驻军（本方城、已收复城、驻扎蒙古部落） */
  garrisonOf(cell: string) { return this.world.garrison[cell] ?? troops(); }
  canCommand(cell: string) {
    const o = ownerOf(this.world, cell);
    return (o === 'ming' || (o === 'mongol' && total(this.world.garrison[cell]) > 0)) && total(this.world.garrison[cell]) > 0;
  }

  /** 从 from 带 t 兵能到的格及所需天数 */
  reachable(from: string, t: Troops) {
    if (total(t) <= 0) return [];
    const out: Array<{ cell: string; days: number; kind: 'move' | 'siege' | 'bandit' }> = [];
    for (const n of ZONE_NODES_IDS()) {
      if (n === from) continue;
      const path = planPath(this.world, t, from, n);
      if (!path.length) continue;
      const days = perEdgeDays(t, path).reduce((s, d) => s + d, 0);
      const bandit = this.world.effects.some(e => e.cell === n && e.kind === 'bandit') && !this.world.lost.has(n);
      out.push({ cell: n, days: Math.round(days * 10) / 10, kind: bandit ? 'bandit' : ownerOf(this.world, n) === 'jin' ? 'siege' : 'move' });
    }
    return out;
  }

  /** 调兵：从驻军里拨出 t，沿驿道开往 to（时间照常流淌，不锁操作） */
  dispatch(from: string, to: string, t: Troops) {
    const g = this.world.garrison[from] ?? troops();
    const send = troops(Math.min(t.foot, g.foot), Math.min(t.horse, g.horse), Math.min(t.navy, g.navy));
    if (!this.canCommand(from) || total(send) <= 0) return { ok: false as const, error: 'NO_TROOPS' };
    const path = planPath(this.world, send, from, to);
    if (!path.length) return { ok: false as const, error: 'NO_ROUTE' };
    this.world.garrison[from] = subTroops(g, send);
    const perEdge = perEdgeDays(send, path);
    const orderDelay = computeCourtMetrics(this.court, this.day).orderDelayDays;
    if (orderDelay) perEdge[perEdge.length - 1] += orderDelay;
    // 续档会恢复在途军队，编号必须避开这些现存军令。
    let id = 'army_' + this.#armySeq++;
    while (this.world.armies.some(army => army.id === id)) id = 'army_' + this.#armySeq++;
    const army: Army = { id, side: 'ming', troops: send, path, perEdge, departDay: this.t, arrived: false };
    this.world.armies.push(army);
    const days = perEdge.reduce((s, d) => s + d, 0);
    this.rumors.push({ id: this.#rumorId++, text: `兵部：发${nodeById(from)?.name}${troopsText(send)}赴${nodeById(to)?.name}，约 ${Math.ceil(days)} 日可至。`, day: this.day, cell: from });
    this.#emit();
    return { ok: true as const, army, days };
  }

  /** 兵部候补丁自京师补入指定驻营。扣款、扣粮与候补池只在军令落笔时发生一次。 */
  reinforceGarrison(to: string, _visibleGarrison: number, visibleTraining: number) {
    const w = this.world;
    const pool = w.reinforcementPool ?? 10000;
    const costWan = .5;
    const capitalGranary = this.economy.city('shuntian');
    if (w.armies.some(a => a.kind === 'reinforcement' && !a.arrived && a.path.at(-1) === to)) return { ok: false as const, error: 'EN_ROUTE' as const };
    if (pool < 500) return { ok: false as const, error: 'NO_RECRUITS' as const };
    if (this.fiscal.taicangSilver < costWan) return { ok: false as const, error: 'NO_SILVER' as const };
    if (!capitalGranary || capitalGranary.foodStore < REINFORCEMENT_FOOD_COST) return { ok: false as const, error: 'NO_GRAIN' as const };
    const path = planPath(this.world, troops(500), 'jingshi', to);
    if (!path.length) return { ok: false as const, error: 'NO_ROUTE' as const };
    // Preserve the campaign garrison as the source of truth. The training register
    // records drill only; it must never overwrite a pre-existing garrison.
    if (!(w.reinforcementTraining ?? {})[to]) {
      (w.reinforcementTraining ??= {})[to] = visibleTraining;
    }
    w.reinforcementPool = pool - 500;
    this.fiscal.taicangSilver -= costWan;
    capitalGranary.foodStore -= REINFORCEMENT_FOOD_COST;
    let serial = w.nextArmyOrder ?? 1;
    let id = `army_${serial++}`;
    while (w.armies.some(a => a.id === id)) id = `army_${serial++}`;
    w.nextArmyOrder = serial;
    const perEdge = perEdgeDays(troops(500), path);
    const army: Army = { id, side: 'ming', kind: 'reinforcement', troops: troops(500), path, perEdge, departDay: this.t, arrived: false };
    w.armies.push(army);
    const days = Math.ceil(perEdge.reduce((sum, value) => sum + value, 0));
    this.rumors.push({ id: this.#rumorId++, text: `兵部：军令 ${id}，候补新丁五百自京师赴${nodeById(to)?.name ?? to}，约 ${days} 日。`, day: this.day, cell: 'jingshi' });
    this.#emit();
    return { ok: true as const, army, days, costWan, foodCost: REINFORCEMENT_FOOD_COST };
  }

  /** 调丁核饷：按每名一千两安家银充入候补新丁池。 */
  recruitReinforcements(count: number) {
    const recruits = Math.floor(count);
    if (![3000, 5000, 10000].includes(recruits)) return { ok: false as const, error: 'INVALID_SIZE' as const };
    const costWan = recruits / 1000;
    if (this.fiscal.taicangSilver < costWan) return { ok: false as const, error: 'NO_SILVER' as const };
    this.world.reinforcementPool = (this.world.reinforcementPool ?? 0) + recruits;
    this.fiscal.taicangSilver -= costWan;
    this.rumors.push({ id: this.#rumorId++, text: `兵部：核发安家银 ${costWan.toFixed(1)} 万两，新增候补新丁 ${recruits.toLocaleString()} 名。`, day: this.day, cell: 'jingshi' });
    this.#emit();
    return { ok: true as const, recruits, costWan };
  }

  reinforcementStatus(cell: string) {
    const army = this.world.armies.find(a => a.kind === 'reinforcement' && !a.arrived && a.path.at(-1) === cell);
    const remainingDays = army ? Math.max(0, Math.ceil(arrivalDay(army.path, army.departDay, army.perEdge) - this.t)) : 0;
    return { army, remainingDays, garrison: total(this.garrisonOf(cell)), training: this.world.reinforcementTraining?.[cell] };
  }

  // ---------------- 第三步：天工格物与扩产（内核结算） ----------------

  industrySynergyTax() {
    const tech = this.engine.getTechnology();
    return Object.entries(INDUSTRY).reduce((sum, [recordId, info]) => sum + (this.engine.getIndustryLevel(recordId) > 0 ? tech[info.track] * 7000 : 0), 0);
  }
  seasonTax() { return this.engine.getTopLeftSummary().netSeasonTax + this.industrySynergyTax(); }
  courtMetrics() { return computeCourtMetrics(this.court, this.day); }
  #courtCash(delta: number) { if (delta < 0 && this.cash() < -delta) return false; this.world.sceneSpend -= delta; return true; }
  weiDisposition(stance: Exclude<WeiStance, 'undecided'>) { const r = applyWeiStance(this.court, stance); if (!r) return { ok: false as const, error: 'UNAVAILABLE' }; this.#courtCash(r.silver); if (r.silver > 0) this.world.silverBursts.push({ id: ++this.#burstId, cell: 'jingshi', count: 6, day: this.day }); this.#emit(); return { ok: true as const }; }
  promoteFaction(id: FactionId) { if (this.cash() < 10000) return { ok: false as const, error: 'NO_SILVER' }; const r = promoteFaction(this.court, id, this.day); if (!r) return { ok: false as const, error: 'COOLDOWN' }; this.#courtCash(r.silver); this.#emit(); return { ok: true as const }; }
  curbFaction(id: FactionId) { if (this.cash() < 10000) return { ok: false as const, error: 'NO_SILVER' }; const r = curbFaction(this.court, id, this.day); if (!r) return { ok: false as const, error: 'COOLDOWN' }; this.#courtCash(r.silver); this.#emit(); return { ok: true as const }; }
  spyEnemy(cell: string) { if (this.cash() < 12000) return { ok: false as const, error: 'NO_SILVER' }; const r = spyEnemy(this.court, cell, this.day); if (!r) return { ok: false as const, error: 'UNAVAILABLE' }; this.#courtCash(r.silver); this.#emit(); return { ok: true as const }; }
  auditGraft(cell: string) { if (this.cash() < 10000) return { ok: false as const, error: 'NO_SILVER' }; const r = auditGraft(this.court, this.day); if (!r) return { ok: false as const, error: 'COOLDOWN' }; this.#courtCash(-10000); this.#courtCash(r.silver); this.world.moraleShift[cell] = (this.world.moraleShift[cell] ?? 0) + r.morale; this.world.silverBursts.push({ id: ++this.#burstId, cell, count: 4, day: this.day }); this.#emit(); return { ok: true as const }; }
  checkFaction(id: FactionId) { if (this.cash() < 15000) return { ok: false as const, error: 'NO_SILVER' }; const r = checkFaction(this.court, id, this.day); if (!r) return { ok: false as const, error: 'COOLDOWN' }; this.#courtCash(r.silver); this.#emit(); return { ok: true as const }; }
  urgentTax() { const r = urgentTax(this.court, this.day); if (!r) return { ok: false as const, error: 'UNAVAILABLE' }; this.#courtCash(-15000); this.#courtCash(r.silver); this.world.silverBursts.push({ id: ++this.#burstId, cell: 'jingshi', count: 5, day: this.day }); this.#emit(); return { ok: true as const }; }
  infiltrateSpy(target: SpyTarget) { if (this.cash() < 15000) return { ok: false as const, error: 'NO_SILVER' }; const r = infiltrate(this.court, target, this.day); if (!r) return { ok: false as const, error: 'UNAVAILABLE' }; this.#courtCash(r.silver); this.#emit(); return { ok: true as const }; }
  blackmailOfficer(target: SpyTarget) { const r = blackmail(this.court, target, this.day); if (!r) return { ok: false as const, error: 'UNAVAILABLE' }; this.#emit(); return { ok: true as const }; }
  imprisonOfficer(target: SpyTarget) { const r = imprison(this.court, target); if (!r) return { ok: false as const, error: 'UNAVAILABLE' }; this.#courtCash(r.silver); this.world.silverBursts.push({ id: ++this.#burstId, cell: 'jingshi', count: 5, day: this.day }); this.#emit(); return { ok: true as const }; }

  /** 可动用现银（两）= 财政模型太仓 */
  cash() { this.#syncLedger(); return Math.round(this.fiscal.taicangSilver * 10000); }

  releaseNeitang(amount = 50000) {
    // 内帑拨入太仓：走财政模型（每动一次内帑，索饷压力上升）
    const paid = drawNeitang(this.fiscal, amount / 10000);
    if (paid <= 0) return { ok: false as const, error: 'NEITANG_EMPTY' };
    postTaicang(this.fiscal, paid);
    const r = { ok: true as const, amount: Math.round(paid * 10000) };
    this.rumors.push({ id: this.#rumorId++, text: '司礼监奉旨：开启内帑拨银五万两入太仓济急。', day: this.day, cell: 'jingshi' });
    this.world.silverBursts.push({ id: ++this.#burstId, cell: 'jingshi', count: 4, day: this.day });
    this.#emit();
    return r;
  }

  upgradeTech(track: TechTrack) {
    const cost = TECH_COST;
    if (this.cash() < cost) return { ok: false as const, error: 'NO_SILVER' };
    const r = this.engine.upgradeTechnology(track);
    if (!r.ok) return r;
    if (track === 'agri') {
      this.world.moraleShift.yanan = (this.world.moraleShift.yanan ?? 0) + 4;
      const d = this.world.effects.find(e => e.cell === 'yanan' && e.kind === 'drought');
      if (d) d.strength = Math.max(0.2, d.strength - 0.2);
    }
    this.rumors.push({ id: this.#rumorId++, text: `工部：${TECH_INFO[track].name}第 ${r.tier} 期试作告成。`, day: this.day });
    this.#emit();
    return r;
  }

  economyOf(cell: string) { return this.economy.view(cell, this.day, this.engine.getTechnology()); }
  appeaseGuild(cell: string) {
    if (this.cash() < 12000) return { ok: false as const, error: 'NO_SILVER' };
    if (!this.economy.appeaseGuild(cell, this.day)) return { ok: false as const, error: 'COOLDOWN' };
    this.#courtCash(-12000); this.world.moraleShift[cell] = (this.world.moraleShift[cell] ?? 0) + 2;
    this.rumors.push({ id: this.#rumorId++, text: `${nodeById(cell)?.name ?? cell}罢监发引，商帮稍解，愿输诚效用。`, day: this.day, cell }); this.#emit(); return { ok: true as const };
  }
  cadastreAudit(cell: string) {
    if (this.cash() < 10000) return { ok: false as const, error: 'NO_SILVER' };
    if (!this.economy.cadastreAudit(cell, this.day)) return { ok: false as const, error: 'COOLDOWN' };
    this.#courtCash(-10000); this.world.silverBursts.push({ id: ++this.#burstId, cell, count: 4, day: this.day });
    this.rumors.push({ id: this.#rumorId++, text: `${nodeById(cell)?.name ?? cell}清丈查隐，漏税重归黄册。`, day: this.day, cell }); this.#emit(); return { ok: true as const };
  }
  crackdownSmuggler(cell: string) {
    if (!this.economy.crackdownSmuggler(cell, this.day)) return { ok: false as const, error: 'UNAVAILABLE' };
    this.#courtCash(45000); this.world.moraleShift[cell] = (this.world.moraleShift[cell] ?? 0) - 2; this.world.silverBursts.push({ id: ++this.#burstId, cell, count: 5, day: this.day });
    this.rumors.push({ id: this.#rumorId++, text: `${nodeById(cell)?.name ?? cell}抄没通敌奸商，暂断走私二十日。`, day: this.day, cell }); this.#emit(); return { ok: true as const };
  }
  guildDraftLoan() {
    if (!this.economy.guildDraftLoan(this.day)) return { ok: false as const, error: 'UNAVAILABLE' };
    this.#courtCash(60000); this.world.silverBursts.push({ id: ++this.#burstId, cell: 'suzhou', count: 6, day: this.day });
    this.rumors.push({ id: this.#rumorId++, text: '江南票号低息周转六万两，急饷已解太仓。', day: this.day, cell: 'suzhou' }); this.#emit(); return { ok: true as const };
  }

  nodeByRecord(recordId: string) { return ZONE_NODES.find(n => n.recordId === recordId); }

  industryOf(cell: string) {
    const rec = nodeById(cell)?.recordId;
    if (!rec || !INDUSTRY[rec]) return undefined;
    const info = INDUSTRY[rec];
    const techTier = this.engine.getTechnology()[info.track];
    return { recordId: rec, ...info, level: this.engine.getIndustryLevel(rec), techTier, maxLevel: techTier >= 1 ? 2 : 1 };
  }

  upgradeIndustry(cell: string) {
    const info = this.industryOf(cell);
    if (!info) return { ok: false as const, error: 'NO_INDUSTRY' };
    if (info.level >= info.maxLevel) return { ok: false as const, error: 'TECH_LOCKED', maxLevel: info.maxLevel };
    if (this.cash() < INDUSTRY_COST) return { ok: false as const, error: 'NO_SILVER' };
    const r = this.engine.upgradeIndustry(info.recordId);
    if (r.ok && ['suzhou', 'hangzhou', 'datong'].includes(cell) && this.#industryBuiltDay === undefined) this.#industryBuiltDay = this.day;
    if (r.ok) this.rumors.push({ id: this.#rumorId++, text: `${nodeById(cell)?.name}${info.label}扩产，季税增 ${(r.seasonTaxGain / 10000).toFixed(1)} 万两。`, day: this.day, cell });
    this.#emit();
    return r;
  }

  pending() { return this.queue.map(ev => ({ id: ev.id, cell: ev.region, kind: ev.phase === 'crisisPending' ? 'crisis' as const : 'report' as const, title: ev.title })); }
  phasesOf(id: string) { return this.log.filter(r => r[0] === id).map(r => r[1]); }
  #set(ev: StormEvent, p: Phase) { ev.phase = p; this.log.push([ev.id, p, this.day]); }
}
