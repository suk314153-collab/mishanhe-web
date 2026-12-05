import { describe, expect, it } from 'vitest';
import {
  GovernanceKernel, TreasuryLedger, formatMingDate, formatMingShort, fromGregorianIso, startOfMingQuarter, toGregorianIso,
  type RegionId, type YananScenario,
} from '../src/core';
import catalog from '../public/data/regional_catalog.json';

const regions: RegionId[] = ['suzhou', 'yuegang', 'yanan', 'ningyuan'];
const version = (k: GovernanceKernel, id: RegionId) => k.buildCourtKnownSnapshot(id).caseVersion;
function enact(k: GovernanceKernel, region: RegionId, policy: string, ratio = 1) {
  const result = k.enactPolicy(region, policy, ratio, version(k, region));
  if (!result.ok) throw new Error(result.error);
  return result.orderId;
}
function balances(k: GovernanceKernel, id: string) {
  return k.getVaultRows().find(v => v.id === id)!;
}

describe('太仓季账', () => {
  it('按普通农历月分季，闰四月仍入同一季', () => {
    expect([39, 88, 89, 443, 474, 560, 561].map(startOfMingQuarter)).toEqual([0, 0, 89, 443, 443, 443, 561]);
  });

  it('分开出入库和地方回奏，封账后固定当时的待报与实存', () => {
    const k = new GovernanceKernel();
    const famine = enact(k, 'yanan', 'yanan_relief');
    const tax = enact(k, 'suzhou', 'suzhou_strict_press');
    const port = enact(k, 'yuegang', 'yuegang_relax_quota');
    expect(k.transferNeitangToTaicang(6000).ok).toBe(true);
    expect(k.getTaicangSeasonLedgers()[0]).toMatchObject({ firstDay: 39, lastDay: 39, openingCash: 124500,
      closing: { actual: 130500, reserved: 6000, available: 124500 },
      movements: [{ day: 39, kind: '内帑拨补', delta: 6000 }] });

    k.advanceDays(20);
    const [inTransit] = k.getTaicangSeasonLedgers();
    expect(inTransit.movements).toMatchObject([
      { day: 39, kind: '内帑拨补', delta: 6000 }, { day: 40, kind: '拨银出库', delta: -6000 },
    ]);
    expect(inTransit.waiting).toContainEqual(expect.objectContaining({ orderId: tax, expectedTaxTransit: true, treasuryReceived: false }));
    k.advanceDays(16);
    const [beforeTaxReport] = k.getTaicangSeasonLedgers();
    expect(beforeTaxReport.movements).toMatchObject([
      { day: 39, kind: '内帑拨补', delta: 6000 }, { day: 40, kind: '拨银出库', delta: -6000 },
      { day: 75, kind: '税款入库', delta: 7605 },
    ]);
    expect(beforeTaxReport.waiting).toContainEqual(expect.objectContaining({ orderId: tax, treasuryReceived: true }));
    expect(beforeTaxReport.waiting).toContainEqual(expect.objectContaining({ orderId: famine, treasuryReceived: false }));
    expect(beforeTaxReport.reports).toEqual([]);

    k.advanceDays(3);
    const garrison = enact(k, 'ningyuan', 'ningyuan_pay_arrears');
    k.advanceDays(10);
    expect(balances(k, 'yuegang_port').actual).toBe(6420);
    k.advanceDays(1);
    const [newSeason, sealed] = k.getTaicangSeasonLedgers();
    expect(sealed).toMatchObject({ firstDay: 39, lastDay: 88, closed: true, openingCash: 124500,
      closing: { actual: 123105, reserved: 0, available: 123105 } });
    expect(sealed.waiting.map(order => order.orderId)).toEqual([port, garrison]);
    expect(sealed.reports).toMatchObject([{ orderId: tax, closedDay: 59, arrivedDay: 76 }, { orderId: famine, arrivedDay: 78 }]);
    expect(newSeason).toMatchObject({ firstDay: 89, openingCash: 123105, movements: [], reports: [{ orderId: port, arrivedDay: 89 }] });
    expect(balances(k, 'yuegang_port').actual).toBe(7980);
    k.advanceDays(10);
    expect(k.getTaicangSeasonLedgers()[0].reports.map(report => report.orderId)).toEqual([port, garrison]);
    expect(k.getTaicangSeasonLedgers()[1]).toEqual(sealed);
    sealed.closing.actual = 0;
    expect(k.getTaicangSeasonLedgers()[1].closing.actual).toBe(123105);
  });

  it('在封季次日只让实际出库计入新季', () => {
    const k = new GovernanceKernel();
    k.advanceDays(49);
    enact(k, 'yanan', 'yanan_relief');
    k.advanceDays(1);
    const [newSeason, closedSeason] = k.getTaicangSeasonLedgers();
    expect(closedSeason).toMatchObject({ lastDay: 88, movements: [], closing: { actual: 124500, reserved: 6000 } });
    expect(newSeason).toMatchObject({ firstDay: 89, openingCash: 124500, movements: [{ day: 89, delta: -6000 }],
      closing: { actual: 118500, reserved: 0 } });
  });

  it('年内跨季的京解按太仓实收日入账，旧季保留在途', () => {
    const k = new GovernanceKernel();
    k.advanceDays(29);
    const tax = enact(k, 'suzhou', 'suzhou_strict_press');
    k.advanceDays(21);
    const [newSeason, sealed] = k.getTaicangSeasonLedgers();
    expect(sealed).toMatchObject({ closed: true, lastDay: 88, movements: [],
      waiting: [{ orderId: tax, expectedTaxTransit: true, treasuryReceived: false }] });
    expect(newSeason).toMatchObject({ firstDay: 89, openingCash: 124500, movements: [] });
    expect(k.getActiveOrders().find(order => order.orderId === tax)).toMatchObject({ phase: 'SILVER_IN_TRANSIT', etaNextPhaseDay: 104 });
    k.advanceDays(15);
    expect(k.getTaicangSeasonLedgers()[0]).toMatchObject({ lastDay: 104, reports: [],
      movements: [{ day: 104, kind: '税款入库', delta: 7840 }],
      waiting: [{ orderId: tax, expectedTaxTransit: false, treasuryReceived: true }] });
    k.advanceDays(1);
    expect(k.getTaicangSeasonLedgers()[0]).toMatchObject({ waiting: [], reports: [{ orderId: tax, closedDay: 88, arrivedDay: 105 }] });
    expect(k.getTaicangSeasonLedgers()[1]).toEqual(sealed);
  });

  it('地方税银起运时计入守恒在途，验收入库只记一次', () => {
    const ledger = new TreasuryLedger();
    expect(ledger.dispatchExternalRevenue('京解', 'suzhou_pref', 'taicang', 7840, '苏州京解起运', 88).ok).toBe(true);
    expect(ledger.dispatchExternalRevenue('京解', 'suzhou_pref', 'taicang', 7840, '重记', 88).ok).toBe(false);
    expect(ledger.getActual('suzhou_pref')).toBe(32000);
    expect(ledger.getActual('taicang')).toBe(124500);
    expect(ledger.verifyConservation()).toMatchObject({ ok: true, inTransitTotal: 7840 });
    expect(ledger.deliverGrant('京解', 104).ok).toBe(true);
    expect(ledger.deliverGrant('京解', 104).ok).toBe(false);
    expect(ledger.getActual('taicang')).toBe(132340);
    expect(ledger.externalInflow).toBe(7840);
    expect(ledger.verifyConservation()).toMatchObject({ ok: true, inTransitTotal: 0 });
  });
});

