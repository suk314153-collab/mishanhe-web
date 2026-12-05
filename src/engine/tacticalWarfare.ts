import type { Arsenal, UnitTierId } from './militaryTraining';
import { UNIT_TIERS } from './militaryTraining';

export const UNIT_TIER_NAMES: Record<UnitTierId, string> = {
  weisuo: '卫所屯兵',
  pikemen: '长枪步营',
  musketeers: '神机火铳营',
  artillery: '红夷炮车营',
  elite_cavalry: '关宁铁骑',
};


export type EnemyArchetypeId =
  | 'eight_banners_heavy'
  | 'ujenchoha_artillery'
  | 'mongol_raiders'
  | 'roving_rebels';

export type EnemyTacticId =
  | 'heavy_wedge_charge'
  | 'shield_cart_siege'
  | 'flank_horse_archery'
  | 'feigned_retreat_ambush';

export type MingGeneralTacticId =
  | 'sun_wagon_fire'
  | 'yuan_hongyi_thunder'
  | 'lu_tianxiong_charge'
  | 'qin_white_polearm'
  | 'zheng_fleet_interdict';

export type SupplyStatus = 'supplied' | 'flanked' | 'encircled';

export interface EnemyArchetypeDef {
  id: EnemyArchetypeId;
  name: string;
  subtitle: string;
  defaultTactic: EnemyTacticId;
  weaknessHint: string;
}

export const ENEMY_ARCHETYPES: Record<EnemyArchetypeId, EnemyArchetypeDef> = {
  eight_banners_heavy: {
    id: 'eight_banners_heavy',
    name: '八旗重骑 · 铁浮图冲阵',
    subtitle: '披三层重甲突击，平地冲垮旧式卫所步卒',
    defaultTactic: 'heavy_wedge_charge',
    weaknessHint: '惧怕【神机火铳车营】拒马三段击与【关宁铁骑】三眼铳反冲锋；山地惧【白杆兵】钩镰斩马腿',
  },
  ujenchoha_artillery: {
    id: 'ujenchoha_artillery',
    name: '后金炮步 · 楯车攻坚营',
    subtitle: '推楯车填壕并以俘获火炮轰击城垣',
    defaultTactic: 'shield_cart_siege',
    weaknessHint: '惧怕【红夷炮车营】居高反制轰击与【关宁铁骑】迂回切入炮位',
  },
  mongol_raiders: {
    id: 'mongol_raiders',
    name: '漠南轻骑 · 控弦游射部',
    subtitle: '来去如风两翼包抄，劫掠粮道后方',
    defaultTactic: 'flank_horse_archery',
    weaknessHint: '惧怕【神机火铳营】排枪远射压制与【红夷炮车营】霰弹封锁',
  },
  roving_rebels: {
    id: 'roving_rebels',
    name: '流寇老营 · 裹挟饥民军',
    subtitle: '人数众多而缺甲少铳，惯用诈败设伏',
    defaultTactic: 'feigned_retreat_ambush',
    weaknessHint: '惧怕【关宁铁骑】犁庭冲阵与【长枪步营 / 神机火铳营】严整列阵',
  },
};

export const ENEMY_TACTIC_LABELS: Record<EnemyTacticId, string> = {
  heavy_wedge_charge: '铁骑锥形破阵冲锋',
  shield_cart_siege: '楯车重炮掘壕攻坚',
  flank_horse_archery: '两翼游骑迂回射住阵脚',
  feigned_retreat_ambush: '饥卒诱敌·老营四面伏击',
};

/**
 * Explicit Rock-Paper-Scissors Unit Counter Matrix:
 * Ming 5-tier unit formations vs. 4 Late-Ming hostile archetypes.
 */
