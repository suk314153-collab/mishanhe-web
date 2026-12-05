import { describe, expect, it } from 'vitest';
import { SandtableCampaignEngine } from '../../core/sandtableEngine';
import type { YananScenario } from '../../core/governanceKernel';
import { StormDirector } from './stormDirector';
import { restoreCampaign, saveCampaign } from './campaignSave';

describe('兵部拨丁补额行军', () => {
  it('同日只开一军令；扣粮后抵达前不增额，抵达时同步军籍并可续档', () => {
    const director = new StormDirector(new SandtableCampaignEngine('normal_relief'));
    director.setSpeed(0);
    const first = director.reinforceGarrison('ningyuan', 12000, 50);
    const second = director.reinforceGarrison('ningyuan', 12000, 50);
    expect(first.ok).toBe(true);
    expect(second).toMatchObject({ ok: false, error: 'EN_ROUTE' });
    expect(director.world.reinforcementPool).toBe(9500);
    expect(director.fiscal.taicangSilver).toBeCloseTo(94.5, 5);
    expect(director.economy.city('shuntian')?.foodStore).toBe(40);
    expect(director.reinforcementStatus('ningyuan').garrison).toBe(20000);
    expect(director.reinforcementStatus('ningyuan').training).toBe(50);
    expect(director.world.armies.filter(army => army.kind === 'reinforcement')).toHaveLength(1);

    const arrival = first.ok ? Math.ceil(first.army.perEdge!.reduce((sum, days) => sum + days, 0)) : 0;
    for (let day = 0; day < arrival - 1; day++) director.stepDay();
    expect(director.reinforcementStatus('ningyuan').remainingDays).toBe(1);
    expect(director.reinforcementStatus('ningyuan').garrison).toBe(20000);
    expect(director.reinforcementStatus('ningyuan').training).toBe(50);

    director.stepDay();
    expect(director.reinforcementStatus('ningyuan').army).toBeUndefined();
    expect(director.reinforcementStatus('ningyuan').garrison).toBe(20500);
    expect(director.reinforcementStatus('ningyuan').training).toBeCloseTo((50 * 20000 + 25 * 500) / 20500, 5);
    for (let day = 0; day < 3; day++) director.stepDay();

    const storage = new Map<string, string>();
    const localStorage = { setItem: (key: string, value: string) => storage.set(key, value), getItem: (key: string) => storage.get(key) ?? null, removeItem: (key: string) => storage.delete(key) };
    Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true });
    const save = saveCampaign(director, 'normal_relief');
    const restored = restoreCampaign(save);
    expect(restored.reinforcementStatus('ningyuan').garrison).toBe(20500);
    expect(restored.reinforcementStatus('ningyuan').training).toBeCloseTo((50 * 20000 + 25 * 500) / 20500, 5);
    expect(restored.economy.city('shuntian')?.foodStore).toBeCloseTo(49.6, 5);
    const next = restored.reinforceGarrison('hangzhou', 10000, 50);
    expect(next.ok && next.army.id).toBe('army_2');
  });

  it('京师粮仓不足两万石时拒绝下令，且不扣候补丁或银', () => {
    const director = new StormDirector(new SandtableCampaignEngine('normal_relief'));
    director.economy.city('shuntian')!.foodStore = 1.99;
    const result = director.reinforceGarrison('suzhou', 12000, 50);
    expect(result).toMatchObject({ ok: false, error: 'NO_GRAIN' });
    expect(director.world.reinforcementPool).toBe(10000);
    expect(director.fiscal.taicangSilver).toBe(95);
  });

  it.each<YananScenario>(['normal_relief', 'embezzlement_6000'])('%s 案在 D9 下令、掩卷续阅后保持真实案卷与宁远军令', caseId => {
    const storage = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', { value: { setItem: (key: string, value: string) => storage.set(key, value), getItem: (key: string) => storage.get(key) ?? null, removeItem: (key: string) => storage.delete(key) }, configurable: true });
    const director = new StormDirector(new SandtableCampaignEngine(caseId));
    director.setSpeed(0);
    for (let day = 0; day < 9; day++) director.stepDay();

    // 补额页首帧与 T0 均应直接取 campaign garrison，不得回退 53 城训练册的旧值。
    expect(director.reinforcementStatus('ningyuan').garrison).toBe(20000);
    const order = director.reinforceGarrison('ningyuan', 12000, 50);
    expect(order.ok).toBe(true);
    expect(director.reinforcementStatus('ningyuan').garrison).toBe(20000);
    expect(director.world.armies.filter(army => army.kind === 'reinforcement')).toHaveLength(1);

    const save = saveCampaign(director, 'normal_relief');
    expect(save.scenario).toBe(caseId);
    const restored = restoreCampaign(save);
    expect(restored.reinforcementStatus('ningyuan').garrison).toBe(20000);
    expect(restored.world.armies.filter(army => army.kind === 'reinforcement')).toHaveLength(1);

    const remaining = restored.reinforcementStatus('ningyuan').remainingDays;
    for (let day = 0; day < remaining; day++) restored.stepDay();
    expect(restored.reinforcementStatus('ningyuan').garrison).toBe(20500);
  });
});