describe('崇祯纪日', () => {
  it.each([
    [0, '1628-02-05', '正月初一'], [13, '1628-02-18', '正月十四'], [24, '1628-02-29', '正月廿五'],
    [35, '1628-03-11', '二月初六'], [39, '1628-03-15', '二月初十'], [89, '1628-05-04', '四月初一'],
    [117, '1628-06-01', '四月廿九'], [118, '1628-06-02', '五月初一'],
  ] as const)('Day %i 公历与崇祯历对照', (day, iso, short) => {
    expect(toGregorianIso(day)).toBe(iso);
    expect(fromGregorianIso(iso)).toBe(day);
    expect(formatMingDate(day)).toBe('崇祯元年' + short + '日');
    expect(formatMingShort(day)).toBe(short);
  });
  it('元年后半段和三幕日期采用明代朔日', () => {
    expect(formatMingDate(146)).toBe('崇祯元年五月廿九日');
    expect(formatMingDate(147)).toBe('崇祯元年六月初一日');
    expect(formatMingDate(353)).toBe('崇祯元年十二月三十日');
    expect(formatMingDate(354)).toBe('崇祯二年正月初一日');
    expect(formatMingDate(738)).toBe('崇祯三年正月初一日');
    expect(formatMingDate(1092)).toBe('崇祯四年正月初一日');
    expect(formatMingDate(4370)).toBe('崇祯十三年正月初一日');
    expect(toGregorianIso(5924)).toBe('1644-04-25');
    expect(formatMingDate(5924)).toBe('崇祯十七年三月十九日');
  });
  it.each([
    ['1629-05-23', '四月三十', '闰四月', '1629-06-21', '五月'],
    ['1631-12-23', '十一月三十', '闰十一月', '1632-01-21', '十二月'],
    ['1634-09-22', '八月三十', '闰八月', '1634-10-22', '九月'],
    ['1637-05-24', '四月廿九', '闰四月', '1637-06-22', '五月'],
    ['1640-02-22', '正月三十', '闰正月', '1640-03-22', '二月'],
    ['1642-12-22', '十一月三十', '闰十一月', '1643-01-20', '十二月'],
  ] as const)('%s 闰月前后衔接正确', (date, beforeLeap, leap, nextDate, nextMonth) => {
    const day = fromGregorianIso(date);
    expect(formatMingShort(day - 1)).toBe(beforeLeap);
    expect(formatMingShort(day)).toBe(leap + '初一');
    expect(formatMingShort(fromGregorianIso(nextDate))).toBe(nextMonth + '初一');
  });
  it('公历双向换算，拒绝错误日期及非整数纪日', () => {
    for (let day = -400; day < 1500; day++) expect(fromGregorianIso(toGregorianIso(day))).toBe(day);
    for (const bad of ['1628-04-31', '1628-13-01', '1700-02-29', '', '1628-2-05']) {
      expect(() => fromGregorianIso(bad)).toThrow();
    }
    expect(() => formatMingDate(0.5)).toThrow();
    expect(() => toGregorianIso(NaN)).toThrow();
  });
});