export const UNIT_COUNTER_MATRIX: Record<UnitTierId, Record<EnemyArchetypeId, { mult: number; reason: string }>> = {
  weisuo: {
    eight_banners_heavy: { mult: 0.65, reason: '旧卫所缺甲少铳，遭八旗铁浮图正面踏破（×0.65）' },
    ujenchoha_artillery: { mult: 0.75, reason: '卫所木盾难抵楯车火炮轰击（×0.75）' },
    mongol_raiders: { mult: 0.80, reason: '步履迟缓，易遭轻骑游射风筝（×0.80）' },
    roving_rebels: { mult: 0.95, reason: '与流寇饥卒器械相仿、战力持平（×0.95）' },
  },
  pikemen: {
    eight_banners_heavy: { mult: 0.92, reason: '长枪方阵可勉力拒骑，然难破三层重甲（×0.92）' },
    ujenchoha_artillery: { mult: 0.88, reason: '密集枪阵易受敌炮杀伤（×0.88）' },
    mongol_raiders: { mult: 0.95, reason: '结圆阵自保，难追塞外轻骑（×0.95）' },
    roving_rebels: { mult: 1.25, reason: '严整长枪绵甲列阵，正面克制无甲流寇（×1.25 克制！）' },
  },
  musketeers: {
    eight_banners_heavy: { mult: 1.32, reason: '偏厢鹿角拒马阻骑 + 斑鸠鸟铳破甲齐射，大克八旗重骑（×1.32 大克！）' },
    ujenchoha_artillery: { mult: 1.05, reason: '散线火铳与敌楯车隔壕对射（×1.05）' },
    mongol_raiders: { mult: 1.35, reason: '神机排枪射程远超骑弓，大克漠南游骑（×1.35 大克！）' },
    roving_rebels: { mult: 1.28, reason: '齐射轰鸣震慑流寇老营溃散（×1.28 克制！）' },
  },
  artillery: {
    eight_banners_heavy: { mult: 1.22, reason: '子母炮霰弹与红夷铁弹犁开冲锋骑墙（×1.22 克制！）' },
    ujenchoha_artillery: { mult: 1.38, reason: '泰西铁芯铜炮射程精准度碾压敌军土炮楯车（×1.38 大克！）' },
    mongol_raiders: { mult: 1.20, reason: '开花弹轰散游骑集结地（×1.20 克制！）' },
    roving_rebels: { mult: 1.30, reason: '重炮虎蹲炮一响，裹挟饥卒望风披靡（×1.30 克制！）' },
  },
  elite_cavalry: {
    eight_banners_heavy: { mult: 1.28, reason: '关宁铁骑披重甲持三眼铳抵近轰击再拔刀对冲，硬撼八旗（×1.28 大克！）' },
    ujenchoha_artillery: { mult: 1.32, reason: '铁骑高速迂回侧后，一举砍翻敌军炮手楯车（×1.32 大克！）' },
    mongol_raiders: { mult: 1.25, reason: '精甲良马追亡逐北，压制草原轻骑（×1.25 克制！）' },
    roving_rebels: { mult: 1.45, reason: '铁骑平原犁庭扫穴，流寇步卒毫无招架之力（×1.45 碾压！）' },
  },
};

export interface MingGeneralTacticDef {
  id: MingGeneralTacticId;
  commander: string;
  title: string;
  portrait: string;
  countersEnemyTactics: EnemyTacticId[];
  orgShockBonus: number;
  casualtyReduction: number;
  cutsSupplyOnUse?: boolean;
  desc: string;
}

export const FAMOUS_GENERALS_TACTICS: ReadonlyArray<MingGeneralTacticDef> = [
  {
    id: 'sun_wagon_fire',
    commander: '孙承宗 · 孙传庭',
    title: '偏厢车营 · 鹿角火海阵',
    portrait: '/assets/cutouts/minister_cabinet_stand.png',
    countersEnemyTactics: ['heavy_wedge_charge', 'flank_horse_archery'],
    orgShockBonus: 16,
    casualtyReduction: 0.35,
    desc: '以偏厢战车连环锁阵，外布铁蒺藜拒马，鸟铳佛郎机轮番叠射——专破八旗重骑锥形冲阵与两翼游骑！',
  },
  {
    id: 'yuan_hongyi_thunder',
    commander: '袁崇焕 · 徐光启',
    title: '凭城万钧 · 西洋红夷雷击',
    portrait: '/assets/cutouts/minister_war_bow.png',
    countersEnemyTactics: ['shield_cart_siege', 'heavy_wedge_charge'],
    orgShockBonus: 22,
    casualtyReduction: 0.25,
    desc: '以泰西铁芯铜炮测算几何弹道，集中轰碎敌军楯车与帅旗大纛——专破楯车攻坚与密集骑阵！',
  },
  {
    id: 'lu_tianxiong_charge',
    commander: '卢象升 · 满桂',
    title: '天雄死战 · 麻衣陷阵锋',
    portrait: '/assets/cutouts/minister_war_stand.png',
    countersEnemyTactics: ['feigned_retreat_ambush', 'heavy_wedge_charge'],
    orgShockBonus: 19,
    casualtyReduction: 0.20,
    desc: '主帅身先士卒跃马陷阵，三军死战不退、看穿诱敌伏击直捣中军——专破诈败伏击与正面硬撼！',
  },
  {
    id: 'qin_white_polearm',
    commander: '秦良玉 · 曹文诏',
    title: '白杆钩镰 · 险隘锁铁骑',
    portrait: '/assets/cutouts/minister_war_bow.png',
    countersEnemyTactics: ['flank_horse_archery', 'feigned_retreat_ambush'],
    orgShockBonus: 18,
    casualtyReduction: 0.30,
    desc: '四川白杆长枪上置利钩、下配铁环，据山隘沟壑钩砍马腿——专破骑射迂回与山地伏兵！',
  },
  {
    id: 'zheng_fleet_interdict',
    commander: '郑芝龙 · 沈有容',
    title: '福船火攻 · 截海断粮策',
    portrait: '/assets/cutouts/minister_spy_stand.png',
    countersEnemyTactics: ['shield_cart_siege', 'flank_horse_archery'],
    orgShockBonus: 15,
    casualtyReduction: 0.22,
    cutsSupplyOnUse: true,
    desc: '遣水师大福船与夜不收绕袭敌后草场船坞，施放首合即令敌军粮道降一级（侧翼受胁 ➔ 四面断粮合围）！',
  },
];

