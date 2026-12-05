import { describe, expect, it, vi } from 'vitest';
import { SandtableCampaignEngine } from '../../core/sandtableEngine';
import { canUseEdge, ownerOf, power, total, troops } from './armySystem';
import { restoreCampaign, saveCampaign } from './campaignSave';
import { SECONDS_PER_DAY, StormDirector } from './stormDirector';

const make = () => new StormDirector(new SandtableCampaignEngine('normal_relief'));

/** 时间照常流淌；遇到奏折按 picks 或第一个选项拍板 */
function runDays(d: StormDirector, days: number, picks: Record<string, string> = {}) {
  const end = d.day + days;
  for (let i = 0; i < 4000 && d.day < end; i++) {
    if (d.memorial) {
      const m = d.memorial;
      const want = picks[m.eventId + ':' + m.kind] ?? picks[m.eventId];
      d.decide(want && m.options.some(o => o.id === want) ? want : m.options[0].id);
      continue;
    }
    if (d.speed === 0) d.setSpeed(2);
    d.update(SECONDS_PER_DAY / 2);
  }
}

describe('行军驻防', () => {
  it('调兵沿驿道走，到己方城并入驻军；时间照常流淌', () => {
    const d = make();
    const before = total(d.garrisonOf('xuanfu'));
    const r = d.dispatch('jingshi', 'xuanfu', troops(10000));
    expect(r.ok).toBe(true);
    expect(total(d.garrisonOf('jingshi'))).toBe(30000);
    expect(d.speed).toBeGreaterThan(0);
    runDays(d, 5);
    expect(total(d.garrisonOf('xuanfu'))).toBe(before + 10000);
    expect(d.world.armies.some(a => a.side === 'ming')).toBe(false);
  });

  it('续档后在途军令编号唯一，援军抵达后只并入一次', () => {
    const original = make();
    const beforeSource = total(original.garrisonOf('jingshi'));
    const beforeDestination = total(original.garrisonOf('xuanfu'));
    expect(original.dispatch('jingshi', 'xuanfu', troops(500)).ok).toBe(true);

    vi.stubGlobal('localStorage', { setItem: () => {} });
    try {
      const resumed = restoreCampaign(saveCampaign(original, 'normal_relief'));
      expect(resumed.dispatch('jingshi', 'xuanfu', troops(500)).ok).toBe(true);
      const orders = resumed.world.armies.filter(army => army.side === 'ming');
      expect(orders).toHaveLength(2);
      expect(new Set(orders.map(army => army.id)).size).toBe(2);
      expect(total(resumed.garrisonOf('jingshi'))).toBe(beforeSource - 1000);
      expect(total(resumed.garrisonOf('xuanfu'))).toBe(beforeDestination);

      runDays(resumed, 5);
      expect(total(resumed.garrisonOf('xuanfu'))).toBe(beforeDestination + 1000);
      expect(resumed.world.armies.some(army => army.side === 'ming')).toBe(false);
      const afterArrival = restoreCampaign(saveCampaign(resumed, 'normal_relief'));
      runDays(afterArrival, 1);
      expect(total(afterArrival.garrisonOf('xuanfu'))).toBe(beforeDestination + 1000);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('纯骑兵走得快；海路必须带水师', () => {
    const d = make();
    const horse = d.reachable('jingshi', troops(0, 5000)).find(x => x.cell === 'xuanfu')!;
    const foot = d.reachable('jingshi', troops(5000)).find(x => x.cell === 'xuanfu')!;
    expect(horse.days).toBeLessThan(foot.days);
    expect(d.dispatch('dengzhou', 'lvshun', troops(3000)).ok).toBe(false);
    expect(canUseEdge(troops(3000), 'dengzhou', 'lvshun')).toBe(false);
    // 旅顺克复后的返航同样不能把纯步骑穿过渤海。
    expect(canUseEdge(troops(3000), 'lvshun', 'dengzhou')).toBe(false);
    expect(canUseEdge(troops(3000, 0, 1000), 'dengzhou', 'lvshun')).toBe(true);
    expect(canUseEdge(troops(3000, 0, 1000), 'lvshun', 'dengzhou')).toBe(true);
    const fleet = d.reachable('dengzhou', troops(3000, 0, 4000)).find(x => x.cell === 'lvshun');
    expect(fleet).toMatchObject({ days: 6, kind: 'siege' });
  });

  it('水师只作登陆火力：陆战权重低于步卒与骑兵', () => {
    expect(power(troops(0, 0, 1000))).toBe(650);
    expect(power(troops(1000))).toBeGreaterThan(power(troops(0, 0, 1000)));
    expect(power(troops(0, 1000))).toBeGreaterThan(power(troops(1000)));
  });

  it('登州水师渡渤海奇袭旅顺，攻下后归明', () => {
    const d = make();
    expect(ownerOf(d.world, 'lvshun')).toBe('jin');
    expect(d.dispatch('dengzhou', 'lvshun', troops(3000, 0, 4000)).ok).toBe(true);
    runDays(d, 10);
    expect(d.world.captured.has('lvshun')).toBe(true);
    expect(ownerOf(d.world, 'lvshun')).toBe('ming');
    expect(total(d.garrisonOf('lvshun'))).toBeGreaterThan(0);
  });

  it('提前驻兵察哈尔，虏骑在半路被截，急奏改为截击；守住后宣府无事', () => {
    const d = make();
    runDays(d, 5, { yanan_famine: 'relief_full' });
    expect(d.dispatch('jingshi', 'chahar', troops(20000, 8000)).ok).toBe(true);
    let seen = '';
    for (let i = 0; i < 4000 && !seen; i++) {
      const m = d.memorial;
      if (m?.eventId === 'jin_detour') { seen = m.cell; break; }
      if (m) { d.decide(m.options[0].id); continue; }
      if (d.speed === 0) d.setSpeed(2);
      d.update(SECONDS_PER_DAY / 2);
    }
    expect(seen).toBe('chahar');
    expect(d.memorial!.title).toContain('察哈尔');
    expect(d.memorial!.options.map(o => o.id)).toEqual(['engage', 'hold']);
    d.decide('hold');
    runDays(d, 60);
    const jin = d.events.find(e => e.id === 'jin_detour')!;
    expect(jin.phase).toBe('done');
    expect(d.world.lost.has('xuanfu')).toBe(false);
    expect(d.phasesOf('jin_detour')).toEqual(['omen', 'crisisPending', 'crisis', 'echo', 'reportPending', 'report', 'done']);
  });

  it('截击兵少失利，虏骑继续南下，再叩宣府', () => {
    const d = make();
    runDays(d, 5);
    expect(d.dispatch('xuanfu', 'chahar', troops(2000)).ok).toBe(true);
    runDays(d, 80, { jin_detour: 'engage' });
    const phases = d.phasesOf('jin_detour');
    expect(phases.filter(p => p === 'crisis').length).toBe(2);
    expect(phases.at(-1)).toBe('done');
  });

  it('派兵剿平延安流寇', () => {
    const d = make();
    runDays(d, 13, { yanan_famine: 'local' });
    runDays(d, 8, { yanan_famine: 'archive' });
    expect(d.world.effects.some(e => e.cell === 'yanan' && e.kind === 'bandit')).toBe(true);
    expect(d.dispatch('xian', 'yanan', troops(6000, 2000)).ok).toBe(true);
    runDays(d, 9);
    expect(d.world.effects.some(e => e.cell === 'yanan' && e.kind === 'bandit')).toBe(false);
  });
});

describe('天工格物与扩产（内核结算）', () => {
  it('升级科技扣银、实时推高季度净收入；红夷炮提高明军战力', () => {
    const d = make();
    const cash = d.cash();
    const tax = d.engine.getTopLeftSummary().netSeasonTax;
    expect(d.upgradeTech('craft').ok).toBe(true);
    expect(d.cash()).toBe(cash - 10000);
    expect(d.engine.getTopLeftSummary().netSeasonTax).toBe(tax + 26000);
    const p0 = power(troops(10000), { artilleryTier: 0 });
    expect(d.upgradeTech('artillery').ok).toBe(true);
    expect(power(troops(10000), { artilleryTier: d.engine.getTechnology().artillery })).toBeGreaterThan(p0);
  });
  it('只有有产业的城能扩产，扩产推高季税', () => {
    const d = make();
    expect(d.industryOf('kaifeng')?.label).toBe('屯田水车');
    expect(d.industryOf('jinan')).toBeUndefined();
    const tax = d.engine.getTopLeftSummary().netSeasonTax;
    expect(d.upgradeIndustry('suzhou')).toMatchObject({ ok: true, level: 1, seasonTaxGain: 28000 });
    expect(d.engine.getTopLeftSummary().netSeasonTax).toBe(tax + 28000);
    expect(d.upgradeIndustry('jinan').ok).toBe(false);
  });
  it('产业二级须先有对应格物一期，且协同税额立即反映', () => {
    const d = make();
    const baseTax = d.seasonTax();
    expect(d.upgradeIndustry('suzhou')).toMatchObject({ ok: true, level: 1 });
    expect(d.upgradeIndustry('suzhou')).toMatchObject({ ok: false, error: 'TECH_LOCKED' });
    expect(d.upgradeTech('craft').ok).toBe(true);
    expect(d.industryOf('suzhou')).toMatchObject({ techTier: 1, maxLevel: 2 });
    expect(d.seasonTax()).toBe(baseTax + 28000 + 26000 + 7000);
    expect(d.upgradeIndustry('suzhou')).toMatchObject({ ok: true, level: 2 });
  });
});