describe('九库与拨银', () => {
  function conserved(l: TreasuryLedger) {
    expect(l.verifyConservation()).toMatchObject({ ok: true, delta: 0 });
    expect(l.initialTotal + l.externalInflow).toBe(
      l.getAllVaults().reduce((s, v) => s + v.actual, 0) + l.inTransitTotal + l.wastageTotal + l.embezzledPending,
    );
  }
  it('预留、出库、脚耗、实收均守恒，延安旧银并账', () => {
    const l = new TreasuryLedger();
    expect(l.getAllVaults()).toHaveLength(9);
    expect(l.getAvailable('taicang')).toBe(124500);
    expect(l.getAvailable('minxiang')).toBe(4800);
    expect(l.getActual('yanan_county')).toBe(8000);
    conserved(l);
    expect(l.reserveGrant('赈', 'taicang', 'yanan_county', 6000, 0.02, 39).ok).toBe(true);
    expect(l.getVault('taicang')).toMatchObject({ actual: 124500, reserved: 6000, available: 118500 });
    conserved(l);
    expect(l.dispatchGrant('赈', 40).ok).toBe(true);
    expect(l.getActual('taicang')).toBe(118500);
    expect(l.inTransitTotal).toBe(6000);
    conserved(l);
    expect(l.deliverGrant('赈', 55)).toMatchObject({ destBefore: 8000, destAfter: 13880 });
    expect(l.wastageTotal).toBe(120);
    expect(l.inTransitTotal).toBe(0);
    conserved(l);
    expect(l.addExternalRevenue('yuegang_port', 1560, '引税', 69).ok).toBe(true);
    expect(l.externalInflow).toBe(1560);
    conserved(l);
  });
  it.each(['RESERVED_CANCEL', 'IN_TRANSIT_RECALL'] as const)('%s 按状态退款且只能一次', tier => {
    const l = new TreasuryLedger();
    l.reserveGrant('巡', 'minxiang', 'yuegang_port', 1200, 0.02, 39);
    const moving = tier === 'IN_TRANSIT_RECALL';
    if (moving) l.dispatchGrant('巡', 40);
    expect(l.refundGrant('巡', tier, 43)).toMatchObject({ ok: true, returned: moving ? 1188 : 1200, loss: moving ? 12 : 0 });
    expect(l.getActual('minxiang')).toBe(moving ? 4788 : 4800);
    expect(l.refundGrant('巡', tier, 44).ok).toBe(false);
    conserved(l);
  });
  it('分次追缴先取挂账，再取本令未动支余款，旧银完整保留', () => {
    const l = new TreasuryLedger();
    l.reserveGrant('赈', 'taicang', 'yanan_county', 3000, 0.02, 39);
    l.dispatchGrant('赈', 40);
    l.deliverGrant('赈', 55, 1440);
    expect(l.getActual('yanan_county')).toBe(9500);
    expect(l.embezzledPending).toBe(1440);
    for (const [request, fromEmbezzled, fromDestVault] of [[1200, 1200, 0], [800, 240, 560], [8000, 0, 940]]) {
      expect(l.refundGrant('赈', 'POST_DELIVERY_CLAWBACK', 78, request)).toMatchObject({ ok: true, fromEmbezzled, fromDestVault });
      conserved(l);
    }
    expect(l.refundGrant('赈', 'POST_DELIVERY_CLAWBACK', 79).ok).toBe(false);
    expect(l.getActual('yanan_county')).toBe(8000);
    expect(l.embezzledPending).toBe(0);
  });
  it('冻结地方预留后追缴以实际可用为限', () => {
    const l = new TreasuryLedger([{ id: 'src', title: '源', initial: 100 }, { id: 'dest', title: '抵库', initial: 0 }]);
    l.reserveGrant('入', 'src', 'dest', 100, 0, 1);
    l.dispatchGrant('入', 2);
    l.deliverGrant('入', 3);
    l.reserveGrant('出', 'dest', 'src', 80, 0, 4);
    expect(l.refundGrant('入', 'POST_DELIVERY_CLAWBACK', 5)).toMatchObject({ returned: 20 });
    expect(l.getVault('dest')).toMatchObject({ actual: 80, reserved: 80 });
    conserved(l);
  });
  it('拒绝超支、重复编号、错误阶段和非有限数额，失败无副作用', () => {
    const l = new TreasuryLedger();
    for (const amount of [0, -1, NaN, Infinity, 0.1, 124501]) {
      expect(l.reserveGrant('a', 'taicang', 'yanan_county', amount, 0, 39).ok).toBe(false);
    }
    expect(l.reserveGrant('a', 'taicang', 'yanan_county', 1, NaN, 39).ok).toBe(false);
    expect(l.addExternalRevenue('taicang', Infinity, '', 39).ok).toBe(false);
    expect(l.reserveGrant('a', 'taicang', 'yanan_county', 1, 0, 39).ok).toBe(true);
    expect(l.reserveGrant('a', 'taicang', 'yanan_county', 1, 0, 39).ok).toBe(false);
    expect(l.deliverGrant('a', 39).ok).toBe(false);
    expect(l.refundGrant('a', 'IN_TRANSIT_RECALL', 39).ok).toBe(false);
    expect(l.getAuditLog()).toHaveLength(1);
    conserved(l);
  });
});

