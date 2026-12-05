import { GovernanceKernel, type YananScenario } from './governanceKernel';
import type { RegionId } from './types';

export type GovernanceCommand =
  | { type: 'advance'; days: number }
  | { type: 'transfer'; amount: number }
  | { type: 'enact'; region: RegionId; policy: string; ratio: number }
  | { type: 'recall'; orderId: string }
  | { type: 'verify' | 'clawback'; region: RegionId };

export interface GovernanceSave {
  scenario: YananScenario;
  day: number;
  commands: GovernanceCommand[];
  balances: [actual: number, reserved: number][];
}

const regions: readonly RegionId[] = ['suzhou', 'yuegang', 'yanan', 'ningyuan'];
const invalid = () => new Error('案卷记录无法重放');

export function restoreGovernanceSave(input: unknown, scenario: YananScenario) {
  const save = input as Partial<GovernanceSave> | null;
  const kernel = new GovernanceKernel(scenario);
  if (save?.scenario !== scenario || typeof save.day !== 'number' || !Number.isSafeInteger(save.day) ||
      save.day < kernel.currentDay || save.day > 100_000 || !Array.isArray(save.commands) || !Array.isArray(save.balances)) throw invalid();

  for (const command of save.commands) {
    if (!command || typeof command !== 'object') throw invalid();
    switch (command.type) {
      case 'advance':
        if (!Number.isSafeInteger(command.days) || command.days <= 0 || command.days > save.day - kernel.currentDay) throw invalid();
        kernel.advanceDays(command.days);
        break;
      case 'transfer': {
        const result = kernel.transferNeitangToTaicang(command.amount);
        if (!result.ok || result.transferred !== command.amount) throw invalid();
        break;
      }
      case 'enact': {
        if (!regions.includes(command.region) || typeof command.policy !== 'string' || !Number.isFinite(command.ratio) ||
            command.ratio < 0.25 || command.ratio > 1) throw invalid();
        const version = kernel.buildCourtKnownSnapshot(command.region).caseVersion;
        if (!kernel.enactPolicy(command.region, command.policy, command.ratio, version).ok) throw invalid();
        break;
      }
      case 'recall':
        if (!kernel.recallOrder(command.orderId).ok) throw invalid();
        break;
      case 'verify':
      case 'clawback': {
        if (!regions.includes(command.region)) throw invalid();
        const result = command.type === 'verify' ? kernel.verifyDiscrepancyReport(command.region) : kernel.executeAntiCorruptionClawback(command.region);
        if (!result.ok) throw invalid();
        break;
      }
      default:
        throw invalid();
    }
  }

  if (save.day !== kernel.currentDay || JSON.stringify(save.balances) !== JSON.stringify(kernel.getSave().balances)) throw invalid();
  return kernel;
}
