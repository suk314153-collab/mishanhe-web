export type MingFocusId =
  | 'focus_imperial_will' | 'focus_strict_kaocheng' | 'focus_grand_council'
  | 'focus_scholar_cabinet' | 'focus_trade_notes' | 'focus_dual_treasury'
  | 'focus_taiyuan_furnace' | 'focus_foshan_wanggong'
  | 'focus_doctrine_firepower' | 'focus_doctrine_cavalry' | 'focus_doctrine_navy'
  | 'focus_liaoxi_plan' | 'focus_reclaim_liaoyang' | 'focus_nurgan_restored'
  | 'focus_ordos_tuntian' | 'focus_pacify_mongols'
  | 'focus_pacify_minhai' | 'focus_tributary_order';

export interface NationalFocus {
  id: MingFocusId;
  name: string;
  effect: string;
  prerequisites: MingFocusId[];
  mutuallyExclusive?: MingFocusId[];
}

const focus = (
  id: MingFocusId,
  name: string,
  effect: string,
  prerequisites: MingFocusId[] = [],
  mutuallyExclusive?: MingFocusId[],
): NationalFocus => ({ id, name, effect, prerequisites, mutuallyExclusive });

const centralA: MingFocusId[] = ['focus_imperial_will', 'focus_strict_kaocheng', 'focus_grand_council'];
const centralB: MingFocusId[] = ['focus_scholar_cabinet', 'focus_trade_notes', 'focus_dual_treasury'];
const doctrine: MingFocusId[] = ['focus_doctrine_firepower', 'focus_doctrine_cavalry', 'focus_doctrine_navy'];
const exclusiveWith = (line: MingFocusId[], id: MingFocusId) => line.filter(item => item !== id);

export const MING_FOCUSES: Record<MingFocusId, NationalFocus> = {
  focus_imperial_will: focus(
    'focus_imperial_will',
    '乾纲独断·重整厂卫',
    '朝廷稳固 +8，锦衣卫追缴赃银 +6 万两入太仓（与实学入阁线互斥）',
    [],
    centralB,
  ),
  focus_strict_kaocheng: focus(
    'focus_strict_kaocheng',
    '严考成法',
    '清查六部积欠，太仓岁入立增 +9 万两，地方贪墨漏卮下降',
    ['focus_imperial_will'],
    centralB,
  ),
  focus_grand_council: focus(
    'focus_grand_council',
    '特设内廷军机房',
    '军令直达九边无迟滞，太仓与内帑协同拨补 +12 万两，稳固 +10',
    ['focus_strict_kaocheng'],
    centralB,
  ),
  focus_scholar_cabinet: focus(
    'focus_scholar_cabinet',
    '君臣同心·实学入阁',
    '徐光启等实学入直，天下民心 +6，工部鸟铳火药储备 +12,000（与厂卫线互斥）',
    [],
    centralA,
  ),
  focus_trade_notes: focus(
    'focus_trade_notes',
    '通商惠工钞法',
    '疏通两淮盐引与江南票号，太仓进项 +10 万两，商帮亲善提升',
    ['focus_scholar_cabinet'],
    centralA,
  ),
  focus_dual_treasury: focus(
    'focus_dual_treasury',
    '两京度支新制',
    '南北两京粮银互济，太仓实增 +15 万两，宁远欠饷立减 8 万两',
    ['focus_trade_notes'],
    centralA,
  ),
  focus_taiyuan_furnace: focus(
    'focus_taiyuan_furnace',
    '扩建太原晋铁总炉',
    '甲仗库 +24,000、鸟铳火药 +15,000，阻断晋铁私贩出塞',
  ),
  focus_foshan_wanggong: focus(
    'focus_foshan_wanggong',
    '佛山与王恭厂扩产',
    '永久解锁 1 条军工锻造产线，红夷炮车 +2,400',
    ['focus_taiyuan_furnace'],
  ),
  focus_doctrine_firepower: focus(
    'focus_doctrine_firepower',
    '车营火海学说',
    '红夷炮车 +3,600、鸟铳火药 +20,000，边镇驻营操练 +8（三学说互斥）',
    [],
    exclusiveWith(doctrine, 'focus_doctrine_firepower'),
  ),
  focus_doctrine_cavalry: focus(
    'focus_doctrine_cavalry',
    '关宁铁骑机动学说',
    '重甲战马 +8,000，宁远与山海关驻军操练 +12（三学说互斥）',
    [],
    exclusiveWith(doctrine, 'focus_doctrine_cavalry'),
  ),
  focus_doctrine_navy: focus(
    'focus_doctrine_navy',
    '大福船远洋制海学说',
    '跨海登陆运力翻倍，登州与月港海防税入提升，太仓 +8 万两（三学说互斥）',
    [],
    exclusiveWith(doctrine, 'focus_doctrine_navy'),
  ),
  focus_liaoxi_plan: focus(
    'focus_liaoxi_plan',
    '督师经略辽西',
    '宁远、山海关军心 +10，候补新丁池 +3,000 人',
  ),
  focus_reclaim_liaoyang: focus(
    'focus_reclaim_liaoyang',
    '克复广宁辽阳',
    '侦破辽东全境敌情 60 日，关宁军械补给 +18,000，稳固 +8',
    ['focus_liaoxi_plan'],
  ),
  focus_nurgan_restored: focus(
    'focus_nurgan_restored',
    '犁庭盛京·重设奴儿干都司',
    '北伐大政告成：朝廷稳固 +15，太仓犒赏回流 +12 万两',
    ['focus_reclaim_liaoyang'],
  ),
  focus_ordos_tuntian: focus(
    'focus_ordos_tuntian',
    '河套开中屯垦',
    '延安、榆林、大同民心 +8，京边军屯储粮充实',
  ),
  focus_pacify_mongols: focus(
    'focus_pacify_mongols',
    '北定漠南五部',
    '重甲战马 +6,000，宣府与大同防线稳固，天下烽烟压力缓释',
    ['focus_ordos_tuntian'],
  ),
  focus_pacify_minhai: focus(
    'focus_pacify_minhai',
    '招安闽海',
    '月港、福州番银入库 +9 万两，东南沿海民心 +8',
  ),
  focus_tributary_order: focus(
    'focus_tributary_order',
    '册封与经略朝鲜/安南/乌思藏',
    '藩属朝贡成礼，东江皮岛侧翼稳固，太仓岁币羡余 +8 万两',
    ['focus_pacify_minhai'],
  ),
};