export interface BattleTheaterState {
  id: string;
  name: string;
  targetCityId: string;
  originCityId: string;
  terrain: '雄关坚城' | '辽西平原' | '跨海岛屿' | '山陕险隘';
  mingTroops: number;
  mingOrg: number;
  mingTier: UnitTierId;
  enemyArchetype: EnemyArchetypeId;
  enemyTactic: EnemyTacticId;
  enemyTroops: number;
  enemyOrg: number;
  enemySupply: SupplyStatus;
  selectedTactic: MingGeneralTacticId;
  round: number;
  resolvedOutcome?: 'ming_encircled_wipeout' | 'ming_victory_retreat' | 'ming_setback';
  battleLogs: string[];
}

export function createInitialTheaters(): BattleTheaterState[] {
  return [
    {
      id: 'theater_ningjin',
      name: '宁锦防线 · 车营迎战八旗重骑',
      targetCityId: 'ningyuan',
      originCityId: 'shanhai',
      terrain: '雄关坚城',
      mingTroops: 20000,
      mingOrg: 86,
      mingTier: 'musketeers',
      enemyArchetype: 'eight_banners_heavy',
      enemyTactic: 'heavy_wedge_charge',
      enemyTroops: 18000,
      enemyOrg: 78,
      enemySupply: 'flanked',
      selectedTactic: 'sun_wagon_fire',
      round: 0,
      battleLogs: ['探马急报：皇太极亲统两黄旗铁浮图重骑一万八千叩关，前锋锥形冲阵已抵宁远城外十里！'],
    },
    {
      id: 'theater_lvshun',
      name: '旅顺跨海 · 福船断粮合围战',
      targetCityId: 'lvshun',
      originCityId: 'dengzhou',
      terrain: '跨海岛屿',
      mingTroops: 12000,
      mingOrg: 84,
      mingTier: 'artillery',
      enemyArchetype: 'ujenchoha_artillery',
      enemyTactic: 'shield_cart_siege',
      enemyTroops: 9000,
      enemyOrg: 68,
      enemySupply: 'flanked',
      selectedTactic: 'zheng_fleet_interdict',
      round: 0,
      battleLogs: ['登莱水师战报：旅顺口系辽南咽喉，若截断金州海陆粮道即可将守敌九千瓮中捉鳖全歼！'],
    },
    {
      id: 'theater_guangning',
      name: '广宁攻坚 · 关宁铁骑复土战',
      targetCityId: 'guangning',
      originCityId: 'jinzhou',
      terrain: '辽西平原',
      mingTroops: 22000,
      mingOrg: 88,
      mingTier: 'elite_cavalry',
      enemyArchetype: 'eight_banners_heavy',
      enemyTactic: 'flank_horse_archery',
      enemyTroops: 15000,
      enemyOrg: 74,
      enemySupply: 'supplied',
      selectedTactic: 'yuan_hongyi_thunder',
      round: 0,
      battleLogs: ['蓟辽军机：广宁城外平原开阔，正宜以红夷重炮轰开缺口、关宁铁骑两翼包抄断其归路！'],
    },
    {
      id: 'theater_xuanda',
      name: '宣大长城 · 山隘截击漠南骑部',
      targetCityId: 'xuanfu',
      originCityId: 'datong',
      terrain: '山陕险隘',
      mingTroops: 15000,
      mingOrg: 82,
      mingTier: 'musketeers',
      enemyArchetype: 'mongol_raiders',
      enemyTactic: 'flank_horse_archery',
      enemyTroops: 14000,
      enemyOrg: 70,
      enemySupply: 'supplied',
      selectedTactic: 'qin_white_polearm',
      round: 0,
      battleLogs: ['张家口烽燧：塞外游骑一万四千借山谷窥伺宣府粮道，宜以火铳排枪与白杆钩镰锁死山口！'],
    },
    {
      id: 'theater_shaanxi',
      name: '陕北清剿 · 铁骑犁庭抚剿战',
      targetCityId: 'yanan',
      originCityId: 'xian',
      terrain: '山陕险隘',
      mingTroops: 14000,
      mingOrg: 85,
      mingTier: 'pikemen',
      enemyArchetype: 'roving_rebels',
      enemyTactic: 'feigned_retreat_ambush',
      enemyTroops: 16000,
      enemyOrg: 62,
      enemySupply: 'flanked',
      selectedTactic: 'lu_tianxiong_charge',
      round: 0,
      battleLogs: ['三秦羽书：北山流寇老营设伏诱敌，须以名帅死战破伏，再断其山沟粮道一举收降！'],
    },
  ];
}

