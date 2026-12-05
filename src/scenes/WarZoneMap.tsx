import { resolveAsset } from "../resolveAsset";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import cities from '../data/provinces_cities.json';
import { SandtableCampaignEngine } from '../core/sandtableEngine';
import type { ProvinceCityRecord } from '../shared/schema';
import { TopLeftEmperorBar } from '../ui/TopLeftEmperorBar';
import { ArsenalUnitSpriteIcon } from '../ui/ArsenalUnitSpriteIcon';
import { ReformCaseModal } from '../ui/ReformCaseModal';
import { FactionSpriteIcon } from '../ui/FactionSpriteIcon';
import { WarCampSpatialPanel } from '../ui/WarCampSpatialPanel';
import { ImperialCourtSpatialPanel } from '../ui/ImperialCourtSpatialPanel';
import { JinyiweiSpatialPanel } from '../ui/JinyiweiSpatialPanel';
import { TiangongForgeSpatialPanel } from '../ui/TiangongForgeSpatialPanel';
import { NationalFocusModal } from '../ui/NationalFocusModal';
import { GrandCasesDebateModal } from '../ui/GrandCasesDebateModal';
import { TacticalBattleModal } from '../ui/TacticalBattleModal';
import { createInitialTheaters, type BattleTheaterState } from '../engine/tacticalWarfare';
import { applyGrandCaseVerdict, applyPrologueChoicesToCampaign, CHONGZHEN_THREE_CASES, createInitialThreeCasesState, getDueAutoPopCase, type GrandCaseId, type PrologueChoices, type ThreeCasesState } from '../engine/dramaticArcs';
import { CourtThronePovScene } from '../ui/CourtThronePovScene';
import { CityInspectionModal } from '../ui/CityInspectionModal';
import { CampaignLayer } from './campaign/CampaignLayer';
import { GarrisonSection, TargetHint } from './campaign/CommandPanels';
import { addTroops, total, troops, type Troops } from './campaign/armySystem';
import { CampaignClock, MemorialFolio, OnboardingGuide, OutcomeScroll, PendingSlips, RumorLine } from './campaign/CampaignHud';
import { StormDirector, type PrepAction } from './campaign/stormDirector';
import type { Sector } from './campaign/economySystem';
import { restoreCampaign, saveCampaign, type CampaignSave } from './campaign/campaignSave';
import { advanceStoryDay, createInitialStoryState, type CityVignette, type Courier, type StoryMemorial, type StorySnapshot } from '../engine/storyDirector';
import { advanceFiscalDays, beginCutClanStipends, createMingFiscalState, receiveConfiscationConvoy, settleQuarterFiscal, type FiscalReforms, type FiscalState } from '../engine/mingFiscalModel';
import { PigeonTickerBar } from '../ui/PigeonTickerBar';
import { ChronicleDrawer } from '../ui/ChronicleDrawer';
import { CityVignetteOverlay } from '../ui/CityVignetteOverlay';
import { StoryMemorialDrawer } from '../ui/StoryMemorialDrawer';
import '../ui/storyUi.css';
import './campaign/campaign.css';
import { loadSprites, type SpriteUrls } from './spriteAtlas';
import { MAP_BASE, MAP_H, MAP_W, REALM_LABELS, ZONE_EDGES, ZONE_NODES, arcPath, neighbors, nodeById, toWorld, type ZoneNode } from './warZoneData';
import { WORLD53, cloneWorld53Graph, type NationId, type WorldCity } from '../engine/world53Graph';
import { computeNationCapacity } from '../engine/foreignPowerCapacity';
import { createTotalWarState, stepTotalWarQuarter, updateWarPhase, type TotalWarState } from '../engine/totalWarDirector';
import { UNIT_TIERS, advanceDailyTraining, advanceWorkshopDays, effectiveCombatMultiplier, promoteUnitTier, queueWorkshopOrder, type Arsenal, type MilitaryUnit, type UnitTierId, type WorkshopOrder } from '../engine/militaryTraining';
import { CABINET_CANDIDATES, TAX_POLICY_INFO, advanceReform, createImperialCabinet, officerStats, startReform, type ImperialOfficer, type OfficeId, type ReformId, type ReformState, type TaxRatePolicy } from '../engine/imperialCabinet';
import { advanceDemographicsDay, applyGovernanceToCityDemographics, computeEmpireDemographicsSummary, createInitialDemographics, draftLaborFromPrefectures, type DemographicsState } from '../engine/cityDemographics';
import { advanceResearchDays, createInitialResearchState, type ImperialResearchState } from '../engine/imperialResearch';
import { evaluateMingEnding } from '../engine/storyDirector';
import { computeBeaconAlerts, evaluateBohaiSeaLane, evaluateGrandCanal, type MapSeason } from '../engine/mapStrategyLayer';
import { livingWorldDate } from '../engine/livingWorldClock';
import { getActiveHistoricalAlert, getCityNameByRepoId, type CityActionSpec } from '../engine/cityPlanAdapter';
import { MING_FOCUSES, advanceFocusDays, createFocusTreeState, type FocusTreeState, type MingFocusId } from '../engine/nationalFocusTree';
import { advanceProductionDays, createProductionState, unlockProductionSlots, type ProductionState } from '../engine/productionLines';
import { advanceDiplomacyDays, annexPower, createDiplomacyState, declareWar, establishTributary, registerAiAggression, startJustifyWar, type DiplomacyState } from '../engine/worldTensionDiplomacy';
import { resolveCombatBubble, type Army } from '../engine/frontlineCombat';
import './warZoneMap.css';

/**
 * 全屏无边框敌我战区大地图（第一步）+ 时间流淌与三拍叙事（第二步）。
 * - 底图 100vw×100vh 铺满；拖拽平移、滚轮 / 双指平滑缩放；镜头锁在底图内，永远不露底色。
 * - 节点：微缩建筑 + 干净中文地名；点击推近并展开城市小卷（数据 + 景箱）。
 * - 左上单行四器物；灯笼告急城单点一行，镜头 0.3 秒滑过去。
 */

const records = cities as ProvinceCityRecord[];
const MAX_ZOOM = 3.2;
const JUMP_SEC = 0.3;
const CRISIS_PAN_SEC = 0.8;
const PUSH_SEC = 0.5;
const PUSH_ZOOM = 2.0;
const MOUSE_DRAG_SLOP = 6;
const TOUCH_DRAG_SLOP = 12;
/** 玩家可见的一天严格为 1x 3200ms / 2x 1600ms / 3x 900ms。 */
const WARZONE_CLOCK_SCALE: Record<1 | 2 | 3 | 4, number> = { 1: 1 / 1.2, 2: 1 / .55, 3: 1 / .28, 4: 1 / .12 };

type Cam = { x: number; y: number; z: number };
type Anim = { from: Cam; to: Cam; start: number; dur: number };

const DIORAMA_PREFIX: Record<string, string> = { shuntian: 'shuntian', ningyuan: 'ningyuan', suzhou: 'suzhou', yanan: 'yanan', yuegang: 'yuegang' };

function cityDioramaSrc(recordId: string, morale: number) {
  const stage = morale < 40 ? '0_crisis' : morale < 60 ? '1_relief' : '2_prosperous';
  const prefix = DIORAMA_PREFIX[recordId];
  return prefix ? resolveAsset(`/assets/dioramas/${prefix}_${stage}.jpg`) : resolveAsset(`/assets/dioramas/generic_${stage}.webp`);
}
const LEGACY_NODE_BY_WORLD: Record<string, string> = { shuntian: 'jingshi', nanjing: 'yingtian', korchin: 'horqin', guihua: 'tumed' };
const campaignCellForWorld = (cityId: string) => (cityId === 'shuntian' ? 'jingshi' : cityId === 'nanjing' ? 'yingtian' : cityId);
const CORE_CITY_LABELS = new Set(['shuntian', 'nanjing', 'shanhai', 'ningyuan', 'xuanfu', 'datong', 'shengjing', 'liaoyang', 'guangning', 'chahar', 'hanseong', 'lhasa', 'thang_long']);
const INITIAL_ARSENAL: Arsenal = { polearmsArmor: 180000, musketsPowder: 90000, heavyCannonsCarts: 24000, heavyCavalryHorses: 36000 };
const nationName: Record<NationId, string> = { ming: '大明', jin: '后金', mongol: '蒙古', joseon: '朝鲜', tibet: '乌思藏', dai_viet: '安南' };
const graphPoint = (city: WorldCity) => ({ x: city.xPct / 100 * MAP_W, y: city.yPct / 100 * MAP_H });
const legacyNodeForWorld = (id: string) => nodeById(LEGACY_NODE_BY_WORLD[id] ?? id);
const trainingDelta = (unit: MilitaryUnit) => unit.training < 100 ? (unit.training < 50 ? .18 : .32) : 0;

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

function viewport() { return { w: window.innerWidth, h: window.innerHeight }; }
function minZoom() { const v = viewport(); return Math.max(v.w / MAP_W, v.h / MAP_H); }
function playHallDrum() { try { const AudioCtor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!AudioCtor) return; const ctx = new AudioCtor(); const osc = ctx.createOscillator(), gain = ctx.createGain(); osc.type = 'sine'; osc.frequency.setValueAtTime(72, ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + .55); gain.gain.setValueAtTime(.001, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.18, ctx.currentTime + .02); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .65); osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .7); } catch { /* audio is optional until a gesture grants WebAudio */ } }
function clampCam(c: Cam): Cam {
  const v = viewport();
  const z = Math.min(MAX_ZOOM, Math.max(minZoom(), c.z));
  const hx = v.w / 2 / z, hy = v.h / 2 / z;
  return { z, x: Math.min(MAP_W - hx, Math.max(hx, c.x)), y: Math.min(MAP_H - hy, Math.max(hy, c.y)) };
}

