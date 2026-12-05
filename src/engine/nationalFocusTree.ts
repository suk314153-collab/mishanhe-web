export type MingFocusId =
  | 'focus_imperial_will' | 'focus_strict_kaocheng' | 'focus_grand_council'
  | 'focus_scholar_cabinet' | 'focus_trade_notes' | 'focus_dual_treasury'
  | 'focus_taiyuan_furnace' | 'focus_foshan_wanggong'
  | 'focus_doctrine_firepower' | 'focus_doctrine_cavalry' | 'focus_doctrine_navy'
  | 'focus_liaoxi_plan' | 'focus_reclaim_liaoyang' | 'focus_nurgan_restored'
  | 'focus_ordos_tuntian' | 'focus_pacify_mongols'
  | 'focus_pacify_minhai' | 'focus_tributary_order';

export interface NationalFocus { id: MingFocusId; name: string; prerequisites: MingFocusId[]; mutuallyExclusive?: MingFocusId[]; }
const focus = (id: MingFocusId, name: string, prerequisites: MingFocusId[] = [], mutuallyExclusive?: MingFocusId[]): NationalFocus => ({ id, name, prerequisites, mutuallyExclusive });
const centralA: MingFocusId[] = ['focus_imperial_will', 'focus_strict_kaocheng', 'focus_grand_council'];
const centralB: MingFocusId[] = ['focus_scholar_cabinet', 'focus_trade_notes', 'focus_dual_treasury'];
const doctrine: MingFocusId[] = ['focus_doctrine_firepower', 'focus_doctrine_cavalry', 'focus_doctrine_navy'];
const exclusiveWith = (line: MingFocusId[], id: MingFocusId) => line.filter(item => item !== id);

export const MING_FOCUSES: Record<MingFocusId, NationalFocus> = {
  focus_imperial_will: focus('focus_imperial_will', '乾纲独断·重整厂卫', [], centralB),
  focus_strict_kaocheng: focus('focus_strict_kaocheng', '严考成法', ['focus_imperial_will'], centralB),
  focus_grand_council: focus('focus_grand_council', '特设内廷军机房', ['focus_strict_kaocheng'], centralB),
  focus_scholar_cabinet: focus('focus_scholar_cabinet', '君臣同心·实学入阁', [], centralA),
  focus_trade_notes: focus('focus_trade_notes', '通商惠工钞法', ['focus_scholar_cabinet'], centralA),
  focus_dual_treasury: focus('focus_dual_treasury', '两京度支新制', ['focus_trade_notes'], centralA),
  focus_taiyuan_furnace: focus('focus_taiyuan_furnace', '扩建太原晋铁总炉'),
  focus_foshan_wanggong: focus('focus_foshan_wanggong', '佛山与王恭厂扩产', ['focus_taiyuan_furnace']),
  focus_doctrine_firepower: focus('focus_doctrine_firepower', '车营火海学说', [], exclusiveWith(doctrine, 'focus_doctrine_firepower')),
  focus_doctrine_cavalry: focus('focus_doctrine_cavalry', '关宁铁骑机动学说', [], exclusiveWith(doctrine, 'focus_doctrine_cavalry')),
  focus_doctrine_navy: focus('focus_doctrine_navy', '大福船远洋制海学说', [], exclusiveWith(doctrine, 'focus_doctrine_navy')),
  focus_liaoxi_plan: focus('focus_liaoxi_plan', '督师经略辽西'),
  focus_reclaim_liaoyang: focus('focus_reclaim_liaoyang', '克复广宁辽阳', ['focus_liaoxi_plan']),
  focus_nurgan_restored: focus('focus_nurgan_restored', '犁庭盛京·重设奴儿干都司', ['focus_reclaim_liaoyang']),
  focus_ordos_tuntian: focus('focus_ordos_tuntian', '河套开中屯垦'),
  focus_pacify_mongols: focus('focus_pacify_mongols', '北定漠南五部', ['focus_ordos_tuntian']),
  focus_pacify_minhai: focus('focus_pacify_minhai', '招安闽海'),
  focus_tributary_order: focus('focus_tributary_order', '册封与经略朝鲜/安南/乌思藏', ['focus_pacify_minhai']),
};

export interface ActiveFocus { id: MingFocusId; daysRemaining: number; }
export interface AiFocusProgress { daysRemaining: number; completed: number; }
export interface FocusTreeState { completed: MingFocusId[]; active?: ActiveFocus; laterJin: AiFocusProgress; mongols: AiFocusProgress; }
export type FocusResult = { ok: true } | { ok: false; reason: 'FOCUS_ACTIVE' | 'ALREADY_COMPLETED' | 'PREREQUISITE_MISSING' | 'MUTUALLY_EXCLUSIVE' };

export function createFocusTreeState(): FocusTreeState { return { completed: [], laterJin: { daysRemaining: 65, completed: 0 }, mongols: { daysRemaining: 65, completed: 0 } }; }
export function startNationalFocus(state: FocusTreeState, id: MingFocusId): FocusResult {
  const definition = MING_FOCUSES[id];
  if (state.active) return { ok: false, reason: 'FOCUS_ACTIVE' };
  if (state.completed.includes(id)) return { ok: false, reason: 'ALREADY_COMPLETED' };
  if (!definition.prerequisites.every(required => state.completed.includes(required))) return { ok: false, reason: 'PREREQUISITE_MISSING' };
  if (definition.mutuallyExclusive?.some(blocked => state.completed.includes(blocked))) return { ok: false, reason: 'MUTUALLY_EXCLUSIVE' };
  state.active = { id, daysRemaining: 60 }; return { ok: true };
}
/** Advances the player focus and both background powers. Each completed AI focus adds five tension. */
export function advanceFocusDays(state: FocusTreeState, days: number): { completed?: MingFocusId; aiAggressions: number } {
  let remaining = Math.max(0, Math.floor(days)); let completed: MingFocusId | undefined; let aiAggressions = 0;
  if (state.active) { state.active.daysRemaining -= remaining; if (state.active.daysRemaining <= 0) { completed = state.active.id; state.completed.push(completed); state.active = undefined; } }
  for (const ai of [state.laterJin, state.mongols]) { ai.daysRemaining -= remaining; while (ai.daysRemaining <= 0) { ai.completed += 1; ai.daysRemaining += 65; aiAggressions += 1; } }
  return { completed, aiAggressions };
}
