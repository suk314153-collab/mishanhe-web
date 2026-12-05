export type UnitTierId = 'weisuo' | 'pikemen' | 'musketeers' | 'artillery' | 'elite_cavalry';

export interface Arsenal {
  polearmsArmor: number;
  musketsPowder: number;
  heavyCannonsCarts: number;
  heavyCavalryHorses: number;
}

export type WorkshopGoods = keyof Arsenal;
export interface WorkshopOrder { id:string; goods:WorkshopGoods; quantity:number; daysRemaining:number; }
export interface WorkshopConditions { taiyuanIron:boolean; teaHorseRoute:boolean; tiangongPrototype:boolean; ministerAbility:number; }
export interface MilitaryBudget { stipendRatio:number; demobilized:boolean; resettlementPaid:boolean; unrestRisk:number; garrisonQuarters:number; grainSelfSufficiency:number; }
const workshopDays:Record<WorkshopGoods,number>={polearmsArmor:45,musketsPowder:50,heavyCavalryHorses:55,heavyCannonsCarts:60};
export function queueWorkshopOrder(queue:WorkshopOrder[],goods:WorkshopGoods,quantity:number,conditions:WorkshopConditions):WorkshopOrder { const days=Math.max(45,workshopDays[goods]-Math.floor(Math.max(0,conditions.ministerAbility)/25)-(conditions.tiangongPrototype?3:0)); const order={id:`${goods}:${queue.length+1}`,goods,quantity:Math.max(0,quantity),daysRemaining:days};queue.push(order);return order; }
export function advanceWorkshopDays(queue:WorkshopOrder[],arsenal:Arsenal,days:number,conditions:WorkshopConditions):WorkshopOrder[]{const finished:WorkshopOrder[]=[];for(const order of [...queue]){order.daysRemaining-=days;if(order.daysRemaining<=0){const allowed=(order.goods==='polearmsArmor'&&conditions.taiyuanIron)||(order.goods==='heavyCavalryHorses'&&conditions.teaHorseRoute)||order.goods==='musketsPowder'||order.goods==='heavyCannonsCarts';if(allowed)arsenal[order.goods]+=order.quantity;queue.splice(queue.indexOf(order),1);finished.push(order);}}return finished;}
export function setWarzoneStipend(budget:MilitaryBudget,ratio:1|.8|.5,frontier:boolean):boolean {if(ratio===.5&&frontier)return false;budget.stipendRatio=ratio;return true;}
export function demobilizeWeiSuo(budget:MilitaryBudget,resettlementWan:number):void {budget.demobilized=true;budget.resettlementPaid=resettlementWan>0;if(!budget.resettlementPaid)budget.unrestRisk+=25;}
export function advanceGarrisonQuarter(budget:MilitaryBudget,atWar:boolean):void {if(atWar||budget.stipendRatio!==1){budget.garrisonQuarters=0;return;}budget.garrisonQuarters+=1;if(budget.garrisonQuarters>=2)budget.grainSelfSufficiency=Math.min(100,budget.grainSelfSufficiency+25);}

export interface MilitaryUnit {
  troops: number;
  training: number;
  tier: UnitTierId;
}

export interface TrainingConditions {
  stipendRatio: number;
  hasFamousGeneral: boolean;
  inCamp: boolean;
  hasGrain: boolean;
}

export interface UnitTier {
  id: UnitTierId;
  minTraining: number;
  combatMultiplier: number;
  arsenalKey?: keyof Arsenal;
}

export const UNIT_TIERS: Record<UnitTierId, UnitTier> = {
  weisuo: { id: 'weisuo', minTraining: 0, combatMultiplier: 0.35 },
  pikemen: { id: 'pikemen', minTraining: 38, combatMultiplier: 1, arsenalKey: 'polearmsArmor' },
  musketeers: { id: 'musketeers', minTraining: 68, combatMultiplier: 1.65, arsenalKey: 'musketsPowder' },
  artillery: { id: 'artillery', minTraining: 82, combatMultiplier: 2.75, arsenalKey: 'heavyCannonsCarts' },
  elite_cavalry: { id: 'elite_cavalry', minTraining: 92, combatMultiplier: 2.55, arsenalKey: 'heavyCavalryHorses' },
};

const tierOrder: UnitTierId[] = ['weisuo', 'pikemen', 'musketeers', 'artillery', 'elite_cavalry'];
const clampTraining = (value: number) => Math.max(0, Math.min(100, value));

/** Advances one day in place. Poor pay, hunger, or leaving camp erodes drill. */
export function advanceDailyTraining(unit: MilitaryUnit, conditions: TrainingConditions): MilitaryUnit {
  const poorSupply = conditions.stipendRatio <= 0.55 || !conditions.hasGrain;
  const gain = poorSupply ? -0.10
    : conditions.inCamp && conditions.stipendRatio >= 1 && conditions.hasFamousGeneral ? 0.32
      : conditions.inCamp && conditions.stipendRatio >= 0.8 ? 0.18 : 0;
  unit.training = clampTraining(unit.training + gain);
  return unit;
}

/** An upgrade consumes one matching set of equipment per soldier. */
export function promoteUnitTier(unit: MilitaryUnit, targetTier: UnitTierId, arsenal: Arsenal): boolean {
  const target = UNIT_TIERS[targetTier];
  if (unit.training < target.minTraining) return false;
  if (target.arsenalKey && arsenal[target.arsenalKey] < unit.troops) return false;
  if (target.arsenalKey) arsenal[target.arsenalKey] -= unit.troops;
  unit.tier = targetTier;
  return true;
}

/** Recruits begin untrained, so their arrival deliberately dilutes veteran drill. */
export function reinforceWithRecruits(unit: MilitaryUnit, addedTroops: number): MilitaryUnit {
  const recruits = Math.max(0, addedTroops);
  if (!recruits) return unit;
  const oldTroops = Math.max(0, unit.troops);
  unit.training = oldTroops + recruits === 0 ? 0 : clampTraining((oldTroops * unit.training) / (oldTroops + recruits));
  unit.troops = oldTroops + recruits;
  return unit;
}

/** Uses the best tier whose drill threshold is still met after reinforcement. */
export function effectiveCombatMultiplier(unit: Pick<MilitaryUnit, 'training' | 'tier'>): number {
  const currentIndex = tierOrder.indexOf(unit.tier);
  for (let index = currentIndex; index >= 0; index -= 1) {
    const tier = UNIT_TIERS[tierOrder[index]];
    if (unit.training >= tier.minTraining) return tier.combatMultiplier;
  }
  return UNIT_TIERS.weisuo.combatMultiplier;
}
