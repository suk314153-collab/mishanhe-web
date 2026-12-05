import { describe, expect, it } from 'vitest';
import { SandtableCampaignEngine } from '../../core/sandtableEngine';
import { troops } from './armySystem';
import { StormDirector } from './stormDirector';

type Route = 'IDLE_COLLAPSE' | 'PURE_FARMING' | 'CAVALRY_ARTILLERY' | 'NAVY_LVSHUN_FLANK';
const make = () => new StormDirector(new SandtableCampaignEngine('normal_relief'));

/** Tests use day ticks deliberately: this is the unattended-player simulation, not a UI shortcut. */
function play(route: Route) {
  const d = make();
  const done = new Set<string>();
  const once = (id: string, fn: () => unknown) => { if (!done.has(id)) { done.add(id); fn(); } };
  for (let i = 0; i < 160 && !d.outcome; i++) {
    if (route !== 'IDLE_COLLAPSE') {
      if (route === 'PURE_FARMING') {
        once('craft', () => d.upgradeTech('craft'));
        once('navy', () => d.upgradeTech('navy'));
        once('suzhou', () => d.upgradeIndustry('suzhou'));
        once('hangzhou', () => d.upgradeIndustry('hangzhou'));
      }
      if (route === 'CAVALRY_ARTILLERY') {
        once('artillery', () => d.upgradeTech('artillery'));
        once('agri', () => d.upgradeTech('agri'));
        if (d.day >= 5) once('chahar', () => expect(d.dispatch('jingshi', 'chahar', troops(20000, 8000)).ok).toBe(true));
      }
      if (route === 'NAVY_LVSHUN_FLANK') {
        once('lvshun', () => expect(d.dispatch('dengzhou', 'lvshun', troops(3000, 0, 4000)).ok).toBe(true));
        if (d.day >= 5) once('chahar', () => expect(d.dispatch('jingshi', 'chahar', troops(20000, 8000)).ok).toBe(true));
      }
      if (d.day >= 6 && route !== 'PURE_FARMING') once('ningyuan-prep', () => d.prepare('ningyuan_arrears', 'reward'));
    }

    if (d.memorial) {
      const m = d.memorial;
      const pick = route === 'IDLE_COLLAPSE' ? undefined
        : m.eventId === 'yanan_famine' ? (route === 'NAVY_LVSHUN_FLANK' || route === 'CAVALRY_ARTILLERY' ? (m.kind === 'crisis' ? 'relief_full' : 'commend') : m.kind === 'crisis' ? 'local' : 'archive')
          : m.eventId === 'ningyuan_arrears' ? (m.kind === 'crisis' ? 'pay' : 'commend')
            : m.eventId === 'jin_detour' ? 'hold'
              : m.options[0].id;
      d.decide(pick && m.options.some(option => option.id === pick) ? pick : m.options[0].id);
    }
    d.stepDay();
  }
  return d;
}

describe('第六步：三流派完整对局平衡试跑', () => {
  it('IDLE_COLLAPSE：不拍板、不调度不会躺赢', () => {
    const d = play('IDLE_COLLAPSE');
    expect(d.outcome).toMatchObject({ status: 'defeat' });
  });

  it('PURE_FARMING：税收增长也不能替代北线军政', () => {
    const d = play('PURE_FARMING');
    expect(d.seasonTax()).toBeGreaterThan(make().seasonTax());
    expect(d.outcome).toMatchObject({ status: 'defeat' });
    expect(d.world.lost.has('xuanfu')).toBe(true);
  });

  // 游戏时间与史实等长：元年大考、提前中兴只是途中里程碑，不结束游戏
  it('CAVALRY_ARTILLERY：炮兵、察哈尔截击、赈灾与农水可稳过元年大考', () => {
    const d = play('CAVALRY_ARTILLERY');
    expect(d.world.lost.has('xuanfu')).toBe(false);
    expect(d.engine.getTechnology()).toMatchObject({ artillery: 1, agri: 1 });
    expect(d.outcome).toBeNull();
    expect(d.world.milestones?.yuannian).toBeGreaterThanOrEqual(90);
  });

  it('NAVY_LVSHUN_FLANK：水师克旅顺、留守与北线协同在第 65–70 日达成「中兴之兆」里程碑', () => {
    const d = play('NAVY_LVSHUN_FLANK');
    expect(d.world.flags.has('dongjiang_flank')).toBe(true);
    expect(d.world.captured.has('lvshun')).toBe(true);
    expect(d.world.lost.has('xuanfu')).toBe(false);
    expect(d.outcome).toBeNull();
    expect(d.world.milestones?.zhongxing).toBeGreaterThanOrEqual(65);
    expect(d.world.milestones?.zhongxing).toBeLessThanOrEqual(70);
  });
});
