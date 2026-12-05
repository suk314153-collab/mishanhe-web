import { describe, expect, it } from 'vitest';
import { SandtableCampaignEngine } from '../../core/sandtableEngine';
import { ZONE_EDGES } from '../warZoneData';
import { JIN_DETOUR, SECONDS_PER_DAY, StormDirector, type Memorial } from './stormDirector';

const FULL = ['omen', 'crisisPending', 'crisis', 'echo', 'reportPending', 'report', 'done'];

function make(scenario: 'normal_relief' | 'embezzlement_6000' = 'normal_relief') {
  return new StormDirector(new SandtableCampaignEngine(scenario));
}

/** 按现实时间走，直到条件满足（不会自动拍板） */
function runUntil(d: StormDirector, pred: () => boolean, maxDays = 200) {
  for (let i = 0; i < maxDays * 4 && !pred(); i++) {
    if (d.blocked) break;
    d.update(SECONDS_PER_DAY / 2);
  }
  return pred();
}

/** 遇到奏折就选第一个（或指定）选项，一直走到所有事件结束 */
function playThrough(d: StormDirector, picks: Record<string, string> = {}, maxDays = 200) {
  for (let i = 0; i < maxDays * 4; i++) {
    if (d.events.every(ev => ev.phase === 'done')) return true;
    if (d.memorial) {
      const m = d.memorial;
      const want = picks[m.eventId + ':' + m.kind];
      d.decide(want && m.options.some(o => o.id === want) ? want : m.options[0].id);
      continue;
    }
    if (d.speed === 0) d.setSpeed(2);
    d.update(SECONDS_PER_DAY / 2);
  }
  return false;
}

describe('时间流淌', () => {
  it('只有 停 / 1x / 2x，1.2 秒 = 1 天，没有跳天接口', () => {
    const d = make();
    expect(SECONDS_PER_DAY).toBe(1.2);
    expect(Object.getOwnPropertyNames(StormDirector.prototype).filter(n => /skip|jump/i.test(n))).toEqual([]);
    d.update(SECONDS_PER_DAY);
    expect(d.day).toBe(1);
    d.setSpeed(2);
    d.update(SECONDS_PER_DAY);
    expect(d.day).toBe(2); // 第 2 天出现延安前兆：2x 自动降回 1x
    expect(d.speed).toBe(1);
    expect(d.blocked).toBe(false);
    expect(d.engine.kernel.currentDay).toBe(41);
  });
  it('空格瞬停与恢复', () => {
    const d = make();
    d.setSpeed(2);
    d.toggleSpace();
    expect(d.speed).toBe(0);
    d.update(5);
    expect(d.day).toBe(0);
    d.toggleSpace();
    expect(d.speed).toBe(2);
  });
});