export interface ActiveFocus { id: MingFocusId; daysRemaining: number; }
export interface AiFocusProgress { daysRemaining: number; completed: number; }
export interface FocusTreeState { completed: MingFocusId[]; active?: ActiveFocus; laterJin: AiFocusProgress; mongols: AiFocusProgress; }
export type FocusResult = { ok: true } | { ok: false; reason: 'FOCUS_ACTIVE' | 'ALREADY_COMPLETED' | 'PREREQUISITE_MISSING' | 'MUTUALLY_EXCLUSIVE' };

export function createFocusTreeState(): FocusTreeState {
  return { completed: [], laterJin: { daysRemaining: 65, completed: 0 }, mongols: { daysRemaining: 65, completed: 0 } };
}

export function startNationalFocus(state: FocusTreeState, id: MingFocusId): FocusResult {
  const definition = MING_FOCUSES[id];
  if (state.active) return { ok: false, reason: 'FOCUS_ACTIVE' };
  if (state.completed.includes(id)) return { ok: false, reason: 'ALREADY_COMPLETED' };
  if (!definition.prerequisites.every(required => state.completed.includes(required))) return { ok: false, reason: 'PREREQUISITE_MISSING' };
  if (definition.mutuallyExclusive?.some(blocked => state.completed.includes(blocked))) return { ok: false, reason: 'MUTUALLY_EXCLUSIVE' };
  state.active = { id, daysRemaining: 60 };
  return { ok: true };
}

/** Advances the player focus and both background powers. Each completed AI focus adds five tension. */
export function advanceFocusDays(state: FocusTreeState, days: number): { completed?: MingFocusId; aiAggressions: number } {
  const remaining = Math.max(0, Math.floor(days));
  let completed: MingFocusId | undefined;
  let aiAggressions = 0;
  if (state.active) {
    state.active.daysRemaining -= remaining;
    if (state.active.daysRemaining <= 0) {
      completed = state.active.id;
      state.completed.push(completed);
      state.active = undefined;
    }
  }
  for (const ai of [state.laterJin, state.mongols]) {
    ai.daysRemaining -= remaining;
    while (ai.daysRemaining <= 0) {
      ai.completed += 1;
      ai.daysRemaining += 65;
      aiAggressions += 1;
    }
  }
  return { completed, aiAggressions };
}
