// 《觅山河：崇祯十七年》跨模块标准类型契约（供 Core / Canvas / Folio 并行零冲突对接）

export type RegionId = 'suzhou' | 'yuegang' | 'yanan' | 'ningyuan';
export type LampLevel = 'ok' | 'warn' | 'crit';
export type SpeedMode = 'paused' | 'normal' | 'fast';

export interface VitalLamp {
  label: string;
  value: string;
  level: LampLevel;
}

export interface PolicyProposal {
  policyId: string;
  title: string;           // 内阁墨笔票拟主行，如「拨银 12.0 万两浚河 / 宽限欠银」
  subtitle: string;        // 简明副注
  vermilionEndorsement: string; // 预选后浮现的皇帝手书朱批，如「准拟，先济民生」
  vaultId: string;
  baseAmount: number;
  scalable: boolean;
  lockedByActiveOrder: boolean;
  lockLabel: string;
}

export interface PreviewOutcome {
  policyId: string;
  ratio: number;
  grossAmount: number;
  netAmount: number;
  wastageAmount: number;
  vaultRemainingAfter: number;
  macroTaicangAfterWan: number;
  summaryLine: string;     // 预计支出与余银行
  effectLine: string;      // 预期山河/民生变化行
  courierDays: number;
}

export interface SlotViewState {
  id: string;
  name: string;
  pos: [number, number];
  size: [number, number];
  stage: number;           // 0 荒敝, 1 奉旨营造中, 2 复业兴旺, 3 专精奇观
  ghostPreview: boolean;   // 是否处于预选鎏金虚影态
  etaDays: number;         // 阶段1施工微晷「据报尚需约 N 日」，未知则 -1
  achievementTitle: string;
  achievementDesc: string;
}

export interface ArchiveSnapshotEntry {
  seq: number;
  stage: number;
  closedDay: number;
  closedDateText: string;
  arrivedDay: number;
  arrivedDateText: string;
  summary: string;
}

export interface DiscrepancyCaseView {
  grossAppropriated: number;
  reportedReceived: number;
  shortfallAmount: number;
  governorReport: string;
  censorMemorial: string;
  transitLedger: string;
}

export interface TraceSourceItem {
  tag: string;
  source: string;
  note: string;
}

export interface CourtKnownSnapshot {
  regionId: RegionId;
  cityTitle: string;       // 如「苏州府」
  citySubtitle: string;    // 如「南直隶 · 水陆织造之府」
  folioEyebrow: string;    // 如「工部题本」
  folioTitle: string;      // 如「苏州河工 · 丝业与圩政」
  caseVersion: number;
  stage: number;
  stage2Unlocked: boolean;
  lastClosedDateText: string;
  lastArrivedDateText: string;
  daysSinceLastReport: number;
  vitalLamps: VitalLamp[];
  memorialLine1: string;   // 凝练题本正文第一行
  memorialLine2: string;   // 凝练题本正文第二行 / 风闻行
  proposals: PolicyProposal[];
  slots: SlotViewState[];
  countdownText: string;
  discrepancyPendingVerify: boolean;
  verifiedGuilt: boolean;
  discrepancyCase?: DiscrepancyCaseView;
  registeredSnapshots: ArchiveSnapshotEntry[];
  traceSources: TraceSourceItem[];
  localVaultKnown: number;
  topVaultId: string;
  topVaultLabel: string;
  topVaultAvailable: number;
}

export interface ImperialMacroSummary {
  isGameCalibration: true;
  annualRevenueWan: number;      // 700.0 万两
  liaoxiangAnnualWan: number;    // 520.0 万两
  jingtongGrainWanShi: number;   // 180.0 万石
  taicangLiquidWan: number;      // 开局 32.4 万两，随收支预留实时联动
  neitangLiquidWan: number;      // 开局 28.0 万两，随内帑拨补实时联动
  treasuryWarning: string;       // 如「库银告急」或空字符串
  neitangShirkingLevel: number;  // 动支内帑导致的外臣推诿等级
  neitangWarningText: string;    // 外臣推诿制度副作用说明
}

export interface VaultRow {
  id: string;
  title: string;
  actual: number;
  reserved: number;
  available: number;
}

export interface ActiveEdictOrder {
  orderId: string;
  regionId: RegionId;
  regionTitle: string;
  policyId: string;
  policyTitle: string;
  phase: 'EDICT_IN_TRANSIT' | 'SILVER_IN_TRANSIT' | 'CONSTRUCTING' | 'REPORT_RETURNING' | 'REGISTERED' | 'RECALLED';
  phaseLabel: string;
  issuedDay: number;
  etaNextPhaseDay: number;
  /** When silver leaves before the decree and funds can be handed over together. */
  etaHandoffDay?: number;
  grossAmount: number;
  canRecall: boolean;
}

export interface DrumAlertEvent {
  day: number;
  dateText: string;
  regionId: RegionId;
  title: string;
  detail: string;
  severity: 'info' | 'warn' | 'crit';
}