export function getUnitCounterInfo(tier: UnitTierId, enemy: EnemyArchetypeId) {
  return UNIT_COUNTER_MATRIX[tier][enemy];
}

export function getTacticCounterMatch(tacticId: MingGeneralTacticId, enemyTactic: EnemyTacticId): boolean {
  const def = FAMOUS_GENERALS_TACTICS.find(t => t.id === tacticId);
  return Boolean(def?.countersEnemyTactics.includes(enemyTactic));
}

export function supplyCombatModifier(status: SupplyStatus): { mult: number; orgDrain: number; label: string } {
  if (status === 'encircled') {
    return { mult: 0.55, orgDrain: 14, label: '四面合围·断粮绝境（敌战力 ×0.55，溃败即全歼缴械！）' };
  }
  if (status === 'flanked') {
    return { mult: 0.80, orgDrain: 6, label: '侧翼截粮·补给受阻（敌战力 ×0.80，再截一次即彻底合围）' };
  }
  return { mult: 1.0, orgDrain: 0, label: '敌粮道畅通（溃败可退往邻城保留残部）' };
}

/** Executes a supply-cutting flanking maneuver (costs 1.2 万两 field rations). */
export function executeCutSupplyManeuver(theater: BattleTheaterState): BattleTheaterState {
  const nextSupply: SupplyStatus =
    theater.enemySupply === 'supplied' ? 'flanked' : 'encircled';
  const msg =
    nextSupply === 'encircled'
      ? '【断粮合围告成】奇兵与水师彻底切断敌军最后粮道，敌营陷入四面楚歌（战力腰斩至 55%，击溃将触发成建制全歼）！'
      : '【侧翼袭粮得手】精骑夜袭焚毁敌军前出粮车，敌军补给动摇（再施截粮或用福船战法即可完成四面合围）！';
  return {
    ...theater,
    enemySupply: nextSupply,
    enemyOrg: Math.max(8, theater.enemyOrg - 10),
    battleLogs: [msg, ...theater.battleLogs].slice(0, 6),
  };
}

export interface RoundResolutionResult {
  nextTheater: BattleTheaterState;
  loot?: Partial<Arsenal>;
  capturedCityId?: string;
}

