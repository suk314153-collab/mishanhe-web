import { describe, expect, it } from 'vitest';
import { canEnemyTraverseRoute, checkConvoyAmbush, computeBeaconAlerts, evaluateBohaiSeaLane, evaluateGrandCanal, getKeyPassFirepowerBonus } from './mapStrategyLayer';

describe('map strategy layer', () => {
  it('locks the five strategic pass boundaries until captured', () => {
    expect(canEnemyTraverseRoute('shanhai', 'shuntian', ['shanhai'])).toBe(false);
    expect(canEnemyTraverseRoute('xian', 'chengdu', ['xian'])).toBe(false);
    expect(canEnemyTraverseRoute('shanhai', 'shuntian', [])).toBe(true);
    expect(getKeyPassFirepowerBonus('ningyuan')).toBe(1.5);
    expect(getKeyPassFirepowerBonus('suzhou')).toBe(1);
  });
  it('models canal interruption and the seasonal Bohai lifeline', () => {
    expect(evaluateGrandCanal({ mingControlledIds: ['hangzhou', 'suzhou', 'yangzhou', 'jinan', 'tianjin', 'shuntian'], season: 'summer', yellowRiverBreached: false })).toMatchObject({ status: 'open', speedMultiplier: 1.2 });
    expect(evaluateGrandCanal({ mingControlledIds: ['hangzhou', 'suzhou', 'jinan'], season: 'spring', yellowRiverBreached: false })).toMatchObject({ status: 'blocked' });
    expect(evaluateBohaiSeaLane({ dengzhouHasNavy: true, season: 'autumn' })).toMatchObject({ status: 'open', lossMultiplier: .5, costMultiplier: .5 });
    expect(evaluateBohaiSeaLane({ dengzhouHasNavy: true, season: 'winter' })).toMatchObject({ status: 'frozen' });
  });
  it('reports unguarded convoy hazards and border beacon windows', () => {
    expect(checkConvoyAmbush(['xian', 'luoyang'], ['luoyang'])).toMatchObject({ ambushed: true, lossMultiplier: .5 });
    expect(computeBeaconAlerts({ enemyGatherDays: { shanhai: 12, yulin: 31 }, mingBorderIds: ['shanhai', 'yulin'] })).toEqual([{ cellId: 'shanhai', days: 12, warning: '狼烟告急' }]);
  });
});
