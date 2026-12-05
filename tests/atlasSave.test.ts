import { describe, expect, it } from 'vitest';
import type { GovernanceKernel, RegionId } from '../src/core';
import { atlasSaveKey, openAtlasSave } from '../src/court/atlasSave';

function memoryStorage() {
  const saved = new Map<string, string>();
  return {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => { saved.set(key, value); },
  };
}

function enact(kernel: GovernanceKernel, region: RegionId, policy: string) {
  return kernel.enactPolicy(region, policy, 1, kernel.buildCourtKnownSnapshot(region).caseVersion);
}

describe('舆图案卷续玩', () => {
  it.each([[0, 6000, 0], [1, 5940, 60]])('金牌追令于用印后 %i 日撤回，跨存档守恒', (days, returned, loss) => {
    const storage = memoryStorage();
    const issuing = openAtlasSave(() => storage);
    const order = enact(issuing.sessions.normal, 'yanan', 'yanan_relief');
    if (!order.ok) throw new Error(order.error);
    issuing.sessions.normal.advanceDays(days);
    expect(issuing.write('normal')).toBe('');
    const recalling = openAtlasSave(() => storage);
    const kernel = recalling.sessions.normal;
    expect(kernel.requestOrderRecall(order.orderId)).toMatchObject({ ok: true, returned, loss });
    expect(recalling.write('normal')).toBe('');
    const resumed = openAtlasSave(() => storage).sessions.normal;
    expect(resumed.getVaultRows()).toEqual(kernel.getVaultRows());
    expect(resumed.getTaicangSeasonLedgers()).toEqual(kernel.getTaicangSeasonLedgers());
    expect(resumed.getVaultRows().find(v => v.id === 'taicang')).toMatchObject({ actual: 124500 - loss, available: 124500 - loss, reserved: 0 });
    expect(resumed.getActiveOrders().some(o => o.orderId === order.orderId)).toBe(false);
    expect(resumed.requestOrderRecall(order.orderId).ok).toBe(false);
    resumed.advanceDays(90);
    expect(resumed.getMemorialArchive().some(row => row.orderId === order.orderId)).toBe(false);
  });

  it('独立恢复两卷、跨季在途和追赃，续行后只入账一次', () => {
    const storage = memoryStorage();
    const first = openAtlasSave(() => storage);
    const ordinary = first.sessions.normal;
    ordinary.advanceDays(29);
    expect(enact(ordinary, 'suzhou', 'suzhou_strict_press').ok).toBe(true);
    ordinary.advanceDays(20);
    ordinary.advanceDays(1);
    expect(ordinary.getSave().commands).toMatchObject([{ type: 'advance', days: 29 }, { type: 'enact' }, { type: 'advance', days: 21 }]);
    const sealed = ordinary.getTaicangSeasonLedgers()[1];

    const audit = first.sessions.shortfall;
    expect(enact(audit, 'yanan', 'yanan_relief').ok).toBe(true);
    audit.advanceDays(39);
    expect(audit.verifyDiscrepancyReport('yanan').ok).toBe(true);
    expect(audit.executeAntiCorruptionClawback('yanan')).toMatchObject({ recoveredSilver: 5880 });
    audit.previewPolicy('yanan', 'yanan_relief');
    expect(first.write('shortfall')).toBe('');

    const resumed = openAtlasSave(() => storage);
    expect(resumed.active).toBe('shortfall');
    expect(resumed.sessions.shortfall.currentDay).toBe(78);
    expect(resumed.sessions.shortfall.getMemorialArchive()).toEqual(audit.getMemorialArchive());
    expect(resumed.sessions.shortfall.getActiveOrders()).toEqual(audit.getActiveOrders());
    const resumedOrdinary = resumed.sessions.normal;
    expect(resumedOrdinary.currentDay).toBe(89);
    expect(resumedOrdinary.getActiveOrders()).toEqual(ordinary.getActiveOrders());
    expect(resumedOrdinary.getTaicangSeasonLedgers()[1]).toEqual(sealed);
    resumedOrdinary.advanceDays(16);
    expect(resumedOrdinary.getTaicangSeasonLedgers()[0]).toMatchObject({
      movements: [{ day: 104, delta: 7840 }], closing: { actual: 132340 }, reports: [{ arrivedDay: 105 }],
    });
    expect(resumed.write('normal')).toBe('');
    const reopened = openAtlasSave(() => storage);
    expect(reopened.sessions.normal.getTaicangSeasonLedgers()).toEqual(resumedOrdinary.getTaicangSeasonLedgers());
  });

  it('保留损坏的原档，也不会让旧浏览器页面覆盖新进度', () => {
    const storage = memoryStorage();
    const recent = openAtlasSave(() => storage);
    const stale = openAtlasSave(() => storage);
    recent.sessions.normal.advanceDays(5);
    expect(recent.write('normal')).toBe('');
    stale.sessions.normal.transferNeitangToTaicang(6000);
    expect(stale.write('normal')).toContain('另一窗口已更新案卷');
    expect(openAtlasSave(() => storage).sessions.normal.currentDay).toBe(44);

    const damaged = JSON.parse(storage.getItem(atlasSaveKey)!);
    damaged.normal.balances[0][0]++;
    const original = JSON.stringify(damaged);
    storage.setItem(atlasSaveKey, original);
    const recovered = openAtlasSave(() => storage);
    expect(recovered.warning).toContain('原存档已保留');
    expect(recovered.write('normal')).toContain('未写入');
    expect(storage.getItem(atlasSaveKey)).toBe(original);
  });

  it('存储写入失败后保留页面进度，恢复容量时可继续落盘', () => {
    const storage = memoryStorage();
    let full = true;
    const campaign = openAtlasSave(() => ({ ...storage, setItem: (key, value) => {
      if (full) throw new Error('quota');
      storage.setItem(key, value);
    } }));
    campaign.sessions.normal.advanceDays(1);
    expect(campaign.write('normal')).toContain('未能保存');
    expect(campaign.sessions.normal.currentDay).toBe(40);
    full = false;
    expect(campaign.write('normal')).toBe('');
    expect(openAtlasSave(() => storage).sessions.normal.currentDay).toBe(40);
  });
});
