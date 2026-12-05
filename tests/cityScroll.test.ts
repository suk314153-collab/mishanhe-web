import { expect, it } from 'vitest';
import { GovernanceKernel, type RegionId } from '../src/core';
import { cityScrollStateFor } from '../src/canvas/LivingScrollCanvas';

type Route = [RegionId, string, [string, string][]];
const routes: Route[] = [
  ['yanan', 'dry', [['yanan_canal', 'canal'], ['yanan_relief', 'relief']]],
  ['yanan', 'dry', [['yanan_relief', 'dry'], ['yanan_canal', 'relief']]],
  ['ningyuan', 'arrears', [['ningyuan_pay_arrears', 'camp'], ['ningyuan_fortify_towers', 'fortified']]],
  ['ningyuan', 'arrears', [['ningyuan_fortify_towers', 'tower'], ['ningyuan_pay_arrears', 'fortified']]],
  ['yuegang', 'mist', [['yuegang_navy_escort', 'escort'], ['yuegang_relax_quota', 'port']]],
  ['yuegang', 'mist', [['yuegang_relax_quota', 'pier'], ['yuegang_navy_escort', 'port']]],
  ['suzhou', 'silt', [['suzhou_defer_arrears', 'looms']]],
  ['suzhou', 'silt', [['suzhou_strict_press', 'tax']]],
];

it.each(routes)('%s 从 %s 按 %j 的回奏到京日逐项设色', (region, initial, route) => {
  const kernel = new GovernanceKernel();
  let previous = initial;
  const phase = (preview?: string) => cityScrollStateFor(kernel.buildCourtKnownSnapshot(region, preview), kernel.getMemorialArchive()).phase;
  for (const [policy, next] of route) {
    expect(phase(policy)).toBe(previous);
    const order = kernel.enactPolicy(region, policy, 1, kernel.buildCourtKnownSnapshot(region).caseVersion);
    if (!order.ok) throw new Error(order.error);
    const arrived = () => kernel.getMemorialArchive().some(row => row.orderId === order.orderId && row.title === '回奏入档');
    for (let day = 0; day < 90 && !arrived(); day++) {
      expect(phase()).toBe(previous);
      kernel.advanceDays(1);
    }
    expect(arrived()).toBe(true);
    expect(phase()).toBe(next);
    previous = next;
  }
});

it('差额报、核证和追赃都不能充作实赈回奏', () => {
  const kernel = new GovernanceKernel('embezzlement_6000');
  for (const policy of ['yanan_relief', 'yanan_canal']) {
    expect(kernel.enactPolicy('yanan', policy, 1, kernel.buildCourtKnownSnapshot('yanan').caseVersion).ok).toBe(true);
  }
  const phase = () => cityScrollStateFor(kernel.buildCourtKnownSnapshot('yanan'), kernel.getMemorialArchive()).phase;
  kernel.advanceDays(39);
  expect(phase()).toBe('dry');
  kernel.advanceDays(2);
  expect(phase()).toBe('canal');
  expect(kernel.verifyDiscrepancyReport('yanan').ok).toBe(true);
  expect(phase()).toBe('canal');
  expect(kernel.executeAntiCorruptionClawback('yanan').ok).toBe(true);
  expect(phase()).toBe('canal');
});
