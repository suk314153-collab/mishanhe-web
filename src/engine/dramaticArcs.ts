import type { DemographicsState } from './cityDemographics';
import { revealCabinetIntegrity, type ImperialOfficer, type OfficeId } from './imperialCabinet';
import { assignResearchSlot, type ImperialResearchState } from './imperialResearch';
import type { Arsenal, MilitaryUnit } from './militaryTraining';
import type { FiscalState } from './mingFiscalModel';

/* ============================================================================
 * PART 1: 天启七年八月廿二 · 乾清宫深夜险境互动序章 (Act 0)
 * ========================================================================== */

export type PrologueChoiceStep1 = 'cold_pancake' | 'test_eunuch';
export type PrologueChoiceStep2 = 'inner_swap' | 'seize_tally';
export type PrologueChoiceStep3 = 'edict_firearms' | 'edict_relief' | 'edict_censor';

export interface PrologueChoices {
  step1: PrologueChoiceStep1;
  step2: PrologueChoiceStep2;
  step3: PrologueChoiceStep3;
}

export interface PrologueOptionDef {
  id: string;
  label: string;
  stance: string;
  dramaOutcome: string;
  gameplayBuff: string;
}

export interface PrologueBeatDef {
  id: string;
  watchTime: string;
  location: string;
  tensionLabel: string;
  bgImage: string;
  speaker: string;
  speakerRole: string;
  portrait?: string;
  text: string;
  choiceKey?: keyof PrologueChoices;
  options?: PrologueOptionDef[];
}

export const QIANQING_PROLOGUE_BEATS: ReadonlyArray<PrologueBeatDef> = [
  {
    id: 'beat_1_deathbed',
    watchTime: '天启七年八月廿二 · 二更三刻',
    location: '紫禁城 · 乾清宫暖阁',
    tensionLabel: '宫禁暗流 · 阉党环伺',
    bgImage: '/assets/prologue_qianqing.jpg',
    speaker: '大行皇帝 · 朱由校',
    speakerRole: '弥留之际执手嘱托',
    text: '龙榻药气沉沉，更漏声声催命。二十三岁的皇兄死死攥住你冰凉的手腕，喉间涌动血沫：「来……吾弟当为尧舜。恪谨忠贞，魏忠贤辈尚可任使，亦宜早图！」暖阁雕花屏风外，东厂督主魏忠贤与司礼监王体乾的蟒袍暗影正贴窗屏息。',
  },
  {
    id: 'beat_2_pancake',
    watchTime: '天启七年八月廿二 · 三更初刻',
    location: '乾清宫 · 东暖阁丹墀',
    tensionLabel: '生死一念 · 饮食防毒',
    bgImage: '/assets/prologue_qianqing.jpg',
    speaker: '司礼监掌印 · 王体乾',
    speakerRole: '捧金盘红参汤入献',
    portrait: '/assets/cutouts/minister_spy_bow.png',
    text: '殿外东厂番子提灯巡廊，佩刀铜鞘擦过汉白玉栏杆铮然作响。王体乾躬身呈上一盅热气氤氲的辽东血参汤：「信王千岁守夜劳神，九千岁特命尚膳监炖了参汤进补。」你袖底正揣着入宫前周妃亲手烙的两枚冷硬麦饼。',
    choiceKey: 'step1',
    options: [
      {
        id: 'cold_pancake',
        label: '屏退御膳，背身暗嚼袖底两枚冷麦饼',
        stance: '深沉隐忍 · 史实真迹',
        dramaOutcome: '你垂眸温言推称脾寒不思汤水，待内侍退下，独坐烛影下就着冷茶咽下干硬麦饼。魏党诸人面面相觑，竟摸不透少年新君深浅。',
        gameplayBuff: '登极底牌【深宫警觉】：朝廷初始稳固 +6，北镇抚司提前摸清首辅与司礼清廉底细',
      },
      {
        id: 'test_eunuch',
        label: '赐还参汤，盯住王体乾命其当殿先饮',
        stance: '敲山震虎 · 天威初露',
        dramaOutcome: '你指尖轻叩御案：「王公公侍疾旬月，此汤赐卿润喉。」王体乾脸色煞白、汗透重衣，战栗仰颈饮尽，大内宵小彻夜胆寒敛迹！',
        gameplayBuff: '登极底牌【天威震慑】：内廷宵小连夜吐出私蓄，大内承运库内帑实存 +6.0 万两',
      },
    ],
  },
  {
    id: 'beat_3_guards',
    watchTime: '天启七年八月廿二 · 三更四刻',
    location: '乾清宫正殿 · 龙驭宾天',
    tensionLabel: '兵权交锋 · 宿卫夺门',
    bgImage: '/assets/prologue_qianqing.jpg',
    speaker: '东厂督主 · 魏忠贤',
    speakerRole: '披绯蟒袍闯殿试探',
    portrait: '/assets/cutouts/minister_spy_stand.png',
    text: '暖阁哭声骤起又被强行按住——皇兄气绝，钟鼓司尚未发丧，魏忠贤已按剑趋入丹陛叩首：「宫禁事大！老奴已令内操太监军一万人锁闭九门，今夜请殿下暂居东暖阁，一应兵符奏章由司礼监代拟！」这是图穷匕见的试探！',
    choiceKey: 'step2',
    options: [
      {
        id: 'inner_swap',
        label: '当面温言褒勉魏忠贤，密遣曹化淳接管乾清门锁匙',
        stance: '外宽内严 · 稳渡危局',
        dramaOutcome: '你亲扶魏忠贤赐座温慰，稳住万名内操武装不致哗变；转入后殿立命信邸旧侍曹化淳悄然替换乾清门宿卫合符，兵不血刃夺回卧榻安危。',
        gameplayBuff: '登极底牌【宫禁稳渡】：太仓再获节余 +4.0 万两，朝廷稳固 +4，内外朝平稳交接',
      },
      {
        id: 'seize_tally',
        label: '当殿按剑索取兵部合符，诏英国公张惟贤陈兵承天门',
        stance: '雷霆夺军 · 乾纲早断',
        dramaOutcome: '你冷声宣内阁与英国公入宫受顾命，当场收缴东厂巡城腰牌！五军都督府宿将披甲执锐列阵承天门外，魏忠贤面如死灰俯首退却。',
        gameplayBuff: '登极底牌【京营整肃】：京师三大营与关宁军初始实练度 +8，宁远山海关军心 +6',
      },
    ],
  },
  {
    id: 'beat_4_ledger',
    watchTime: '天启七年八月廿三 · 四更残烛',
    location: '乾清宫 · 御书房黄册案',
    tensionLabel: '五月生死 · 甲申幻影',
    bgImage: '/assets/prologue_qianqing.jpg',
    speaker: '户部尚书 · 毕自严',
    speakerRole: '呈递太仓血色实底黄册',
    portrait: '/assets/cutouts/minister_civil_bow.png',
    text: '群臣暂退，烛下摊开大明真正的家底：岁入号称千六百万，扣除宗禄、空饷与豪绅隐田，实解太仓仅七百八十万两；太仓加内帑现银不过百八十三万两——只够大明喘息五个月！而宁远已缺饷四月、陕北赤地剥榆皮充饥。烛花爆裂刹那，你恍见十七年后煤山风雪孤槐，指节猛然攥紧宝玺！',
  },
  {
    id: 'beat_5_edict',
    watchTime: '崇祯元年二月初十 · 五更破晓',
    location: '奉天门丹陛 · 升殿前夕',
    tensionLabel: '朱砂用宝 · 初政定调',
    bgImage: '/assets/court_throne_bright.jpg',
    speaker: '少年天子 · 朱由检',
    speakerRole: '钦定登极第一道朱砂手敕',
    portrait: '/assets/cutouts/seal_emperor.png',
    text: '晨曦刺破紫禁云霭，奉天门下净鞭三响震彻山河！「朕非亡国之君，岂容诸臣误我社稷！」踏上金銮宝座之前，你将「皇帝行宝」重重钤向崇祯元年的第一道密敕：',
    choiceKey: 'step3',
    options: [
      {
        id: 'edict_firearms',
        label: '手敕工部徐光启与户部：「考成实学 · 先铸斑鸠火铳与清丈隐田」',
        stance: '富国强器 · 实学破局',
        dramaOutcome: '徐光启奉诏连夜开钦天历局与王恭厂炉火，江南鱼鳞清丈同步发牌！',
        gameplayBuff: '初政实效：太仓 +5.0 万两、鸟铳火药 +4,000，第 1 研发槽立即攻关「毕懋康自生火斑鸠铳」',
      },
      {
        id: 'edict_relief',
        label: '手敕户部与陕督：「急发皇粮 · 先救延安饥民与宁远缺饷戍卒」',
        stance: '抚民安边 · 止血固本',
        dramaOutcome: '八百里驿骑背插黄旗出京，常平仓粮车星夜驰援陕北与山海关！',
        gameplayBuff: '初政实效：宁远欠饷立减 8.0 万两，延安旱情缓释 1 级，延安与宁远军民心 +8',
      },
      {
        id: 'edict_censor',
        label: '手敕都察院与北镇抚司：「磨勘逆案 · 严查百官清廉与九边空饷」',
        stance: '整肃吏治 · 雷霆追赃',
        dramaOutcome: '左都御史曹于汴与锦衣卫骆养性同领密旨，满朝贪官污吏人人自危！',
        gameplayBuff: '初政实效：朝堂八席重臣真实「清廉度」全数查明，追缴首批贪墨赃银 +6.0 万两入太仓',
      },
    ],
  },
];

export const DEFAULT_PROLOGUE_CHOICES: PrologueChoices = {
  step1: 'cold_pancake',
  step2: 'inner_swap',
  step3: 'edict_firearms',
};

export interface PrologueApplyContext {
  fiscal: FiscalState;
  arsenal: Arsenal;
  training: Record<string, MilitaryUnit>;
  demographics: DemographicsState;
  research: ImperialResearchState;
  cabinet: Record<OfficeId, ImperialOfficer>;
  moraleShift: Record<string, number>;
}