describe('驿程、入档与认知隔离', () => {
  function publicView(k: GovernanceKernel) {
    return {
      snapshots: regions.map(id => k.buildCourtKnownSnapshot(id)),
      preview: k.previewPolicy('yanan', 'yanan_relief'), orders: k.getActiveOrders(),
      rows: k.getVaultRows(), macro: k.getImperialMacroSummary(), archive: k.getMemorialArchive(),
    };
  }
  it('Day 39 至 77 两存档逐日比较，每个御前读口、命令回执与堂鼓完全一致', () => {
    const [normal, theft] = (['normal_relief', 'embezzlement_6000'] as YananScenario[]).map(s => new GovernanceKernel(s));
    expect(Reflect.ownKeys(theft)).toEqual([]);
    expect(JSON.stringify(theft)).toBe('{}');
    for (const k of [normal, theft]) {
      enact(k, 'yanan', 'yanan_relief');
      enact(k, 'yuegang', 'yuegang_navy_escort');
    }
    for (let day = 39; day <= 77; day++) {
      expect(publicView(theft)).toEqual(publicView(normal));
      expect(balances(theft, 'yanan_county').actual).toBe(8000);
      expect(theft.verifyDiscrepancyReport('yanan').ok).toBe(false);
      if (day < 77) expect(theft.advanceDays(1)).toEqual(normal.advanceDays(1));
    }
    expect(theft.advanceDays(1)).not.toEqual(normal.advanceDays(1));
    expect(balances(normal, 'yanan_county').actual).toBe(13880);
  });
  it('圣旨、银运与营造各走驿程，开工、竣工分别据报，结册、到京双日入档', () => {
    const k = new GovernanceKernel();
    const id = enact(k, 'yanan', 'yanan_relief');
    k.advanceDays(11);
    expect(k.currentDay).toBe(50);
    expect(k.getActiveOrders().find(o => o.orderId === id)?.phase).toBe('SILVER_IN_TRANSIT');
    expect(k.advanceDays(5)).toEqual([]);
    expect(k.buildCourtKnownSnapshot('yanan')).toMatchObject({ stage: 0, stage2Unlocked: false, localVaultKnown: 8000 });
    expect(k.advanceDays(5)).toContainEqual(expect.objectContaining({ day: 60, title: '开工申状入档' }));
    expect(k.buildCourtKnownSnapshot('yanan')).toMatchObject({ stage: 1, countdownText: '据报尚需约 18 日' });
    k.advanceDays(9);
    expect(k.buildCourtKnownSnapshot('yanan').registeredSnapshots).toHaveLength(1);
    expect(k.getActiveOrders().find(o => o.orderId === id)?.phase).toBe('REPORT_RETURNING');
    expect(k.advanceDays(9)).toContainEqual(expect.objectContaining({ day: 78, title: '回奏入档' }));
    const snapshot = k.buildCourtKnownSnapshot('yanan');
    expect(snapshot).toMatchObject({ stage: 2, stage2Unlocked: true, localVaultKnown: 13880 });
    expect(snapshot.registeredSnapshots.map(s => [s.closedDay, s.arrivedDay])).toEqual([[24, 35], [67, 78]]);
    expect(snapshot.slots.map(s => s.stage)).toEqual([2, 2, 2, 2, 0]);
  });
  it('只读视图深层引用与档案、目录物理隔离', () => {
    const k = new GovernanceKernel();
    const initial = publicView(k);
    const s = k.buildCourtKnownSnapshot('suzhou');
    s.slots[0].pos[0] = -1;
    s.traceSources[0].note = s.registeredSnapshots[0].summary = s.proposals[0].policyId = '改';
    s.vitalLamps.length = 0;
    k.getVaultRows()[0].actual = -1;
    k.getActiveOrders()[0].canRecall = true;
    expect(publicView(k)).toEqual(initial);
    k.advanceDays(35);
    k.getMemorialArchive()[0].detail = '改';
    expect(k.getMemorialArchive()[0].detail).not.toBe('改');
  });
  it('同步入档时只拆本令结册，月港宽引先归档不泄露尚待回报的护航银', () => {
    const k = new GovernanceKernel();
    enact(k, 'yuegang', 'yuegang_relax_quota');
    enact(k, 'yuegang', 'yuegang_navy_escort');
    k.advanceDays(50);
    const s = k.buildCourtKnownSnapshot('yuegang');
    expect(s.localVaultKnown).toBe(6420 + 1560);
    expect(s.slots.find(v => v.id === 'escort_fleet')?.stage).toBe(1);
    expect(s.vitalLamps[1].level).toBe('warn');
    k.advanceDays(2);
    expect(k.buildCourtKnownSnapshot('yuegang').localVaultKnown).toBe(6420 + 1560 + 1176);
  });
  it('算筹预选不改账，旧版与同案重批均不重扣', () => {
    const k = new GovernanceKernel();
    const v = version(k, 'yanan');
    expect(k.previewPolicy('yanan', 'yanan_relief', 0.5)).toMatchObject({ grossAmount: 3000, netAmount: 2940, vaultRemainingAfter: 121500 });
    const ghost = k.buildCourtKnownSnapshot('yanan', 'yanan_canal');
    expect(ghost.slots.filter(s => s.ghostPreview).map(s => s.id)).toEqual(['e1_canal']);
    expect(balances(k, 'taicang').reserved).toBe(0);
    enact(k, 'yanan', 'yanan_relief', 0.5);
    const after = publicView(k);
    expect(k.enactPolicy('yanan', 'yanan_canal', 1, v)).toEqual({ ok: false, error: 'VERSION_CONFLICT' });
    expect(k.enactPolicy('yanan', 'yanan_relief', 1, version(k, 'yanan'))).toEqual({ ok: false, error: 'ALREADY_ENACTED' });
    expect(publicView(k)).toEqual(after);
  });
  it('拒绝无效政策、NaN 算筹与坏纪日，有限比例限于四分之一至全额', () => {
    const k = new GovernanceKernel();
    const v = version(k, 'yanan');
    expect(k.enactPolicy('yanan', 'constructor', 1, v).ok).toBe(false);
    expect(k.enactPolicy('yanan', 'yanan_relief', NaN, v).ok).toBe(false);
    expect(() => k.advanceDays(Infinity)).toThrow();
    expect(k.previewPolicy('yanan', 'yanan_relief', -1).ratio).toBe(0.25);
    expect(k.previewPolicy('yanan', 'yanan_relief', 2).ratio).toBe(1);
    expect(version(k, 'yanan')).toBe(v);
  });
  it.each([1, 0.5])('延安按比例 %s 中性入档、核三证、追赃、重发实赈', ratio => {
    const k = new GovernanceKernel('embezzlement_6000');
    enact(k, 'yanan', 'yanan_relief', ratio);
    const alerts = k.advanceDays(39);
    expect(alerts.at(-1)).toMatchObject({ day: 78, title: '差额待核', severity: 'warn' });
    const snapshot = k.buildCourtKnownSnapshot('yanan');
    expect(snapshot).toMatchObject({ discrepancyPendingVerify: true, verifiedGuilt: false, stage2Unlocked: false,
      discrepancyCase: { grossAppropriated: 6000 * ratio, shortfallAmount: 5880 * ratio, reportedReceived: 0 } });
    expect(JSON.stringify(snapshot)).not.toMatch(/已查实|已核实|侵吞/);
    expect(snapshot.discrepancyCase?.transitLedger).toContain('县库新收 0 两');
    expect(k.executeAntiCorruptionClawback('yanan')).toMatchObject({ error: 'MUST_VERIFY_BEFORE_PUNISH' });
    expect(k.verifyDiscrepancyReport('suzhou').ok).toBe(false);
    expect(k.verifyDiscrepancyReport('yanan').ok).toBe(true);
    expect(k.buildCourtKnownSnapshot('yanan')).toMatchObject({ verifiedGuilt: true, discrepancyPendingVerify: false });
    expect(k.executeAntiCorruptionClawback('yanan')).toMatchObject({ recoveredSilver: 5880 * ratio });
    expect(k.executeAntiCorruptionClawback('yanan').ok).toBe(false);
    expect(balances(k, 'taicang').actual).toBe(124500 - 120 * ratio);
    expect(balances(k, 'yanan_county').actual).toBe(8000);
    enact(k, 'yanan', 'yanan_relief');
    k.advanceDays(39);
    expect(k.buildCourtKnownSnapshot('yanan')).toMatchObject({ stage2Unlocked: true, localVaultKnown: 13880 });
  });
});