export default function WarZoneMap({ initialSave, onExitToTitle, onRestart, startInCourt = false, prologueChoices }: { initialSave?: CampaignSave | null; onExitToTitle?: () => void; onRestart?: () => void; startInCourt?: boolean; prologueChoices?: PrologueChoices }) {
  // 延安赈银是否被侵吞由开局随机决定（?case=embezzle / ?case=clean 可指定），玩家事先不知道
  const engine = useMemo(() => {
    if (initialSave) return restoreCampaign(initialSave).engine;
    const c = new URLSearchParams(window.location.search).get('case');
    const embezzle = c === 'embezzle' ? true : c === 'clean' ? false : Math.random() < 0.5;
    return new SandtableCampaignEngine(embezzle ? 'embezzlement_6000' : 'normal_relief');
  }, [initialSave]);
  const director = useMemo(() => initialSave ? restoreCampaign(initialSave) : new StormDirector(engine), [engine, initialSave]);
  const [version, setVersion] = useState(0);
  useEffect(() => director.subscribe(() => setVersion(director.version)), [director]);
  const summary = useMemo(() => {
    // 银两以晚明财政模型为准：太仓、内帑、季度净额都读 director.fiscal
    const s = director.engine.getTopLeftSummary();
    const cash = Math.max(0, director.cash());
    return { ...s, treasurySilver: cash, taicangSilver: cash, neitangSilver: Math.round(director.fiscal.neitangSilver * 10000), netSeasonTax: director.quarterNet() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [director, version]);
  const [folioVisible, setFolioVisible] = useState(false);
  const [courtOpen, setCourtOpen] = useState(false);
  const [courtTab, setCourtTab] = useState<'court' | 'factions' | 'spy'>('court');
  const [tiangongOpen, setTiangongOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [spatialPanel, setSpatialPanel] = useState<'war' | 'court' | 'spy' | 'forge' | 'throne' | undefined>(startInCourt ? 'throne' : undefined);
  const [cityInspection, setCityInspection] = useState(false);
  const [diorama, setDiorama] = useState<{ src: string; title: string; caption: string } | null>(null);
  // 第三步：选目的地模式（时间照常流淌）
  const [target, setTarget] = useState<{ from: string; send: Troops } | null>(null);
  const reach = useMemo(() => (target ? director.reachable(target.from, target.send) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [target, director, version]);
  const [sprites, setSprites] = useState<SpriteUrls>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [mapFilter, setMapFilter] = useState<'political' | 'famine' | 'tax' | 'military'>('political');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [ingots, setIngots] = useState<Array<{ id: string; x: number; y: number; tx: number; ty: number }>>([]);
  const [guideStep, setGuideStep] = useState<1 | 2 | 3>(1);
  const [guideWhisper, setGuideWhisper] = useState(false);
  const [storyState] = useState(() => createInitialStoryState(initialSave?.story?.story));
  const [storyVersion, setStoryVersion] = useState(0);
  const [war53, setWar53] = useState<TotalWarState>(() => {
    const saved = initialSave?.war53?.totalWar;
    return saved ? { ...saved, world: cloneWorld53Graph(saved.world) } : createTotalWarState(WORLD53, { day: initialSave?.director.day ?? 0, courtStability: 50, playerInvadedForeign: false, jinSmugglingBonus: .25 });
  });
  const [training, setTraining] = useState<Record<string, MilitaryUnit>>(() => {
    const base = initialSave?.war53?.training
      ? structuredClone(initialSave.war53.training)
      : Object.fromEntries(Object.values(WORLD53.cities).filter(city => city.nationId === 'ming').map(city => [city.id, { troops: city.troops, training: city.training, tier: 'weisuo' as UnitTierId }]));
    for (const cityId of Object.keys(base)) {
      const cell = campaignCellForWorld(cityId);
      if (cell in director.world.garrison) {
        base[cityId] = {
          ...base[cityId],
          troops: total(director.garrisonOf(cell)),
          training: director.world.reinforcementTraining?.[cell] ?? base[cityId].training,
        };
      }
    }
    return base;
  });
  const [historySlipOpen, setHistorySlipOpen] = useState(false);
  const [arsenal, setArsenal] = useState<Arsenal>(() => initialSave?.war53?.arsenal ?? { ...INITIAL_ARSENAL });
  const [arsenalQueue, setArsenalQueue] = useState<WorkshopOrder[]>(() => initialSave?.phase2?.arsenalQueue ?? []);
  const [focusTree, setFocusTree] = useState<FocusTreeState>(() => initialSave?.stage5?.focusTree ?? createFocusTreeState());
  const [productionLines, setProductionLines] = useState<ProductionState>(() => initialSave?.stage5?.productionLines ?? createProductionState());
  const [diplomacy, setDiplomacy] = useState<DiplomacyState>(() => initialSave?.stage5?.tensionDiplomacy ?? createDiplomacyState());
  const [combatCard, setCombatCard] = useState(false);
  const [combatReport, setCombatReport] = useState<string>();
  const [frontline, setFrontline] = useState<{attacker: Army; defender: Army}>(() => initialSave?.stage5?.frontlineCombat ?? { attacker: { id:'ming-liaodong', nation:'大明', city:'ningyuan', troops:18000, org:78, artillery:18, commander:9 }, defender: { id:'jin-shengjing', nation:'后金', city:'shengjing', troops:16000, org:54, artillery:8, commander:4, equipment:{musketsPowder:8000,heavyCannonsCarts:1200,heavyCavalryHorses:3000} } });
  const [cabinet, setCabinet] = useState<Record<OfficeId, ImperialOfficer>>(() => initialSave?.phase2?.cabinet ?? createImperialCabinet());
  const [reforms, setReforms] = useState<Record<ReformId, ReformState>>(() => ({ camp_audit: startReform('camp_audit'), land_hidden: startReform('land_hidden'), smuggle_pass: startReform('smuggle_pass'), court_clash: startReform('court_clash') }));
  const [reformCase, setReformCase] = useState<ReformId>();
  const [cityCooldowns, setCityCooldowns] = useState<Record<string, number>>({});
  const [demographics, setDemographics] = useState<DemographicsState>(() => createInitialDemographics());
  const [researchState, setResearchState] = useState<ImperialResearchState>(() => createInitialResearchState());
  const [taxPolicy, setTaxPolicy] = useState<TaxRatePolicy>('standard');
  const [threeCases, setThreeCases] = useState<ThreeCasesState>(() => createInitialThreeCasesState());
  const [grandCaseModalId, setGrandCaseModalId] = useState<GrandCaseId | null>(null);
  const [battleTheaters, setBattleTheaters] = useState<BattleTheaterState[]>(() => createInitialTheaters());
  const [tacticalOpen, setTacticalOpen] = useState(false);
  const appliedPrologueRef = useRef(false);
  const empireDemo = useMemo(() => computeEmpireDemographicsSummary(demographics), [demographics]);
  const lastWarDay = useRef(initialSave?.director.day ?? 0);
  const lastWarQuarter = useRef(initialSave?.war53?.lastQuarter ?? Math.floor((initialSave?.director.day ?? 0) / 90));
  // 唯一账本在 director 上（逐日推进与季末结账也在 director.stepDay 里）；这里只读写并触发重绘
  const fiscalState = director.fiscal;
  const fiscalReforms = director.fiscalReforms;
  const lastSettledDay = director.lastSettledDay;
  // 财政变动同时刷新顶栏（顶栏读数随 version 重算）
  const setFiscalState = (_next?: unknown) => { setStoryVersion(v => v + 1); setVersion(v => v + 1); };
  const setFiscalReforms = (next: FiscalReforms) => { director.fiscalReforms = next; setStoryVersion(v => v + 1); setVersion(v => v + 1); };
  const [courier, setCourier] = useState<Courier>();
  const [storyMemorial, setStoryMemorial] = useState<StoryMemorial>();

  const layerRef = useRef<HTMLDivElement>(null);
  const cam = useRef<Cam>(clampCam({ x: MAP_W * 0.6, y: MAP_H * 0.36, z: 1.25 }));
  const anim = useRef<Anim | null>(null);
  const smoothZoom = useRef<{ z: number; ax: number; ay: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, pinch: 0, downX: 0, downY: 0, slop: MOUSE_DRAG_SLOP });
  const lastPan = useRef<{ target: string; duration: number } | null>(null);

  useEffect(() => { loadSprites().then(setSprites); }, []);
  useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Tab'){event.preventDefault();setSpatialPanel(current=>current==='throne'?undefined:'throne');}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
  useEffect(() => {
    if (appliedPrologueRef.current || !prologueChoices || initialSave) return;
    appliedPrologueRef.current = true;
    const nextArsenal = { ...arsenal };
    const nextTraining = structuredClone(training);
    const nextDemo = structuredClone(demographics);
    const nextResearch = structuredClone(researchState);
    const nextCabinet = structuredClone(cabinet);
    const logs = applyPrologueChoicesToCampaign(prologueChoices, {
      fiscal: director.fiscal,
      arsenal: nextArsenal,
      training: nextTraining,
      demographics: nextDemo,
      research: nextResearch,
      cabinet: nextCabinet,
      moraleShift: director.world.moraleShift,
    });
    setArsenal(nextArsenal);
    setTraining(nextTraining);
    setDemographics(nextDemo);
    setResearchState(nextResearch);
    setCabinet(nextCabinet);
    for (const entry of logs) {
      storyState.chronicles.push({ day: 0, kind: 'memorial', title: '乾清宫定策', text: entry, archived: true });
    }
    setStoryVersion(v => v + 1);
    setVersion(v => v + 1);
  }, [prologueChoices, initialSave, arsenal, training, demographics, researchState, cabinet, director, storyState]);

  // 崇祯元年三大连环案：第 3 / 8 / 15 日自动升堂廷议（若已在奉天殿提前御断则不再重复弹出）
  useEffect(() => {
    if (grandCaseModalId || tacticalOpen || director.blocked || folioVisible || storyMemorial || spatialPanel || cityInspection || focusOpen || director.outcome) return;
    const due = getDueAutoPopCase(threeCases, director.day);
    if (due) {
      director.setSpeed(0);
      playHallDrum();
      setGrandCaseModalId(due);
    }
  }, [director, version, threeCases, grandCaseModalId, folioVisible, storyMemorial, spatialPanel, cityInspection, focusOpen]);

  const resolvedCasesCount = Object.keys(threeCases.resolvedVerdicts).length;
  const handleSelectGrandCaseVerdict = (caseId: GrandCaseId, verdictId: string): string => {
    const nextArsenal = { ...arsenal };
    const nextTraining = structuredClone(training);
    const nextDemo = structuredClone(demographics);
    const nextCabinet = structuredClone(cabinet);
    const { nextState, receipt } = applyGrandCaseVerdict(threeCases, caseId, verdictId, {
      fiscal: director.fiscal,
      arsenal: nextArsenal,
      training: nextTraining,
      demographics: nextDemo,
      cabinet: nextCabinet,
      moraleShift: director.world.moraleShift,
      storyFlags: storyState.storyFlags,
      addYanAnGarrison: soldiers => {
        director.world.garrison.yanan = addTroops(director.world.garrison.yanan ?? troops(), troops(Math.round(soldiers * 0.7), Math.round(soldiers * 0.3), 0));
        if (nextTraining.yanan) nextTraining.yanan = { ...nextTraining.yanan, troops: nextTraining.yanan.troops + soldiers };
      },
      unlockThirdResearchSlot: () => {
        setResearchState(prev => {
          const copy = structuredClone(prev);
          const s3 = copy.slots.find(s => s.slotId === 3);
          if (s3) {
            s3.unlocked = true;
            s3.scholar = '孙元化 · 宋应星协理火器局';
          }
          return copy;
        });
      },
      addWorldTension: delta => {
        setDiplomacy(prev => ({ ...prev, worldTension: Math.min(100, prev.worldTension + delta) }));
        setFrontline(prev => ({ ...prev, defender: { ...prev.defender, artillery: (prev.defender.artillery ?? 0) + 14 } }));
      },
      addCityGarrison: (cityId, soldiers) => {
        director.world.garrison[cityId] = addTroops(director.world.garrison[cityId] ?? troops(), troops(Math.round(soldiers * 0.65), Math.round(soldiers * 0.35), 0));
        const worldKey = cityId === 'jingshi' ? 'shuntian' : cityId;
        if (nextTraining[worldKey]) nextTraining[worldKey] = { ...nextTraining[worldKey], troops: nextTraining[worldKey].troops + soldiers };
      },
      promoteLuXiangshengToWar: () => {
        const lu = CABINET_CANDIDATES.war.find(c => c.id === 'lu_xiangsheng');
        if (lu) nextCabinet.war = { ...lu };
      },
    });
    setArsenal(nextArsenal);
    setTraining(nextTraining);
    setDemographics(nextDemo);
    setCabinet(nextCabinet);
    setThreeCases(nextState);
    const cDef = CHONGZHEN_THREE_CASES.find(c => c.id === caseId);
    storyState.chronicles.push({ day: director.day, kind: 'memorial', title: cDef?.title.split('：')[0] ?? '八案御断', text: receipt, archived: true });
    setStoryVersion(v => v + 1);
    setVersion(v => v + 1);
    return receipt;
  };
  const wonTheatersCount = battleTheaters.filter(t => t.resolvedOutcome === 'ming_encircled_wipeout' || t.resolvedOutcome === 'ming_victory_retreat').length;
  const handleTacticalVictory = (capturedCityId: string, loot: Partial<Arsenal>, isWipeout: boolean) => {
    setArsenal(prev => ({
      polearmsArmor: prev.polearmsArmor + (loot.polearmsArmor ?? 0),
      musketsPowder: prev.musketsPowder + (loot.musketsPowder ?? 0),
      heavyCannonsCarts: prev.heavyCannonsCarts + (loot.heavyCannonsCarts ?? 0),
      heavyCavalryHorses: prev.heavyCavalryHorses + (loot.heavyCavalryHorses ?? 0),
    }));
    const node = nodeById(capturedCityId);
    if (node && node.realm === 'jin') {
      director.world.captured.add(capturedCityId);
      director.world.lost.delete(capturedCityId);
      director.world.garrison[capturedCityId] = addTroops(director.world.garrison[capturedCityId] ?? troops(), troops(3000, 1500, 0));
      setWar53(prev => {
        const nextWorld = cloneWorld53Graph(prev.world);
        if (nextWorld.cities[capturedCityId]) nextWorld.cities[capturedCityId].nationId = 'ming';
        return { ...prev, world: nextWorld };
      });
    }
    director.world.moraleShift[capturedCityId] = (director.world.moraleShift[capturedCityId] ?? 0) + 10;
    const cityName = getCityNameByRepoId(capturedCityId);
    const title = isWipeout ? `${cityName}断粮全歼大捷` : `${cityName}野战奏凯`;
    const reportText = isWipeout
      ? `露布献捷：${cityName}当面敌军遭四面断粮全歼，缴获战马与红夷火器充入工部武库！`
      : `前线奏凯：${cityName}敌军弃阵溃退，明军稳固防线并缴获军资！`;
    setCombatReport(reportText);
    storyState.chronicles.push({ day: director.day, kind: 'memorial', title, text: reportText, archived: true });
    setStoryVersion(v => v + 1);
    setVersion(v => v + 1);
  };
  const campaignStorySave = useCallback(() => ({ story: storyState.save(), fiscal: fiscalState, reforms: fiscalReforms, lastSettledDay }), [storyState, fiscalState, fiscalReforms, lastSettledDay]);
  const war53Save = useCallback(() => ({ totalWar: war53, training, arsenal, lastQuarter: lastWarQuarter.current }), [war53, training, arsenal]);
  const phaseTwoSave = useCallback(() => ({ cabinet, arsenalQueue, prologueDone: true }), [cabinet, arsenalQueue]);
  const stageFiveSave = useCallback(() => ({ focusTree, productionLines, tensionDiplomacy: diplomacy, frontlineCombat: frontline, sandboxEndlessMode: diplomacy.sandboxEndlessMode }), [focusTree, productionLines, diplomacy, frontline]);
  const syncReinforcementTraining = useCallback(() => setTraining(current => {
    let changed = false;
    const next = { ...current };
    for (const [cityId, unit] of Object.entries(next)) {
      const cell = campaignCellForWorld(cityId);
      if (!(cell in director.world.garrison)) continue;
      const troops = total(director.garrisonOf(cell));
      const drill = director.world.reinforcementTraining?.[cell] ?? unit.training;
      if (unit.troops === troops && unit.training === drill) continue;
      next[cityId] = { ...unit, troops, training: drill };
      changed = true;
    }
    return changed ? next : current;
  }), [director]);
  useEffect(() => director.subscribe(() => { syncReinforcementTraining(); saveCampaign(director, undefined, campaignStorySave(), war53Save(), phaseTwoSave(), stageFiveSave()); }), [director, campaignStorySave, war53Save, phaseTwoSave, stageFiveSave, syncReinforcementTraining]);
  useEffect(() => { saveCampaign(director, undefined, campaignStorySave(), war53Save(), phaseTwoSave(), stageFiveSave()); }, [director, training, campaignStorySave, war53Save, phaseTwoSave, stageFiveSave]);
  useEffect(() => {
    const fresh = director.world.silverBursts.filter(b => b.day === director.day);
    if (!fresh.length) return;
    const target = document.querySelector('.emb-item[data-hotzone="emb-treasury"]')?.getBoundingClientRect();
    if (!target) return;
    const made = fresh.flatMap(b => {
      const source = document.querySelector(`[data-node="${b.cell}"]`)?.getBoundingClientRect();
      if (!source) return [];
      return Array.from({ length: b.count }, (_, i) => ({ id: `${b.id}-${i}`, x: source.left + source.width / 2, y: source.top + source.height / 2, tx: target.left + target.width / 2, ty: target.top + target.height / 2 }));
    });
    if (made.length) { setIngots(made); const t = window.setTimeout(() => setIngots([]), 1050); return () => window.clearTimeout(t); }
  }, [version, director]);

  const apply = useCallback(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const c = cam.current;
    const v = viewport();
    layer.style.transform = `translate3d(${v.w / 2 - c.x * c.z}px, ${v.h / 2 - c.y * c.z}px, 0) scale(${c.z})`;
    layer.style.setProperty('--inv', String(1 / c.z));
  }, []);

  // 每帧：推进镜头动画与平滑缩放
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(0.1, (now - last) / 1000);
      const speed = director.speed;
      director.update(speed ? elapsed * WARZONE_CLOCK_SCALE[speed] : 0);
      last = now;
      const a = anim.current;
      if (a) {
        const t = Math.min(1, (now - a.start) / (a.dur * 1000));
        const k = easeInOutSine(t);
        cam.current = clampCam({ x: a.from.x + (a.to.x - a.from.x) * k, y: a.from.y + (a.to.y - a.from.y) * k, z: a.from.z + (a.to.z - a.from.z) * k });
        if (t >= 1) anim.current = null;
      } else if (smoothZoom.current) {
        const s = smoothZoom.current;
        const c = cam.current;
        const nz = c.z + (s.z - c.z) * 0.22;
        // 以光标所在的世界点为锚缩放
        const v = viewport();
        const wx = c.x + (s.ax - v.w / 2) / c.z, wy = c.y + (s.ay - v.h / 2) / c.z;
        cam.current = clampCam({ z: nz, x: wx - (s.ax - v.w / 2) / nz, y: wy - (s.ay - v.h / 2) / nz });
        if (Math.abs(s.z - cam.current.z) < 0.002) smoothZoom.current = null;
      }
      apply();
      setZoomLevel(prev => (Math.abs(prev - cam.current.z) > 0.05 ? cam.current.z : prev));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onResize = () => { cam.current = clampCam(cam.current); apply(); };
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [apply, director]);

  const slideTo = useCallback((nodeId: string, duration: number, zoom?: number, cardSide: boolean | number = false) => {
    const city = war53.world.cities[nodeId];
    const node = legacyNodeForWorld(nodeId);
    if (!city && !node) return;
    const w = city ? graphPoint(city) : toWorld(node!);
    const z = Math.min(MAX_ZOOM, Math.max(minZoom(), zoom ?? cam.current.z));
    // 城市小卷开在右侧时，让城落在左侧可见区中央
    const offset = (typeof cardSide === 'number' ? cardSide : cardSide ? Math.min(220, viewport().w * 0.18) : 0) / z;
    smoothZoom.current = null;
    anim.current = { from: { ...cam.current }, to: clampCam({ x: w.x + offset, y: w.y, z }), start: performance.now(), dur: duration };
    lastPan.current = { target: nodeId, duration };
  }, [war53.world.cities]);

  const openNode = useCallback((nodeId: string) => {
    setSelected(nodeId);
    setCardOpen(false);
    slideTo(nodeId, PUSH_SEC, Math.max(cam.current.z, PUSH_ZOOM));
  }, [slideTo]);

  const snapshotForStory = useCallback((day: number): StorySnapshot => {
    const city = (id: string) => { const n = ZONE_NODES.find(x => x.id === id || x.recordId === id); const s = n ? cityStats(n) : undefined; return { prosperity: s?.morale ?? 0, grainDays: s?.grainDays ?? 0, arrearsMonths: id === 'ningyuan' ? fiscalState.ningyuanArrearsWan / 4 : undefined, merchantAffinity: director.economyOf(id)?.guild.affinity }; };
    return { day, stability: fiscalState.stability, cities: { yanan: city('yanan'), ningyuan: city('ningyuan'), suzhou: city('suzhou'), taiyuan: city('taiyuan') }, fiscal: { neitangSilver: fiscalState.neitangSilver }, shanhaiTroops: total(director.garrisonOf('shanhai')), xuanfuTroops: total(director.garrisonOf('xuanfu')) };
  // cityStats is intentionally a CourtKnown-derived presentation helper.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [director, fiscalState, version]);
  const storyDay = useRef(initialSave?.director.day ?? 0);
  useEffect(() => {
    if (director.day <= storyDay.current) return;
    for (let day = storyDay.current + 1; day <= director.day; day++) {
      // The strategic graph owns only player-visible campaign values; it never reads WorldTruth.
      war53.day = day;
      war53.courtStability = fiscalState.stability;
      setTraining(previous => {
        const next = { ...previous };
        for (const [cityId, unit] of Object.entries(next)) {
          if (war53.world.cities[cityId]?.nationId === 'ming') advanceDailyTraining(unit, { stipendRatio: fiscalState.stability < 35 ? .55 : .8, hasFamousGeneral: unit.tier !== 'weisuo', inCamp: true, hasGrain: fiscalState.stability >= 20 });
        }
        return next;
      });
      const wasContainment = war53.warPhase === 'SCRIPTED_CONTAINMENT';
      updateWarPhase(war53);
      const quarter = Math.floor(day / 90);
      if (war53.warPhase === 'TOTAL_WAR' && quarter > lastWarQuarter.current) {
        stepTotalWarQuarter(war53);
        lastWarQuarter.current = quarter;
      }
      if (wasContainment && war53.warPhase === 'TOTAL_WAR') playHallDrum();
      setArsenalQueue(prevQueue => {
        if (!prevQueue.length) return prevQueue;
        const nextQueue = prevQueue.map(item => ({ ...item }));
        setArsenal(prevStock => {
          const nextStock = { ...prevStock };
          advanceWorkshopDays(nextQueue, nextStock, 1, { taiyuanIron: true, teaHorseRoute: true, tiangongPrototype: true, ministerAbility: cabinet.works.ability });
          return nextStock;
        });
        return nextQueue;
      });
      setFocusTree(current => {
        const next = structuredClone(current);
        const result = advanceFocusDays(next, 1);
        if (result.completed) applyFocusCompletion(result.completed);
        if (result.aiAggressions) setDiplomacy(d => { const copy = structuredClone(d); registerAiAggression(copy, result.aiAggressions); return copy; });
        return next;
      });
      setResearchState(current => {
        const next = structuredClone(current);
        const finished = advanceResearchDays(next, 1);
        for (const tech of finished) {
          director.upgradeTech(tech.track);
          if (tech.id === 'craft_foshan_steel') setArsenal(a => ({ ...a, polearmsArmor: a.polearmsArmor + 20000 }));
          if (tech.id === 'art_banjiu_musket') setArsenal(a => ({ ...a, musketsPowder: a.musketsPowder + 15000 }));
          if (tech.id === 'art_hongyi_heavy') setArsenal(a => ({ ...a, heavyCannonsCarts: a.heavyCannonsCarts + 3000 }));
          setCourier({ text: `格物告成：${tech.name}`, targetNodeId: 'jingshi', expiresDay: day + 7 });
        }
        return next;
      });
      setDemographics(current => {
        const next = structuredClone(current);
        advanceDemographicsDay(next, day, taxPolicy);
        return next;
      });
      if (day % 90 === 0 && TAX_POLICY_INFO[taxPolicy].quarterDeltaWan !== 0) {
        fiscalState.taicangSilver = Math.max(0, fiscalState.taicangSilver + TAX_POLICY_INFO[taxPolicy].quarterDeltaWan);
      }
      setProductionLines(current => { const next=structuredClone(current); advanceProductionDays(next,1); return next; });
      setDiplomacy(current => { const next=structuredClone(current); advanceDiplomacyDays(next,1); return next; });
      lastWarDay.current = day;
      const result = advanceStoryDay(storyState, snapshotForStory(day));
      if (result.couriers.length) setCourier(result.couriers.at(-1));
      if (result.memorial) {
        director.setSpeed(0);
        playHallDrum();
        slideTo(result.memorial.cellId, CRISIS_PAN_SEC, Math.max(cam.current.z, 1.6));
        window.setTimeout(() => setStoryMemorial(result.memorial), CRISIS_PAN_SEC * 1000);
      }
    }
    storyDay.current = director.day;
    setWar53({ ...war53, world: cloneWorld53Graph(war53.world) });
    setFiscalState({ ...fiscalState }); setStoryVersion(v => v + 1);
  }, [director, version, storyState, snapshotForStory, slideTo, fiscalState, fiscalReforms, lastSettledDay, war53]);

  const chooseStory = (optionId: string) => { if (!storyMemorial) return; const flags = storyState.choose(storyMemorial, optionId); if (flags.includes('confiscation_batch_1')) { receiveConfiscationConvoy(fiscalState); receiveConfiscationConvoy(fiscalState); } if (flags.includes('zheng_pacified')) fiscalState.taicangSilver = Math.max(0, fiscalState.taicangSilver - 3); setFiscalState({ ...fiscalState }); setStoryVersion(v => v + 1); setStoryMemorial(undefined); if (!director.blocked) director.setSpeed(1); };
  const resolveVignette = (actionId: string) => { const result = storyState.resolveVignette(actionId, snapshotForStory(director.day)); if (result.neitangGain) fiscalState.neitangSilver += result.neitangGain; if (result.morale) for (const node of ZONE_NODES.filter(n => n.realm === 'ming')) director.world.moraleShift[node.id] = (director.world.moraleShift[node.id] ?? 0) + result.morale; setFiscalState({ ...fiscalState }); setStoryVersion(v => v + 1); };
  const startClanReform = () => { if (!fiscalReforms.cutClanStipends) { const next = beginCutClanStipends(fiscalState); setFiscalReforms({ ...fiscalReforms, ...next }); setFiscalState({ ...fiscalState }); } };
  const startGhostReform = () => { if (!fiscalReforms.purgeGhostSoldiers) { setFiscalReforms({ ...fiscalReforms, purgeGhostSoldiers: true }); advanceFiscalDays(fiscalState, { purgeGhostSoldiers: true }, 1); setFiscalState({ ...fiscalState }); } };

  const applyFocusCompletion = (completedId: MingFocusId) => {
    const def = MING_FOCUSES[completedId];
    playHallDrum();
    if (completedId === 'focus_imperial_will') { fiscalState.stability = Math.min(100, fiscalState.stability + 8); fiscalState.taicangSilver += 6; }
    else if (completedId === 'focus_strict_kaocheng') { fiscalState.taicangSilver += 9; }
    else if (completedId === 'focus_grand_council') { fiscalState.taicangSilver += 12; fiscalState.stability = Math.min(100, fiscalState.stability + 10); }
    else if (completedId === 'focus_scholar_cabinet') { setResearchState(r => { const c = structuredClone(r); const s3 = c.slots.find(s => s.slotId === 3); if (s3) s3.unlocked = true; return c; });  for (const n of ZONE_NODES.filter(x => x.realm === 'ming')) director.world.moraleShift[n.id] = (director.world.moraleShift[n.id] ?? 0) + 6; setArsenal(a => ({ ...a, musketsPowder: a.musketsPowder + 12000 })); }
    else if (completedId === 'focus_trade_notes') { fiscalState.taicangSilver += 10; }
    else if (completedId === 'focus_dual_treasury') { fiscalState.taicangSilver += 15; fiscalState.ningyuanArrearsWan = Math.max(0, fiscalState.ningyuanArrearsWan - 8); }
    else if (completedId === 'focus_taiyuan_furnace') { setArsenal(a => ({ ...a, polearmsArmor: a.polearmsArmor + 24000, musketsPowder: a.musketsPowder + 15000 })); }
    else if (completedId === 'focus_foshan_wanggong') { setResearchState(r => { const c = structuredClone(r); const s3 = c.slots.find(s => s.slotId === 3); if (s3) s3.unlocked = true; return c; });  setProductionLines(p => { const c = structuredClone(p); unlockProductionSlots(c, 1); return c; }); setArsenal(a => ({ ...a, heavyCannonsCarts: a.heavyCannonsCarts + 2400 })); }
    else if (completedId === 'focus_doctrine_firepower') { setArsenal(a => ({ ...a, heavyCannonsCarts: a.heavyCannonsCarts + 3600, musketsPowder: a.musketsPowder + 20000 })); }
    else if (completedId === 'focus_doctrine_cavalry') { setArsenal(a => ({ ...a, heavyCavalryHorses: a.heavyCavalryHorses + 8000 })); }
    else if (completedId === 'focus_doctrine_navy') { fiscalState.taicangSilver += 8; }
    else if (completedId === 'focus_liaoxi_plan') { director.world.moraleShift.ningyuan = (director.world.moraleShift.ningyuan ?? 0) + 10; director.world.moraleShift.shanhai = (director.world.moraleShift.shanhai ?? 0) + 10; director.world.reinforcementPool = (director.world.reinforcementPool ?? 0) + 3000; }
    else if (completedId === 'focus_reclaim_liaoyang') { for (const c of ['shengjing', 'liaoyang', 'guangning', 'lvshun']) director.court.scoutedEnemyCells[c] = director.day + 60; setArsenal(a => ({ ...a, musketsPowder: a.musketsPowder + 18000 })); fiscalState.stability = Math.min(100, fiscalState.stability + 8); }
    else if (completedId === 'focus_nurgan_restored') { fiscalState.stability = Math.min(100, fiscalState.stability + 15); fiscalState.taicangSilver += 12; }
    else if (completedId === 'focus_ordos_tuntian') { for (const c of ['yanan', 'yulin', 'datong']) director.world.moraleShift[c] = (director.world.moraleShift[c] ?? 0) + 8; }
    else if (completedId === 'focus_pacify_mongols') { setArsenal(a => ({ ...a, heavyCavalryHorses: a.heavyCavalryHorses + 6000 })); }
    else if (completedId === 'focus_pacify_minhai') { fiscalState.taicangSilver += 9; director.world.moraleShift.yuegang = (director.world.moraleShift.yuegang ?? 0) + 8; }
    else if (completedId === 'focus_tributary_order') { fiscalState.taicangSilver += 8; }
    setCourier({ text: `国策颁行：${def.name}`, targetNodeId: 'jingshi', expiresDay: director.day + 8 });
  };

  const executeCityPlanAction = (cityId: string, cellId: string, spec: CityActionSpec) => {
    const key = `${cityId}:${spec.label}`;
    const until = cityCooldowns[key] ?? -1;
    if (director.day < until) {
      return { ok: false, message: `此项政令方才奉旨施行，尚余 ${until - director.day} 日方可再次督办。`, cooldownRemaining: until - director.day };
    }
    if (spec.costWan > 0 && fiscalState.taicangSilver < spec.costWan) {
      return { ok: false, message: `太仓现存银不足 ${spec.costWan.toFixed(1)} 万两，请先催解江南正银或拨内帑济急。` };
    }
    fiscalState.taicangSilver = Math.max(0, fiscalState.taicangSilver - spec.costWan + (spec.gainSilverWan ?? 0));
    if (spec.gainNeitangWan) fiscalState.neitangSilver += spec.gainNeitangWan;
    if (spec.moraleDelta) director.world.moraleShift[cellId] = (director.world.moraleShift[cellId] ?? 0) + spec.moraleDelta;
    setDemographics(prev => {
      const next = structuredClone(prev);
      applyGovernanceToCityDemographics(next, cityId, spec.mode, spec.demoCategory);
      return next;
    });
    if (spec.kind === 'foreign_scout') {
      director.court.scoutedEnemyCells[cityId] = director.day + 30;
      director.court.scoutedEnemyCells[cellId] = director.day + 30;
    } else if (spec.kind === 'foreign_diplomacy') {
      setArsenal(a => ({ ...a, heavyCavalryHorses: a.heavyCavalryHorses + 1200 }));
    } else if (spec.kind === 'arsenal_supply') {
      setArsenal(a => ({ ...a, musketsPowder: a.musketsPowder + 1800, heavyCannonsCarts: a.heavyCannonsCarts + 400 }));
    }
    if ((spec.gainSilverWan ?? 0) > 0) {
      director.world.silverBursts.push({ id: Date.now(), cell: cellId, count: 4, day: director.day });
    }
    setCityCooldowns(prev => ({ ...prev, [key]: director.day + spec.cooldownDays }));
    setFiscalState({ ...fiscalState });
    return {
      ok: true,
      message: `${spec.receipt}（${spec.costWan > 0 ? `耗太仓 ${spec.costWan.toFixed(1)} 万两` : '未动太仓'}${spec.gainSilverWan ? ` · 实收 +${spec.gainSilverWan.toFixed(1)} 万两` : ''}${spec.gainNeitangWan ? ` · 内帑 +${spec.gainNeitangWan.toFixed(1)} 万两` : ''}${spec.moraleDelta ? ` · 民心 +${spec.moraleDelta}` : ''}）`,
    };
  };

  const jumpToCity = useCallback((cityId: string) => {
    const node = ZONE_NODES.find(n => n.recordId === cityId || n.id === cityId);
    if (!node) return;
    setSelected(node.id);
    setCardOpen(true);
    slideTo(node.id, JUMP_SEC, undefined, true);
  }, [slideTo]);

  // 压境 / 回奏：镜头 0.8 秒滑到事发地，再展开右侧半幅奏折
  const shownMemorial = useRef<typeof director.memorial>(null);
  const folioTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const m = director.memorial;
    if (m === shownMemorial.current) return;
    shownMemorial.current = m;
    window.clearTimeout(folioTimer.current);
    setFolioVisible(false);
    if (!m) {
      // 盖印收卷后：若有两军交锋，镜头去看第三拍落地
      const clash = director.world.clashes[0];
      if (clash) slideTo(clash.cell, CRISIS_PAN_SEC, Math.max(cam.current.z, 1.6));
      return;
    }
    setCardOpen(false);
    setSelected(m.cell);
    slideTo(m.cell, CRISIS_PAN_SEC, Math.max(cam.current.z, 1.6), viewport().w * 0.25);
    folioTimer.current = window.setTimeout(() => setFolioVisible(true), CRISIS_PAN_SEC * 1000);
  }, [director, version, slideTo]);

  // 防丢奏折兜底：若堂鼓暂候且无全屏弹窗遮挡，确保急奏必在 0.85s 内展开，绝不静默卡死
  useEffect(() => {
    if (!director.memorial || folioVisible || spatialPanel || cityInspection || focusOpen || grandCaseModalId || tacticalOpen) return;
    const t = window.setTimeout(() => setFolioVisible(true), 850);
    return () => window.clearTimeout(t);
  }, [director.memorial, folioVisible, spatialPanel, cityInspection, focusOpen, version]);

  const finishGuide = useCallback((whisper = false) => {
    director.world.flags.add('guide_done');
    saveCampaign(director);
    if (whisper) {
      setGuideWhisper(true);
      window.setTimeout(() => setGuideWhisper(false), 3000);
    }
  }, [director]);
  const prepare = (action: PrepAction) => { director.prepare(action.eventId, action.id); };
  const decide = (id: string) => {
    const ok = director.decide(id);
    if (ok && guideStep === 1) setGuideStep(2);
    return ok;
  };
  const dispatch = (from: string, to: string, send: Troops) => {
    const result = director.dispatch(from, to, send);
    const targetCity = war53.world.cities[to] ?? war53.world.cities[Object.entries(LEGACY_NODE_BY_WORLD).find(([, legacy]) => legacy === to)?.[0] ?? ''];
    if (result.ok && targetCity && targetCity.initialNationId !== 'ming') {
      war53.playerInvadedForeign = true;
      updateWarPhase(war53);
      setWar53({ ...war53, world: cloneWorld53Graph(war53.world) });
      playHallDrum();
    }
    if (result.ok && guideStep === 2) setGuideStep(3);
    return result;
  };
  const upgradeTech = (track: Parameters<StormDirector['upgradeTech']>[0]) => {
    const result = director.upgradeTech(track);
    if (result.ok && guideStep === 3) finishGuide(true);
    return result;
  };
  const upgradeIndustry = (cell: string) => {
    const result = director.upgradeIndustry(cell);
    if (result.ok && guideStep === 3) finishGuide(true);
    return result;
  };
  const openWarOffice = () => {
    setCardOpen(false);
    setCityInspection(false);
    setSpatialPanel('war');
  };
  // 补额的扣人、扣银与抵达结算由 StormDirector 的在途军令独占；这里仅令 React
  // 重读可见军令，避免暂停态的双击把 53 城训练册也提前加兵。
  const reinforceAtWarOffice = (_id: string) => { syncReinforcementTraining(); setVersion(value => value + 1); };
  const draftAtWarOffice = (size: number) => {
    setDemographics(prev => {
      const next = structuredClone(prev);
      draftLaborFromPrefectures(next, size);
      return next;
    });
    setVersion(value => value + 1);
  };
  const drillAtWarOffice = (id: string) => setTraining(current => {
    const unit = current[id];
    if (!unit) return current;
    const next = { ...current, [id]: { ...unit } };
    for (let day = 0; day < 7; day += 1) advanceDailyTraining(next[id], { stipendRatio: .8, hasFamousGeneral: next[id].tier !== 'weisuo', inCamp: true, hasGrain: true });
    return next;
  });
  const dispatchFromWarOffice = (id: string) => {
    const cell = legacyNodeForWorld(id)?.id;
    if (!cell || !director.canCommand(cell)) return;
    setTarget({ from: cell, send: director.garrisonOf(cell) });
    setSpatialPanel(undefined);
  };

  // 供浏览器自查脚本读取
  useEffect(() => {
    (window as unknown as { __warZone: unknown }).__warZone = {
      cam: () => ({ ...cam.current }), minZoom, lastPan: () => lastPan.current,
      setCam: (c: Cam) => { anim.current = null; smoothZoom.current = null; cam.current = clampCam(c); apply(); },
      jumpToCity, openNode, director, folioVisible: () => folioVisible,
    };
  }, [apply, jumpToCity, openNode, director, folioVisible]);

  // ---------- 输入 ----------
  const onPointerDown = (e: React.PointerEvent) => {
    // 盖在舆图上的界面需要自己收齐按下和松开事件。
    if (e.target !== e.currentTarget && !layerRef.current?.contains(e.target as Node)) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = { moved: false, pinch: 0, downX: e.clientX, downY: e.clientY, slop: e.pointerType === 'touch' ? TOUCH_DRAG_SLOP : MOUSE_DRAG_SLOP };
    anim.current = null;
    smoothZoom.current = null;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size >= 2) {
      const [p1, p2] = [...pointers.current.values()];
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      if (g.pinch > 0) {
        const c = cam.current, v = viewport();
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        const wx = c.x + (mx - v.w / 2) / c.z, wy = c.y + (my - v.h / 2) / c.z;
        const nz = c.z * d / g.pinch;
        cam.current = clampCam({ z: nz, x: wx - (mx - v.w / 2) / nz, y: wy - (my - v.h / 2) / nz });
      }
      g.pinch = d;
      g.moved = true;
      return;
    }
    if (!g.moved && Math.hypot(e.clientX - g.downX, e.clientY - g.downY) > g.slop) g.moved = true;
    if (g.moved) {
      const c = cam.current;
      cam.current = clampCam({ ...c, x: c.x - (e.clientX - prev.x) / c.z, y: c.y - (e.clientY - prev.y) / c.z });
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size < 2) gesture.current.pinch = 0;
    if (pointers.current.size === 0 && !gesture.current.moved) {
      const hit = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest('[data-node]') as HTMLElement | null;
      const cell = hit?.dataset.node;
      if (cell && target) {
        if (reach.some(r => r.cell === cell)) { if (dispatch(target.from, cell, target.send).ok) setTarget(null); }
      } else if (cell) openNode(cell);
    }
  };
  const onPointerCancel = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    gesture.current.moved = true;
    if (pointers.current.size < 2) gesture.current.pinch = 0;
  };
  const onWheel = (e: React.WheelEvent) => {
    const base = smoothZoom.current?.z ?? cam.current.z;
    const z = Math.min(MAX_ZOOM, Math.max(minZoom(), base * Math.exp(-e.deltaY * 0.0016)));
    anim.current = null;
    smoothZoom.current = { z, ax: e.clientX, ay: e.clientY };
  };

  // ---------- 下拉数据 ----------
  const provinceContributions = useMemo(() => {
    const sum = new Map<string, number>();
    for (const r of records) sum.set(r.province, (sum.get(r.province) ?? 0) + r.initialSeasonTax);
    return [...sum.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, seasonTax]) => ({ name, seasonTax }));
  }, []);
  const garrisonSupply = useMemo(() => ZONE_NODES.filter(n => n.kind === 'fort' && n.realm === 'ming').map(n => ({ name: n.name, grainDays: cityStats(n).grainDays })).sort((a, b) => a.grainDays - b.grainDays), []);

  function cityStats(node: ZoneNode) {
    const r = node.recordId ? records.find(rec => rec.cityId === node.recordId) : undefined;
    if (r) {
      const base = ['yanan', 'ningyuan', 'suzhou', 'yuegang'].includes(r.cityId) ? director.engine.knownMorale(r) : r.initialMorale;
      const morale = Math.max(0, Math.min(100, base + (director.world.moraleShift[node.id] ?? 0)));
      return { province: r.province, morale, grainDays: r.initialGrainDays, seasonTax: r.initialSeasonTax, defense: r.defenseScore, role: r.strategicRole, recordId: r.cityId };
    }
    const f = node.fallback;
    return { province: f?.province ?? '', morale: Math.max(0, Math.min(100, (f?.morale ?? 0) + (director.world.moraleShift[node.id] ?? 0))), grainDays: f?.grainDays ?? 0, seasonTax: f?.seasonTax ?? 0, defense: f?.defense ?? 0, role: '', recordId: '' };
  }

  const selectedCity = selected ? war53.world.cities[selected] : undefined;
  const selectedNode = selected ? (legacyNodeForWorld(selected) ?? (selectedCity ? { id: selectedCity.id, name: selectedCity.name, realm: selectedCity.nationId, kind: 'city', x: selectedCity.xPct, y: selectedCity.yPct, recordId: selectedCity.id } as unknown as ZoneNode : undefined)) : undefined;
  const inspectionStats = cityInspection && selectedNode ? cityStats(selectedNode) : undefined;
  const inspectionCell = selectedNode?.recordId || selectedNode?.id || '';
  const inspectionEconomy = inspectionStats && selectedCity?.nationId === 'ming' ? director.economyOf(inspectionCell) : undefined;
  const inspectionIndustry = inspectionStats && selectedNode && selectedCity?.nationId === 'ming' ? director.industryOf(selectedNode.id) : undefined;
  const activeEdges = new Set(selected ? war53.world.edges.filter(edge => edge.from === selected).map(edge => edge.to) : []);
  const crisisIds = new Set(summary.lowestMoraleCities.filter(c => c.score < 45).map(c => c.cityId));
  const lowDetail = zoomLevel < 1.25;
  const strategy = useMemo(() => {
    const season = livingWorldDate(director.day).season as MapSeason;
    const ming = Object.values(war53.world.cities).filter(city => city.nationId === 'ming').map(city => city.id);
    const canal = evaluateGrandCanal({ mingControlledIds: ming, season, yellowRiverBreached: false });
    const sea = evaluateBohaiSeaLane({ dengzhouHasNavy: (training.dengzhou?.troops ?? 0) > 0, season });
    const beacons = computeBeaconAlerts({ enemyGatherDays: war53.warPhase === 'TOTAL_WAR' ? 0 : 20, mingBorderIds: ming });
    return { canal, sea, beacons: new Set<string>(beacons.map(alert => alert.cellId)) };
  }, [director.day, training.dengzhou?.troops, war53.warPhase, war53.world.cities]);
  const authoritativeTroops = (cityId: string) => {
    const cell = campaignCellForWorld(cityId);
    if (cell in director.world.garrison) return total(director.garrisonOf(cell));
    return training[cityId]?.troops ?? war53.world.cities[cityId]?.troops ?? 0;
  };
  const historicalAlert = useMemo(() => getActiveHistoricalAlert(director.day), [director.day]);
  const focusHistoricalCity = useCallback((cityId: string) => {
    openNode(cityId);
  }, [openNode]);
  const combatBubble = resolveCombatBubble(frontline.attacker, frontline.defender, { fortress: 8, attackerSupply: true, defenderSupply: false });
  const resolveCombat = () => { setFrontline(current=>({ attacker:{...current.attacker,org:Math.max(0,current.attacker.org-6)}, defender:{...current.defender,org:Math.max(0,current.defender.org-14),troops:Math.max(0,current.defender.troops-1300)} })); if(frontline.defender.org<=14){ setArsenal(a=>({...a,musketsPowder:a.musketsPowder+2400,heavyCannonsCarts:a.heavyCannonsCarts+360,heavyCavalryHorses:a.heavyCavalryHorses+900})); setCombatReport('合围全歼 · 缴获 30% 军械充入工部武库'); } };

  return (
    <main className={'wz-root filter-' + mapFilter + (lowDetail ? ' is-far' : '')} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel} onWheel={onWheel}>
      <div ref={layerRef} className="wz-layer" style={{ width: MAP_W, height: MAP_H }}>
        <img className="wz-base" src={MAP_BASE} width={MAP_W} height={MAP_H} alt="" draggable={false} />
        <svg className="wz-edges" viewBox={`0 0 ${MAP_W} ${MAP_H}`} width={MAP_W} height={MAP_H} aria-hidden="true">
          {war53.world.edges.filter(edge => edge.from < edge.to).map((edge, index) => {
            const a = graphPoint(war53.world.cities[edge.from]), b = graphPoint(war53.world.cities[edge.to]);
            const on = selected !== null && (edge.from === selected || edge.to === selected || activeEdges.has(edge.from) || activeEdges.has(edge.to));
            return <path key={`${edge.from}:${edge.to}:${index}`} className={`wz-edge is-${edge.isSea ? 'sea' : 'land'}${on ? ' is-on' : ''}`} d={arcPath(a.x, a.y, b.x, b.y)} />;
          })}
          {mapFilter === 'military' && strategy.canal.route.slice(0, -1).map((from, index) => { const a = graphPoint(war53.world.cities[from]), b = graphPoint(war53.world.cities[strategy.canal.route[index + 1]]); return <path key={'canal-'+from} className={'wz-strategy-line canal ' + strategy.canal.status} d={arcPath(a.x, a.y, b.x, b.y)} />; })}
          {mapFilter === 'military' && strategy.sea.route.slice(0, -1).map((from, index) => { const a = graphPoint(war53.world.cities[from]), b = graphPoint(war53.world.cities[strategy.sea.route[index + 1]]); return <path key={'bohai-'+from} className={'wz-strategy-line bohai ' + strategy.sea.status} d={arcPath(a.x, a.y, b.x, b.y)} />; })}
          {mapFilter === 'military' && strategy.canal.status === 'open' && <g className="wz-canal-sails"><circle r="4"><animateMotion dur="4s" repeatCount="indefinite" path={arcPath(graphPoint(war53.world.cities.hangzhou).x, graphPoint(war53.world.cities.hangzhou).y, graphPoint(war53.world.cities.shuntian).x, graphPoint(war53.world.cities.shuntian).y)} /></circle></g>}
        </svg>
        <CampaignLayer director={director} sprites={sprites} part="ground" showDetail={zoomLevel >= 1.45 && !target} />
        {REALM_LABELS.map(label => (
          <span key={label.name} className={'wz-realm' + (label.size <= 14 ? ' is-territory-note' : '')} style={{ left: `${label.x}%`, top: `${label.y}%`, color: label.tone, fontSize: label.size }}>{label.name}</span>
        ))}
        {Object.values(war53.world.cities).map(city => {
          const oldNode = legacyNodeForWorld(city.id);
          const node = { id: city.id, name: city.name, realm: city.nationId, kind: oldNode?.kind ?? (city.nationId === 'mongol' ? 'steppe' : 'city'), recordId: city.id, labelSide: 'below' } as unknown as ZoneNode;
          const w = graphPoint(city);
          const sprite = node.kind === 'steppe' ? undefined : sprites[node.kind];
          const crisis = crisisIds.has(city.id);
          const lost = false;
          const captured = city.nationId === 'ming' && city.initialNationId !== 'ming';
          const r = target && oldNode ? reach.find(x => x.cell === oldNode.id) : undefined;
          const troopsHere = authoritativeTroops(city.id);
          const economy = city.nationId === 'ming' ? director.economyOf(city.id) : undefined;
          return (
            <div key={node.id} className={`wz-node realm-${node.realm} kind-${node.kind}${selected === node.id ? ' is-selected' : ''}${crisis ? ' is-crisis' : ''}${strategy.beacons.has(node.id) ? ' has-beacon' : ''}${['shanhai','ningyuan','xuanfu','luoyang','xian','chengdu'].includes(node.id) ? ' is-key-pass' : ''}${lost ? ' is-lost' : ''}${captured ? ' is-captured' : ''}${target ? (r ? ' is-target' : node.id === target.from ? ' is-origin' : ' is-dim') : ''}`} style={{ left: w.x, top: w.y }} data-node={node.id} role="button" tabIndex={0} aria-label={node.name}
              onDoubleClick={() => setCityInspection(true)}
              onKeyDown={e => { if (e.key === 'Enter') openNode(node.id); }}>
              <span className="wz-inv">
                {sprite && <img className="wz-building" src={sprite} alt="" draggable={false} />}
                {((city.nationId !== 'ming' && !captured) || lost) && <img className="wz-token" src={resolveAsset(`/assets/cutouts/token_${city.nationId === 'jin' ? 'jin' : city.nationId === 'joseon' ? 'joseon' : city.nationId === 'mongol' || city.nationId === 'tibet' ? 'mongol' : 'rebel'}.png`)} alt="" draggable={false} />}
                {captured && <img className="wz-token" src={resolveAsset("/assets/cutouts/token_ming.png")} alt="" draggable={false} />}
                {!target && zoomLevel >= 1.45 && troopsHere > 0 && !director.canCommand(node.id) && <span className="wz-troops wz-world-troops">{(troopsHere / 10000).toFixed(1)}万</span>}
                {!target && zoomLevel >= 1.45 && troopsHere > 0 && director.canCommand(node.id) && <span className="wz-troops">{(troopsHere / 10000).toFixed(1)}万</span>}
                {r && <span className={'wz-eta kind-' + r.kind}>{r.kind === 'siege' ? '攻 ' : r.kind === 'bandit' ? '剿 ' : ''}{Math.ceil(r.days)}日</span>}
                {(zoomLevel >= 1.25 || CORE_CITY_LABELS.has(city.id)) && <span className={`wz-name side-${node.labelSide ?? 'below'}`}>{node.name}</span>}
                {!target && zoomLevel >= 1.22 && economy && node.realm === 'ming' && <EconomyMapMark economy={economy} />}
                {strategy.beacons.has(node.id) && <span className="wz-beacon" aria-label="狼烟告急"><i/><b/></span>}
                {selected === node.id && !target && !cardOpen && <span className="wz-city-pills" onPointerDown={e => e.stopPropagation()}><button type="button" className="is-enter-city" onClick={() => setCityInspection(true)}>入城视事</button><button type="button" className="is-command-city" onClick={() => setCardOpen(true)}>调兵军情</button></span>}
              </span>
            </div>
          );
        })}
        <CampaignLayer director={director} sprites={sprites} />
      </div>

      <div className="wz-hud" onPointerDown={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}>
        <TopLeftEmperorBar summary={summary} day={director.day} forceClosed={!!target || !!spatialPanel} onJumpToCity={jumpToCity} onReleaseNeitang={() => director.releaseNeitang()} courtInfo={{ efficiency: director.courtMetrics().executionEfficiency, weiStance: director.court.weiStance }} onOpenCourt={() => { setTarget(null); setCardOpen(false); setFolioVisible(false); setSpatialPanel('throne'); }} provinceContributions={provinceContributions} garrisonSupply={garrisonSupply} />
        <PendingSlips director={director} onFocus={cell => { slideTo(cell, CRISIS_PAN_SEC); setFolioVisible(true); }} />
      </div>
      {!spatialPanel && !cityInspection && (
        <aside className="wz-history-slip" aria-label="史势预警签" onPointerDown={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}>
          <button
            type="button"
            className="wz-history-trigger"
            aria-expanded={historySlipOpen}
            onClick={() => {
              const targetCity = historicalAlert.event.focusCities[0];
              if (targetCity) focusHistoricalCity(targetCity);
              setHistorySlipOpen(open => !open);
            }}
          >
            <span className="wz-history-seal">史势预警</span>
            <span className="wz-history-title">{historicalAlert.event.title}</span>
            <em className="wz-history-badge">{historicalAlert.status === 'upcoming' ? `余 ${historicalAlert.daysUntil} 日` : '当期'}</em>
          </button>
          {historySlipOpen && (
            <div className="wz-history-drop">
              <p>{historicalAlert.event.planHint}</p>
              <div className="wz-history-targets">
                {historicalAlert.event.focusCities.map(cityId => (
                  <button key={cityId} type="button" onClick={() => focusHistoricalCity(cityId)}>
                    推镜 · {getCityNameByRepoId(cityId)}
                  </button>
                ))}
                <button type="button" className="is-close" onClick={() => setHistorySlipOpen(false)}>收签</button>
              </div>
            </div>
          )}
        </aside>
      )}
      <CampaignClock director={director} onExitToTitle={onExitToTitle ? () => { saveCampaign(director, undefined, campaignStorySave(), war53Save(), phaseTwoSave(), stageFiveSave()); onExitToTitle(); } : undefined} />
      <div className={'wz-war-phase ' + (war53.warPhase === 'TOTAL_WAR' ? 'is-total' : '')} title={war53.warPhase === 'TOTAL_WAR' ? `全面战争：${war53.triggerReason ?? '烽火已起'}` : '蓄力练兵期：外邦本土出兵、Day 1950、朝廷稳固低于 28 或失五城即转全面战争'}>{war53.warPhase === 'TOTAL_WAR' ? '四夷交侵·全面战争' : '蓄力练兵期'}</div>
      <button className={'wz-tension '+(diplomacy.worldTension>=65?'is-fire':'')} onClick={()=>setFocusOpen(true)}>天下烽烟 {diplomacy.worldTension}%</button><button className="wz-focus-entry" onClick={()=>setFocusOpen(true)}>帝国国策</button><button className={"wz-cases-entry" + (resolvedCasesCount < 8 ? " is-pending" : "")} onClick={()=>{ director.setSpeed(0); setGrandCaseModalId(CHONGZHEN_THREE_CASES.find(c => !threeCases.resolvedVerdicts[c.id])?.id ?? "case_wei_faction"); }}>八案廷议 {resolvedCasesCount}/8</button><button className="wz-tactical-entry" onClick={()=>{ director.setSpeed(0); setTacticalOpen(true); }}>军机演武 {wonTheatersCount}/5</button>
      <button className={'wz-combat-bubble is-'+combatBubble.color} onClick={()=>setCombatCard(v=>!v)} style={{left:'57%',top:'35%'}}>战况 {combatBubble.score}</button>
      {combatCard&&<aside className="wz-combat-card"><button onClick={()=>setCombatCard(false)}>收</button><b>宁远前线 · 战况详卡</b><p>{frontline.attacker.nation}统帅 +{frontline.attacker.commander}　火炮压制 +{combatBubble.detail.artillery}　雄关 +{combatBubble.detail.fortress}</p><label>大明 {frontline.attacker.troops} · 组织 {frontline.attacker.org}<progress value={frontline.attacker.org} max="100"/></label><label>后金 {frontline.defender.troops} · 组织 {frontline.defender.org}<progress value={frontline.defender.org} max="100"/></label><small>敌军补给：已断</small><button onClick={resolveCombat}>推进一日</button></aside>}
      {combatReport&&<button className="wz-encirclement" onClick={()=>setCombatReport(undefined)}>{combatReport}</button>}
      <nav className="wz-filter" aria-label="四色天子舆图滤镜">{([['political','山河政区'],['famine','民生饥荒'],['tax','赋税隐田'],['military','兵防粮道']] as const).map(([id,label]) => <button key={id} type="button" className={mapFilter === id ? 'is-active' : ''} aria-pressed={mapFilter === id} onClick={() => setMapFilter(id)}>{label}</button>)}</nav>
      {!initialSave && (!director.world.flags.has('guide_done') || guideWhisper) && !folioVisible && !target && !director.outcome && <OnboardingGuide step={guideStep} whisper={guideWhisper} onDismiss={() => finishGuide()} />}
      <div className="wz-ingots" aria-hidden="true">{ingots.map(i => <img key={i.id} className="wz-flying-ingot" src={resolveAsset("/assets/ui_tokens/token_gold_ingot.png")} style={{ '--x': `${i.x}px`, '--y': `${i.y}px`, '--tx': `${i.tx}px`, '--ty': `${i.ty}px` } as React.CSSProperties} />)}</div>
      {target && <TargetHint from={target.from} send={target.send} count={reach.length} onCancel={() => setTarget(null)} />}
      {!target && !folioVisible && !cardOpen && !spatialPanel && !director.outcome && <div className="court-dock" onPointerDown={e => e.stopPropagation()}>{([['throne','court','金銮早朝'],['court','balance','百官制衡'],['spy','spy','锦衣卫'],['forge','court','钦天工部'],['war','balance','兵部校场']] as const).map(([panel,icon,label]) => <button key={label} type="button" className="court-entry" onClick={() => setSpatialPanel(panel)}><FactionSpriteIcon kind={icon} className="court-entry-icon"/><span>{label}</span></button>)}</div>}
      <RumorLine director={director} />
      <MemorialFolio memorial={director.memorial} visible={!director.outcome && folioVisible} onDecide={decide} sealSrc={sprites.seal} />
      <OutcomeScroll outcome={diplomacy.sandboxEndlessMode ? null : director.outcome} ending={evaluateMingEnding({ dynastySurvives: director.outcome?.status === 'victory', shengjingRecovered: war53.world.cities.shengjing?.nationId === 'ming', northernFrontHeld: !director.world.lost.has('xuanfu'), southernRealmHeld: !director.world.lost.has('suzhou'), beijingHeld: !director.world.lost.has('jingshi') })} onRestart={() => onRestart?.()} onExit={onExitToTitle} onEndless={()=>setDiplomacy(d=>({...d,chronicleIssued:true,sandboxEndlessMode:true}))} />
      {focusOpen&&<NationalFocusModal state={focusTree} onChange={setFocusTree} onClose={()=>setFocusOpen(false)}/>}
      {tacticalOpen && <TacticalBattleModal theaters={battleTheaters} initialTheaterCityId={selectedCity?.id ?? selected ?? undefined} fiscal={fiscalState} arsenal={arsenal} onUpdateTheaters={setBattleTheaters} onCutSupplyCost={cost => { if (director.fiscal.taicangSilver < cost) return false; director.fiscal.taicangSilver = Math.round((director.fiscal.taicangSilver - cost) * 10) / 10; setFiscalState({ ...director.fiscal }); return true; }} onBattleVictory={handleTacticalVictory} onClose={() => { setTacticalOpen(false); if (!director.blocked) director.setSpeed(1); }} />}
      {grandCaseModalId && <GrandCasesDebateModal state={threeCases} initialCaseId={grandCaseModalId} day={director.day} fiscal={fiscalState} onSelectVerdict={handleSelectGrandCaseVerdict} onClose={() => { setThreeCases(prev => prev.resolvedVerdicts[grandCaseModalId] || prev.dismissedAutoPop.includes(grandCaseModalId) ? prev : { ...prev, dismissedAutoPop: [...prev.dismissedAutoPop, grandCaseModalId] }); setGrandCaseModalId(null); if (!director.blocked) director.setSpeed(1); }} />}
      {spatialPanel === 'war' && <WarCampSpatialPanel training={training} arsenal={arsenal} empireYoungLaborWan={empireDemo.youngLaborWan} reinforcementCityId={selected ?? undefined} director={director} onClose={() => setSpatialPanel(undefined)} onForge={() => setSpatialPanel('forge')} onReinforce={reinforceAtWarOffice} onDispatch={dispatchFromWarOffice} onDraft={draftAtWarOffice} onDrill={drillAtWarOffice} />}
      {spatialPanel === 'court' && <ImperialCourtSpatialPanel director={director} cabinet={cabinet} onAppoint={officer => { setCabinet(prev => ({ ...prev, [officer.office]: officer })); setFiscalState({ ...fiscalState }); }} onCabinetReplaceAll={next => { setCabinet(next); setFiscalState({ ...fiscalState }); }} taxPolicy={taxPolicy} onTaxPolicyChange={p => { setTaxPolicy(p); setFiscalState({ ...fiscalState }); }} onDispatchGovernor={(cId, gName) => setDemographics(prev => prev[cId] ? { ...prev, [cId]: { ...prev[cId], governorName: gName, droughtSeverity: Math.max(0, prev[cId].droughtSeverity - 1) } } : prev)} fiscal={fiscalState} reforms={reforms} onClose={() => setSpatialPanel(undefined)} onReform={setReformCase} onCutClan={startClanReform} onPurgeGhost={startGhostReform} onOpenForge={() => setSpatialPanel('forge')} />}
      {spatialPanel === 'spy' && <JinyiweiSpatialPanel director={director} onClose={() => setSpatialPanel(undefined)} onScout={cell => director.spyEnemy(cell)} />}
      {spatialPanel === 'forge' && <TiangongForgeSpatialPanel arsenal={arsenal} queue={arsenalQueue} production={productionLines} onProductionChange={setProductionLines} researchState={researchState} onResearchStateChange={next => setResearchState(next)} worksWisdom={officerStats(cabinet.works).wisdom} mineralSupplyRatio={empireDemo.materialSupplyRatio} onClose={() => setSpatialPanel(undefined)} onResearch={upgradeTech} onQueue={goods => setArsenalQueue(queue => { const next=queue.map(order=>({...order})); queueWorkshopOrder(next,goods,1200,{taiyuanIron:true,teaHorseRoute:true,tiangongPrototype:true,ministerAbility:cabinet.works.ability}); return next; })} />}
      {spatialPanel === 'throne' && <CourtThronePovScene director={director} cabinet={cabinet} fiscal={fiscalState} reforms={reforms} training={training} arsenal={arsenal} queue={arsenalQueue} production={productionLines} onProductionChange={setProductionLines} researchState={researchState} onResearchStateChange={next => setResearchState(next)} empireYoungLaborWan={empireDemo.youngLaborWan} mineralSupplyRatio={empireDemo.materialSupplyRatio} taxPolicy={taxPolicy} onTaxPolicyChange={p => { setTaxPolicy(p); setFiscalState({ ...fiscalState }); }} onClose={()=>setSpatialPanel(undefined)} onOpenCabinetPanel={()=>setSpatialPanel('court')} onOpenFocus={()=>{setSpatialPanel(undefined);setFocusOpen(true);}} onOpenGrandCases={()=>{setSpatialPanel(undefined);director.setSpeed(0);setGrandCaseModalId(CHONGZHEN_THREE_CASES.find(c => !threeCases.resolvedVerdicts[c.id])?.id ?? 'case_wei_faction');}} grandCasesBadge={`${resolvedCasesCount}/8`} onReform={setReformCase} onReinforce={reinforceAtWarOffice} onDispatch={dispatchFromWarOffice} onDraft={draftAtWarOffice} onDrill={drillAtWarOffice} onResearch={upgradeTech} onForge={goods=>setArsenalQueue(queue=>{const next=queue.map(order=>({...order}));queueWorkshopOrder(next,goods,1200,{taiyuanIron:true,teaHorseRoute:true,tiangongPrototype:true,ministerAbility:cabinet.works.ability});return next;})}/>}
      {/* 固定在屏幕上的剧情按钮：拦住按下事件，免得被地图根节点的指针捕获吃掉点击 */}
      <div style={{ display: 'contents' }} onPointerDown={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}>
      <PigeonTickerBar courier={courier} onArchive={() => { setCourier(undefined); storyState.archiveExpiredCouriers(director.day + 6); setStoryVersion(v => v + 1); }} onFocus={node => slideTo(node, JUMP_SEC)} />
      <ChronicleDrawer chronicles={storyState.chronicles} flags={storyState.storyFlags} />
      {!storyMemorial && storyState.pendingInbox.length > 0 && <button type="button" className={'story-inbox' + (storyState.pendingInbox.some(item => director.day - item.queuedDay > 30) ? ' is-overdue' : '')} onClick={() => { const m = storyState.reviewPending(storyState.pendingInbox[0].memorial.id, director.day); if (m) { playHallDrum(); director.setSpeed(0); slideTo(m.cellId, CRISIS_PAN_SEC); setStoryMemorial(m); setStoryVersion(v => v + 1); } }}>待批奏匣<b>{storyState.pendingInbox.length}</b></button>}
      </div>
      <StoryMemorialDrawer memorial={storyMemorial} onChoose={chooseStory} onClose={() => {
        // 「暂收入匣」：真的收进待批奏匣（原先只是关掉，急奏会丢失），并恢复时间流淌
        if (storyMemorial && !storyState.pendingInbox.some(item => item.memorial.id === storyMemorial.id)) storyState.pendingInbox.push({ memorial: storyMemorial, queuedDay: director.day });
        setStoryMemorial(undefined); setStoryVersion(v => v + 1);
        if (!director.blocked) director.setSpeed(1);
      }} />
      {diorama && (
        <div className="cp-lightbox" role="dialog" aria-label={diorama.title} onPointerDown={e => { e.stopPropagation(); setDiorama(null); }}>
          <figure>
            <img src={diorama.src} alt={diorama.title} />
            <figcaption><b>{diorama.title}</b>{diorama.caption}</figcaption>
          </figure>
        </div>
      )}

      {inspectionStats && selectedNode && selectedCity && <CityInspectionModal
        title={selectedNode.name}
        demographics={demographics[selectedCity.id]}
        src={cityDioramaSrc(inspectionStats.recordId, inspectionStats.morale)}
        stats={{
          ...inspectionStats,
          registeredPop: inspectionEconomy?.registeredPop,
          garrisonTroops: authoritativeTroops(selectedCity.id),
          scouted: selectedCity.nationId === 'ming' ? true : ((director.court.scoutedEnemyCells[selectedCity.id] ?? 0) > director.day || (director.court.scoutedEnemyCells[selectedNode.id] ?? 0) > director.day),
        }}
        actions={{
          water: inspectionIndustry?.track === 'agri' ? [{ label: `投资扩产 · ${inspectionIndustry.label} · 3 万两`, execute: () => upgradeIndustry(selectedNode.id) }] : undefined,
          market: inspectionEconomy ? [
            { label: '罢监发引 · 1.2 万两', execute: () => director.appeaseGuild(inspectionCell) },
            { label: '清丈查隐 · 1 万两', execute: () => director.cadastreAudit(inspectionCell) },
          ] : undefined,
        }}
        cooldownLookup={label => Math.max(0, (cityCooldowns[`${selectedCity.id}:${label}`] ?? 0) - director.day)}
        onExecuteAction={spec => executeCityPlanAction(selectedCity.id, inspectionCell || selectedCity.id, spec)}
        onClose={() => setCityInspection(false)}
        onOpenWar={selectedCity.nationId === 'ming' && training[selectedCity.id] ? openWarOffice : undefined}
      />}

      {selectedNode && selectedCity && (
        <aside className={'wz-card' + (cardOpen ? ' is-open' : '')} aria-label={selectedNode.name + '城市小卷'} onPointerDown={e => e.stopPropagation()}>
            <CityCard director={director} node={selectedNode} worldCity={selectedCity} capacity={computeNationCapacity(war53.world, selectedCity.nationId, { jinSmugglingBonus: .25 })} unit={training[selectedCity.id]} arsenal={arsenal} stats={cityStats(selectedNode)} known={summary.lowestMoraleCities.find(c => c.cityId === selectedNode.recordId)} lost={director.world.lost.has(selectedNode.id)} scouted={director.court.scoutedEnemyCells[selectedNode.id] > director.day} enemyTroops={selectedCity.troops} scoutDays={(director.court.scoutedEnemyCells[selectedNode.id] ?? director.day) - director.day} vignette={storyState.getCityVignette(selectedNode.recordId || selectedNode.id, snapshotForStory(director.day))} onVignette={resolveVignette} fiscal={fiscalState} onCutClan={startClanReform} onPurgeGhost={startGhostReform}
             prep={legacyNodeForWorld(selectedCity.id) ? director.prepActions(selectedNode.id) : []} onPrepare={prepare} onDiorama={setDiorama} onClose={() => { setCardOpen(false); setSelected(null); }} onOpenWar={openWarOffice} onOpenTactical={() => { setCardOpen(false); director.setSpeed(0); setTacticalOpen(true); }} onPromote={tier => setTraining(current => { const unit = current[selectedCity.id]; if (!unit) return current; const next = { ...current, [selectedCity.id]: { ...unit } }; const stock = { ...arsenal }; if (!promoteUnitTier(next[selectedCity.id], tier, stock)) return current; setArsenal(stock); return next; })}>
             {selectedCity.nationId === 'ming' && <ArsenalWorkshop arsenal={arsenal} queue={arsenalQueue} onQueue={goods => setArsenalQueue(queue => { const next = queue.map(order => ({ ...order })); queueWorkshopOrder(next, goods, 1200, { taiyuanIron: true, teaHorseRoute: true, tiangongPrototype: true, ministerAbility: cabinet.works.ability }); return next; })} />}
             {legacyNodeForWorld(selectedCity.id) && selectedCity.nationId === 'ming' && <GarrisonSection key={selectedNode.id} director={director} cell={selectedNode.id} onStartDispatch={send => { setTarget({ from: selectedNode.id, send }); setCardOpen(false); }} onUpgradeIndustry={upgradeIndustry} />}
          </CityCard>
        </aside>
      )}
      {reformCase && <ReformCaseModal reform={reformCase} state={reforms[reformCase]} onClose={() => setReformCase(undefined)} onStart={id => {
        setReforms(current => {
          const prev = current[id];
          const copy = { ...prev };
          const before = copy.savingsWan;
          advanceReform(copy, { kitchenLedger: true, uprightCommissioner: true, eightWanAllocated: true, qianXuDossier: true, governorRemoved: true, spyArrest: true, saltPermit: true, civilMilitaryBalanced: true }, cabinet, 25);
          const gained = Math.max(0, copy.savingsWan - before);
          if (gained > 0) {
            fiscalState.taicangSilver += gained;
            setFiscalState({ ...fiscalState });
          }
          return { ...current, [id]: copy };
        });
        setReformCase(undefined);
      }} />}
    </main>
  );
}