/** Applies the 3 Qianqing Palace prologue choices directly to live campaign state at T0. */
export function applyPrologueChoicesToCampaign(
  choices: PrologueChoices,
  ctx: PrologueApplyContext,
): string[] {
  const logs: string[] = [];

  if (choices.step1 === 'cold_pancake') {
    ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 6);
    ctx.cabinet.grand_secretary = { ...ctx.cabinet.grand_secretary, integrityKnown: true };
    ctx.cabinet.eunuch_seal = { ...ctx.cabinet.eunuch_seal, integrityKnown: true };
    logs.push('乾清宫袖底冷饼：圣心深沉，朝廷稳固 +6');
  } else {
    ctx.fiscal.neitangSilver = Math.round((ctx.fiscal.neitangSilver + 6) * 10) / 10;
    logs.push('乾清宫赐汤震慑：内廷吐出私蓄，内帑 +6.0 万两');
  }

  if (choices.step2 === 'inner_swap') {
    ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 4) * 10) / 10;
    ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 4);
    logs.push('曹化淳暗换宫禁锁匙：平稳收权，太仓 +4.0 万两 · 稳固 +4');
  } else {
    for (const id of ['shuntian', 'ningyuan', 'shanhai']) {
      if (ctx.training[id]) {
        ctx.training[id] = {
          ...ctx.training[id],
          training: Math.min(100, ctx.training[id].training + 8),
        };
      }
    }
    ctx.moraleShift.ningyuan = (ctx.moraleShift.ningyuan ?? 0) + 6;
    ctx.moraleShift.shanhai = (ctx.moraleShift.shanhai ?? 0) + 6;
    logs.push('英国公陈兵承天门：京边三大营实练 +8 · 关宁士气 +6');
  }

  if (choices.step3 === 'edict_firearms') {
    ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 5) * 10) / 10;
    ctx.arsenal.musketsPowder += 4000;
    assignResearchSlot(ctx.research, 1, 'art_banjiu_musket', 98);
    logs.push('登极首敕实学强器：太仓 +5.0 万两 · 鸟铳 +4,000 · 第 1 槽攻关斑鸠铳');
  } else if (choices.step3 === 'edict_relief') {
    ctx.fiscal.ningyuanArrearsWan = Math.max(0, Math.round((ctx.fiscal.ningyuanArrearsWan - 8) * 10) / 10);
    if (ctx.demographics.yanan) {
      ctx.demographics.yanan.droughtSeverity = Math.max(0, ctx.demographics.yanan.droughtSeverity - 1);
    }
    ctx.moraleShift.yanan = (ctx.moraleShift.yanan ?? 0) + 8;
    ctx.moraleShift.ningyuan = (ctx.moraleShift.ningyuan ?? 0) + 8;
    logs.push('登极首敕星夜赈边：宁远欠饷 -8.0 万两 · 延安旱情缓释 · 陕辽军民心 +8');
  } else {
    const revealed = revealCabinetIntegrity(ctx.cabinet);
    for (const k of Object.keys(revealed) as OfficeId[]) {
      ctx.cabinet[k] = revealed[k];
    }
    ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 6) * 10) / 10;
    logs.push('登极首敕磨勘贪墨：八席重臣清廉全查明 · 首批追赃 +6.0 万两');
  }

  return logs;
}

/* ============================================================================
 * PART 2: 崇祯元年三大生死连环案 · 大臣当廷交锋剧本 (Act 1)
 *   Case 1: 钦定逆案（魏党清算与吏治存废）
 *   Case 2: 平台召对（袁崇焕五年复辽之诺与尚方宝剑）
 *   Case 3: 陕北兵变（刘懋裁驿、固原欠饷哗变与李自成前夜）
 * ========================================================================== */

export type GrandCaseId =
  | 'case_wei_faction'
  | 'case_yuan_platform'
  | 'case_shaanxi_mutiny'
  | 'case_jisi_siege'
  | 'case_denglai_mutiny'
  | 'case_xingyang_julu'
  | 'case_songjin_decisive'
  | 'case_southern_heir';

export interface MinisterSpeech {
  speaker: string;
  officeTitle: string;
  factionTag: string;
  stanceType: 'hawk' | 'fiscal' | 'pragmatic' | 'secret';
  portrait: string;
  line: string;
}

export interface GrandCaseVerdictOption {
  id: string;
  title: string;
  badge: string;
  effectTag: string;
  butterflyHint: string;
  unlockRequirement?: {
    flag: string;
    reason: string;
  };
  sealReceipt: string;
}

export interface GrandCaseDef {
  id: GrandCaseId;
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  unlockDay: number;
  autoPopDay: number;
  seasonTag: string;
  title: string;
  subtitle: string;
  bgImage: string;
  focusCityId: string;
  premise: string;
  causalEcho: (flags: ReadonlySet<string>) => string;
  speeches: (flags: ReadonlySet<string>) => MinisterSpeech[];
  verdicts: (flags: ReadonlySet<string>) => GrandCaseVerdictOption[];
}

export interface ThreeCasesState {
  resolvedVerdicts: Partial<Record<GrandCaseId, string>>;
  butterflyFlags: string[];
  dismissedAutoPop: GrandCaseId[];
}

export function createInitialThreeCasesState(): ThreeCasesState {
  return {
    resolvedVerdicts: {},
    butterflyFlags: [],
    dismissedAutoPop: [],
  };
}