describe('四角财政与内帑', () => {
  it('四城同日落印，各案只扣指定库款；共用太仓与共享授权立即联动', () => {
    const k = new GovernanceKernel();
    expect(k.buildCourtKnownSnapshot().regionId).toBe('suzhou');
    enact(k, 'suzhou', 'suzhou_defer_arrears');
    expect(balances(k, 'taicang')).toMatchObject({ available: 116500, actual: 124500 });
    enact(k, 'ningyuan', 'ningyuan_pay_arrears');
    expect(balances(k, 'taicang').available).toBe(107500);
    enact(k, 'yanan', 'yanan_relief');
    expect(k.buildCourtKnownSnapshot('ningyuan').topVaultAvailable).toBe(101500);
    enact(k, 'yuegang', 'yuegang_navy_escort');
    expect(k.previewPolicy('yanan', 'yanan_relief').effectLine).toContain('4,800');
    expect(balances(k, 'minxiang').available).toBe(3600);
    expect(k.getImperialMacroSummary().taicangLiquidWan).toBeCloseTo(32.4 * 101500 / 124500);
    const reports = k.advanceDays(52);
    expect(reports.filter(e => e.title === '回奏入档')).toHaveLength(4);
    expect(k.getActiveOrders()).toEqual([]);
    expect(balances(k, 'taicang')).toMatchObject({ actual: 109500, reserved: 8000, available: 101500 });
    expect(balances(k, 'ningyuan_guard').actual).toBe(9500 + 8820);
    expect(balances(k, 'suzhou_pref').actual).toBe(32000);
    for (const id of regions) expect(k.buildCourtKnownSnapshot(id).stage2Unlocked).toBe(true);
  });
  it('月港船引基准、护航追加与宽引入税独立结案', () => {
    const k = new GovernanceKernel();
    expect(k.getActiveOrders()).toHaveLength(2);
    expect(k.buildCourtKnownSnapshot('yuegang')).toMatchObject({ daysSinceLastReport: 4, localVaultKnown: 6420,
      topVaultAvailable: 4800, memorialLine1: expect.stringContaining('已发38引，尚余72引') });
    enact(k, 'yuegang', 'yuegang_navy_escort');
    enact(k, 'yuegang', 'yuegang_navy_escort', 0.5);
    enact(k, 'yuegang', 'yuegang_relax_quota');
    expect(balances(k, 'minxiang').available).toBe(3000);
    k.advanceDays(55);
    expect(k.buildCourtKnownSnapshot('yuegang')).toMatchObject({
      localVaultKnown: 6420 + 1176 + 588 + 1560, vitalLamps: [{ value: '48 / 110 引' }, { level: 'ok' }, { value: '3,000 两' }],
    });
  });
  it.each([
    ['yuegang_navy_escort', 0, 'RESERVED_CANCEL', 1200],
    ['yuegang_navy_escort', 6, 'IN_TRANSIT_RECALL', 1188],
    ['yuegang_relax_quota', 21, 'NONE', 0],
  ] as const)('%s 于第 +%i 日撤令，仅返本令且不再施工入档', (policy, days, tier, returned) => {
    const k = new GovernanceKernel();
    const id = enact(k, 'yuegang', policy);
    k.advanceDays(days);
    expect(k.getActiveOrders().find(o => o.orderId === id)?.canRecall).toBe(true);
    expect(k.recallOrder(id)).toMatchObject({ ok: true, tier, returned });
    expect(k.recallOrder(id).ok).toBe(false);
    k.advanceDays(90);
    expect(k.getMemorialArchive().some(e => e.orderId === id)).toBe(false);
    expect(balances(k, 'minxiang').available).toBe(4800 - (tier === 'IN_TRANSIT_RECALL' ? 12 : 0));
    expect(k.buildCourtKnownSnapshot('yuegang').registeredSnapshots).toHaveLength(1);
  });
  it('护航银抵港后即封住在途退款；额外派银受闽饷可用额限制', () => {
    const k = new GovernanceKernel();
    const ids = Array.from({ length: 4 }, () => enact(k, 'yuegang', 'yuegang_navy_escort'));
    const v = version(k, 'yuegang');
    expect(k.enactPolicy('yuegang', 'yuegang_navy_escort', 1, v)).toMatchObject({ error: 'INSUFFICIENT_AVAILABLE' });
    expect(version(k, 'yuegang')).toBe(v);
    k.advanceDays(7);
    expect(k.recallOrder(ids[0]).ok).toBe(false);
  });
  it('支渠通水、敌台完固各落一槽；辽饷与太仓各自独立', () => {
    const k = new GovernanceKernel();
    enact(k, 'yanan', 'yanan_canal');
    enact(k, 'ningyuan', 'ningyuan_fortify_towers');
    expect(balances(k, 'liaoxiang').reserved).toBe(3600);
    expect(balances(k, 'taicang').reserved).toBe(2400);
    k.advanceDays(45);
    for (const [id, slot] of [['yanan', 'e1_canal'], ['ningyuan', 'ningyuan_tower']] as const) {
      expect(k.buildCourtKnownSnapshot(id).slots.filter(s => s.stage === 2).map(s => s.id)).toEqual([slot]);
    }
  });
  it('三库一粮标定，内帑拨补守恒、跨越警戒线并降低常规催解效率', () => {
    const k = new GovernanceKernel();
    expect(k.getImperialMacroSummary()).toEqual({
      isGameCalibration: true, annualRevenueWan: 700, liaoxiangAnnualWan: 520, jingtongGrainWanShi: 180,
      taicangLiquidWan: 32.4, neitangLiquidWan: 28, treasuryWarning: '库银告急', neitangShirkingLevel: 0, neitangWarningText: '',
    });
    const total = () => k.getVaultRows().reduce((sum, row) => sum + row.actual, 0);
    const before = total();
    expect(k.transferNeitangToTaicang(10000).ok).toBe(true);
    expect(k.getImperialMacroSummary()).toMatchObject({ treasuryWarning: '', neitangShirkingLevel: 1, neitangWarningText: expect.stringContaining('97%') });
    expect(k.getImperialMacroSummary().neitangLiquidWan).toBeCloseTo(28 * 26000 / 36000);
    expect(k.transferNeitangToTaicang(10000).ok).toBe(true);
    expect(total()).toBe(before);
    const preview = k.previewPolicy('suzhou', 'suzhou_strict_press');
    expect(preview.summaryLine).toContain('7,370');
    enact(k, 'suzhou', 'suzhou_strict_press');
    k.advanceDays(37);
    expect(k.getImperialMacroSummary().taicangLiquidWan).toBeCloseTo(preview.macroTaicangAfterWan);
    expect(k.buildCourtKnownSnapshot().vitalLamps[1]).toMatchObject({ value: '质机歇业', level: 'crit' });
    expect(k.transferNeitangToTaicang(999999)).toMatchObject({ transferred: 16000 });
    expect(k.transferNeitangToTaicang(1).ok).toBe(false);
    expect(k.getImperialMacroSummary()).toMatchObject({ neitangLiquidWan: 0, neitangShirkingLevel: 3 });
  });
  it('严催结册锁定税额，在途拨内帑只降低以后催解，实收与到报各有日期', () => {
    const k = new GovernanceKernel();
    expect(k.previewPolicy('suzhou', 'suzhou_strict_press').summaryLine).toContain('7,840');
    enact(k, 'suzhou', 'suzhou_strict_press');
    expect(k.transferNeitangToTaicang(6000).ok).toBe(true);
    k.advanceDays(20);
    expect(balances(k, 'taicang').actual).toBe(124500 + 6000);
    expect(k.transferNeitangToTaicang(6000).ok).toBe(true);
    expect(k.previewPolicy('suzhou', 'suzhou_strict_press').summaryLine).toContain('7,370');
    k.advanceDays(16);
    expect(balances(k, 'taicang').actual).toBe(124500 + 12000 + 7605);
    expect(k.buildCourtKnownSnapshot('suzhou').memorialLine2).not.toContain('7,605');
    expect(k.advanceDays(1)).toContainEqual(expect.objectContaining({ day: 76, title: '回奏入档' }));
    expect(k.buildCourtKnownSnapshot('suzhou').memorialLine2).toBe('太仓实收 7,605 两。');
    expect(k.getMemorialArchive().find(entry => entry.title === '回奏入档')?.caseRecord?.receivedDateText).toBe('三月十七');
    expect(balances(k, 'taicang').actual).toBe(124500 + 12000 + 7605);
    expect(balances(k, 'suzhou_pref').actual).toBe(32000);
  });
  it('内帑票拟用可拨余银和实际催解规则，查看本身不动账', () => {
    const k = new GovernanceKernel();
    const openVaults = k.getVaultRows();
    expect(k.previewNeitangTransfer(6000)).toEqual({ amount: 6000, efficiencyBefore: 100, efficiencyAfter: 97 });
    expect(k.getVaultRows()).toEqual(openVaults);
    expect(k.transferNeitangToTaicang(35000)).toMatchObject({ transferred: 35000 });
    expect(k.previewNeitangTransfer(6000)).toEqual({ amount: 1000, efficiencyBefore: 97, efficiencyAfter: 94 });
    expect(k.transferNeitangToTaicang(6000)).toMatchObject({ transferred: 1000 });
    expect(k.previewNeitangTransfer(6000)).toEqual({ amount: 0, efficiencyBefore: 94, efficiencyAfter: 94 });
  });
  it('1628 年御前奏疏、史源、槽位与入档文书遵守断代', () => {
    const k = new GovernanceKernel();
    expect(catalog.era_guard.allowed_treatises_1628_1636.map(b => b.title).join()).toMatch(/泰西水法/);
    const check = () => {
      const copies = regions.map(id => k.buildCourtKnownSnapshot(id));
      expect(JSON.stringify([copies, k.getMemorialArchive(), catalog.era_guard.allowed_treatises_1628_1636]))
        .not.toMatch(/天工开物|十竹斋书画谱|袁崇焕|祖氏石坊|大寿坊|大乐坊/);
      expect(JSON.stringify(copies[3])).toMatch(/毕自肃/);
      expect(JSON.stringify(copies[3])).toMatch(/朱梅/);
      expect(JSON.stringify([copies[3], k.getMemorialArchive()])).not.toMatch(/十三营|(?:积欠|欠饷|缺饷)\s*[四4]\s*月|宁远兵变/);
    };
    check();
    expect(k.buildCourtKnownSnapshot('ningyuan').vitalLamps[0]).toMatchObject({ label: '宁远营饷', value: '月饷积欠', level: 'crit' });
    expect(k.previewPolicy('ningyuan', 'ningyuan_pay_arrears').effectLine).toContain('毕自肃、朱梅按名册发饷，安抚欠饷军士');
    enact(k, 'ningyuan', 'ningyuan_pay_arrears');
    k.advanceDays(35);
    check();
    expect(k.buildCourtKnownSnapshot('ningyuan').vitalLamps[0]).toMatchObject({ label: '宁远营饷', value: '月饷已清', level: 'ok' });
  });
  it('分批推进与整段推进的事件日期、顺序、档案与账目完全一致', () => {
    const a = new GovernanceKernel(), b = new GovernanceKernel();
    for (const k of [a, b]) for (const r of regions) enact(k, r, k.buildCourtKnownSnapshot(r).proposals[0].policyId);
    expect(a.advanceDays(60)).toEqual(Array.from({ length: 60 }, () => b.advanceDays(1)).flat());
    expect(a.getMemorialArchive()).toEqual(b.getMemorialArchive());
    expect(a.getVaultRows()).toEqual(b.getVaultRows());
    for (const id of regions) expect(a.buildCourtKnownSnapshot(id)).toEqual(b.buildCourtKnownSnapshot(id));
  });
});