const GOOD_LABELS: Record<keyof Arsenal, string> = { polearmsArmor: '刀枪绵甲', musketsPowder: '鸟铳火药', heavyCavalryHorses: '重甲战马', heavyCannonsCarts: '红夷炮车' };
const TIER_COUNTER_NOTES: Record<UnitTierId, string> = {
  weisuo: '守备屯卒 · 忌平地硬撼八旗重骑（×0.65）',
  pikemen: '绵甲长枪 · 正面克制无甲流寇（×1.25）',
  musketeers: '偏厢火铳 · 大克八旗重骑（×1.32）与游骑（×1.35）',
  artillery: '西洋重炮 · 大克楯车坚城（×1.38）与骑阵（×1.22）',
  elite_cavalry: '三眼铳铁骑 · 硬撼八旗（×1.28）· 碾压流寇（×1.45）',
};
const TIER_LABELS: Record<UnitTierId, string> = { weisuo: '卫所屯兵', pikemen: '长枪步营', musketeers: '神机火铳营', artillery: '红夷炮车营', elite_cavalry: '关宁铁骑' };

function ArsenalWorkshop({ arsenal, queue, onQueue }: { arsenal: Arsenal; queue: WorkshopOrder[]; onQueue: (goods: keyof Arsenal) => void }) {
  const goods: Array<[keyof Arsenal, string]> = [['polearmsArmor', '甲仗库'], ['musketsPowder', '火器药局'], ['heavyCavalryHorses', '马政库'], ['heavyCannonsCarts', '炮车局']];
  return <section className="arsenal-workshop" aria-label="工部四库军械"><h4>工部四库 · 造械排产</h4>{goods.map(([id, label]) => <div className="arsenal-good" key={id}><ArsenalUnitSpriteIcon kind={id} alt={label} /><b>{label}</b><span>{arsenal[id].toLocaleString()}</span><button type="button" onClick={() => onQueue(id)}>急造一批</button></div>)}<p className="arsenal-queue">{queue.length ? `在造：${queue.map(order => `${GOOD_LABELS[order.goods]}·余${order.daysRemaining}日`).join('　')}` : '五阶整编：卫所屯兵 → 长枪步营 → 神机火铳营 → 红夷炮车营 → 关宁铁骑。'}</p></section>;
}

