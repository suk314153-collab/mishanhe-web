/**
 * 国家练兵与工部营造的可见规则。这里刻意不依赖战略内核：UI 只能拿到
 * 玩家已经下令、已经入库的数值，不会借此窥探 WorldTruth。
 */
export type WarCampId = 'shuntian' | 'ningyuan' | 'xian' | 'dengzhou';
export type TrainingGroundLevel = 1 | 2 | 3;
export type ArsenalGood = 'polearmsArmor' | 'musketsPowder' | 'heavyCavalryHorses' | 'heavyCannonsCarts';
export type PublicWorksId = 'grand_canal' | 'kaifeng_dike';

export interface TrainingGroundSpec { level: TrainingGroundLevel; name: string; maxTraining: number; rateMult: number; dilutionReduction: number; cost: number; days: number; }
export const TRAINING_GROUNDS: Record<TrainingGroundLevel, TrainingGroundSpec> = {
  1: { level: 1, name: '卫所演武场', maxTraining: 45, rateMult: 1, dilutionReduction: 0, cost: 0, days: 0 },
  2: { level: 2, name: '神机火器教场', maxTraining: 85, rateMult: 1.45, dilutionReduction: 0, cost: 220000, days: 75 },
  3: { level: 3, name: '选锋铁骑大营 / 水师演武澳', maxTraining: 100, rateMult: 1.85, dilutionReduction: .25, cost: 380000, days: 100 },
};

export const CAMP_NAMES: Record<WarCampId, string> = {
  shuntian: '京师三大营', ningyuan: '宁远关宁营', xian: '西安秦军营', dengzhou: '登州水师澳',
};

export const WORKSHOP_GOODS: Record<ArsenalGood, { name: string; cost: number; days: number; supply: number }> = {
  polearmsArmor: { name: '刀枪绵甲', cost: 80000, days: 35, supply: 5000 },
  musketsPowder: { name: '鸟铳火药', cost: 140000, days: 45, supply: 5000 },
  heavyCavalryHorses: { name: '重甲战马', cost: 240000, days: 60, supply: 3000 },
  heavyCannonsCarts: { name: '红夷炮偏厢车', cost: 280000, days: 75, supply: 3000 },
};

export const PUBLIC_WORKS: Record<PublicWorksId, { name: string; cost: number; days: number }> = {
  grand_canal: { name: '京杭大运河清淤保漕', cost: 280000, days: 75 },
  kaifeng_dike: { name: '开封黄河石堤岁修', cost: 350000, days: 90 },
};

export interface CampUpgrade { target: TrainingGroundLevel; remainingDays: number; paid: number; }
export interface WarCamp { id: WarCampId; level: TrainingGroundLevel; training: number; troops: number; upgrade?: CampUpgrade; }
export interface ArsenalStock { polearmsArmor: number; musketsPowder: number; heavyCavalryHorses: number; heavyCannonsCarts: number; }
export interface WorkshopOrder { good: ArsenalGood; remainingDays: number; }
export interface PublicWork { id: PublicWorksId; remainingDays: number; chargedInstallments: number; }
export interface WarCampState { camps: Record<WarCampId, WarCamp>; arsenal: ArsenalStock; silver: number; workshopOrders: WorkshopOrder[]; publicWorks: PublicWork[]; }
export type WarCampResult = { ok: true; spent?: number; charged?: number } | { ok: false; reason: 'INSUFFICIENT_SILVER' | 'INVALID_UPGRADE' | 'UPGRADE_ACTIVE' | 'NO_ARSENAL' | 'TRAINING_LOCKED' | 'NOT_READY' | 'ALREADY_ACTIVE' };

export function createWarCampState(silver = 1200000): WarCampState {
  const camp = (id: WarCampId, level: TrainingGroundLevel): WarCamp => ({ id, level, training: 0, troops: 5000 });
  return { silver, arsenal: { polearmsArmor: 0, musketsPowder: 0, heavyCavalryHorses: 0, heavyCannonsCarts: 0 }, workshopOrders: [], publicWorks: [], camps: {
    shuntian: camp('shuntian', 2), ningyuan: camp('ningyuan', 3), xian: camp('xian', 1), dengzhou: camp('dengzhou', 1),
  } };
}

export function startCampUpgrade(state: WarCampState, id: WarCampId): WarCampResult {
  const camp = state.camps[id]; const target = (camp.level + 1) as TrainingGroundLevel;
  if (camp.upgrade) return { ok: false, reason: 'UPGRADE_ACTIVE' };
  if (target > 3) return { ok: false, reason: 'INVALID_UPGRADE' };
  const spec = TRAINING_GROUNDS[target];
  if (state.silver < spec.cost) return { ok: false, reason: 'INSUFFICIENT_SILVER' };
  state.silver -= spec.cost; camp.upgrade = { target, remainingDays: spec.days, paid: spec.cost };
  return { ok: true, spent: spec.cost };
}

