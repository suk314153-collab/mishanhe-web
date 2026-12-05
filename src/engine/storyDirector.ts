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
  resolveVignette(actionId: string, snapshot: StorySnapshot): { neitangGain?: number; morale?: number } {
    if (actionId === 'empress_jewels' && !this.storyFlags.has('empress_jewels')) { this.storyFlags.add('empress_jewels'); this.archive(snapshot.day, 'vignette', '六宫助饷', '周皇后率六宫变卖簪珥助饷。'); return { neitangGain: 6, morale: 12 }; }
    if ((actionId === 'relief' || actionId === 'work_relief') && !this.storyFlags.has(`vignette_${actionId}`)) { this.storyFlags.add(`vignette_${actionId}`); this.archive(snapshot.day, 'vignette', '延安抚恤', '御批垂问延安饥民，地方人心稍安。'); return { morale: 4 }; }
    if (actionId === 'pay_arrears' && !this.storyFlags.has('vignette_ningyuan')) { this.storyFlags.add('vignette_ningyuan'); this.archive(snapshot.day, 'vignette', '宁远温谕', '温旨抚慰关宁将士，待京饷唱筹给散。'); return { morale: 4 }; }
    if (actionId === 'open_market' && !this.storyFlags.has('vignette_suzhou')) { this.storyFlags.add('vignette_suzhou'); this.archive(snapshot.day, 'vignette', '苏州通商', '准苏州机户通商纳课，河埠复盛。'); return { morale: 5 }; }
    return {};
  }
  private precursor(day: number, id: string) { if (!this.precursors.has(id)) { this.precursors.add(id); this.archive(day, 'courier', '前兆', id); } }
  tick(snapshot: StorySnapshot): { couriers: Courier[]; memorial?: StoryMemorial; stability: number } {
    const { day } = snapshot; const couriers: Courier[] = []; this.archiveExpiredCouriers(day); let m: StoryMemorial | undefined;
    if (day === 5) couriers.push(this.courier(day, '户部毕自严急盘：太仓实存堪忧，九边欠饷连章告急', 'jingshi'));
    if (day === 18 && !this.resolved.has('wei')) m = this.queueOrPresent(this.weiMemorial(day));
    const specs: Array<[number, string]> = [[40,'zheng'],[105,'ningyuan'],[315,'yanan'],[380,'shanxi'],[470,'pidao'],[615,'jisi']];
    for (const [d, id] of specs) if (day === d) this.precursor(day, id);
    if (day === 125 && this.precursors.has('zheng')) m ??= this.queueOrPresent(this.zhengMemorial(day));
    if (day === 198 && this.precursors.has('ningyuan')) this.resolveNingyuan(snapshot);
    if (day === 220) { couriers.push(this.courier(day, '湖广秋熟米贱，六十日可半价籴粮', 'wuchang')); couriers.push(this.courier(day, '钦天监徐光启示警：秦晋连旱将炽', 'yanan')); this.storyFlags.add('huguang_autumn_window'); }
    if (day === 405 && this.precursors.has('yanan')) this.resolveYanan(snapshot);
    if (day === 465 && this.precursors.has('shanxi')) { const city = snapshot.cities.taiyuan; if ((city?.merchantAffinity ?? 100) < 45 || this.storyFlags.has('shanxi_blackmail')) m ??= this.queueOrPresent(this.shanxiMemorial(day)); }
    if (day === 555 && this.precursors.has('pidao')) m ??= this.queueOrPresent(this.pidaoMemorial(day));
    if (day === 710 && this.precursors.has('jisi')) m ??= this.resolveJisi(snapshot);
    const late=LATE_MING_EXAMS.find(event=>event.day===day);if(late&&!this.resolved.has(late.id)){this.resolved.add(late.id);m??=this.queueOrPresent(memorial(late.id,day,late.title,'jingshi',`${late.title}羽书驰至御前，九卿科道廷议纷纭，进止存亡俱系圣心独断。`,lateOptions(this.storyFlags.has('brocade_dossier')),true));}
    return { couriers, memorial: m, stability: this.applyOverdueStability(snapshot) };
  }
  private weiMemorial(day: number) {
    return memorial('wei', day, '钦定首决：凤阳安置魏忠贤与苏杭织造疏', 'jingshi', '御史杨维垣、钱嘉征连疏参劾魏忠贤十大罪，江南机户亦泣诉织造太监李实苛敛。雷霆抄没抑或留用矿税制衡东林，请圣裁！', [
      { id:'execute', label:'着锦衣卫阜城拿问抄家', consequence:'追缴两批逆赃各七万两充库；朝廷稳固+15，清流权重骤升', ministerWhisper:'左都御史曹于汴：逆阉伏诛，天下人心大快，然须防清流借机排挤实干边臣。' },
      { id:'leash', label:'夺司礼兵柄·留商矿税监制衡', consequence:'内廷保留32%权重，商矿税执行+30%，朝议紧绷', ministerWhisper:'司礼监曹化淳：削其爪牙而留税入，可免东林一家独大。' },
      { id:'suzhou', label:'先罢苏杭织造宽恤江南，逆案缓议', consequence:'苏州商绅亲善+18，稳住东南赋源，逆案留中待核', ministerWhisper:'户部毕自严：苏松赋甲天下，先安机户则金花银不断。' },
    ]);
  }
  private zhengMemorial(day: number) {
    return memorial('zheng', day, '闽海郑芝龙叩关请抚开洋疏', 'yuegang', '郑芝龙纵横闽粤洋面，今焚香叩关愿受朝廷招安，请给海防游击将军印、开月港东西洋引票。剿抚之间系东南岁入与海疆安危。', [
      { id:'pacify', label:'授海防游击将军·设督饷馆开洋市', consequence:'拨抚赏银3万两；收编精锐水师一万五千，月港洋税畅通', ministerWhisper:'福建巡抚熊文灿：以海寇制海寇，岁可得番银数十万两济辽饷。' },
      { id:'ransom', label:'勒令献出大福船与火炮赎罪', consequence:'暂得船炮而失海商之心，私枭仍潜外洋', ministerWhisper:'兵部王洽：虽扬朝廷天威，恐郑部阳奉阴违。' },
      { id:'suppress', label:'严旨闽粤会剿，片板不许下海', consequence:'海上兵连祸结，月港番银税路断绝', ministerWhisper:'户部毕自严：会剿糜饷巨万，更断漳泉百姓生计。' },
    ]);
  }
  private shanxiMemorial(day: number) {
    return memorial('shanxi', day, '张家口晋商私通建州铁粮大案', 'taiyuan', '锦衣卫北镇抚司缉获密账：范永斗、王登库等八家口商借互市之名，私运潞铁硝磺与江南绸缎出塞资敌，换取辽参暴利！', [
      { id:'confiscate', label:'缇骑按名拿问抄家·重开官督盐引', consequence:'抄没逆产+18万两充太仓，断后金走私铁源', ministerWhisper:'锦衣卫骆养性：人证账册俱全，雷霆籍没可一举震慑九边奸商！' },
      { id:'counterspy', label:'密旨留用暗线，以假情报反间盛京', consequence:'追罚赎银+8万两，借商路刺探皇太极虚实', ministerWhisper:'蓟辽督师：留一条暗线，或可探知八旗入寇所向。' },
      { id:'ignore', label:'投鼠忌器留中不发，免震动九边市贸', consequence:'晋商愈发肆无忌惮，后金军械补给+20%', ministerWhisper:'科道给事中：养痈遗患，塞外铁甲皆大明精铁所铸矣！' },
    ]);
  }
  private pidaoMemorial(day: number) {
    return memorial('pidao', day, '双岛惊雷：督师尚方剑与东江毛文龙去留疏', 'pidao', '东江总兵毛文龙据皮岛牵制后金腹背，然糜饷冒功、不受节制；蓟辽督师请以尚方剑便宜行事。东江存废系辽海全局！', [
      { id:'secure', label:'遣锦衣卫监军核实兵额，严旨保皮岛不撤', consequence:'拨核饷银4万两；保住东江海上牵制，禁督师擅杀大将', ministerWhisper:'内阁辅臣：毛文龙虽骄横，然皮岛在则皇太极不敢倾巢西犯！' },
      { id:'split', label:'分东江兵权归登莱水师协统', consequence:'裁抑镇将专擅，登莱与皮岛互为犄角', ministerWhisper:'工部徐光启：令孙元化以西洋火器协守登莱，可防哗变。' },
      { id:'execute_mao', label:'默许督师双岛尚方剑专断斩帅', consequence:'岛兵无主怨愤离心，埋下孔有德、耿仲明航海投金大祸', ministerWhisper:'兵科给事中：临敌擅斩大帅，东江数万辽人必生异心！' },
    ]);
  }
  private resolveNingyuan(s: StorySnapshot) { if (this.resolved.has('ningyuan')) return; const months=s.cities.ningyuan?.arrearsMonths ?? 99; this.resolved.add('ningyuan'); if (months < 3) this.storyFlags.add('ningyuan_fed'); else { this.storyFlags.add('ningyuan_mutiny'); } }
  private resolveYanan(s: StorySnapshot) { if (this.resolved.has('yanan')) return; this.resolved.add('yanan'); const c=s.cities.yanan; if ((c?.prosperity ?? 0)>=45 && (c?.grainDays ?? 0)>=15) this.storyFlags.add('li_recruited'); else this.storyFlags.add('bandits_14000'); }
  private resolveJisi(s: StorySnapshot): StoryMemorial | undefined { if (this.resolved.has('jisi')) return; this.resolved.add('jisi'); const soldiers=(s.shanhaiTroops ?? 0)+(s.xuanfuTroops ?? 0); if ((s.chaharAffinity ?? 0)>=60 && soldiers>=32000) { this.storyFlags.add('jisi_victory'); return; } this.storyFlags.add('jisi_siege'); return this.queueOrPresent(memorial('jisi', s.day, '己巳虏骑薄都：龙井关破口与京师九门戒严急奏', 'jingshi', '皇太极避开宁锦坚城，借道喀喇沁破长城喜峰口，八旗铁骑二万八千直逼通州、广渠门外！满桂、袁崇焕星夜回援，请旨立断！', [{id:'defend',label:'亲御平台犒师·令满桂与关宁军依托城炮死战',consequence:'稳住九门军心，凭红夷大炮挫敌锋芒',ministerWhisper:'孙承宗：依托京师高城重炮与关宁外线夹击，虏骑必不能久顿坚城之下！'},{id:'call_armies',label:'羽书急诏山陕秦良玉、卢象升入卫勤王',consequence:'四方劲旅星夜驰援，耗费行粮而京畿渐固',ministerWhisper:'兵部：天下勤王兵马云集，须速筹行粮安抚客军。'},{id:'blame',label:'震怒锁拿督师下诏狱问罪',consequence:'关宁将士寒心溃退，朝局剧烈震荡',ministerWhisper:'成基命叩首泣谏：敌军兵临城下而自毁长城，恐一发不可收拾！'}], true)); }
  choose(m: StoryMemorial, optionId: string): string[] { const flags: string[] = []; const add=(f:string)=>{this.storyFlags.add(f);flags.push(f);}; if (m.id==='wei') { if(optionId==='execute'){add('wei_executed');add('confiscation_batch_1');add('confiscation_batch_2');} else if(optionId==='leash')add('wei_leashed'); else add('suzhou_weaving_removed'); } if(m.id==='zheng'&&optionId==='pacify')add('zheng_pacified'); if(m.id==='shanxi'&&optionId==='confiscate')add('shanxi_confiscated'); if(m.id==='pidao'){ if(optionId==='secure')add('pidao_secured'); if(optionId==='execute_mao')add('kong_unrest'); } add(`choice:${m.id}:${optionId}`); return flags; }
}
function lateOptions(hasDossier:boolean):MemorialOption[]{const options:MemorialOption[]=[{id:'hold',label:'留中再议',consequence:'暂缓施行，静观前线变局',ministerWhisper:'内阁首辅：群臣各执一词，边报尚未明朗。'},{id:'warm',label:'温旨褒勉',consequence:'赐敕勉励将士，先安军心',ministerWhisper:'司礼监：天语温存可稳一时营伍，然粮饷仍须早筹。'},{id:'stern',label:'严旨切责',consequence:'以尚方军法严督克期进战',ministerWhisper:'都察院：法度虽申，亦恐统帅迫于严旨浪战失机。'},{id:'provision',label:'调拨粮饷',consequence:'倾太仓余力优先转输军前',ministerWhisper:'户部尚书：库贮日绌，此拨之后须速催江南金花银。'}];if(hasDossier)options.push({id:'vermilion_secret',label:'朱砂密旨',consequence:'密授锦衣卫缇骑暗线弹压',ministerWhisper:'骆养性：北镇抚司暗桩已就位，可于无声处定局。'});return options;}