export const CHONGZHEN_THREE_CASES: ReadonlyArray<GrandCaseDef> = [
  {
    id: 'case_wei_faction',
    order: 1,
    unlockDay: 0,
    autoPopDay: 3,
    seasonTag: '崇祯元年春 · 连环第一案',
    title: '钦定逆案：阜城自缢与三百生祠黑册',
    subtitle: '魏忠贤闻贬阜城自尽，满朝三百余名题名建祠官员当诛当留？',
    bgImage: '/assets/event_court_clash.jpg',
    focusCityId: 'jingshi',
    premise:
      '凤阳急递抵京：魏忠贤行至阜城旅店自缢，客氏伏诛。然礼部与都察院搜出全国《生祠颂德录》，六部堂官与九边督抚竟有二百六十余人列名其上！清流连章请尽数削籍治罪，度支与厂卫各执一词。',
    causalEcho: () => '此案为崇祯朝第一道分水岭：清算过猛则九边督抚人人自危，姑息养奸则东林抗旨、贪风难止。',
    speeches: () => [
      {
        speaker: '曹于汴',
        officeTitle: '左都御史 · 东林宪台',
        factionTag: '名教严惩派',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_cabinet_bow.png',
        line: '「逆阉窃柄七载，凡建生祠、称尧舜者皆无耻乱臣！臣请钦定六等逆案，二百六十一人尽数削籍拿问、籍没家产，不如此不足以雪忠魂而正乾坤！」',
      },
      {
        speaker: '毕自严',
        officeTitle: '户部尚书 · 晚明计臣',
        factionTag: '度支务实派',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_civil_bow.png',
        line: '「陛下明鉴！崔呈秀、田尔耕等首恶固当抄家济饷；然九边督抚与河漕干臣多因催办军需不得不违心署名。若一朝尽逐二百余员，辽东粮台与江南夏税谁人接手？」',
      },
      {
        speaker: '骆养性',
        officeTitle: '锦衣卫指挥使 · 北镇抚司',
        factionTag: '暗线驭官派',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_spy_bow.png',
        line: '「臣已查实崔呈秀、许显纯私邸窖银巨万，立抄可得十余万两；至于外镇边臣与山陕宗藩往来黑账，何不密留御前作把柄，令其战战兢兢戴罪效死？」',
      },
      {
        speaker: '周道登',
        officeTitle: '内阁首辅 · 中枢辅臣',
        factionTag: '持重调停派',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_cabinet_stand.png',
        line: '「老臣以为：首恶必办以平民愤，协从宜宽以安边镇。圣心一念宽严，将直接牵动七月蓟辽督师召对与秦晋藩镇大局！」',
      },
    ],
    verdicts: () => [
      {
        id: 'purge_all',
        title: '雷霆株连：钦定六等逆案，二百六十一人尽数削籍抄没',
        badge: '清流大振',
        effectTag: '太仓立收逆赃 +14.0 万两 · 朝廷稳固 +10 · 东林权重飙升',
        butterflyHint: '【连环伏笔】九边旧帅人人自危，将导致第二案「平台召对」袁崇焕强索重饷与尚方剑！',
        sealReceipt: '诏下六科廊张榜天下，二百六十一名祠颂官员尽数革职抄没，太仓入银十四万两，然九边旧将皆凛凛自危。',
      },
      {
        id: 'core_only',
        title: '只诛首恶：严抄魏崔十虎充饷，外镇督抚留任戴罪办差',
        badge: '循名责实',
        effectTag: '太仓实收逆赃 +9.5 万两 · 八席清廉全查明 · 边政运转不辍',
        butterflyHint: '【连环伏笔】保住干臣账目完整，为第二案「平台召对」解锁毕自严与徐光启【实核辽饷配巨炮】良策！',
        sealReceipt: '圣裁只办魏忠贤、崔呈秀等首恶十虎，追银九万五千两入太仓；九边督抚感泣戴罪视事，度支账册井然。',
      },
      {
        id: 'blackbox_leash',
        title: '密匣悬顶：秘收生祠黑账制衡百官，留部分商税内监括银',
        badge: '帝术制衡',
        effectTag: '内帑 +8.0 万两 · 太仓 +4.5 万两 · 民心微降 -2',
        butterflyHint: '【连环伏笔】北镇抚司握住宗藩勋戚把柄，将在第三案「陕北兵变」解锁【密旨逼秦晋藩王吐银八万赈饥】特权！',
        sealReceipt: '大内密收生祠黑册锁入御前暗匣，内帑与太仓并收十二万五千两，满朝勋戚藩王皆有把柄在御前。',
      },
    ],
  },
  {
    id: 'case_yuan_platform',
    order: 2,
    unlockDay: 6,
    autoPopDay: 8,
    seasonTag: '崇祯元年夏 · 连环第二案',
    title: '平台召对：袁崇焕「五年复辽」之诺与尚方剑',
    subtitle: '督师慷慨立下五年全辽可复豪言，索要四部应手与生杀专断之权！',
    bgImage: '/assets/court_throne_bright.jpg',
    focusCityId: 'ningyuan',
    premise:
      '七月平台暖阁召对，新授兵部尚书兼蓟辽督师袁崇焕戎装入见，声震殿瓦：「陛下诚给臣便宜行事之权，户、工、兵、吏四部俱应臣手，臣五年之内，全辽可复！」天子大喜欲起立，殿下重臣却骤起激辩！',
    causalEcho: flags =>
      flags.has('wei_purge_all')
        ? '【受第一案影响】因逆案株连甚广，言官狂热催督师立军令状，袁崇焕亦因辽镇旧将不安而索饷更急（专饷需求增至 8.5 万两）！'
        : flags.has('wei_core_only')
          ? '【受第一案影响】因第一案留用度支边臣，毕自严与徐光启已联手核清关宁实账，解锁低耗高效的「宁锦火炮协防实约」！'
          : '【受第一案影响】内廷暗桩回报东江毛文龙与关宁将门素有嫌隙，须严防督师假尚方剑专断酿祸。',
    speeches: flags => [
      {
        speaker: '袁崇焕',
        officeTitle: '兵部尚书 · 蓟辽督师',
        factionTag: '五年复辽军令',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_war_bow.png',
        line: '「边臣在外最苦朝议掣肘！若户部不欠臣饷、工部不缺臣器、兵吏二部不阻臣用人，再赐臣尚方宝剑得以节制东江毛文龙，臣愿立五年全辽可复之军令状！」',
      },
      {
        speaker: '孙承宗',
        officeTitle: '太傅前督师 · 帝师硕辅',
        factionTag: '老成谋国派',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_cabinet_stand.png',
        line: '「崇焕英气太露，五年复辽乃大言欺圣聪也！皇太极兵精粮足，当以关宁锦步步屯田、凭坚城重炮困之。陛下若当殿坐实五年之期，他日少有顿挫，言官必借此杀崇焕！」',
      },
      {
        speaker: '毕自严',
        officeTitle: '户部尚书 · 晚明计臣',
        factionTag: '国库止血派',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_civil_bow.png',
        line: flags.has('wei_purge_all')
          ? '「万万不可轻许！逆案之后边镇交接混乱，督师开口便索专饷八万五千两现银！若一笔掏空太仓，入秋陕北延安赤地千里，拿甚么救秦晋数百万生灵？！」'
          : '「督师欲岁耗辽饷四百八十万两！今太仓五月见底，若倾天下膏血独喂关宁一镇，一旦陕北灾荒兵变，朝廷必陷两线断炊绝境！」',
      },
      {
        speaker: '徐光启',
        officeTitle: '工部侍郎 · 钦天实学',
        factionTag: '火器守关派',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_civil_stand.png',
        line: '「守辽靠实器不靠空言！臣请驳回五年虚诺，改为工部赶调西洋红夷巨炮与斑鸠火铳配发宁远、山海关，并严旨皮岛东江镇只许核饷、不许督师擅斩大帅！」',
      },
    ],
    verdicts: flags => {
      const swordCost = flags.has('wei_purge_all') ? 8.5 : 7.5;
      const pactCost = flags.has('wei_core_only') ? 3.0 : 4.5;
      return [
        {
          id: 'grant_sword',
          title: '全权付托：赐尚方宝剑与便宜四部，立「五年复辽」军令状',
          badge: '豪赌辽东',
          effectTag: `太仓立拨专饷 -${swordCost.toFixed(1)} 万两 · 宁远山海关士气 +12 · 驻军实练 +10`,
          butterflyHint: '【连环伏笔】太仓现银大幅抽调关外，将令第三案「陕北裁驿与欠饷兵变」陷入国库捉襟见肘的惊险高压！',
          sealReceipt: `天子解佩剑亲授袁崇焕，特拨太仓现银 ${swordCost.toFixed(1)} 万两出山海关！关宁将士欢呼雷动，然户部银库骤空，陕北急报已至午门。`,
        },
        {
          id: 'pragmatic_pact',
          title: '循名责实：驳回五年虚言，钦定「守宁锦·保皮岛·配巨炮」三约',
          badge: flags.has('wei_core_only') ? '第一案联动减耗' : '稳健良策',
          effectTag: `太仓仅拨 -${pactCost.toFixed(1)} 万两 · 红夷炮车 +1,200 · 鸟铳 +5,000 · 严禁擅杀岛帅`,
          butterflyHint: '【连环伏笔】既稳住宁锦防线与东江掎角，又为第三案「陕北兵变」保住宝贵的太仓救灾本金！',
          sealReceipt: '圣谕切戒督师勿夸五年海口，以守宁锦、协皮岛为实绩，工部立调红夷巨炮百尊出关，朝野皆服圣明。',
        },
        {
          id: 'split_command',
          title: '裁饷分权：严核关宁虚冒兵额，分拨兵权予满桂、赵率教互制',
          badge: '节流控将',
          effectTag: '太仓仅支 -1.5 万两 · 朝廷稳固 +4 · 关宁将门微怨（宁远士气 -4）',
          butterflyHint: '【连环伏笔】国库留足余粮应对第三案陕北灾变，但辽西祖氏将门心生芥蒂，前线须勤加操练补足战力。',
          sealReceipt: '旨下分大同总兵满桂协防关门、严核辽镇空额，省下巨万库银留备中原荒政。',
        },
      ];
    },
  },
  {
    id: 'case_shaanxi_mutiny',
    order: 3,
    unlockDay: 13,
    autoPopDay: 15,
    seasonTag: '崇祯元年秋 · 连环第三案',
    title: '陕北惊雷：刘懋裁驿、固原哗变与李自成前夜',
    subtitle: '为凑辽饷裁撤驿站，米脂驿卒李自成等数万精壮失业，与欠饷饥兵一触即合！',
    bgImage: '/assets/city_bleak.jpg',
    focusCityId: 'yanan',
    premise:
      '八百里加急染血撞入西华门：陕北赤地千里、人相食！兵科给事中刘懋奏请「裁撤天下驿站岁省银六十万两」，致使米脂银川驿卒李自成等数万精悍壮丁断绝生路，恰逢固原、延安戍卒缺饷鼓噪，三股烈火即将在黄土高原轰然引爆！',
    causalEcho: flags => {
      const parts: string[] = [];
      if (flags.has('platform_sword')) {
        parts.push('第二案全权拨付关宁巨饷，令户部救陕现银吃紧');
      } else {
        parts.push('第二案严控辽饷虚耗，太仓尚有余力统筹西顾');
      }
      if (flags.has('wei_blackbox_leash')) {
        parts.push('第一案密留的厂卫黑匣在此刻派上奇用——可奉密旨直逼西安秦王府、太原晋王府开仓捐银八万两！');
      }
      return '【前两案因果汇流】' + parts.join('；');
    },
    speeches: flags => [
      {
        speaker: '刘懋',
        officeTitle: '兵科给事中 · 言路省银派',
        factionTag: '裁驿充饷论',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_cabinet_bow.png',
        line: '「国家大患独在辽东建州！天下驿站冗卒虚耗邮传银六十万两，一刀裁撤便可尽充关宁军饷！至于陕北些许失业驿卒与饥民啸聚，令巡抚发兵捕斩便是！」',
      },
      {
        speaker: '孙传庭',
        officeTitle: '秦督干臣 · 知兵铁腕',
        factionTag: '痛陈燎原祸',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_war_stand.png',
        line: '「亡国之言！陕北驿卒与固原逃兵皆弯弓走马之边塞青壮，绝非江南柔弱饥民！今日贪省六十万驿站银将其逼上梁山，明岁朝廷便要耗一千万两剿饷去填河南湖广的滔天血海！」',
      },
      {
        speaker: '毕自严',
        officeTitle: '户部尚书 · 晚明计臣',
        factionTag: '两线统筹账',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_civil_bow.png',
        line: flags.has('platform_sword')
          ? '「孙公所言字字见血！然平台召对刚拨走关宁巨饷，太仓现银紧绷，若要停裁陕驿并设厂招安饥卒，非动用五万两专款或勒令秦晋藩王助赈不可！」'
          : '「幸赖陛下在平台召对未许辽镇无度索饷，太仓尚存周转之资！此时花五万两把延安、榆林失业驿卒编入官屯营伍，实乃一本万利之治本良策！」',
      },
      {
        speaker: '骆养性',
        officeTitle: '锦衣卫指挥使 · 北镇抚司',
        factionTag: flags.has('wei_blackbox_leash') ? '黑匣逼捐已就绪' : '宗藩积粟密报',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_spy_bow.png',
        line: flags.has('wei_blackbox_leash')
          ? '「启奏陛下！西安秦王府、太原晋王府窖银百万、仓粟陈腐，而第一案所留宗藩违制黑账正在御匣！臣请奉密旨持黑匣宣谕二王，必令其乖乖献银八万两救陕！」'
          : '「臣探得西安秦藩与山西晋藩仓廒堆积如山，然若无第一案黑账拿捏，强逼宗室开仓恐惹宗人府鼓噪，须圣心权衡。」',
      },
    ],
    verdicts: flags => {
      const hasBlackbox = flags.has('wei_blackbox_leash');
      return [
        {
          id: 'enlist_postmen',
          title: '停裁陕驿·招安入屯：发银 5 万两收编李自成等精壮入延安官屯军',
          badge: '掐灭流寇火种',
          effectTag: '耗银 5.0 万两 · 延安榆林旱情立降 · 流民尽归在册青壮 (+3.6万) · 延安驻军 +3,000',
          butterflyHint: '【十年国运改写】米脂驿卒李自成与固原饥兵领饷归营，陕北流寇大起义从源头消弭（载入《崇祯起居注》· 米脂归屯卷）！',
          sealReceipt: '圣旨星夜传檄三秦：罢刘懋裁驿谬议，发五万两开十座大粥厂，米脂驿卒李自成等三千精壮应募编入延安边屯，三秦欢声雷动！',
        },
        {
          id: 'force_princes',
          title: hasBlackbox
            ? '黑匣逼捐（第一案联动）：锦衣卫持黑账勒令秦晋二藩献银 8 万两修渠赈陕'
            : '皇权劝捐：遣钦差持节强令秦晋藩王开仓平粜，以工代赈浚泾渭渠',
          badge: hasBlackbox ? '黑匣奇效·净赚赈银' : '损上益下',
          effectTag: hasBlackbox
            ? '太仓净增 +4.0 万两 · 延安西安农业永久 +8 · 旱情降级 · 民心 +10'
            : '耗银 2.0 万两 · 延安西安农业永久 +8 · 民心 +8 · 宗室微怨（稳固 -4）',
          butterflyHint: '【连环伏笔】引泾渭渠水灌溉旱塬，永久抬升关中与陕北岁产粮石上限！',
          sealReceipt: hasBlackbox
            ? '骆养性捧御前黑匣抵西安、太原，秦晋二王汗流浃背，立开藩库献银八万两！四万两修成泾渭抗旱大渠，四万两解归太仓！'
            : '钦差持节开秦晋藩仓平粜，数万饥民以工代赈疏通泾渭支渠，陕北旱象大缓！',
        },
        {
          id: 'iron_suppress',
          title: '执意裁驿省银：照准刘懋疏，裁驿岁省 6 万两充库并铁腕弹压饥卒',
          badge: '饮鸩止渴',
          effectTag: '太仓立得裁驿银 +6.0 万两 · 延安榆林流民激增 +4.5 万 · 陕北民心 -12',
          butterflyHint: '【高危警讯】省下眼前六万两，却令数万失业边卒驿丁逃入北山啸聚，陕北烽火随时燎原！',
          sealReceipt: '裁驿令下，太仓虽入账六万两，然米脂、安塞失业驿卒与溃兵乘夜斩关啸聚北山，陕西告急羽书雪片飞来！',
        },
      ];
    },
  },
  {
    id: 'case_jisi_siege',
    order: 4,
    unlockDay: 20,
    autoPopDay: 25,
    seasonTag: '崇祯二年冬 · 连环第四案',
    title: '己巳薄都：广渠门血战、反间疑云与袁崇焕去留',
    subtitle: '皇太极绕道喜峰口兵临北京城下，逃回太监密告督师通虏，当殿拿问抑或疑人不用？',
    bgImage: '/assets/event_camp_audit.jpg',
    focusCityId: 'jingshi',
    premise:
      '崇祯二年十月，皇太极避开宁锦坚城，借道喀喇沁突破长城龙井关、喜峰口，八旗铁骑直逼北京广渠门外！袁崇焕、祖大寿千里驰援浴血鏖战，然城外戚畹庄园被焚、怨声载道，自虏营逃归之杨太监更泣告「亲闻后金与袁督师密约议和」！',
    causalEcho: flags => {
      const notes: string[] = [];
      if (flags.has('platform_sword')) {
        notes.push('第二案既赐尚方宝剑，袁崇焕已于双岛擅斩皮岛帅臣毛文龙，满朝科道皆执此大罪力主立毙袁崇焕');
      } else if (flags.has('platform_pact')) {
        notes.push('第二案严旨保住皮岛并配发红夷巨炮，此刻东江水师正袭扰辽南牵制敌后，九门城炮亦严阵以待');
      } else {
        notes.push('第二案分权核饷，大同总兵满桂已统精骑驻守德胜门外协同迎战');
      }
      if (flags.has('shaanxi_enlisted')) {
        notes.push('第三案收编三秦驿卒入屯，陕督孙传庭无后顾之忧，正遣秦军劲旅星夜渡河勤王！');
      } else if (flags.has('shaanxi_suppressed')) {
        notes.push('第三案强裁陕驿激起北山烽火，秦晋兵马深陷剿匪泥潭，西路勤王断绝！');
      }
      return '【前三案因果总爆发】' + notes.join('；');
    },
    speeches: flags => [
      {
        speaker: '温体仁',
        officeTitle: '礼部尚书 · 攻讦严鞫派',
        factionTag: flags.has('platform_sword') ? '执擅杀岛帅铁证' : '主锁拿诏狱',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_cabinet_bow.png',
        line: flags.has('platform_sword')
          ? '「袁崇焕前在双岛矫诏擅杀毛文龙以自断东江左臂，今虏骑越蓟镇如入无人之境，彼反请率辽兵入北京内城休整——分明是引狼入室、城下胁和！臣请立缚下诏狱寸磔！」'
          : '「城外勋戚庄田尽成焦土，逃归内侍言之凿凿！袁崇焕拥关宁重兵不于蓟州死堵，直退至都门之下索粮索衣，其心叵测，不可不防！」',
      },
      {
        speaker: '袁崇焕',
        officeTitle: '蓟辽督师 · 披甲血辩',
        factionTag: '千里倍道驰援',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_war_bow.png',
        line: '「陛下明察！臣自宁远星夜绝尘两日夜先虏骑抵广渠门，士卒露立风雪中血战十合！臣请令疲卒入外城罗城依墙布营，与城头红夷大炮成掎角之势，皇太极必不敢攻！」',
      },
      {
        speaker: '孙承宗',
        officeTitle: '帝师太傅 · 临危柱石',
        factionTag: '力破皇太极反间',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_cabinet_stand.png',
        line: '「杨太监之言乃皇太极袭用三国周瑜蒋干之拙劣反间耳！今大敌当前，若当殿锁拿督师，城外祖大寿一万五千关宁铁骑立时惊溃毁关东逃，谁与满桂共守京师九门？！」',
      },
      {
        speaker: '毕自严',
        officeTitle: '户部尚书 · 军需统筹',
        factionTag: flags.has('shaanxi_enlisted') ? '秦晋援兵将至' : '九门行粮告急',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_civil_bow.png',
        line: flags.has('shaanxi_enlisted')
          ? '「户部已备妥热汤战袄犒劳关宁与满桂诸营，且陕西孙传庭抚定驿卒后已发精兵渡河东援！只须稳住关宁军心内外夹击，虏骑粮尽必退！」'
          : '「九门戒严米珠薪桂，若关宁军一溃，单靠京营断难独支！万望陛下以社稷安危为重，切莫临阵易帅自乱阵脚！」',
      },
    ],
    verdicts: flags => {
      const hasPact = flags.has('platform_pact');
      const hasShaanxiAid = flags.has('shaanxi_enlisted');
      const cost = hasPact ? 3.5 : 5.5;
      return [
        {
          id: 'trust_and_counterattack',
          title: '识破反间·亲御平台赐貂裘暖酒：命孙承宗统九门巨炮与袁崇焕满桂合击',
          badge: hasPact ? '二案巨炮联动大捷' : '疑人不用',
          effectTag: `耗犒师银 -${cost.toFixed(1)} 万两 · 京师宁远士气 +14 · 缴获八旗战马 +3,000${hasShaanxiAid ? ' · 秦军协防稳固 +8' : ''}`,
          butterflyHint: '【连环伏笔】保住关宁与东江军心不散，将令第五案「吴桥与登莱火器兵变」叛军孤立无援、孙元化炮营完好！',
          sealReceipt: '天子亲解御披貂裘覆于袁崇焕肩头，广渠门城头红夷巨炮齐发，关宁铁骑与满桂军乘势掩杀，皇太极折损精骑狼狈北遁！',
        },
        {
          id: 'relieve_keep_alive',
          title: '夺职留命·诏帝师孙承宗星夜接掌关宁兵符，令袁崇焕白衣戴罪守西直门',
          badge: '老成稳局',
          effectTag: '耗抚军银 -3.0 万两 · 朝廷稳固 +6 · 稳住祖大寿铁骑不溃（山海关士气 +5）',
          butterflyHint: '【连环伏笔】既平息京师言路哗然，又避免辽兵惊溃；然拨往山东登莱的东江客军孔有德部仍存缺饷隐忧。',
          sealReceipt: '圣旨罢袁崇焕督师印信留营戴罪立功，七十老臣孙承宗连夜驰赴山海关抚定祖大寿部，九门转危为安。',
        },
        {
          id: 'imprison_yuan',
          title: '震怒锁拿·当殿缚袁崇焕下锦衣卫诏狱定磔刑，籍其家以谢天下',
          badge: '自毁长城',
          effectTag: '平息京师浮议（稳固 +4） · 抄家仅余薄产 · 祖大寿惊惧毁关东逃（宁远山海关士气 -14）',
          butterflyHint: '【致命伏笔】辽东与皮岛旧卒彻底寒心兔死狐悲！孔有德、耿仲明将在第五案裹挟数万怨卒悍然发动「登莱红夷火炮大叛乱」！',
          sealReceipt: '锦衣校尉当殿摘去袁崇焕冠带锁入诏狱，城外祖大寿闻讯魂飞魄散，率一万五千关宁铁骑斩山海关狂奔出塞，辽左震动！',
        },
      ];
    },
  },
  {
    id: 'case_denglai_mutiny',
    order: 5,
    unlockDay: 28,
    autoPopDay: 33,
    seasonTag: '崇祯五年春 · 连环第五案',
    title: '登莱惊变：孔有德倒戈、孙元化去留与红夷巨炮截海战',
    subtitle: '吴桥风雪一只鸡激变辽东客军，二十尊西洋红夷大炮与铸炮秘术濒临渡海资敌！',
    bgImage: '/assets/city_port_bright.jpg',
    focusCityId: 'dengzhou',
    premise:
      '崇祯四年冬至五年春，奉调北援的东江旧将孔有德、耿仲明行至山东吴桥断粮逢雪，一卒偷食豪绅王象春家鸡遭穿箭游营羞辱，遂掉头反攻陷落西洋火器重镇登州！城中二十余尊泰西红夷巨炮、三百名佛郎机与明廷铸炮匠师落入叛手，快船已驶向庙岛群岛暗通盛京皇太极！',
    causalEcho: flags => {
      if (flags.has('jisi_imprison_yuan')) {
        return '【第四案惨痛回响】因袁崇焕下狱磔死，辽东与东江旧卒本就人人自危，孔有德振臂一呼应者云集，叛军急欲携二十尊红夷巨炮航海投奔皇太极！';
      }
      if (flags.has('jisi_victory') && flags.has('platform_pact')) {
        return '【二、四案良性回响】因关宁大捷且皮岛秩序井然，登州水师主力拒不从贼，孙元化已预先炸毁半数火药库并死守海口船坞！';
      }
      return '【前四案因果收束】登莱乃徐光启与高徒孙元化十年心血筑就的西洋火器母本基地，此战成败直接决定红夷巨炮归大明抑或归八旗！';
    },
    speeches: flags => [
      {
        speaker: '徐光启',
        officeTitle: '文渊阁大学士 · 钦天实学泰斗',
        factionTag: '泣血保奏西法火器',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_civil_stand.png',
        line: '「老臣摘冠叩血泣奏！孙元化乃大明通晓泰西几何弹道与铁芯铜炮第一奇才，只因体恤辽人误倡招抚致失登州！若附和言官杀元化、废西法，大明再无人能铸红夷新炮，老臣愿以残生抵元化死罪！」',
      },
      {
        speaker: '温体仁',
        officeTitle: '建极殿大学士 · 严刑驭下派',
        factionTag: '按律当斩谢言路',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_cabinet_bow.png',
        line: '「封疆失守、重器资敌，国法岂容徇私师门之情？！孙元化笃信泰西奇技与辽东叛卒，不斩首西市何以儆天下巡抚？至于孔有德区区叛寇，令山东陆师慢慢围困自毙足矣！」',
      },
      {
        speaker: '朱大典',
        officeTitle: '山东督剿干臣 · 莱州死守',
        factionTag: '急锁庙岛断海路',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_war_stand.png',
        line: flags.has('jisi_imprison_yuan')
          ? '「万万不可只围陆路而漏海口！因前番诏狱之事辽卒死心塌地欲投建州，一旦放孔有德驾大福船载红夷巨炮与铸炮工匠渡过渤海，皇太极从此便有轰塌宁远锦州之灭国利器！」'
          : '「莱州知府与将士正浴血死顶叛军重炮轰城！破贼关键全在渤海水道——必先发天津、旅顺水师铁索横绝庙岛洋面，夺船抢炮，令其插翅难渡辽海！」',
      },
      {
        speaker: '毕自严',
        officeTitle: '户部尚书 · 山东籍产清核',
        factionTag: '追责吴桥豪绅',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_civil_bow.png',
        line: '「兵变祸根亦在山东豪绅王氏闭籴绝粮、逼辱客军！臣请一面拨饷助水师锁海夺炮，一面严追吴桥豪右欺军瞒田之罪，罚没其家资以充山东剿抚军需！」',
      },
    ],
    verdicts: flags => {
      const seaCost = flags.has('jisi_victory') ? 3.5 : flags.has('jisi_imprison_yuan') ? 6.5 : 5.0;
      return [
        {
          id: 'save_sun_blockade_sea',
          title: '锁海夺炮·赦才赎功：调津旅水师死封庙岛全歼叛船，免孙元化死罪入军器局铸炮',
          badge: '保住大明火器命脉',
          effectTag: `耗水陆军费 -${seaCost.toFixed(1)} 万两 · 夺回红夷炮车 +2,400、鸟铳 +10,000 · 永久解锁第 3 研发槽`,
          butterflyHint: '【扭转乾坤】孔有德渡海船队尽没于渤海，皇太极终不得红夷铸炮真传；徐光启、孙元化与宋应星三席科研火力全开！',
          sealReceipt: '津旅水师大福船火攻封死登州海口，二十余尊西洋红夷巨炮与全体炮匠完璧归明！孙元化白衣入王恭厂戴罪督铸，钦天第 3 研发槽正式开启！',
        },
        {
          id: 'punish_gentry_pacify_troops',
          title: '惩绅抚卒·分化瓦解：抄罚吴桥欺军豪绅充饷，招安耿仲明部、革孙元化职留营',
          badge: '以绅养兵',
          effectTag: '太仓净得罚没银 +3.5 万两 · 登州济南在册青壮 +2.4 万 · 商业农业 +6 · 稳固 -3',
          butterflyHint: '【务实止损】平息山东客军与地方积怨、补充齐鲁丁口，保住大半西洋火器不失。',
          sealReceipt: '钦差严办吴桥豪右罚银助饷，登州城内辽卒感泣开门缚首恶请降，齐鲁大地化干戈为农桑。',
        },
        {
          id: 'execute_sun_lose_cannons',
          title: '顺从言路·斩孙元化于西市立威，仅令陆师缓围登州而不封渤海水道',
          badge: '史实悲剧重演',
          effectTag: '朝廷言路快意（稳固 +8） · 省水师银 · 孔有德携红夷重炮渡海投金（天下烽烟 +18%）',
          butterflyHint: '【灭顶隐患】孙元化血溅西市、徐光启痛哭病倒；孔有德携「天佑助威大将军」红夷重炮航海归附皇太极，八旗攻城战力暴涨！',
          sealReceipt: '西市刀落，大明痛失火器奇才；登州外洋百艘叛船乘夜扬帆直抵旅顺投降皇太极，建州八旗自此铸成重炮乌真超哈营！',
        },
      ];
    },
  },
  {
    id: 'case_xingyang_julu',
    order: 6,
    unlockDay: 36,
    autoPopDay: 42,
    seasonTag: '崇祯八至十一年 · 连环第六案',
    title: '荥阳巨鹿：十三家流寇东突、杨嗣昌加饷与卢象升天雄军绝境',
    subtitle: '南线群寇会聚荥阳窥伺皇陵，北线清骑直逼巨鹿，救卢象升抑或加征练饷？',
    bgImage: '/assets/city_central_bright.jpg',
    focusCityId: 'luoyang',
    premise:
      '大明腹背同焚！南线各路流寇会聚河南荥阳议定「分兵定向」东突江淮；北线清军多尔衮再度毁墙入塞直逼畿南巨鹿贾庄！督师尚书卢象升麻衣草履率「天雄军」浴血死堵，然阁部杨嗣昌与总监太监高起潜暗主对清议和，竟卡扣天雄军火药粮草、拥关宁铁骑坐视不救，更奏请向天下百姓加征「剿饷、练饷」七百三十万两！',
    causalEcho: flags => {
      const notes: string[] = [];
      if (flags.has('shaanxi_enlisted')) {
        notes.push('第三案已收编米脂李自成入延安官屯，荥阳大会痛失闯将精锐，中原寇势减半，救卢象升无需额外横征练饷');
      } else {
        notes.push('第三案流寇火种未灭，高迎祥、李自成、张献忠合兵二十万席卷豫皖，中原剿饷吃紧');
      }
      if (flags.has('denglai_cannons_saved')) {
        notes.push('第五案保住孙元化与西洋火器局，神机火铳与子母炮随时可拨付天雄军反击多尔衮！');
      }
      return '【前五案因果交汇】' + notes.join('；');
    },
    speeches: flags => [
      {
        speaker: '卢象升',
        officeTitle: '兵部尚书总督援兵 · 天雄军统帅',
        factionTag: '麻衣泣血死战',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_war_stand.png',
        line: '「臣服父丧麻衣立阵前，誓与畿南百姓共存亡，绝不言城下秘和之耻！今高起潜握关宁精骑驻鸡泽距臣仅五十里而坐视不救，兵部又断臣火药——臣五千天雄义士纵流尽最后一滴血，陛下忍见畿辅糜烂乎？！」',
      },
      {
        speaker: '杨嗣昌',
        officeTitle: '夺情入阁掌兵部 · 四正六隅派',
        factionTag: '主开剿饷练饷',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_cabinet_bow.png',
        line: '「安内必先缓外！清骑入塞不过掳掠即归，若拿关宁最后精骑与多尔衮硬拼，万一有失谁守山海关？当务之急乃准臣开征『剿饷、练饷』募兵十万，以四正六隅十面张网先清中原群寇！」',
      },
      {
        speaker: '高起潜',
        officeTitle: '总监关宁太监 · 拥兵避战派',
        factionTag: '惜兵拒援巨鹿',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_spy_stand.png',
        line: '「皇爷明鉴！卢象升乃江南文人不知塞外八旗凶悍，一味浪战求死！奴婢所统关宁铁骑金贵无比，岂可轻易填进巨鹿蒿水桥火坑？」',
      },
      {
        speaker: '孙传庭',
        officeTitle: '秦督名帅 · 痛斥加派秘和',
        factionTag: flags.has('shaanxi_enlisted') ? '三秦精兵可东援' : '竭泽必致民变',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_war_bow.png',
        line: flags.has('shaanxi_enlisted')
          ? '「幸赖陛下前番收编三秦驿卒，荥阳残寇不足为惧！万不可听杨嗣昌加征练饷逼反良民，当立夺高起潜兵符救下卢公天雄军！」'
          : '「旧饷之外再加剿饷、练饷，中原小民卖儿鬻女亦完不成官赋，此乃驱天下良民尽入李自成大营也！且坐视卢公忠魂战死蒿水桥，三军谁不齿冷？！」',
      },
    ],
    verdicts: flags => {
      const shaanxiCalm = flags.has('shaanxi_enlisted');
      const hasFirearms = flags.has('denglai_cannons_saved');
      const cost = shaanxiCalm ? 3.5 : 6.0;
      return [
        {
          id: 'save_lu_crush_raid',
          title: '斩监护帅·火器驰援巨鹿：夺高起潜兵符归卢象升统辖，严拒加征害民练饷',
          badge: hasFirearms ? '五案火器联动大捷' : '忠良柱石得存',
          effectTag: `耗专饷 -${cost.toFixed(1)} 万两 · 卢象升生还入掌兵部 · 京师洛阳宣府士气 +14${hasFirearms ? ' · 缴获战马 +4,000' : ''}`,
          butterflyHint: '【关键伏笔】一代名帅卢象升生还坐镇中枢，将在第七案「松锦决战」亲赴山海关死保笔架山粮道！',
          sealReceipt: '尚方剑夺回高起潜关宁兵符，孙元化新铸火铳子母炮连夜运抵巨鹿贾庄！卢象升率天雄军与关宁铁骑夹击大破多尔衮，凯旋晋掌中枢兵部！',
        },
        {
          id: 'levy_lianxiang_net',
          title: '四正六隅·准杨嗣昌开征剿练二饷急充国库，听任巨鹿自守而全力围剿中原',
          badge: '竭泽救急',
          effectTag: '太仓立收剿练急饷 +14.0 万两 · 卢象升殉国巨鹿（边军士气 -6） · 豫楚四府流民激增、民心 -8',
          butterflyHint: '【沉重代价】虽解国库燃眉之急，然卢象升战死蒿水桥，且练饷重压令河南湖广流民遍野，第七案松锦前线亦失良帅护航！',
          sealReceipt: '剿练二饷严旨催征入库十四万两，然巨鹿蒿水桥传来噩耗——卢象升炮尽矢绝，身中四矢三刃屹立不倒而殉国，畿南百姓罢市痛哭！',
        },
        {
          id: 'secret_truce_hesitate',
          title: '首鼠秘和·默许杨嗣昌暗遣马绍愉赴盛京议和，严令卢象升分兵孤军拒敌',
          badge: '丧师失威',
          effectTag: '省援军行粮 · 秘和败露朝野哗然（稳固 -10） · 天雄军覆没（九边士气 -12 · 天下烽烟 +12%）',
          butterflyHint: '【恶果蔓延】朝威扫地、将士离心，皇太极看穿明廷虚弱，随即倾举国之兵发动第七案「松锦灭国决战」！',
          sealReceipt: '秘和密信泄露于六科廊，满朝沸反盈天；卢象升孤军血染蒿水桥，塞外八旗铁骑愈发轻视朝廷无人。',
        },
      ];
    },
  },
  {
    id: 'case_songjin_decisive',
    order: 7,
    unlockDay: 46,
    autoPopDay: 52,
    seasonTag: '崇祯十四至十五年 · 连环第七案',
    title: '松锦决战：十三万九边精锐集结、陈新甲催战与笔架山粮道',
    subtitle: '大明最后十三万机动主力屯兵松山，皇太极亲至欲断海边笔架山粮栈！',
    bgImage: '/assets/city_frontier_bright.jpg',
    focusCityId: 'jinzhou',
    premise:
      '崇祯十四年秋，皇太极倾八旗重兵死围锦州！蓟辽总督洪承畴统宣大、秦、辽八总兵十三万九边精锐进抵松山，力主「步步立寨、死护海边笔架山粮栈，以持久困退清军」。然兵部尚书陈新甲惧日费万金，连发十道职方火牌严催洪承畴脱离粮道速战决胜！此刻皇太极已亲抵松山杏山之间，磨刀霍霍直扑笔架山粮台！',
    causalEcho: flags => {
      const notes: string[] = [];
      if (flags.has('denglai_defected_to_jin')) {
        notes.push('第五案孔有德携红夷重炮投金，此刻清军乌真超哈炮营正猛轰松山锦州城垣，局势万分凶险');
      } else if (flags.has('denglai_cannons_saved')) {
        notes.push('第五案成功锁海夺回红夷重炮，清军缺重炮攻坚，明军水师炮船可从容协防海边粮栈');
      }
      if (flags.has('julu_lu_saved')) {
        notes.push('第六案生还之名帅卢象升正坐镇兵部，当殿怒夺陈新甲催战金牌，愿亲率天雄军出关护粮！');
      } else {
        notes.push('第六案痛失卢象升，中枢无人压制陈新甲盲目催战，八总兵王朴、吴三桂心存观望！');
      }
      return '【五、六案战局传导】' + notes.join('；');
    },
    speeches: flags => [
      {
        speaker: '洪承畴',
        officeTitle: '蓟辽总督 · 十三万联军统帅',
        factionTag: '请死守笔架山粮栈',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_war_bow.png',
        line: '「十万火急！臣统十三万大军悬师关外，全军性命皆系于松山海边『笔架山粮栈』！皇太极亲率两黄旗精骑昼夜窥伺臣后路——万望陛下收回兵部三日速战成命，容臣分四万兵死钉笔架山与塔山粮道！」',
      },
      {
        speaker: '陈新甲',
        officeTitle: '兵部尚书 · 催战省饷派',
        factionTag: '连发十道催战符',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_cabinet_bow.png',
        line: '「八镇总兵十三万大军云集辽西，每日糜费太仓粮银如流水！此时不趁锐气一鼓浪战解锦州之围，拖至隆冬海冰封冻，户部拿甚么填无底军饷？臣请严旨限期洪承畴进战！」',
      },
      {
        speaker: flags.has('julu_lu_saved') ? '卢象升' : '孙传庭',
        officeTitle: flags.has('julu_lu_saved') ? '协理戎政尚书 · 巨鹿功臣' : '秦督名帅 · 熟谙戎机',
        factionTag: '痛斥中枢遥制送死',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_war_stand.png',
        line: flags.has('julu_lu_saved')
          ? '「陈新甲纸上谈兵，十道金牌催战实乃逼十三万将士自投绝地！臣请折断催战火牌，由臣亲提天雄军并天津水师炮船死守笔架山粮栈，皇太极远来粮尽必败！」'
          : '「古来大军覆亡皆由中枢外行遥制！王朴、吴三桂诸镇骄兵本非一心，一旦脱离笔架山粮台被清军截断后路，八总兵必乘夜争路溃逃，十三万国本休矣！」',
      },
      {
        speaker: '倪元璐',
        officeTitle: '户部尚书兼翰林 · 海运筹饷派',
        factionTag: '大福船跨海济粮',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_civil_bow.png',
        line: '「与其省数万海运脚银而赌十三万将士性命，不若尽调天津、登州水师大福船，以红夷舰炮护送漕米直抵笔架山海岸，令前线将士饱餐固垒！」',
      },
    ],
    verdicts: flags => {
      const strongCombo = flags.has('denglai_cannons_saved') && flags.has('julu_lu_saved');
      const cost = strongCombo ? 4.5 : 7.5;
      return [
        {
          id: 'defend_bijiashan_supply',
          title: '折断催战火牌·海陆重兵死锁笔架山粮道：准洪承畴稳扎困敌，发水师炮船护粮',
          badge: strongCombo ? '五六案双联大捷' : '保住帝国脊梁',
          effectTag: `耗海陆护粮银 -${cost.toFixed(1)} 万两 · 保全十三万九边主力 · 宁远锦州山海关士气 +15 · 宁远欠饷清零`,
          butterflyHint: '【决定终局底气】十三万九边百战精锐完整保全！将在终章第八案「甲申前夜南北大决断」赋予天子从容定鼎两京之铁血兵威！',
          sealReceipt: '催战火牌当殿焚毁，津登水师炮船横列笔架山海湾日夜输粮！皇太极夜袭粮栈遭重炮痛击无功而返，十三万明军稳守辽西防线！',
        },
        {
          id: 'orderly_withdraw_shanhai',
          title: '壮士断腕·诏洪承畴交替掩护撤出松锦外围，收拢十万主力退保宁远与山海关',
          badge: '留存元气',
          effectTag: '耗撤防抚军银 -3.0 万两 · 山海关增兵 +4,000、士气 +6 · 弃外围据点（稳固 -5）',
          butterflyHint: '【务实保本】虽失锦州外围，却完整撤回十万机动边军拱卫山海关与京畿，免遭全军覆没灭顶之灾。',
          sealReceipt: '八镇兵马交替结车营徐徐退入宁远与山海关坚城，皇太极虽得空城而未能歼灭明军有生主力。',
        },
        {
          id: 'force_decisive_rout',
          title: '严旨三日速战·准陈新甲金牌催洪承畴孤军浪战，败讯至则斩陈新甲泄愤',
          badge: '史实十三万覆没',
          effectTag: '省去海运银 · 笔架山粮绝八镇夜溃 · 洪承畴祖大寿降清（辽西士气 -18 · 天下烽烟 +20%）',
          butterflyHint: '【万劫不复】九边最后十三万精锐一朝丧尽，山海关外只余吴三桂孤军，终章第八案将直面无兵可调之绝境！',
          sealReceipt: '八月月黑之夜笔架山粮栈失守，王朴、吴三桂率军夺路夜奔自相践踏，松山锦州相继陷落，十三万精锐灰飞烟灭！',
        },
      ];
    },
  },
  {
    id: 'case_southern_heir',
    order: 8,
    unlockDay: 58,
    autoPopDay: 64,
    seasonTag: '崇祯十六至十七年春 · 连环第八案（甲申终极国本决断）',
    title: '南迁抚军：李明睿密奏南迁、太子监国南京与勋戚追赃背城战',
    subtitle: '甲申风雷压城，敢否由天子亲担骂名遣太子抚军南京、铁腕抄勋戚守九门？',
    bgImage: '/assets/palace_imperial_map.jpg',
    focusCityId: 'nanjing',
    premise:
      '崇祯十七年立春，十七载国运迎来最后总决算！左中允李明睿密请圣驾南迁应天重整河山；左都御史李邦华与户部倪元璐泣请「皇上固守京师，速遣皇太子朱慈烺奉宝南下南京抚军监国」；首辅陈演却暗泄密议，给事中光时亨当殿厉声弹劾「倡言南迁者当斩」！而嘉定伯周奎、首辅陈演私宅窖银百万却哭穷仅捐万金！',
    causalEcho: flags => {
      const goodCount = ['shaanxi_enlisted', 'jisi_victory', 'denglai_cannons_saved', 'julu_lu_saved', 'songjin_held'].filter(f => flags.has(f)).length;
      if (goodCount >= 3) {
        return '【十七年励精图治回响】因陛下在前七案保住关宁重炮、收编陕北精壮、全师松锦，此刻京营与九边劲旅云集，南北两京分治实乃开创中兴新局之煌煌盛举！';
      }
      if (flags.has('songjin_routed')) {
        return '【松锦覆没惨痛回响】因十三万九边精锐已在松锦丧尽，京师外围极度空虚！今日若再惜虚名拒遣太子抚南、拒抄勋戚私窖，必重演煤山孤槐悲剧！';
      }
      return '【甲申生死一线】史上崇祯正因怕担「南逃」「苛待勋戚」虚名而将责任推给群臣，终致两京同陷；今日乾纲全在圣心一念！';
    },
    speeches: () => [
      {
        speaker: '李邦华',
        officeTitle: '左都御史 · 留根救国派',
        factionTag: '请太子即刻抚军南京',
        stanceType: 'pragmatic',
        portrait: '/assets/cutouts/minister_cabinet_stand.png',
        line: '「陛下！太祖高皇帝设北京、南京两套六部官署，正防今日非常之变！皇上纵誓死坐镇燕京激励将士，亦当立遣皇太子奉抚军大将军印星夜渡淮赴南京监国——留住东南半壁与正统国本，何惧言官区区唾沫？！」',
      },
      {
        speaker: '光时亨',
        officeTitle: '兵科给事中 · 清议惜名派',
        factionTag: '弹劾南迁动摇军心',
        stanceType: 'secret',
        portrait: '/assets/cutouts/minister_cabinet_bow.png',
        line: '「邪说误国！天子守国门，君王死社稷！太子一步迈出紫禁城，九门守军与满城勋戚必以为皇上欲弃北京，人心立散！臣请立斩李邦华、李明睿以绝南迁之议！」',
      },
      {
        speaker: '倪元璐',
        officeTitle: '户部尚书 · 破家纾难派',
        factionTag: '请抄贪辅勋戚私窖',
        stanceType: 'fiscal',
        portrait: '/assets/cutouts/minister_civil_bow.png',
        line: '「守城靠真金白银不靠清谈唱高调！九门守军三月未见响银，而首辅陈演、国丈周奎地窖白银堆积发霉却佯哭无钱！臣请发锦衣卫按籍强抄贪辅勋戚私银二十万两，立登城头唱筹犒军！」',
      },
      {
        speaker: '王承恩',
        officeTitle: '司礼监秉笔 · 孤忠死节臣',
        factionTag: '提督京营火器候旨',
        stanceType: 'hawk',
        portrait: '/assets/cutouts/minister_spy_bow.png',
        line: '「皇爷！陈演诸臣只顾惜身留清名，从无人替皇爷担半点干系！奴婢已备妥大内最后内帑与京营神机火炮，无论分设两京抑或抄贪犒师，只求皇爷今日亲自拍板，莫再迟疑！」',
      },
    ],
    verdicts: flags => {
      const hasMainArmy = flags.has('songjin_held');
      const escortCost = hasMainArmy ? 4.0 : 7.5;
      return [
        {
          id: 'dual_capitals_crown_prince',
          title: '乾纲独担·罢光时亨而行两京分治：天子亲率京营死守燕京，遣皇太子南下应天监国',
          badge: hasMainArmy ? '九边劲旅护驾中兴' : '留存华夏正朔',
          effectTag: `耗南下护卫银 -${escortCost.toFixed(1)} 万两 · 京师应天苏州士气同涨 +18 · 京营实练 +15 · 朝廷稳固 +15`,
          butterflyHint: '【中兴定鼎】天子自担千古毁誉，北守九门重炮、南通江淮漕赋，彻底粉碎甲申亡国死局！',
          sealReceipt: '天子当殿厉斥光时亨沽名误国，亲书朱谕护皇太子渡淮驻跸应天，一面披甲登正阳门城楼督战，南北两京将士咸泣血效死！',
        },
        {
          id: 'confiscate_nobles_defend_beijing',
          title: '雷霆抄勋·命王承恩与锦衣卫当殿籍没陈演、周奎私窖白银，登城唱筹犒赏九门选锋',
          badge: '铁腕破局',
          effectTag: '太仓与内帑瞬间暴增 +22.0 万两 · 京师立募选锋 +6,000 人、士气 +16 · 勋戚震栗（稳固 -4）',
          butterflyHint: '【重赏勇夫】二十二万两现银抬上九门城头当场散放，饥疲守卒瞬间化作敢死雄师！',
          sealReceipt: '缇骑破门自陈演、周奎私邸起出窖藏雪花官银二十二万两！银箱抬上正阳门与德胜门城头当众散饷，九门欢声震天、红夷大炮日夜轰鸣！',
        },
        {
          id: 'cherish_reputation_paralyzed',
          title: '顾惜虚名·切责李邦华南迁妄议，既拒遣储南下亦不忍强抄勋贵，空诏天下勤王',
          badge: '甲申悲歌重演',
          effectTag: '表面保全守国门清议（稳固 +2） · 九门守卒饥寒离心（京师士气 -16 · 天下烽烟 +15%）',
          butterflyHint: '【煤山警钟】两京退路自绝而城头无饷犒师，唯有倾尽最后心力在大地图力挽狂澜！',
          sealReceipt: '南迁与抄饷二议俱罢，百官散朝后纷纷私觅骡马潜逃出城，紫禁城夜色凄迷，唯余钟鼓司更声哽咽。',
        },
      ];
    },
  },
];

