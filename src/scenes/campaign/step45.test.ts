import { describe, expect, it } from 'vitest';
import { SandtableCampaignEngine } from '../../core/sandtableEngine';
import { troops } from './armySystem';
import { FINAL_DATE_TEXT, FINAL_DAY, NORTH_COLLAPSE_DAYS, StormDirector } from './stormDirector';

const make = () => new StormDirector(new SandtableCampaignEngine('normal_relief'));

describe('第四、五步：终局与动态态势', () => {
  it('京师失守、三处流寇会结算为败局', () => {
    const fallen = make(); fallen.world.lost.add('jingshi'); fallen.stepDay();
    expect(fallen.outcome).toMatchObject({ status: 'defeat', title: '京师陷落' });
    const bandits = make(); bandits.day = 20;
    bandits.world.effects.push(...['yanan', 'xian', 'kaifeng'].map(cell => ({ cell, kind: 'bandit' as const, strength: .85 })));
    bandits.stepDay(); expect(bandits.outcome?.status).toBe('defeat');
  });

  it('旅顺克复、北境无恙且流寇尽清在第六十五日记为「中兴之兆」里程碑，游戏继续', () => {
    const d = make(); d.day = 64; d.world.captured.add('lvshun');
    const jin = d.events.find(e => e.id === 'jin_detour')!; jin.phase = 'done';
    d.stepDay();
    expect(d.outcome).toBeNull();
    expect(d.world.milestones?.zhongxing).toBe(65);
    expect(d.rumors.at(-1)?.text).toContain('中兴之兆');
  });

  it('游戏时间与史实等长：走到崇祯十七年三月十九才结算', () => {
    expect(FINAL_DATE_TEXT).toBe('崇祯十七年三月十九');
    expect(FINAL_DAY).toBeGreaterThan(365 * 16);
    const d = make(); d.day = FINAL_DAY - 1;
    for (const ev of d.events) ev.phase = 'done';
    d.stepDay();
    expect(d.outcome).toMatchObject({ status: 'victory', title: '甲申无变 · 山河犹在', day: FINAL_DAY });
  });

  it('宣府连续失陷一季才判北线溃决', () => {
    const d = make(); d.day = 30; d.world.lost.add('xuanfu');
    for (const ev of d.events) ev.phase = 'done';
    for (let i = 0; i < NORTH_COLLAPSE_DAYS - 1; i++) { d.stepDay(); if (d.outcome) break; }
    expect(d.outcome).toBeNull();
    d.stepDay();
    expect(d.outcome).toMatchObject({ status: 'defeat', title: '北线溃决' });
  });

  it('低民心低守军邻格会被流寇外溢，高民心时不会', () => {
    const d = make(); d.world.effects.push({ cell: 'yanan', kind: 'bandit', strength: .9 });
    d.world.moraleShift.xian = -20; d.world.garrison.xian = troops(1000); d.day = 5;
    d.stepDay(); expect(d.world.effects.some(e => e.cell === 'xian' && e.kind === 'bandit')).toBe(true);
    const safe = make(); safe.world.effects.push({ cell: 'yanan', kind: 'bandit', strength: .9 }); safe.day = 5;
    safe.stepDay(); expect(safe.world.effects.some(e => e.cell === 'xian' && e.kind === 'bandit')).toBe(false);
  });

  it('旅顺空虚与关宁空虚会引发后金动态试探，并给出态势预警', () => {
    const d = make(); d.day = 14; d.world.captured.add('lvshun'); d.world.garrison.lvshun = troops(1000); d.stepDay();
    expect(d.world.armies.some(a => a.side === 'jin' && a.path.at(-1) === 'lvshun')).toBe(true);
    expect(d.threatCells()).toContainEqual(expect.objectContaining({ cell: 'lvshun', level: 'high' }));
    const frontier = make(); frontier.day = 14; frontier.world.garrison.ningyuan = troops(); frontier.world.garrison.shanhai = troops(); frontier.stepDay();
    expect(frontier.world.armies.some(a => a.side === 'jin' && a.path.at(-1) === 'ningyuan')).toBe(true);
  });
});
