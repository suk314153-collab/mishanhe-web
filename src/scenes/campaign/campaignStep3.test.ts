import { describe, expect, it } from 'vitest';
import { SandtableCampaignEngine } from '../../core/sandtableEngine';
import { CAMPAIGN_SAVE_KEY, loadCampaignSave, restoreCampaign, saveCampaign } from './campaignSave';
import { StormDirector } from './stormDirector';

const advance = (d: StormDirector, days: number) => {
  for (let i = 0; i < days; i++) { d.stepDay(); while (d.memorial) d.decide(d.memorial.options[0].id); }
};

describe('第三步税赋、海防与存档', () => {
  it('场景花费会立即压低可用国库，余额不足时科技与扩产都返回 NO_SILVER', () => {
    const d = new StormDirector(new SandtableCampaignEngine('normal_relief'));
    const before = d.cash();
    // 账本以财政模型为准，单位万两、精确到 10 两
    d.world.sceneSpend = before - 9000;
    expect(d.cash()).toBe(9000);
    expect(d.upgradeTech('craft')).toMatchObject({ ok: false, error: 'NO_SILVER' });
    expect(d.upgradeIndustry('suzhou')).toMatchObject({ ok: false, error: 'NO_SILVER' });
  });
  it('每三十日收科技 / 扩产增量税、追赃与内帑都发出元宝入库信号', () => {
    const d = new StormDirector(new SandtableCampaignEngine('normal_relief'));
    // 基础税收已计入财政模型季度岁入；月入只收科技 / 扩产带来的增量
    expect(d.upgradeTech('craft').ok).toBe(true);
    advance(d, 30);
    expect(d.world.totalTaxCollected).toBeGreaterThan(0);
    expect(d.world.silverBursts.some(b => b.day === 30 && b.cell === 'suzhou')).toBe(true);
    expect(d.releaseNeitang()).toMatchObject({ ok: true });
    expect(d.world.silverBursts.at(-1)).toMatchObject({ cell: 'jingshi', count: 4 });
  });

  it('苏松与月港两案在九十日内走完三拍', () => {
    const d = new StormDirector(new SandtableCampaignEngine('normal_relief'));
    advance(d, 90);
    for (const id of ['suzhou_tax', 'yuegang_fleet']) expect(d.phasesOf(id)).toEqual(['omen', 'crisisPending', 'crisis', 'echo', 'reportPending', 'report', 'done']);
  });

  it('保存后可恢复日期、驻军与内核账册', () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } });
    const d = new StormDirector(new SandtableCampaignEngine('normal_relief'));
    advance(d, 3); d.releaseNeitang();
    saveCampaign(d, 'normal_relief');
    expect(store.has(CAMPAIGN_SAVE_KEY)).toBe(true);
    const restored = restoreCampaign(loadCampaignSave()!);
    expect(restored.day).toBe(d.day);
    expect(restored.engine.kernel.currentDay).toBe(d.engine.kernel.currentDay);
    expect(restored.garrisonOf('jingshi')).toEqual(d.garrisonOf('jingshi'));
  });
});