/** Advances one tactical battle phase (firepower -> wagon/pike clash -> cavalry pursuit / encirclement wipeout). */
export function stepTacticalBattleRound(theater: BattleTheaterState): RoundResolutionResult {
  if (theater.resolvedOutcome) return { nextTheater: theater };

  const round = theater.round + 1;
  const tactic =
    FAMOUS_GENERALS_TACTICS.find(t => t.id === theater.selectedTactic) ?? FAMOUS_GENERALS_TACTICS[0];

  let enemySupply = theater.enemySupply;
  const logs = [...theater.battleLogs];

  if (tactic.cutsSupplyOnUse && enemySupply !== 'encircled') {
    enemySupply = enemySupply === 'supplied' ? 'flanked' : 'encircled';
    logs.unshift(`【${tactic.title}】大福船火攻截断敌后水陆粮栈，敌军补给瞬间恶化为「${enemySupply === 'encircled' ? '四面断粮合围' : '侧翼受阻'}」！`);
  }

  const unitCounter = getUnitCounterInfo(theater.mingTier, theater.enemyArchetype);
  const tacticCounters = getTacticCounterMatch(theater.selectedTactic, theater.enemyTactic);
  const supplyMod = supplyCombatModifier(enemySupply);
  const tierMult = UNIT_TIERS[theater.mingTier].combatMultiplier;

  // Compute damage & organization shock
  const mingPowerFactor = tierMult * unitCounter.mult * (tacticCounters ? 1.28 : 1.0);
  const enemyPowerFactor = supplyMod.mult * (tacticCounters ? 0.78 : 1.0);

  const enemyOrgLoss = Math.round(
    18 * mingPowerFactor + (tacticCounters ? tactic.orgShockBonus : 6) + supplyMod.orgDrain,
  );
  const mingOrgLoss = Math.max(
    4,
    Math.round(14 * enemyPowerFactor * (1 - tactic.casualtyReduction)),
  );

  const enemyCasualties = Math.min(
    theater.enemyTroops,
    Math.round(theater.enemyTroops * 0.16 * mingPowerFactor + 650),
  );
  const mingCasualties = Math.min(
    theater.mingTroops - 1000,
    Math.max(180, Math.round(theater.mingTroops * 0.08 * enemyPowerFactor * (1 - tactic.casualtyReduction))),
  );

  let nextEnemyOrg = Math.max(0, theater.enemyOrg - enemyOrgLoss);
  let nextEnemyTroops = Math.max(0, theater.enemyTroops - enemyCasualties);
  const nextMingOrg = Math.max(0, theater.mingOrg - mingOrgLoss);
  const nextMingTroops = Math.max(1000, theater.mingTroops - mingCasualties);

  const phaseTitle =
    round === 1 ? '第一合·神机重炮远轰' : round === 2 ? '第二合·车营拒马抗冲' : `第${round}合·铁骑短兵决胜`;

  logs.unshift(
    `【${phaseTitle}】${UNIT_TIER_NAMES[theater.mingTier]}${tacticCounters ? `配合「${tactic.title}」破阵大克` : ''}，毙伤敌军 ${enemyCasualties.toLocaleString()} 人（敌组织 -${enemyOrgLoss}），我军折损 ${mingCasualties.toLocaleString()} 人。`,
  );

  let resolvedOutcome: BattleTheaterState['resolvedOutcome'];
  let loot: Partial<Arsenal> | undefined;
  let capturedCityId: string | undefined;

  if (nextEnemyOrg <= 0 || nextEnemyTroops <= 800) {
    if (enemySupply === 'encircled') {
      resolvedOutcome = 'ming_encircled_wipeout';
      loot = {
        heavyCavalryHorses: 1800,
        musketsPowder: 4500,
        heavyCannonsCarts: 480,
        polearmsArmor: 6000,
      };
      nextEnemyTroops = 0;
      nextEnemyOrg = 0;
      capturedCityId = theater.targetCityId;
      logs.unshift(
        `【露布大捷 · 断粮合围全歼】敌军粮绝溃散无路可逃，成建制全歼！缴获战马 1,800 匹、鸟铳火药 4,500、红夷炮车 480 充入工部武库！`,
      );
    } else {
      resolvedOutcome = 'ming_victory_retreat';
      loot = {
        heavyCavalryHorses: 600,
        musketsPowder: 1500,
        polearmsArmor: 2000,
      };
      nextEnemyTroops = Math.round(nextEnemyTroops * 0.65);
      capturedCityId = theater.targetCityId;
      logs.unshift(
        `【阵前击溃】敌军组织崩溃弃阵败退（因未彻底合围，残部循粮道遁走），我军乘胜收复阵地并缴获部分甲仗战马！`,
      );
    }
  } else if (nextMingOrg <= 0) {
    resolvedOutcome = 'ming_setback';
    logs.unshift('【鸣金收兵】我军前锋组织度见底，暂且结车营徐退重整旗鼓。');
  }

  return {
    nextTheater: {
      ...theater,
      round,
      enemySupply,
      mingTroops: nextMingTroops,
      mingOrg: nextMingOrg,
      enemyTroops: nextEnemyTroops,
      enemyOrg: nextEnemyOrg,
      resolvedOutcome,
      battleLogs: logs.slice(0, 6),
    },
    loot,
    capturedCityId,
  };
}