function EconomyMapMark({ economy }: { economy: NonNullable<ReturnType<StormDirector['economyOf']>> }) {
  const smoke = economy.pop < 30 ? 1 : economy.pop <= 80 ? 2 : 3;
  return <span className="wz-economy-mark" aria-hidden="true"><span className="wz-smoke">{Array.from({ length: smoke }, (_, i) => <i key={i} />)}</span>{economy.foodShortage && <i className="wz-flee" />}<span className="wz-sector"><SectorGlyph sector={economy.primarySector} /></span><span className={'wz-guild-seal tier-' + economy.tier}>{economy.seal}</span></span>;
}
function SectorGlyph({ sector }: { sector: Sector }) {
  if (sector === 'agri') return <svg viewBox="0 0 18 18"><path d="M9 16V3M9 7C5 7 4 4 4 3c3 0 5 1 5 4m0 4c4 0 5-3 5-4-3 0-5 1-5 4" /></svg>;
  if (sector === 'mining') return <svg viewBox="0 0 18 18"><path d="m3 5 10 10M6 3l9 3-3 3-9-3zM3 15l4-4" /></svg>;
  return <svg viewBox="0 0 18 18"><path d="M3 13h12L9 5zM2 15h14M5 3v10" /></svg>;
}

function CityCard({ director, node, worldCity, capacity, unit, arsenal, stats, known, lost, scouted = false, enemyTroops = 0, scoutDays = 0, prep, onPrepare, onDiorama, onClose, onOpenWar, onOpenTactical, onPromote, children, vignette, onVignette, fiscal, onCutClan, onPurgeGhost }: {
  director: StormDirector;
  node: ZoneNode; worldCity: WorldCity; capacity: ReturnType<typeof computeNationCapacity>; unit?: MilitaryUnit; arsenal: Arsenal; stats: { province: string; morale: number; grainDays: number; seasonTax: number; defense: number; role: string; recordId: string };
  known?: { metricLabel: string; crisisTag: string }; lost: boolean; scouted?: boolean; enemyTroops?: number; scoutDays?: number; prep: PrepAction[]; onPrepare: (a: PrepAction) => void;
  onDiorama: (d: { src: string; title: string; caption: string }) => void; onClose: () => void; onOpenWar: () => void; onOpenTactical?: () => void; onPromote: (tier: UnitTierId) => void; children?: React.ReactNode; vignette?: CityVignette; onVignette: (id: string) => void; fiscal: FiscalState; onCutClan: () => void; onPurgeGhost: () => void;
}) {
  const [tab, setTab] = useState<'command' | 'economy'>('command');
  const economy = worldCity.nationId === 'ming' ? director.economyOf(node.recordId ?? node.id) : undefined;
  const prefix = DIORAMA_PREFIX[stats.recordId];
  const mood = stats.morale < 45 && known ? known.crisisTag : stats.morale < 40 ? '民生告急' : stats.morale < 60 ? '勉强维持' : '繁庶安定';
  const metric = known?.metricLabel ?? '民心';
  const realmWord = lost ? '已陷于后金' : node.realm === 'ming' ? '大明' : node.realm === 'jin' ? '后金据' : '蒙古部';
  const stageWord = stats.morale < 40 ? '荒敝 · 饥民流离' : stats.morale < 60 ? '赈济中 · 渐有生气' : '复业兴旺';
  const dioramaSrc = prefix || (node.realm === 'ming' && !lost) ? cityDioramaSrc(stats.recordId, stats.morale) : '';
  return (
    <div className="wz-card-inner">
      <header>
        <h2>{node.name}</h2>
        <span className="wz-card-sub">{realmWord}{stats.province ? ' · ' + stats.province : ''}</span>
        <button type="button" className="wz-card-close" onClick={onClose} aria-label="收起">收起</button>
      </header>
      {worldCity.nationId === 'ming' && unit && <TrainingFolio unit={unit} arsenal={arsenal} onOpenWar={onOpenWar} onPromote={onPromote} />}
      {worldCity.nationId !== 'ming' && <ForeignCapacityFolio city={worldCity} capacity={capacity} />}
      {onOpenTactical && <button type="button" className="wz-open-tactical-btn" onClick={onOpenTactical}>升帐督战 · 兵种克制与断粮合围沙盘</button>}
      {node.realm === 'ming' && <p className="wz-core-strip">{metric} {stats.morale} · {mood}　｜　存粮 {stats.grainDays} 日　｜　季税 {(stats.seasonTax / 10000).toFixed(2)} 万</p>}
      {node.realm === 'ming' && economy && <div className="wz-card-tabs"><button type="button" className={tab === 'command' ? 'is-active' : ''} onClick={() => setTab('command')}>军政调遣</button><button type="button" className={tab === 'economy' ? 'is-active' : ''} onClick={() => setTab('economy')}>黄册三业</button></div>}
      {tab === 'command' || !economy ? <>{children}<CityVignetteOverlay vignette={vignette} onAction={onVignette} /></> : <EconomyFolio director={director} cell={node.recordId ?? node.id} economy={economy} fiscal={fiscal} onCutClan={onCutClan} onPurgeGhost={onPurgeGhost} />}
      <details className="wz-card-lower">
        <summary>景箱、预备与城防详注</summary>
      {dioramaSrc && (
        <button type="button" className="wz-diorama-btn" aria-label="展开景箱" onClick={() => onDiorama({ src: dioramaSrc, title: node.name + '景箱', caption: `　${metric} ${stats.morale} · ${stageWord}` })}>
          <img className="wz-diorama" src={dioramaSrc} alt={node.name + '景箱'} />
          <span className="wz-diorama-tag">{stageWord}</span>
        </button>
      )}
      {prep.length > 0 && (
        <div className="wz-prep">
          <p className="wz-prep-head">风闻在前，可先预备</p>
          {prep.map(a => (
            <button key={a.id} type="button" className="wz-prep-btn" data-prep={a.id} onClick={() => onPrepare(a)}>
              <span>{a.label}</span><small>{a.note}{a.cost ? '　需银 ' + (a.cost / 10000).toFixed(1) + ' 万两' : ''}</small>
            </button>
          ))}
        </div>
      )}
      {node.realm === 'ming' ? (
        <dl className="wz-stats">
          <div><dt>{metric}</dt><dd className={stats.morale < 40 ? 'is-low' : ''}>{stats.morale} · {mood}</dd></div>
          <div><dt>存粮可支</dt><dd className={stats.grainDays < 30 ? 'is-low' : ''}>{stats.grainDays} 日</dd></div>
          <div><dt>季税</dt><dd>{(stats.seasonTax / 10000).toFixed(2)} 万两</dd></div>
          <div><dt>城防</dt><dd>{stats.defense}</dd></div>
        </dl>
      ) : (
        <p className="wz-card-note">{node.realm === 'jin' ? scouted ? `锦衣卫密报：真实驻军 ${(enemyTroops / 10000).toFixed(1)} 万，尚余 ${Math.max(0, scoutDays)} 日。` : '敌方据点。驻军与粮马须遣细作探明。' : '漠南部落。对后金借道与否，取决于各部态度。'}</p>
      )}
      {stats.role && <p className="wz-card-note">{stats.role}</p>}
      </details>
    </div>
  );
}

