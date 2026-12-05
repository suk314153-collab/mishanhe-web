/** 剧情只消费由 UI/地图投喂的 CourtKnown 派生快照。 */
export const MEMORIAL_COOLDOWN_DAYS = 55;
export interface StoryCity { prosperity: number; grainDays: number; arrearsMonths?: number; troops?: number; merchantAffinity?: number; }
export interface StorySnapshot { day: number; stability: number; cities: Record<string, StoryCity>; chaharAffinity?: number; shanhaiTroops?: number; xuanfuTroops?: number; fiscal?: { neitangSilver: number }; }
export interface Chronicle { day: number; kind: 'courier' | 'memorial' | 'vignette'; title: string; text: string; archived: boolean; }
export interface Courier { text: string; targetNodeId?: string; expiresDay: number; }
export interface MemorialOption { id: string; label: string; consequence: string; ministerWhisper?: string; }
export interface StoryMemorial { id: string; day: number; title: string; cellId: string; body: string; options: MemorialOption[]; emergency?: boolean; }
export interface PendingMemorial { memorial: StoryMemorial; queuedDay: number; }
export interface CityVignette { text: string; actions: Array<{ id: string; label: string }>; }
export interface StorySave { storyFlags: string[]; chronicles: Chronicle[]; pendingInbox: PendingMemorial[]; lastAutoMemorialDay: number; precursors: string[]; resolved: string[]; }
export interface MingEndingSnapshot { shengjingRecovered:boolean; northernFrontHeld:boolean; southernRealmHeld:boolean; beijingHeld:boolean; dynastySurvives:boolean; }
export type MingEnding='restoration'|'southern_court'|'jingji_crisis'|'coal_hill';
export interface MingEndingResult { ending:MingEnding; praise:string; }
export const LATE_MING_EXAMS:ReadonlyArray<{day:number;id:string;title:string}>=[{day:711,id:'dalinhe',title:'大凌河围城'},{day:920,id:'denglai',title:'登莱兵变'},{day:1330,id:'xingyang',title:'荥阳大会'},{day:1670,id:'bingzi',title:'丙子侵朝'},{day:2440,id:'julu',title:'巨鹿督战'},{day:3570,id:'songjin',title:'松锦粮道'},{day:4810,id:'yellow_river',title:'黄河决口'},{day:5923,id:'plague',title:'京师鼠疫'}];
export function evaluateMingEnding(snapshot:MingEndingSnapshot):MingEndingResult {if(snapshot.dynastySurvives&&snapshot.shengjingRecovered&&snapshot.northernFrontHeld)return {ending:'restoration',praise:'赞曰：运回北斗，师复沈阳，纪纲再振，明祚中兴。'};if(snapshot.dynastySurvives&&snapshot.southernRealmHeld&&!snapshot.beijingHeld)return {ending:'southern_court',praise:'赞曰：南土犹完，衣冠未坠，偏安一隅，志在恢复。'};if(snapshot.dynastySurvives&&snapshot.beijingHeld)return {ending:'jingji_crisis',praise:'赞曰：京畿仅守，国步维艰，能守其常，未遑远略。'};return {ending:'coal_hill',praise:'赞曰：煤山日暮，社稷同殉，哀哉甲申，鉴在后人。'};}

/** UI 只持有这个叙事状态；它不连接任何 WorldTruth。 */
export type StoryState = StoryDirector;
export const createInitialStoryState = (saved?: StorySave) => new StoryDirector(saved);
export const advanceStoryDay = (state: StoryState, snapshot: StorySnapshot) => state.tick(snapshot);

const clip = (s: string, max: number) => s.length <= max ? s : s.slice(0, max);
const memorial = (id: string, day: number, title: string, cellId: string, body: string, options: MemorialOption[], emergency = false): StoryMemorial => ({ id, day, title, cellId, body: clip(body, 120), options, emergency });