/** Advances construction only; effects appear when the entire contracted period is complete. */
export function advanceCampConstruction(state: WarCampState, days: number): void {
  for (const camp of Object.values(state.camps)) {
    if (!camp.upgrade) continue;
    camp.upgrade.remainingDays -= Math.max(0, days);
    if (camp.upgrade.remainingDays <= 0) { camp.level = camp.upgrade.target; camp.upgrade = undefined; }
  }
}

/** The ceiling is physical: a level-one ground never accrues training beyond 45. */
export function trainCamp(state: WarCampState, id: WarCampId, days: number, baseDailyRate = .5): number {
  const camp = state.camps[id]; const spec = TRAINING_GROUNDS[camp.level];
  camp.training = Math.min(spec.maxTraining, camp.training + Math.max(0, days) * Math.max(0, baseDailyRate) * spec.rateMult);
  return camp.training;
}

/** New men dilute old drill; a completed level-three camp absorbs 25% of that loss. */
export function recruitToCamp(state: WarCampState, id: WarCampId, recruits: number): number {
  const camp = state.camps[id]; const added = Math.max(0, Math.floor(recruits)); if (!added) return camp.training;
  const raw = camp.troops ? camp.training * camp.troops / (camp.troops + added) : 0;
  const reduction = TRAINING_GROUNDS[camp.level].dilutionReduction;
  camp.training = raw + (camp.training - raw) * reduction; camp.troops += added;
  return camp.training;
}

/** A 神机营 needs both a level-two field and real bird-gun/powder inventory. */
export function formMusketeerUnit(state: WarCampState, id: WarCampId, size = state.camps[id].troops): WarCampResult {
  const camp = state.camps[id]; const needed = Math.max(0, Math.floor(size));
  if (camp.level < 2 || camp.training < 68) return { ok: false, reason: 'TRAINING_LOCKED' };
  if (state.arsenal.musketsPowder < needed) return { ok: false, reason: 'NO_ARSENAL' };
  state.arsenal.musketsPowder -= needed;
  return { ok: true };
}

export function startWorkshopOrder(state: WarCampState, good: ArsenalGood, ministerIsXuGuangqi = false): WarCampResult {
  const spec = WORKSHOP_GOODS[good]; if (state.silver < spec.cost) return { ok: false, reason: 'INSUFFICIENT_SILVER' };
  state.silver -= spec.cost;
  state.workshopOrders.push({ good, remainingDays: Math.ceil(spec.days * (ministerIsXuGuangqi ? .7 : 1)) });
  return { ok: true, spent: spec.cost };
}

export function advanceWorkshopOrders(state: WarCampState, days: number): void {
  for (const order of [...state.workshopOrders]) { order.remainingDays -= Math.max(0, days); if (order.remainingDays <= 0) { state.arsenal[order.good] += WORKSHOP_GOODS[order.good].supply; state.workshopOrders.splice(state.workshopOrders.indexOf(order), 1); } }
}

/** Public works pay exactly three monthly instalments; no hidden fourth charge is permitted. */
export function startPublicWork(state: WarCampState, id: PublicWorksId): WarCampResult {
  if (state.publicWorks.some(work => work.id === id)) return { ok: false, reason: 'ALREADY_ACTIVE' };
  const cost = PUBLIC_WORKS[id].cost; const first = Math.ceil(cost / 3);
  if (state.silver < first) return { ok: false, reason: 'INSUFFICIENT_SILVER' };
  state.silver -= first; state.publicWorks.push({ id, remainingDays: PUBLIC_WORKS[id].days, chargedInstallments: 1 });
  return { ok: true, charged: first };
}

export function advancePublicWorksMonth(state: WarCampState, days = 30): number {
  let charged = 0;
  for (const work of [...state.publicWorks]) {
    work.remainingDays -= Math.max(0, days);
    if (work.chargedInstallments < 3) { const total = PUBLIC_WORKS[work.id].cost; const next = work.chargedInstallments === 2 ? total - Math.ceil(total / 3) - Math.floor(total / 3) : Math.floor(total / 3); if (state.silver < next) { work.remainingDays += Math.max(0, days); continue; } state.silver -= next; charged += next; work.chargedInstallments += 1; }
    if (work.remainingDays <= 0 && work.chargedInstallments === 3) state.publicWorks.splice(state.publicWorks.indexOf(work), 1);
  }
  return charged;
}