function TrainingFolio({ unit, arsenal, onOpenWar, onPromote }: { unit: MilitaryUnit; arsenal: Arsenal; onOpenWar: () => void; onPromote: (tier: UnitTierId) => void }) {
  const tier = UNIT_TIERS[unit.tier];
  const effective = effectiveCombatMultiplier(unit);
  const diluted = effective < tier.combatMultiplier;
  const next = (Object.keys(UNIT_TIERS) as UnitTierId[]).find(id => UNIT_TIERS[id].minTraining > unit.training);
  return <section className="wz-training-folio">
    <p><b>营伍操练与整编</b>　{TIER_LABELS[unit.tier]} · 战力 ×{effective.toFixed(2)}</p>
    <div className="wz-training-bar"><i style={{ width: `${unit.training}%` }} /></div>
    <small>实练度 {unit.training.toFixed(1)} / 100　日增 +{trainingDelta(unit).toFixed(2)}　｜　{TIER_COUNTER_NOTES[unit.tier]}</small>
    {diluted && <strong>新丁合营稀释 · 战力暂折至 ×{effective.toFixed(2)}，随操练恢复</strong>}
    <div className="wz-training-actions">
      <button type="button" className="is-war-jump" onClick={onOpenWar}>赴兵部拨丁补员</button>
      {(Object.keys(UNIT_TIERS) as UnitTierId[]).filter(id => id !== unit.tier).map(id => {
        const target = UNIT_TIERS[id];
        const stock = target.arsenalKey ? arsenal[target.arsenalKey] : Infinity;
        const ready = unit.training >= target.minTraining && stock >= unit.troops;
        return (
          <button key={id} type="button" disabled={!ready} title={ready ? `整编为${TIER_LABELS[id]}` : `需操练 ${target.minTraining} 且对应军械足 ${unit.troops.toLocaleString()}`} onClick={() => onPromote(id)}>
            升{TIER_LABELS[id]}{ready ? '' : `（需练${target.minTraining}）`}
          </button>
        );
      })}
    </div>
    {next && <small>下一进阶：{TIER_LABELS[next]}（需实练 {UNIT_TIERS[next].minTraining}）</small>}
  </section>;
}