describe('三拍：起风 → 压境 → 回响', () => {
  it('前兆不暂停，压境才停，并按第 1 拍准备给出不同急奏', () => {
    const plain = make();
    expect(runUntil(plain, () => plain.blocked)).toBe(true);
    expect(plain.day).toBe(12);
    expect(plain.memorial?.eventId).toBe('yanan_famine');
    const plainIds = plain.memorial!.options.map(o => o.id);
    expect(plainIds).toContain('local');
    expect(plainIds).not.toContain('xian_grain');

    const prepped = make();
    runUntil(prepped, () => prepped.day >= 3);
    expect(prepped.prepActions('yanan').map(p => p.id)).toEqual(['xian_grain']);
    expect(prepped.prepare('yanan_famine', 'xian_grain')).toBe(true);
    runUntil(prepped, () => prepped.blocked);
    const ids = prepped.memorial!.options.map(o => o.id);
    expect(ids[0]).toBe('xian_grain');
    expect(ids).not.toContain('local');
    expect(prepped.memorial!.paragraphs.join('')).toContain('西安仓粮');
  });

  it('拍板后自动恢复流淌；内核真的拨银，银车上路', () => {
    const d = make();
    d.setSpeed(2);
    runUntil(d, () => d.blocked);
    expect(d.speed).toBe(0);
    expect(d.setSpeed(1)).toBe(false); // 急奏未批，开不了时间
    const before = d.engine.getTopLeftSummary().treasurySilver;
    d.decide('relief_full');
    expect(d.speed).toBeGreaterThan(0);
    expect(d.engine.kernel.getActiveOrders().some(o => o.regionId === 'yanan')).toBe(true);
    expect(d.engine.getTopLeftSummary().treasurySilver).toBeLessThan(before);
    runUntil(d, () => d.world.carts.some(c => c.id === 'yanan_famine_cart'));
    const cart = d.world.carts.find(c => c.id === 'yanan_famine_cart')!;
    expect(cart.path[0]).toBe('jingshi');
    expect(cart.path.at(-1)).toBe('yanan');
    expect(cart.endDay).toBeGreaterThan(cart.startDay);
  });

  it('后金与宁远同一天压境：一次只展开一份，后金先，宁远排队', () => {
    const d = make();
    playThroughUntilDay(d, 22);
    expect(d.memorial?.eventId).toBe('jin_detour');
    expect(d.queue.map(ev => ev.id)).toEqual(['ningyuan_arrears']);
    expect(d.pending()).toEqual([{ id: 'ningyuan_arrears', cell: 'ningyuan', kind: 'crisis', title: '宁远欠饷' }]);
    const jinIds = d.memorial!.options.map(o => o.id);
    expect(jinIds).toContain('abandon'); // 未增戍：孤城选项
    d.decide('hold');
    expect(d.memorial?.eventId).toBe('ningyuan_arrears');
    expect(d.speed).toBe(0); // 还有急奏，仍暂停
    d.decide('pay');
    expect(d.speed).toBeGreaterThan(0);
  });

  it('增戍宣府后，急奏改为坚守 / 迎击，并守住宣府', () => {
    const d = make();
    runUntil(d, () => d.day >= 5);
    expect(d.prepare('jin_detour', 'garrison')).toBe(true);
    playThroughUntilDay(d, 22);
    expect(d.memorial?.eventId).toBe('jin_detour');
    expect(d.memorial!.options.map(o => o.id)).toEqual(['hold', 'sortie']);
    d.decide('hold');
    d.decide('pay');
    runUntil(d, () => d.events.find(e => e.id === 'jin_detour')!.phase === 'reportPending' || d.blocked);
    expect(d.memorial?.title).toContain('宣府');
    expect(d.world.lost.has('xuanfu')).toBe(false);
  });

  it('三件大事都走完完整三拍', () => {
    const d = make();
    expect(playThrough(d)).toBe(true);
    for (const ev of d.events) expect(d.phasesOf(ev.id)).toEqual(FULL);
    const yanan = d.log.filter(r => r[0] === 'yanan_famine');
    const dayOf = (p: string) => yanan.find(r => r[1] === p)![2];
    expect(dayOf('omen')).toBeLessThan(dayOf('crisis'));
    expect(dayOf('crisis')).toBeLessThan(dayOf('report'));
  });

  it('实收有差额时，回奏引出三证查贪折，追赃后差额结案', () => {
    const d = make('embezzlement_6000');
    let report: Memorial | null = null;
    for (let i = 0; i < 800 && !report; i++) {
      const m = d.memorial;
      if (m?.eventId === 'yanan_famine' && m.kind === 'report') { report = m; break; }
      if (m) { d.decide(m.eventId === 'yanan_famine' ? 'relief_full' : m.options[0].id); continue; }
      if (d.speed === 0) d.setSpeed(2);
      d.update(SECONDS_PER_DAY / 2);
    }
    expect(report).toBeTruthy();
    expect((report as Memorial | null)?.evidence?.map(e => e.label)).toEqual(['抚臣奏销', '巡按踏勘', '驿递解册']);
    d.decide('verify');
    expect(d.engine.kernel.buildCourtKnownSnapshot('yanan').discrepancyPendingVerify).toBe(false);
  });
});

describe('地图连线', () => {
  it('后金绕道 盛京→科尔沁→察哈尔→宣府 每段都有连线', () => {
    for (let i = 0; i < JIN_DETOUR.length - 1; i++) {
      const a = JIN_DETOUR[i], b = JIN_DETOUR[i + 1];
      expect(ZONE_EDGES.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))).toBe(true);
    }
    expect(ZONE_EDGES.find(e => (e.a === 'dengzhou' && e.b === 'lvshun'))?.type).toBe('sea');
  });
});

function playThroughUntilDay(d: StormDirector, day: number) {
  for (let i = 0; i < 2000 && !(d.day >= day && d.blocked && d.memorial?.eventId !== 'yanan_famine'); i++) {
    if (d.memorial) { d.decide(d.memorial.options[0].id); continue; }
    if (d.speed === 0) d.setSpeed(2);
    d.update(SECONDS_PER_DAY / 2);
  }
}