export class StoryDirector {
  storyFlags = new Set<string>(); chronicles: Chronicle[] = []; pendingInbox: PendingMemorial[] = [];
  private lastAutoMemorialDay = -Infinity; private precursors = new Set<string>(); private resolved = new Set<string>();
  constructor(saved?: StorySave) { if (saved) { this.storyFlags = new Set(saved.storyFlags); this.chronicles = saved.chronicles; this.pendingInbox = saved.pendingInbox; this.lastAutoMemorialDay = saved.lastAutoMemorialDay; this.precursors = new Set(saved.precursors); this.resolved = new Set(saved.resolved); } }
  save(): StorySave { return { storyFlags: [...this.storyFlags], chronicles: this.chronicles.map(x => ({ ...x })), pendingInbox: this.pendingInbox.map(x => ({ ...x, memorial: { ...x.memorial } })), lastAutoMemorialDay: this.lastAutoMemorialDay, precursors: [...this.precursors], resolved: [...this.resolved] }; }
  private archive(day: number, kind: Chronicle['kind'], title: string, text: string) { this.chronicles.push({ day, kind, title, text, archived: kind !== 'courier' }); }
  private courier(day: number, text: string, targetNodeId?: string): Courier { const short = clip(text, 28); this.chronicles.push({ day, kind: 'courier', title: '飞鸽驿报', text: short, archived: false }); return { text: short, targetNodeId, expiresDay: day + 6 }; }
  archiveExpiredCouriers(day: number) { for (const c of this.chronicles) if (c.kind === 'courier' && day >= c.day + 6) c.archived = true; }
  private queueOrPresent(m: StoryMemorial): StoryMemorial | undefined { if (!m.emergency && m.day - this.lastAutoMemorialDay < MEMORIAL_COOLDOWN_DAYS) { this.pendingInbox.push({ memorial: m, queuedDay: m.day }); return; } this.lastAutoMemorialDay = m.day; this.archive(m.day, 'memorial', m.title, m.body); return m; }
  reviewPending(id: string, day: number): StoryMemorial | undefined { const index = this.pendingInbox.findIndex(x => x.memorial.id === id); if (index < 0) return; const [item] = this.pendingInbox.splice(index, 1); this.lastAutoMemorialDay = day; this.archive(day, 'memorial', item.memorial.title, item.memorial.body); return item.memorial; }
  applyOverdueStability(snapshot: StorySnapshot): number { const overdue = this.pendingInbox.filter(x => snapshot.day - x.queuedDay > 30).length; return snapshot.stability - overdue * 3; }
  getCityVignette(cellId: string, snapshot: StorySnapshot): CityVignette | undefined {
    if (cellId === 'yanan') return { text: '延安城门下，老卒解下旧袄换糠，伏地泣称妻儿已两日未食，风卷黄土过空灶，城外饥民仍排成长龙。', actions: [{ id: 'relief', label: '开仓施粥' }, { id: 'work_relief', label: '以工代赈' }] };
    if (cellId === 'ningyuan') return { text: '宁远朔风割面，戍卒抱甲望向京师，营火旁只余薄粥；他们问的不是赏，只是欠饷何时到，身后家书又催。', actions: [{ id: 'pay_arrears', label: '先发欠饷' }] };
    if (cellId === 'suzhou') return { text: '罢撤恶监后，苏州河埠灯火未歇，千家织机如雨；机户递来新绢，请准开市通商，并愿按额输纳商税。', actions: [{ id: 'open_market', label: '准许开市' }] };
    if (cellId === 'jingshi' && (snapshot.fiscal?.neitangSilver ?? 99) < 8 && !this.storyFlags.has('empress_jewels')) return { text: '京师戒严，周皇后率六宫捧出簪珥：国事至此，愿先佐军饷，望陛下勿负将士。', actions: [{ id: 'empress_jewels', label: '受纳簪珥助饷' }] };
    return undefined;
  }
  resolveVignette(actionId: string, snapshot: StorySnapshot): { neitangGain?: number; morale?: number } { if (actionId === 'empress_jewels' && !this.storyFlags.has('empress_jewels')) { this.storyFlags.add('empress_jewels'); this.archive(snapshot.day, 'vignette', '六宫助饷', '周皇后率六宫变卖簪珥助饷。'); return { neitangGain: 6, morale: 12 }; } return {}; }
  private precursor(day: number, id: string) { if (!this.precursors.has(id)) { this.precursors.add(id); this.archive(day, 'courier', '前兆', id); } }
  tick(snapshot: StorySnapshot): { couriers: Courier[]; memorial?: StoryMemorial; stability: number } {
    const { day } = snapshot; const couriers: Courier[] = []; this.archiveExpiredCouriers(day); let m: StoryMemorial | undefined;
    if (day === 5) couriers.push(this.courier(day, '户部盘库：太仓实存老银仅十八万两，九边欠饷告急', 'jingshi'));
    if (day === 18 && !this.resolved.has('wei')) m = this.queueOrPresent(this.weiMemorial(day));
    const specs: Array<[number, string]> = [[40,'zheng'],[105,'ningyuan'],[315,'yanan'],[380,'shanxi'],[470,'pidao'],[615,'jisi']];
    for (const [d, id] of specs) if (day === d) this.precursor(day, id);
    if (day === 125 && this.precursors.has('zheng')) m ??= this.queueOrPresent(this.zhengMemorial(day));
    if (day === 198 && this.precursors.has('ningyuan')) this.resolveNingyuan(snapshot);
    if (day === 220) { couriers.push(this.courier(day, '湖广秋熟米贱，六十日可半价籴粮', 'wuchang')); couriers.push(this.courier(day, '钦天监示警：秦晋连旱', 'yanan')); this.storyFlags.add('huguang_autumn_window'); }
    if (day === 405 && this.precursors.has('yanan')) this.resolveYanan(snapshot);
    if (day === 465 && this.precursors.has('shanxi')) { const city = snapshot.cities.taiyuan; if ((city?.merchantAffinity ?? 100) < 45 || this.storyFlags.has('shanxi_blackmail')) m ??= this.queueOrPresent(this.shanxiMemorial(day)); }
    if (day === 555 && this.precursors.has('pidao')) m ??= this.queueOrPresent(this.pidaoMemorial(day));
    if (day === 710 && this.precursors.has('jisi')) m ??= this.resolveJisi(snapshot);
    const late=LATE_MING_EXAMS.find(event=>event.day===day);if(late&&!this.resolved.has(late.id)){this.resolved.add(late.id);m??=this.queueOrPresent(memorial(late.id,day,late.title,'jingshi',`${late.title}奏至，军民请旨，缓急俱系朝廷一断。`,lateOptions(this.storyFlags.has('brocade_dossier')),true));}
    return { couriers, memorial: m, stability: this.applyOverdueStability(snapshot) };
  }
  private weiMemorial(day: number) { return memorial('wei', day, '定鼎首决：处置魏忠贤与苏杭织造疏', 'jingshi', '魏党根柢未除，苏杭织造亦扰民。首诛或羁縻，皆将改写朝局与库藏。', [{ id:'execute',label:'法办抄家',consequence:'两批各七万两押运；稳固+15' },{ id:'leash',label:'夺兵柄留矿税',consequence:'阉党32%，商矿税执行+30%' },{ id:'suzhou',label:'罢苏杭织造',consequence:'苏州商绅+18，30日后再议' }]); }
  private zhengMemorial(day: number) { return memorial('zheng', day, '闽海郑芝龙叩关请抚疏', 'yuegang', '郑芝龙请以舟师自效，开洋市则得银与兵，严剿则海上更乱。', [{ id:'pacify',label:'授海防游击开洋市',consequence:'-3万，水师15000归顺，月港截留解除' },{ id:'ransom',label:'勒令献船赎罪',consequence:'得船而失其心' },{ id:'suppress',label:'严旨会剿',consequence:'海贸受损' }]); }
  private shanxiMemorial(day: number) { return memorial('shanxi', day, '张家口晋商私通塞外铁粮案', 'taiyuan', '铁粮出塞，证据指向晋商。重惩、反间或留中，各有后患。', [{id:'confiscate',label:'抄家重开盐引',consequence:'+18万'},{id:'counterspy',label:'密旨反间',consequence:'+8万'},{id:'ignore',label:'留中不问',consequence:'后金+20%'}]); }
  private pidaoMemorial(day: number) { return memorial('pidao', day, '双岛风波·督师尚方剑与东江毛文龙之争', 'pidao', '东江存废牵动海防，督师请专断，岛兵则惧弃置。', [{id:'secure',label:'锦衣卫监军保皮岛',consequence:'-4万，保皮岛'},{id:'split',label:'登州水师分统',consequence:'分权缓争'},{id:'execute_mao',label:'听凭督师斩毛文龙',consequence:'埋下孔有德之乱'}]); }
  private resolveNingyuan(s: StorySnapshot) { if (this.resolved.has('ningyuan')) return; const months=s.cities.ningyuan?.arrearsMonths ?? 99; this.resolved.add('ningyuan'); if (months < 3) this.storyFlags.add('ningyuan_fed'); else { this.storyFlags.add('ningyuan_mutiny'); } }
  private resolveYanan(s: StorySnapshot) { if (this.resolved.has('yanan')) return; this.resolved.add('yanan'); const c=s.cities.yanan; if ((c?.prosperity ?? 0)>=45 && (c?.grainDays ?? 0)>=15) this.storyFlags.add('li_recruited'); else this.storyFlags.add('bandits_14000'); }
  private resolveJisi(s: StorySnapshot): StoryMemorial | undefined { if (this.resolved.has('jisi')) return; this.resolved.add('jisi'); const soldiers=(s.shanhaiTroops ?? 0)+(s.xuanfuTroops ?? 0); if ((s.chaharAffinity ?? 0)>=60 && soldiers>=32000) { this.storyFlags.add('jisi_victory'); return; } this.storyFlags.add('jisi_siege'); return this.queueOrPresent(memorial('jisi', s.day, '己巳虏骑薄都·京师戒严与督师功过急奏', 'jingshi', '八旗铁骑二万八千薄京，京师戒严；请即定守御、勤王与督师功过。', [{id:'defend',label:'坚守京师',consequence:'守城待援'},{id:'call_armies',label:'急召勤王',consequence:'调兵耗饷'},{id:'blame',label:'问督师功过',consequence:'朝局震荡'}], true)); }
  choose(m: StoryMemorial, optionId: string): string[] { const flags: string[] = []; const add=(f:string)=>{this.storyFlags.add(f);flags.push(f);}; if (m.id==='wei') { if(optionId==='execute'){add('wei_executed');add('confiscation_batch_1');add('confiscation_batch_2');} else if(optionId==='leash')add('wei_leashed'); else add('suzhou_weaving_removed'); } if(m.id==='zheng'&&optionId==='pacify')add('zheng_pacified'); if(m.id==='shanxi'&&optionId==='confiscate')add('shanxi_confiscated'); if(m.id==='pidao'){ if(optionId==='secure')add('pidao_secured'); if(optionId==='execute_mao')add('kong_unrest'); } add(`choice:${m.id}:${optionId}`); return flags; }
}
function lateOptions(hasDossier:boolean):MemorialOption[]{const options:MemorialOption[]=[{id:'hold',label:'留中再议',consequence:'暂缓施行',ministerWhisper:'群臣观望，边报未息。'},{id:'warm',label:'温旨褒勉',consequence:'勉励将士',ministerWhisper:'可安人心，未必立见功。'},{id:'stern',label:'严旨切责',consequence:'严督军前',ministerWhisper:'法度可申，亦恐离心。'},{id:'provision',label:'调拨粮饷',consequence:'转运军需',ministerWhisper:'户部称库贮日绌。'}];if(hasDossier)options.push({id:'vermilion_secret',label:'朱砂密旨',consequence:'密授锦衣卫',ministerWhisper:'暗线可用，成败难测。'});return options;}