export interface CaseApplyContext {
  fiscal: FiscalState;
  arsenal: Arsenal;
  training: Record<string, MilitaryUnit>;
  demographics: DemographicsState;
  cabinet: Record<OfficeId, ImperialOfficer>;
  moraleShift: Record<string, number>;
  storyFlags: Set<string>;
  addYanAnGarrison?: (soldiers: number) => void;
  unlockThirdResearchSlot?: () => void;
  addWorldTension?: (delta: number) => void;
  addCityGarrison?: (cityId: string, soldiers: number) => void;
  promoteLuXiangshengToWar?: () => void;
}

/** Applies a verdict on one of the Three Linked Cases and records butterfly flags. */
export function applyGrandCaseVerdict(
  state: ThreeCasesState,
  caseId: GrandCaseId,
  verdictId: string,
  ctx: CaseApplyContext,
): { nextState: ThreeCasesState; receipt: string } {
  const flagsSet = new Set(state.butterflyFlags);
  const caseDef = CHONGZHEN_THREE_CASES.find(c => c.id === caseId)!;
  const verdict = caseDef.verdicts(flagsSet).find(v => v.id === verdictId) ?? caseDef.verdicts(flagsSet)[0];

  if (caseId === 'case_wei_faction') {
    if (verdict.id === 'purge_all') {
      ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 14) * 10) / 10;
      ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 10);
      flagsSet.add('wei_purge_all');
      ctx.storyFlags.add('wei_executed');
    } else if (verdict.id === 'core_only') {
      ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 9.5) * 10) / 10;
      const revealed = revealCabinetIntegrity(ctx.cabinet);
      for (const k of Object.keys(revealed) as OfficeId[]) ctx.cabinet[k] = revealed[k];
      flagsSet.add('wei_core_only');
    } else {
      ctx.fiscal.neitangSilver = Math.round((ctx.fiscal.neitangSilver + 8) * 10) / 10;
      ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 4.5) * 10) / 10;
      ctx.moraleShift.suzhou = (ctx.moraleShift.suzhou ?? 0) - 2;
      flagsSet.add('wei_blackbox_leash');
      ctx.storyFlags.add('wei_leashed');
    }
  } else if (caseId === 'case_yuan_platform') {
    if (verdict.id === 'grant_sword') {
      const cost = flagsSet.has('wei_purge_all') ? 8.5 : 7.5;
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - cost) * 10) / 10);
      ctx.moraleShift.ningyuan = (ctx.moraleShift.ningyuan ?? 0) + 12;
      ctx.moraleShift.shanhai = (ctx.moraleShift.shanhai ?? 0) + 10;
      for (const id of ['ningyuan', 'shanhai']) {
        if (ctx.training[id]) ctx.training[id] = { ...ctx.training[id], training: Math.min(100, ctx.training[id].training + 10) };
      }
      flagsSet.add('platform_sword');
    } else if (verdict.id === 'pragmatic_pact') {
      const cost = flagsSet.has('wei_core_only') ? 3.0 : 4.5;
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - cost) * 10) / 10);
      ctx.arsenal.heavyCannonsCarts += 1200;
      ctx.arsenal.musketsPowder += 5000;
      ctx.moraleShift.ningyuan = (ctx.moraleShift.ningyuan ?? 0) + 7;
      ctx.storyFlags.add('pidao_secured');
      flagsSet.add('platform_pact');
    } else {
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - 1.5) * 10) / 10);
      ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 4);
      ctx.moraleShift.ningyuan = (ctx.moraleShift.ningyuan ?? 0) - 4;
      flagsSet.add('platform_split');
    }
  } else if (caseId === 'case_shaanxi_mutiny') {
    if (verdict.id === 'enlist_postmen') {
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - 5.0) * 10) / 10);
      for (const id of ['yanan', 'yulin', 'guyuan']) {
        const d = ctx.demographics[id];
        if (d) {
          d.droughtSeverity = 0;
          const back = d.fledPopWan;
          d.fledPopWan = 0;
          d.youngLaborWan = Math.round((d.youngLaborWan + back + 0.8) * 10) / 10;
          d.totalPopWan = Math.round((d.youngLaborWan + d.dependentsWan + d.hiddenPopWan + d.fledPopWan) * 10) / 10;
        }
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) + 12;
      }
      ctx.addYanAnGarrison?.(3000);
      ctx.storyFlags.add('li_recruited');
      flagsSet.add('shaanxi_enlisted');
    } else if (verdict.id === 'force_princes') {
      if (flagsSet.has('wei_blackbox_leash')) {
        ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 4.0) * 10) / 10;
      } else {
        ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - 2.0) * 10) / 10);
        ctx.fiscal.stability = Math.max(0, ctx.fiscal.stability - 4);
      }
      for (const id of ['yanan', 'xian']) {
        const d = ctx.demographics[id];
        if (d) {
          d.droughtSeverity = Math.max(0, d.droughtSeverity - 1);
          d.agriculture = Math.min(98, d.agriculture + 8);
        }
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) + 9;
      }
      flagsSet.add('shaanxi_princes_relief');
    } else {
      ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 6.0) * 10) / 10;
      for (const id of ['yanan', 'yulin']) {
        const d = ctx.demographics[id];
        if (d) {
          d.droughtSeverity = Math.min(3, d.droughtSeverity + 1);
          const lost = Math.min(d.youngLaborWan - 2, 2.2);
          if (lost > 0) {
            d.youngLaborWan = Math.round((d.youngLaborWan - lost) * 10) / 10;
            d.fledPopWan = Math.round((d.fledPopWan + lost) * 10) / 10;
          }
          d.totalPopWan = Math.round((d.youngLaborWan + d.dependentsWan + d.hiddenPopWan + d.fledPopWan) * 10) / 10;
        }
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) - 12;
      }
      ctx.storyFlags.add('bandits_14000');
      flagsSet.add('shaanxi_suppressed');
    }
  } else if (caseId === 'case_jisi_siege') {
    if (verdict.id === 'trust_and_counterattack') {
      const cost = flagsSet.has('platform_pact') ? 3.5 : 5.5;
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - cost) * 10) / 10);
      ctx.arsenal.heavyCavalryHorses += 3000;
      for (const id of ['jingshi', 'shuntian', 'ningyuan', 'shanhai']) {
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) + 14;
        if (ctx.training[id]) ctx.training[id] = { ...ctx.training[id], training: Math.min(100, ctx.training[id].training + 10) };
      }
      if (flagsSet.has('shaanxi_enlisted')) {
        ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 8);
      }
      ctx.storyFlags.add('jisi_victory');
      flagsSet.add('jisi_victory');
    } else if (verdict.id === 'relieve_keep_alive') {
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - 3.0) * 10) / 10);
      ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 6);
      ctx.moraleShift.shanhai = (ctx.moraleShift.shanhai ?? 0) + 5;
      flagsSet.add('jisi_relieved_yuan');
    } else {
      ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 4);
      ctx.moraleShift.ningyuan = (ctx.moraleShift.ningyuan ?? 0) - 14;
      ctx.moraleShift.shanhai = (ctx.moraleShift.shanhai ?? 0) - 14;
      ctx.storyFlags.add('jisi_siege');
      flagsSet.add('jisi_imprison_yuan');
    }
  } else if (caseId === 'case_denglai_mutiny') {
    if (verdict.id === 'save_sun_blockade_sea') {
      const seaCost = flagsSet.has('jisi_victory') ? 3.5 : flagsSet.has('jisi_imprison_yuan') ? 6.5 : 5.0;
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - seaCost) * 10) / 10);
      ctx.arsenal.heavyCannonsCarts += 2400;
      ctx.arsenal.musketsPowder += 10000;
      ctx.moraleShift.dengzhou = (ctx.moraleShift.dengzhou ?? 0) + 10;
      ctx.moraleShift.tianjin = (ctx.moraleShift.tianjin ?? 0) + 10;
      ctx.unlockThirdResearchSlot?.();
      ctx.storyFlags.add('denglai_cannons_saved');
      flagsSet.add('denglai_cannons_saved');
    } else if (verdict.id === 'punish_gentry_pacify_troops') {
      ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 3.5) * 10) / 10;
      ctx.fiscal.stability = Math.max(0, ctx.fiscal.stability - 3);
      for (const id of ['dengzhou', 'jinan']) {
        const d = ctx.demographics[id];
        if (d) {
          d.youngLaborWan = Math.round((d.youngLaborWan + 1.2) * 10) / 10;
          d.agriculture = Math.min(98, d.agriculture + 6);
          d.commerce = Math.min(98, d.commerce + 6);
          d.totalPopWan = Math.round((d.youngLaborWan + d.dependentsWan + d.hiddenPopWan + d.fledPopWan) * 10) / 10;
        }
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) + 6;
      }
      flagsSet.add('denglai_pacified');
    } else {
      ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 8);
      ctx.moraleShift.dengzhou = (ctx.moraleShift.dengzhou ?? 0) - 10;
      ctx.addWorldTension?.(18);
      ctx.storyFlags.add('kong_unrest');
      flagsSet.add('denglai_defected_to_jin');
    }
  } else if (caseId === 'case_xingyang_julu') {
    if (verdict.id === 'save_lu_crush_raid') {
      const cost = flagsSet.has('shaanxi_enlisted') ? 3.5 : 6.0;
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - cost) * 10) / 10);
      for (const id of ['jingshi', 'shuntian', 'xuanfu', 'luoyang', 'kaifeng']) {
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) + 14;
        if (ctx.training[id]) ctx.training[id] = { ...ctx.training[id], training: Math.min(100, ctx.training[id].training + 12) };
      }
      if (flagsSet.has('denglai_cannons_saved')) {
        ctx.arsenal.heavyCavalryHorses += 4000;
      }
      ctx.promoteLuXiangshengToWar?.();
      flagsSet.add('julu_lu_saved');
    } else if (verdict.id === 'levy_lianxiang_net') {
      ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 14.0) * 10) / 10;
      ctx.moraleShift.xuanfu = (ctx.moraleShift.xuanfu ?? 0) - 6;
      for (const id of ['luoyang', 'kaifeng', 'wuchang', 'xiangyang']) {
        const d = ctx.demographics[id];
        if (d) {
          const shift = Math.min(d.youngLaborWan - 2, 1.8);
          if (shift > 0) {
            d.youngLaborWan = Math.round((d.youngLaborWan - shift) * 10) / 10;
            d.fledPopWan = Math.round((d.fledPopWan + shift) * 10) / 10;
          }
          d.agriculture = Math.max(15, d.agriculture - 5);
          d.commerce = Math.max(15, d.commerce - 5);
          d.totalPopWan = Math.round((d.youngLaborWan + d.dependentsWan + d.hiddenPopWan + d.fledPopWan) * 10) / 10;
        }
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) - 8;
      }
      flagsSet.add('julu_lianxiang_levied');
    } else {
      ctx.fiscal.stability = Math.max(0, ctx.fiscal.stability - 10);
      for (const id of ['jingshi', 'xuanfu', 'datong', 'ningyuan']) {
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) - 12;
      }
      ctx.addWorldTension?.(12);
      flagsSet.add('julu_lu_fallen');
    }
  } else if (caseId === 'case_songjin_decisive') {
    if (verdict.id === 'defend_bijiashan_supply') {
      const strongCombo = flagsSet.has('denglai_cannons_saved') && flagsSet.has('julu_lu_saved');
      const cost = strongCombo ? 4.5 : 7.5;
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - cost) * 10) / 10);
      ctx.fiscal.ningyuanArrearsWan = 0;
      for (const id of ['ningyuan', 'jinzhou', 'shanhai']) {
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) + 15;
        if (ctx.training[id]) ctx.training[id] = { ...ctx.training[id], training: Math.min(100, ctx.training[id].training + 12) };
      }
      ctx.storyFlags.add('ningyuan_fed');
      flagsSet.add('songjin_held');
    } else if (verdict.id === 'orderly_withdraw_shanhai') {
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - 3.0) * 10) / 10);
      ctx.fiscal.stability = Math.max(0, ctx.fiscal.stability - 5);
      ctx.moraleShift.shanhai = (ctx.moraleShift.shanhai ?? 0) + 6;
      ctx.addCityGarrison?.('shanhai', 4000);
      flagsSet.add('songjin_withdrawn');
    } else {
      for (const id of ['ningyuan', 'jinzhou', 'shanhai']) {
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) - 18;
      }
      ctx.addWorldTension?.(20);
      flagsSet.add('songjin_routed');
    }
  } else if (caseId === 'case_southern_heir') {
    if (verdict.id === 'dual_capitals_crown_prince') {
      const cost = flagsSet.has('songjin_held') ? 4.0 : 7.5;
      ctx.fiscal.taicangSilver = Math.max(0, Math.round((ctx.fiscal.taicangSilver - cost) * 10) / 10);
      ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 15);
      for (const id of ['jingshi', 'shuntian', 'nanjing', 'suzhou']) {
        ctx.moraleShift[id] = (ctx.moraleShift[id] ?? 0) + 18;
        if (ctx.training[id]) ctx.training[id] = { ...ctx.training[id], training: Math.min(100, ctx.training[id].training + 15) };
      }
      flagsSet.add('southern_heir_dispatched');
    } else if (verdict.id === 'confiscate_nobles_defend_beijing') {
      ctx.fiscal.taicangSilver = Math.round((ctx.fiscal.taicangSilver + 14.0) * 10) / 10;
      ctx.fiscal.neitangSilver = Math.round((ctx.fiscal.neitangSilver + 8.0) * 10) / 10;
      ctx.fiscal.stability = Math.max(0, ctx.fiscal.stability - 4);
      ctx.moraleShift.jingshi = (ctx.moraleShift.jingshi ?? 0) + 16;
      ctx.moraleShift.shuntian = (ctx.moraleShift.shuntian ?? 0) + 16;
      ctx.addCityGarrison?.('jingshi', 6000);
      flagsSet.add('nobles_confiscated_for_defense');
    } else {
      ctx.fiscal.stability = Math.min(100, ctx.fiscal.stability + 2);
      ctx.moraleShift.jingshi = (ctx.moraleShift.jingshi ?? 0) - 16;
      ctx.addWorldTension?.(15);
      flagsSet.add('jiashen_paralyzed');
    }
  }

  return {
    nextState: {
      resolvedVerdicts: { ...state.resolvedVerdicts, [caseId]: verdict.id },
      butterflyFlags: [...flagsSet],
      dismissedAutoPop: state.dismissedAutoPop,
    },
    receipt: verdict.sealReceipt,
  };
}

/** Finds the next unresolved case that should auto-open on `day` (unless dismissed). */
export function getDueAutoPopCase(state: ThreeCasesState, day: number): GrandCaseId | undefined {
  for (const c of CHONGZHEN_THREE_CASES) {
    if (state.resolvedVerdicts[c.id]) continue;
    if (state.dismissedAutoPop.includes(c.id)) continue;
    if (day >= c.autoPopDay) return c.id;
  }
  return undefined;
}

/** Returns the active/next unresolved case when the player opens the Tribunal manually. */
export function getNextActiveCase(state: ThreeCasesState): GrandCaseId {
  for (const c of CHONGZHEN_THREE_CASES) {
    if (!state.resolvedVerdicts[c.id]) return c.id;
  }
  return 'case_southern_heir';
}
