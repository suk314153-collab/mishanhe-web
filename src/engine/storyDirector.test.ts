import { describe, expect, it } from 'vitest';
import { MEMORIAL_COOLDOWN_DAYS, StoryDirector, type StorySnapshot } from './storyDirector';

const snap = (day:number, extra:Partial<StorySnapshot>={}):StorySnapshot => ({ day, stability:50, cities:{ yanan:{prosperity:20,grainDays:8}, ningyuan:{prosperity:30,grainDays:20,arrearsMonths:4}, taiyuan:{prosperity:50,grainDays:30,merchantAffinity:30} }, shanhaiTroops:12000, xuanfuTroops:12000, chaharAffinity:30, ...extra });

describe('三级剧情调度', () => {
  it('Day 0..17静默，只在Day 5发飞鸽且六秒/六日后归档', () => {
    const d=new StoryDirector(); expect(d.tick(snap(4)).memorial).toBeUndefined(); const r=d.tick(snap(5));
    expect(r.couriers[0]).toMatchObject({targetNodeId:'jingshi'}); expect(r.couriers[0].text.length).toBeLessThanOrEqual(28);
    d.tick(snap(11)); expect(d.chronicles.find(x=>x.kind==='courier')?.archived).toBe(true);
  });
  it('冷却期入待批奏匣，逾三十日每封扣三稳固', () => {
    const d=new StoryDirector({storyFlags:[],chronicles:[],pendingInbox:[],lastAutoMemorialDay:100,precursors:[],resolved:[]});
    d.tick(snap(40)); const r=d.tick(snap(125)); expect(r.memorial).toBeUndefined(); expect(d.pendingInbox[0].memorial.id).toBe('zheng');
    expect(d.applyOverdueStability(snap(156))).toBe(47); expect(MEMORIAL_COOLDOWN_DAYS).toBe(55);
  });
  it('四段入城巡视均给40..60字见闻和处置按钮，皇后助饷防重复', () => {
    const d=new StoryDirector(); for(const cell of ['yanan','ningyuan','suzhou']) { const v=d.getCityVignette(cell,snap(1))!; expect(v.text.length).toBeGreaterThanOrEqual(40);expect(v.text.length).toBeLessThanOrEqual(60);expect(v.actions.length).toBeGreaterThanOrEqual(1); }
    const court=snap(1,{fiscal:{neitangSilver:4}}), v=d.getCityVignette('jingshi',court)!; expect(d.resolveVignette(v.actions[0].id,court)).toEqual({neitangGain:6,morale:12}); expect(d.resolveVignette('empress_jewels',court)).toEqual({});
  });
  it('魏案三支可改写，法办标记两批抄银', () => { const d=new StoryDirector(),m=d.tick(snap(18)).memorial!; expect(d.choose(m,'execute')).toContain('wei_executed'); expect(d.storyFlags.has('confiscation_batch_1')).toBe(true); expect(d.choose(m,'leash')).toContain('wei_leashed'); expect(d.choose(m,'suzhou')).toContain('suzhou_weaving_removed'); });
  it('郑芝龙链由Day40前兆至Day125急奏，招抚可改写', () => { const d=new StoryDirector();d.tick(snap(40)); const m=d.tick(snap(125)).memorial!; expect(m.id).toBe('zheng');expect(d.choose(m,'pacify')).toContain('zheng_pacified'); });
  it('宁远大考同时覆盖宿饱与哗变', () => { const good=new StoryDirector();good.tick(snap(105));good.tick(snap(198,{cities:{...snap(0).cities,ningyuan:{prosperity:30,grainDays:20,arrearsMonths:2}}}));expect(good.storyFlags.has('ningyuan_fed')).toBe(true);const bad=new StoryDirector();bad.tick(snap(105));bad.tick(snap(198));expect(bad.storyFlags.has('ningyuan_mutiny')).toBe(true); });
  it('湖广窗口、延安李自成应募与流贼分支', () => { const d=new StoryDirector();expect(d.tick(snap(220)).couriers).toHaveLength(2);d.tick(snap(315));d.tick(snap(405,{cities:{...snap(0).cities,yanan:{prosperity:45,grainDays:15}}}));expect(d.storyFlags.has('li_recruited')).toBe(true);const b=new StoryDirector();b.tick(snap(315));b.tick(snap(405));expect(b.storyFlags.has('bandits_14000')).toBe(true); });
  it('晋商、皮岛与己巳链覆盖危机和胜利反支', () => { const d=new StoryDirector();d.tick(snap(380));const sh=d.tick(snap(465)).memorial!;expect(d.choose(sh,'confiscate')).toContain('shanxi_confiscated');d.tick(snap(470));const p=d.tick(snap(555)).memorial!;expect(d.choose(p,'secure')).toContain('pidao_secured');d.tick(snap(615));const crisis=d.tick(snap(710)).memorial!;expect(crisis.emergency).toBe(true);const win=new StoryDirector();win.tick(snap(615));win.tick(snap(710,{chaharAffinity:60,shanhaiTroops:16000,xuanfuTroops:16000}));expect(win.storyFlags.has('jisi_victory')).toBe(true); });
  it('起居注可序列化并恢复旗标', () => { const d=new StoryDirector();d.tick(snap(5));d.storyFlags.add('x');const restored=new StoryDirector(JSON.parse(JSON.stringify(d.save())));expect(restored.storyFlags.has('x')).toBe(true);expect(restored.chronicles).toHaveLength(1); });
});
