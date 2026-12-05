export type EquipmentType = 'polearmsArmor' | 'musketsPowder' | 'heavyCavalryHorses' | 'heavyCannonsCarts';
export interface ProductionLine { id: string; equipment?: EquipmentType; efficiency: number; }
export interface ProductionState { slots: number; lines: ProductionLine[]; }
export function createProductionState(slots = 3): ProductionState { return { slots: Math.max(3, Math.min(6, slots)), lines: Array.from({ length: Math.max(3, Math.min(6, slots)) }, (_, index) => ({ id: `forge-${index + 1}`, efficiency: .35 })) }; }
export function unlockProductionSlots(state: ProductionState, amount: number): number { const target = Math.max(3, Math.min(6, state.slots + Math.max(0, Math.floor(amount)))); while (state.lines.length < target) state.lines.push({ id: `forge-${state.lines.length + 1}`, efficiency: .35 }); state.slots = target; return target; }
export function assignProductionLine(state: ProductionState, lineId: string, equipment: EquipmentType): boolean { const line = state.lines.find(candidate => candidate.id === lineId); if (!line) return false; if (line.equipment && line.equipment !== equipment) line.efficiency = .30; line.equipment = equipment; return true; }
/** 65 uninterrupted days take a new 35% line (or switched 30% line) to its 100% cap. */
export function advanceProductionDays(state: ProductionState, days: number): void { const delta = Math.max(0, days) / 65; for (const line of state.lines) if (line.equipment) line.efficiency = Math.min(1, line.efficiency + delta); }
export function productionMultiplier(line: ProductionLine): number { return line.efficiency * 2; }