function ForeignCapacityFolio({ city, capacity }: { city: WorldCity; capacity: ReturnType<typeof computeNationCapacity> }) {
  return <section className="wz-foreign-folio"><b>{nationName[city.nationId]} · 国力实录</b><span>驻军 {(city.troops / 10000).toFixed(1)} 万 · 操练 {city.training.toFixed(0)}</span><span>农牧 {city.agriCap} · 铁矿 {city.ironCap}</span><span>兵力上限 {(capacity.maxTroopCap / 10000).toFixed(1)} 万 · 季补 {capacity.quarterlyReinforceQuota.toLocaleString()}</span>{city.nationId === 'jin' && <small>晋商走私加成：已计入 25%</small>}</section>;
}

function EconomyFolio({ director, cell, economy, fiscal, onCutClan, onPurgeGhost }: { director: StormDirector; cell: string; economy: NonNullable<ReturnType<StormDirector['economyOf']>>; fiscal: FiscalState; onCutClan: () => void; onPurgeGhost: () => void }) {
  const fmt = (n: number) => n.toFixed(1);
  const special = economy.tier === 'loyal' ? economy.guildId === 'jiangnan' ? '票号低息周转：急饷 +6 万两' : economy.guildId === 'minyue' ? '海贸番银、红夷炮省费' : economy.guildId === 'shanxi' ? '开中盐引，省北线调兵费' : '义粜稳民心' : economy.tier === 'watching' ? '豪绅投献隐匿约二至三成' : economy.guildId === 'shanxi' ? '晋铁走私资敌，北线告警' : '商路离心，税粮难归册';
  return <section className={'wz-economy-folio tier-' + economy.tier}>
    <p className="wz-economy-omen">{economy.tier === 'resistant' ? '罢市／走私警兆' : economy.tier === 'loyal' ? '商贾输诚' : '商路观望'}</p>
    <div className="wz-register"><span className="registered" style={{ flex: economy.registeredPop }}><b>在册</b>{fmt(economy.registeredPop)} 万</span><span className="hidden" style={{ flex: economy.hiddenPop }}><b>隐匿</b>{fmt(economy.hiddenPop)} 万</span><span className="fled" style={{ flex: economy.fledPop }}><b>流亡</b>{fmt(economy.fledPop)} 万</span></div>
    <div className="wz-sector-bars">{(['agri', 'mining', 'commerce'] as Sector[]).map(sector => <div key={sector}><span>{sector === 'agri' ? '农桑' : sector === 'mining' ? '矿冶' : '商业'}</span><i><b style={{ width: `${economy[sector]}%` }} /></i><em>{economy[sector]}</em>{sector === 'agri' && economy.foodShortage && <strong>缺粮</strong>}</div>)}</div>
    <p className="wz-tax-line">民产估 {fmt(economy.privateOutput)} 万；田赋 {fmt(economy.tax.land)} + 矿课 {fmt(economy.tax.mining)} + 商税 {fmt(economy.tax.commerce)}（隐匿走私流失 {fmt(economy.tax.leakage)} 万）= 实征 <b>{fmt(economy.tax.collected)} 万/季</b></p>
    <div className="wz-guild-line"><span className={'wz-guild-seal tier-' + economy.tier}>{economy.seal}</span><b>{economy.tierLabel}</b><small>{special}</small></div>
    <div className="wz-economy-actions"><button type="button" onClick={() => director.appeaseGuild(cell)}>罢监发引<small>1.2 万两 · +14</small></button><button type="button" onClick={() => director.cadastreAudit(cell)}>清丈查隐<small>1.0 万两 · +18</small></button>{economy.guild.affinity < 40 && <button type="button" onClick={() => director.crackdownSmuggler(cell)}>抄没奸商<small>得 4.5 万两</small></button>}{economy.guildId === 'jiangnan' && economy.guild.affinity >= 70 && <button type="button" onClick={() => director.guildDraftLoan()}>票号周转<small>急饷 +6 万两</small></button>}</div>
    <p className="story-fiscal">灾荒籴粮：存粮不足十五日则 <strong>2.5×</strong> 溢价。太仓 {fiscal.taicangSilver.toFixed(1)} 万 · 内帑 {fiscal.neitangSilver.toFixed(1)} 万</p>
    {( ['xian','taiyuan','kaifeng','wuchang'].includes(cell) || ['jingshi','ningyuan','shuntian'].includes(cell)) && <div className="story-fiscal-actions">{['xian','taiyuan','kaifeng','wuchang'].includes(cell) && <button type="button" onClick={onCutClan}>核减宗室藩禄 · 45日</button>}{['jingshi','ningyuan','shuntian'].includes(cell) && <button type="button" onClick={onPurgeGhost}>点验京营九边 · 清退空饷</button>}</div>}
  </section>;
}
