import catalog from '../../public/data/regional_catalog.json';
import { formatMingDate, formatMingShort, startOfMingQuarter } from './mingCalendar';
import { TreasuryLedger } from './treasuryLedger';
import type { GovernanceCommand, GovernanceSave } from './governanceSave';
import type {
  ActiveEdictOrder, ArchiveSnapshotEntry, CourtKnownSnapshot, DiscrepancyCaseView,
  DrumAlertEvent, ImperialMacroSummary, PolicyProposal, PreviewOutcome, RegionId, VaultRow, VitalLamp,
} from './types';

export type YananScenario = 'normal_relief' | 'embezzlement_6000';
type Spec = Pick<PolicyProposal, 'title' | 'subtitle' | 'vermilionEndorsement' | 'baseAmount' | 'vaultId'> & {
  workDays: number; slots: string[]; effect: string;
};

const policies: Record<RegionId, Record<string, Spec>> = {
  suzhou: {
    suzhou_defer_arrears: {
      title: '宽限欠银，先浚河道', subtitle: '缓征八千两，留民力修圩通漕', vermilionEndorsement: '准拟，先济民生',
      baseAmount: 8000, vaultId: 'taicang', workDays: 8, slots: ['suzhou_looms', 'suzhou_polder'],
      effect: '织户复机，河工得续。本季京解后移，边饷、赈银可拨额同减。',
    },
    suzhou_strict_press: {
      title: '严旨追比', subtitle: '督解积欠，急济九边军饷', vermilionEndorsement: '着抚按严催，毋误边计',
      baseAmount: 0, vaultId: 'suzhou_pref', workDays: 6, slots: ['suzhou_polder'],
      effect: '太仓可补边饷，织户恐典机歇业。',
    },
  },
  yuegang: {
    yuegang_relax_quota: {
      title: '宽给船引，招徕商舶', subtitle: '次汛增给官引，严核东洋禁例', vermilionEndorsement: '准给船引，严禁赴日',
      baseAmount: 0, vaultId: 'minxiang', workDays: 8, slots: ['duxiang_pier', 'shipyard_slip'],
      effect: '商舶验引入港，下季海税可增。',
    },
    yuegang_navy_escort: {
      title: '遣舟师护航', subtitle: '支闽藩银千二百两，整备哨船火器', vermilionEndorsement: '准发闽饷，肃靖圭屿',
      baseAmount: 1200, vaultId: 'minxiang', workDays: 10, slots: ['escort_fleet'],
      effect: '护商舶过圭屿，减轻外洋私枭之患。',
    },
  },
  yanan: {
    yanan_relief: {
      title: '急赈施粥复驿', subtitle: '拨银六千两，东关设粥、西路复驿', vermilionEndorsement: '即发赈银，毋稽民命',
      baseAmount: 6000, vaultId: 'taicang', workDays: 12,
      slots: ['s1_porridge', 's2_post_road', 's3_terrace_farm', 's4_pref_granary'],
      effect: '东关设粥，西路复驿，借牛散种以安饥民。',
    },
    yanan_canal: {
      title: '疏浚引延支渠', subtitle: '拨银二千四百两，引延水灌低阶塬田', vermilionEndorsement: '准浚支渠，以备旱岁',
      baseAmount: 2400, vaultId: 'taicang', workDays: 14, slots: ['e1_canal'], effect: '引延水润塬田，府仓可增十二日粮。',
    },
  },
  ningyuan: {
    ningyuan_pay_arrears: {
      title: '急拨京饷，唱筹安营', subtitle: '太仓九千两星夜出关，当堂唱筹散放', vermilionEndorsement: '速解京饷，按册唱筹',
      baseAmount: 9000, vaultId: 'taicang', workDays: 5, slots: ['ningyuan_camp'], effect: '毕自肃、朱梅按名册发饷，安抚欠饷军士。',
    },
    ningyuan_fortify_towers: {
      title: '核额修筑空心敌台', subtitle: '动支辽饷三千六百两，补砌台垛安炮', vermilionEndorsement: '依额修台，毋扰军民',
      baseAmount: 3600, vaultId: 'liaoxiang', workDays: 12, slots: ['ningyuan_tower'], effect: '敌台修固，关宁台防可恃。',
    },
  },
};

const regionalVault: Record<RegionId, string> = {
  suzhou: 'suzhou_pref', yuegang: 'yuegang_port', yanan: 'yanan_county', ningyuan: 'ningyuan_guard',
};
const regions: RegionId[] = ['suzhou', 'yuegang', 'yanan', 'ningyuan'];
const money = (amount: number) => amount.toLocaleString('en-US');
const macroTaicang = (available: number) => 32.4 * available / 124500;
const fail = (error: string) => ({ ok: false as const, error });
const lamp = (label: string, value: string, level: VitalLamp['level']): VitalLamp => ({ label, value, level });

const folios = {
  // 文案定稿底本：public/data/memorial_texts.json（R3）city_subtitle / folio_eyebrow / short_folio_title 逐字同步；后两项为题本全文（册页首屏另取 tiehuang 贴黄摘由）。
  suzhou: ['南直隶 · 水陆织造之府', '户工二部会题', '苏州河工',
    '河淤阻漕，织户待粮。京解仅及六成。', '圩岸已报开工，请缓催欠银八千两，以济民生。'],
  yuegang: ['福建 · 督饷馆番舶之埠', '福建巡抚题本', '月港船引',
    '岁额一百一十引，已发38引，尚余72引。', '引税已完六千四百二十两，巡海道报外洋私枭尚夥。'],
  yanan: ['陕西 · 肤施黄土旱塬', '陕西巡抚急题', '延安春荒',
    '府仓存粮仅支十八日，东关流民结棚待赈。', '西路驿卒缺饷，请发太仓银，设粥厂、通粮道。'],
  ningyuan: ['辽东 · 关宁军镇重地', '辽东巡抚急题', '宁远催饷',
    '巡抚毕自肃报关外各营月饷久欠，军士屡请给发。', '毕自肃偕总兵官朱梅晓谕各营，请速解太仓饷银，以安军心。'],
};

function entry(seq: number, stage: number, closedDay: number, arrivedDay: number, summary: string): ArchiveSnapshotEntry {
  return { seq, stage, closedDay, arrivedDay, closedDateText: formatMingShort(closedDay), arrivedDateText: formatMingShort(arrivedDay), summary };
}

interface CourtRecord {
  version: number; localBalance: number; closed: number; arrived: number;
  slots: Record<string, number>; snapshots: ArchiveSnapshotEntry[];
  line1: string; line2: string; lamps: VitalLamp[];
  audit?: { orderId: string; status: 'pending' | 'verified'; documents: ReliefDocuments; evidence: DiscrepancyCaseView };
}

// 每封结册封存本令的结果。抵京时只拆这封文书，不能抄录当地今日实况。
interface ReliefDocuments {
  governorClaim: number;
  freightCharged: number;
  warehouseReceipt: number;
  censorCount: number;
}
interface LocalReport {
  credit: number; taicangReceipt: number; grainDays: number; quotaIssued: number; relief?: ReliefDocuments;
}
interface Order {
  id: string; region: RegionId; policy: string; title: string; issued: number; ratio: number; gross: number;
  decree: number; dispatch: number; delivery: number; start: number; finish: number; startReport: number; finalReport: number;
  taxDelivery?: number;
  status: 'active' | 'registered' | 'recalled' | 'resolved'; background: boolean; authorization: number;
}

function initialCourt(region: RegionId, ledger: TreasuryLedger): CourtRecord {
  const closed = { suzhou: 17, yuegang: 13, yanan: 24, ningyuan: 29 }[region];
  const arrived = region === 'yanan' || region === 'yuegang' ? 35 : 36;
  const [, , , line1, line2] = folios[region];
  const lamps = {
    suzhou: [lamp('上期应解', '六成入库', 'warn'), lamp('机坊生计', '停机偏多', 'crit'), lamp('圩田水患', '已报开工', 'ok')],
    yuegang: [lamp('尚余船引', '72 / 110 引', 'ok'), lamp('外洋靖安', '私枭待核', 'warn')],
    yanan: [lamp('府仓存粮', '约 18 日', 'crit'), lamp('饥民态势', '啸聚危急', 'crit')],
    ningyuan: [lamp('宁远营饷', '月饷积欠', 'crit'), lamp('空心敌台', '台防戒备', 'warn')],
  }[region];
  return {
    version: 1, localBalance: ledger.getActual(regionalVault[region]), closed, arrived, line1, line2, lamps,
    slots: Object.fromEntries(catalog.regions[region].slots.map(s => [s.id, Number(s.id === 'suzhou_polder')])),
    snapshots: [entry(1, 0, closed, arrived, line1)],
  };
}

interface MemorialAmount {
  label: string;
  amount: number;
}

export interface MemorialEntry extends DrumAlertEvent {
  orderId: string; policyId: string; closedDay: number;
  caseRecord?: {
    policyTitle: string;
    issuedDateText: string;
    closedDateText: string;
    receivedDateText?: string;
    amounts: readonly MemorialAmount[];
  };
}

export interface TaicangSeasonLedger {
  firstDay: number;
  lastDay: number;
  closed: boolean;
  openingCash: number;
  closing: VaultRow;
  movements: { day: number; title: string; kind: '税款入库' | '内帑拨补' | '拨银出库' | '银款退回'; delta: number }[];
  waiting: { orderId: string; title: string; treasuryReceived: boolean; expectedTaxTransit: boolean }[];
  reports: { orderId: string; title: string; status: string; arrivedDay: number; closedDay: number }[];
}

export class GovernanceKernel {
  #day = 39;
  #initialScenario: YananScenario;
  #commands: GovernanceCommand[] = [];
  #ledger = new TreasuryLedger();
  #seasonFirstDay = this.#day;
  #seasonOpeningCash = this.#ledger.getActual('taicang');
  #closedSeasons: TaicangSeasonLedger[] = [];
  #court = new Map(regions.map(id => [id, initialCourt(id, this.#ledger)]));
  #worldTruth: { scenario: YananScenario; grainDays: number; quotaIssued: number };
  #localReports = new Map<string, LocalReport>();
  #orders = new Map<string, Order>();
  #archive: MemorialEntry[] = [];
  #sequence = 1;
  #shirking = 0;
  #authorization = 12000;

  constructor(scenario: YananScenario = 'normal_relief') {
    this.#initialScenario = scenario;
    this.#worldTruth = { scenario, grainDays: 16, quotaIssued: 38 };
    this.#seedTracker('BG_ORD_01', 'yuegang', 'bg_fujian_coastal_census', '闽海春汛验引清册', 28, 50, 54, 74);
    this.#seedTracker('BG_ORD_02', 'yanan', 'bg_shaanxi_famine_survey', '延安饥民实册', 33, 44, 48, 60);
  }

  static createDemo1628M02D10(scenario: YananScenario = 'normal_relief') { return new GovernanceKernel(scenario); }
  get currentDay() { return this.#day; }

  getSave(): GovernanceSave {
    return {
      scenario: this.#initialScenario,
      day: this.#day,
      commands: this.#commands.map(command => ({ ...command })),
      balances: this.getVaultRows().map(vault => [vault.actual, vault.reserved]),
    };
  }

  #seedTracker(id: string, region: RegionId, policy: string, title: string, issued: number, start: number, finish: number, finalReport: number) {
    this.#orders.set(id, { id, region, policy, title, issued, start, finish, finalReport, decree: start, dispatch: -1,
      delivery: -1, startReport: -1, status: 'active', background: true, gross: 0, ratio: 1, authorization: 0 });
  }

  getImperialMacroSummary(): ImperialMacroSummary {
    const taicangLiquidWan = macroTaicang(this.#ledger.getAvailable('taicang'));
    return {
      isGameCalibration: true, annualRevenueWan: 700, liaoxiangAnnualWan: 520, jingtongGrainWanShi: 180, taicangLiquidWan,
      neitangLiquidWan: 28 * this.#ledger.getAvailable('neitang') / 36000,
      treasuryWarning: taicangLiquidWan < 35 ? '库银告急' : '', neitangShirkingLevel: this.#shirking,
      neitangWarningText: this.#shirking ? `内帑已动支${this.#shirking}次，外臣渐生推诿，常规催解效率约${this.#efficiency()}%。` : '',
    };
  }

  #efficiency(shirking = this.#shirking) { return Math.max(85, 100 - shirking * 3); }

  previewNeitangTransfer(amount: number) {
    const transferable = Number.isSafeInteger(amount) && amount > 0
      ? Math.min(this.#ledger.getAvailable('neitang'), amount)
      : 0;
    return {
      amount: transferable,
      efficiencyBefore: this.#efficiency(),
      efficiencyAfter: this.#efficiency(this.#shirking + (transferable > 0 ? 1 : 0)),
    };
  }

  transferNeitangToTaicang(amount: number) {
    if (!Number.isSafeInteger(amount) || amount <= 0) return fail('INVALID_AMOUNT');
    const { amount: transferred } = this.previewNeitangTransfer(amount);
    if (!transferred) return fail('INSUFFICIENT_NEITANG');
    const id = 'NEITANG_' + this.#sequence++;
    const reserved = this.#ledger.reserveGrant(id, 'neitang', 'taicang', transferred, 0, this.#day);
    if (!reserved.ok) return reserved;
    this.#ledger.dispatchGrant(id, this.#day);
    this.#ledger.deliverGrant(id, this.#day);
    this.#shirking++;
    this.#commands.push({ type: 'transfer', amount: transferred });
    return { ok: true as const, transferred, macroSummary: this.getImperialMacroSummary() };
  }

  getVaultRows() {
    const rows = this.#ledger.getAllVaults();
    for (const region of regions) {
      const row = rows.find(v => v.id === regionalVault[region])!;
      row.actual = this.#court.get(region)!.localBalance;
      row.available = row.actual - row.reserved;
    }
    return rows;
  }

  #taicangSeason(closed: boolean): TaicangSeasonLedger {
    const firstDay = this.#seasonFirstDay;
    const movements: TaicangSeasonLedger['movements'] = [];
    for (const entry of this.#ledger.getAuditLog()) {
      if (entry.day < firstDay) continue;
      for (const { vaultId, delta } of entry.cash ?? []) {
        if (vaultId !== 'taicang' || !delta) continue;
        const order = this.#orders.get(entry.ref);
        const taxReceived = entry.event === 'EXTERNAL_REVENUE' || (entry.event === 'DELIVER' && order?.policy === 'suzhou_strict_press');
        const kind = delta < 0 ? '拨银出库' : taxReceived ? '税款入库'
          : entry.event === 'DELIVER' ? '内帑拨补' : '银款退回';
        movements.push({ day: entry.day, title: taxReceived && order ? '苏州京解抵库' : order?.title ??
          (entry.event === 'EXTERNAL_REVENUE' ? entry.ref : kind), kind, delta });
      }
    }
    const waiting = [...this.#orders.values()].filter(order => !order.background && order.status === 'active')
      .map(order => ({ orderId: order.id, title: order.title,
        treasuryReceived: Boolean(this.#localReports.get(order.id)?.taicangReceipt),
        expectedTaxTransit: order.taxDelivery !== undefined && this.#day >= order.finish && this.#day < order.taxDelivery }));
    const reports = this.#archive.filter(entry => entry.day >= firstDay && (entry.title === '回奏入档' || entry.title === '差额待核'))
      .map(entry => ({ orderId: entry.orderId, title: entry.caseRecord?.policyTitle ?? entry.detail, status: entry.title,
        arrivedDay: entry.day, closedDay: entry.closedDay }));
    return { firstDay, lastDay: this.#day, closed, openingCash: this.#seasonOpeningCash,
      closing: this.#ledger.getVault('taicang'), movements, waiting, reports };
  }

  getTaicangSeasonLedgers() {
    return [this.#taicangSeason(false), ...this.#closedSeasons.map(season => ({
      ...season,
      closing: { ...season.closing },
      movements: season.movements.map(movement => ({ ...movement })),
      waiting: season.waiting.map(order => ({ ...order })),
      reports: season.reports.map(report => ({ ...report })),
    }))];
  }
  getMemorialArchive(): MemorialEntry[] {
    return this.#archive.map(e => ({
      ...e,
      ...(e.caseRecord ? { caseRecord: { ...e.caseRecord, amounts: e.caseRecord.amounts.map(row=>({ ...row })) } } : {}),
    }));
  }
  getActiveOrders(): ActiveEdictOrder[] {
    return [...this.#orders.values()].filter(o => o.status === 'active').map(o => this.#viewOrder(o));
  }

  #viewOrder(o: Order): ActiveEdictOrder {
    const silverMoving = o.dispatch > 0 && this.#day >= o.dispatch && this.#day < o.delivery;
    const canRecall = !o.background && this.#day < (o.delivery > 0 ? o.delivery : o.decree);
    let phase: ActiveEdictOrder['phase'], phaseLabel: string, etaNextPhaseDay: number;
    if (silverMoving) {
      phase = 'SILVER_IN_TRANSIT'; phaseLabel = '实银在途'; etaNextPhaseDay = o.delivery;
    } else if (this.#day < o.start) {
      phase = 'EDICT_IN_TRANSIT'; phaseLabel = '圣旨在途'; etaNextPhaseDay = o.dispatch > this.#day ? o.dispatch : o.start;
    } else if (this.#day < o.finish) {
      phase = 'CONSTRUCTING'; phaseLabel = this.#day >= o.startReport && !o.background ? '已接开工申状' : '预计开工，候报';
      etaNextPhaseDay = o.finish;
    } else if (o.taxDelivery !== undefined && this.#day < o.taxDelivery) {
      phase = 'SILVER_IN_TRANSIT'; phaseLabel = '预计京解在途'; etaNextPhaseDay = o.taxDelivery;
    } else {
      phase = 'REPORT_RETURNING'; phaseLabel = '按驿程候回奏'; etaNextPhaseDay = o.finalReport;
      if (o.taxDelivery !== undefined && this.#localReports.get(o.id)?.taicangReceipt) phaseLabel = '太仓已收 · 候回奏';
    }
    return { orderId: o.id, regionId: o.region, regionTitle: catalog.regions[o.region].short_title,
      policyId: o.policy, policyTitle: o.title, phase, phaseLabel, issuedDay: o.issued, etaNextPhaseDay,
      ...(phase === 'EDICT_IN_TRANSIT' && o.dispatch > this.#day && { etaHandoffDay: o.start }),
      grossAmount: o.gross, canRecall };
  }

  #lock(region: RegionId, policy: string) {
    for (const o of this.#orders.values()) {
      if (o.region !== region || o.background || o.status === 'recalled' || o.status === 'resolved') continue;
      if (o.policy !== policy && region !== 'suzhou') continue;
      if (policy === 'yuegang_navy_escort') continue;
      return o.status === 'active' ? '已降旨 · 传令中' : '已有在档裁决';
    }
    return '';
  }

  #collection(ratio: number) {
    const gross = Math.round(8000 * ratio * this.#efficiency() / 100);
    return gross - Math.round(gross * 0.02);
  }

  previewPolicy(region: RegionId, policy: string, ratio = 1): PreviewOutcome {
    if (!Object.hasOwn(policies[region], policy)) throw new RangeError('未知票拟 ' + policy);
    if (!Number.isFinite(ratio)) throw new RangeError('算筹比例无效');
    const spec = policies[region][policy];
    ratio = Math.max(0.25, Math.min(1, ratio));
    const grossAmount = Math.round(spec.baseAmount * ratio);
    const deferral = policy === 'suzhou_defer_arrears';
    const wastageAmount = deferral ? 0 : Math.round(grossAmount * 0.02);
    const netAmount = grossAmount - wastageAmount;
    const vault = this.getVaultRows().find(row => row.id === spec.vaultId)!;
    const vaultRemainingAfter = vault.available - grossAmount;
    let summaryLine = `拟拨 ${money(grossAmount)} 两，扣脚耗预计实到 ${money(netAmount)} 两`;
    let effectLine = spec.effect;
    let taicangAfter = this.#ledger.getAvailable('taicang') - (spec.vaultId === 'taicang' ? grossAmount : 0);
    if (deferral) summaryLine = `缓征 ${money(grossAmount)} 两，太仓本季可用余 ${money(vaultRemainingAfter)} 两`;
    if (policy === 'suzhou_strict_press') {
      const net = this.#collection(ratio);
      summaryLine = `预计收回 ${money(net)} 两，解入太仓`;
      taicangAfter += net;
    }
    if (policy === 'yuegang_relax_quota') {
      const extra = Math.round(24 * ratio);
      summaryLine = `不支现银，拟增给 ${extra} 引，预计增税 ${money(extra * 65)} 两`;
    }
    if (policy === 'yanan_relief') effectLine += `据册预计添粮 ${Math.round(38 * ratio)} 日。`;
    if (this.#usesAuthorization(policy)) effectLine += `督抚共用授权尚余 ${money(this.#authorization)} 两。`;
    return { policyId: policy, ratio, grossAmount, netAmount, wastageAmount, vaultRemainingAfter,
      macroTaicangAfterWan: macroTaicang(taicangAfter), summaryLine, effectLine, courierDays: catalog.regions[region].courier_days_from_capital };
  }

  #usesAuthorization(policy: string) {
    return ['ningyuan_pay_arrears', 'yanan_relief', 'yuegang_navy_escort'].includes(policy);
  }

  enactPolicy(region: RegionId, policy: string, ratio: number, expectedVersion: number) {
    const court = this.#court.get(region);
    if (!court) return fail('UNKNOWN_REGION');
    if (expectedVersion !== court.version) return fail('VERSION_CONFLICT');
    if (!Object.hasOwn(policies[region], policy)) return fail('UNKNOWN_POLICY');
    if (!Number.isFinite(ratio)) return fail('INVALID_RATIO');
    if (this.#lock(region, policy)) return fail('ALREADY_ENACTED');
    const spec = policies[region][policy], meta = catalog.regions[region];
    const preview = this.previewPolicy(region, policy, ratio);
    const gross = preview.grossAmount, deferral = policy === 'suzhou_defer_arrears';
    const id = 'ORD_' + String(this.#sequence).padStart(3, '0');
    if (gross) {
      const reserved = this.#ledger.reserveGrant(id, spec.vaultId, regionalVault[region], gross, deferral ? 0 : 0.02, this.#day);
      if (!reserved.ok) return reserved;
    }
    const decree = this.#day + preview.courierDays;
    const dispatch = gross > 0 && !deferral ? this.#day + 1 : -1;
    const silverDays = policy === 'ningyuan_fortify_towers' ? 8 : meta.silver_days_from_source;
    const delivery = dispatch > 0 ? dispatch + silverDays : -1;
    const start = Math.max(decree, delivery), finish = start + spec.workDays;
    const taxDelivery = policy === 'suzhou_strict_press' ? finish + meta.silver_days_from_source : undefined;
    const finalReport = Math.max(finish + meta.report_days_to_capital, taxDelivery === undefined ? 0 : taxDelivery + 1);
    const authorization = this.#usesAuthorization(policy) ? Math.min(gross, 3000, this.#authorization) : 0;
    const supplement = [...this.#orders.values()].some(o => o.policy === policy && o.status === 'active');
    const o: Order = { id, region, policy, title: spec.title + (supplement ? '（追令）' : ''), issued: this.#day, ratio: preview.ratio, gross,
      decree, dispatch, delivery, start, finish, startReport: start + Math.max(4, Math.floor(meta.report_days_to_capital / 2)),
      finalReport, taxDelivery, status: 'active', background: false, authorization };
    this.#orders.set(id, o);
    this.#sequence++;
    this.#authorization -= authorization;
    court.version++;
    this.#commands.push({ type: 'enact', region, policy, ratio: preview.ratio });
    return { ok: true as const, orderId: id, order: this.#viewOrder(o), newVersion: court.version };
  }

  recallOrder(orderId: string) {
    return this.requestOrderRecall(orderId);
  }

  requestOrderRecall(orderId: string) {
    const o = this.#orders.get(orderId);
    if (!o || o.status !== 'active' || !this.#viewOrder(o).canRecall) return fail('ORDER_NOT_RECALLABLE');
    const tier = o.dispatch > 0 && this.#day >= o.dispatch ? 'IN_TRANSIT_RECALL' : 'RESERVED_CANCEL';
    const refund = o.gross ? this.#ledger.refundGrant(o.id, tier, this.#day) : { ok: true as const, returned: 0, loss: 0 };
    if (!refund.ok) return refund;
    o.status = 'recalled';
    this.#authorization += o.authorization;
    this.#court.get(o.region)!.version++;
    this.#commands.push({ type: 'recall', orderId });
    return { ok: true as const, tier: o.gross ? tier : 'NONE', returned: refund.returned, loss: refund.loss };
  }

  buildCourtKnownSnapshot(region: RegionId = 'suzhou', previewPolicyId?: string, previewRatio = 1): CourtKnownSnapshot {
    const ck = this.#court.get(region)!;
    const meta = catalog.regions[region];
    const [citySubtitle, folioEyebrow, folioTitle] = folios[region];
    const topVaultAvailable = this.#ledger.getAvailable(meta.top_vault_id);
    const active = [...this.#orders.values()].filter(o => o.region === region && !o.background && o.status === 'active');
    const selected = previewPolicyId && Object.hasOwn(policies[region], previewPolicyId) && Number.isFinite(previewRatio)
      ? policies[region][previewPolicyId] : undefined;
    const proposals = Object.entries(policies[region]).map(([policyId, spec]): PolicyProposal => {
      const lockLabel = this.#lock(region, policyId);
      return { policyId, title: spec.title, subtitle: spec.subtitle, vermilionEndorsement: spec.vermilionEndorsement,
        baseAmount: spec.baseAmount, vaultId: spec.vaultId, scalable: true, lockedByActiveOrder: !!lockLabel, lockLabel };
    });
    const pending = ck.audit?.status === 'pending', verified = ck.audit?.status === 'verified';
    const unlock = !ck.audit && ck.snapshots.some(s => s.stage === 2);
    const stage = ck.audit ? 0 : unlock ? 2 : active.some(o => this.#day >= o.startReport) ? 1 : 0;
    const next = active[0];
    const countdownText = pending ? '差额待核 · 请核对奏报' : verified ? '已核实侵吞 · 待追赃'
      : next ? `据报尚需约 ${next.finalReport - this.#day} 日` : '';
    const vitalLamps = ck.lamps.map(l => ({ ...l }));
    if (vitalLamps.length < 3) {
      const isPort = region === 'yuegang';
      vitalLamps.push(lamp(isPort ? '闽饷可用' : '太仓可用', money(topVaultAvailable) + ' 两',
        topVaultAvailable >= (isPort ? 2400 : 80000) ? 'ok' : topVaultAvailable >= (isPort ? 1200 : 20000) ? 'warn' : 'crit'));
    }
    const traceSources = meta.trace_sources.map(s => ({ ...s,
      note: region === 'ningyuan' ? '崇祯元年二月，辽东巡抚为毕自肃，宁远总兵官为朱梅。开局题本设为关外各营催饷。' : s.note }));
    const treatiseId = { suzhou: 'taixishuifa_1612', yanan: 'sancaituhui_1609', yuegang: 'dongxiyangkao_1617', ningyuan: 'wubeizhi_1621' }[region];
    const book = catalog.era_guard.allowed_treatises_1628_1636.find(b => b.id === treatiseId);
    if (book) traceSources.push({ tag: '时见刊本', source: book.title, note: book.author + '著，参看' + book.domain + '。' });
    return {
      regionId: region, cityTitle: meta.short_title, citySubtitle, folioEyebrow, folioTitle, caseVersion: ck.version,
      stage, stage2Unlocked: unlock, lastClosedDateText: formatMingShort(ck.closed), lastArrivedDateText: formatMingShort(ck.arrived),
      daysSinceLastReport: this.#day - ck.arrived, vitalLamps, memorialLine1: ck.line1, memorialLine2: ck.line2,
      proposals, slots: meta.slots.map(s => {
        const work = active.find(o => this.#day >= o.startReport && policies[region][o.policy].slots[0] === s.id);
        const inscription = s.id === 'ningyuan_camp' ? {
          name: '关宁校场', achievement_title: '唱筹散饷 · 各营安定',
          achievement_desc: '饷银抵宁远，毕自肃、朱梅按名册唱筹散放，各营军心渐定。',
        } : s;
        return { id: s.id, name: inscription.name, pos: [s.pos[0], s.pos[1]], size: [s.size[0], s.size[1]],
          stage: ck.slots[s.id], ghostPreview: !!selected?.slots.includes(s.id) && !this.#lock(region, previewPolicyId!),
          etaDays: work && ck.slots[s.id] === 1 ? work.finalReport - this.#day : -1,
          achievementTitle: inscription.achievement_title, achievementDesc: inscription.achievement_desc };
      }),
      countdownText, discrepancyPendingVerify: pending, verifiedGuilt: verified,
      ...(ck.audit ? { discrepancyCase: { ...ck.audit.evidence } } : {}),
      registeredSnapshots: ck.snapshots.map(s => ({ ...s })), traceSources, localVaultKnown: ck.localBalance,
      topVaultId: meta.top_vault_id, topVaultLabel: meta.top_vault_label, topVaultAvailable,
    };
  }

  advanceDays(days: number): DrumAlertEvent[] {
    if (!Number.isSafeInteger(days) || days < 0 || !Number.isSafeInteger(this.#day + days)) throw new RangeError('推进日数须为非负整数');
    const alerts: DrumAlertEvent[] = [];
    for (let n = 0; n < days; n++) {
      if (startOfMingQuarter(this.#day + 1) === this.#day + 1) {
        this.#closedSeasons.unshift(this.#taicangSeason(true));
        this.#seasonFirstDay = this.#day + 1;
        this.#seasonOpeningCash = this.#ledger.getActual('taicang');
      }
      this.#day++;
      for (const o of this.#orders.values()) {
        if (o.status !== 'active') continue;
        if (this.#day === o.dispatch) this.#ledger.dispatchGrant(o.id, this.#day);
        if (this.#day === o.delivery) {
          const theft = o.policy === 'yanan_relief' && this.#worldTruth.scenario === 'embezzlement_6000';
          const grant = this.#ledger.getRemittance(o.id)!;
          this.#ledger.deliverGrant(o.id, this.#day, theft ? grant.estimatedNet : 0);
        }
        if (!o.background && this.#day === o.finish) this.#closeLocalReport(o);
        if (this.#day === o.taxDelivery) {
          const settled = this.#ledger.deliverGrant(o.id, this.#day);
          if (settled.ok) this.#localReports.get(o.id)!.taicangReceipt = settled.remittance.netReceived;
        }
        if (this.#day === o.startReport) {
          const ck = this.#court.get(o.region)!;
          const slot = policies[o.region][o.policy].slots[0];
          ck.slots[slot] = Math.max(1, ck.slots[slot]);
          ck.closed = o.start;
          ck.arrived = this.#day;
          ck.version++;
          alerts.push(this.#register(o, o.start, '开工申状入档', o.title + '已报开工', 'info'));
        }
        if (this.#day === o.finalReport) alerts.push(this.#receiveFinal(o));
      }
    }
    if (days > 0) {
      const previous = this.#commands.at(-1);
      if (previous?.type === 'advance') previous.days += days;
      else this.#commands.push({ type: 'advance', days });
    }
    return alerts;
  }

  #closeLocalReport(o: Order) {
    const truth = this.#worldTruth;
    const grant = this.#ledger.getRemittance(o.id);
    let credit = grant?.netReceived ?? 0;
    const shortfall = grant?.embezzledAmount ?? 0;
    if (o.policy === 'yanan_relief') truth.grainDays = shortfall ? 12 : truth.grainDays + Math.round(38 * o.ratio);
    if (o.policy === 'yanan_canal') truth.grainDays += 12;
    if (o.policy === 'yuegang_relax_quota') {
      const extra = Math.min(110 - truth.quotaIssued, Math.round(24 * o.ratio));
      truth.quotaIssued += extra;
      credit = extra * 65;
      this.#ledger.addExternalRevenue('yuegang_port', credit, '月港宽引水饷', this.#day);
    }
    if (o.taxDelivery !== undefined) {
      this.#ledger.dispatchExternalRevenue(o.id, regionalVault[o.region], 'taicang', this.#collection(o.ratio), '苏州京解起运', this.#day);
    }
    const report: LocalReport = { credit, taicangReceipt: 0, grainDays: truth.grainDays, quotaIssued: truth.quotaIssued };
    if (o.policy === 'yanan_relief' && grant) {
      report.relief = { governorClaim: grant.estimatedNet, freightCharged: grant.actualFreightLoss,
        warehouseReceipt: grant.netReceived, censorCount: grant.embezzledAmount };
    }
    this.#localReports.set(o.id, report);
  }

  #register(o: Order, closedDay: number, title: string, detail: string, severity: DrumAlertEvent['severity'], amounts: MemorialAmount[] = []) {
    const event = { day: this.#day, dateText: formatMingDate(this.#day), regionId: o.region, title, detail, severity };
    const entry: MemorialEntry = { ...event, orderId: o.id, policyId: o.policy, closedDay };
    if (!o.background) {
      if (o.gross > 0) {
        const source = this.#ledger.getVault(policies[o.region][o.policy].vaultId).title;
        const label = o.policy === 'suzhou_defer_arrears' ? '太仓预留' : source + (o.status === 'active' ? '批拨' : '原拨');
        amounts.push({ label, amount: o.gross });
      }
      entry.caseRecord = { policyTitle: o.title, issuedDateText: formatMingShort(o.issued), closedDateText: formatMingShort(closedDay), amounts,
        ...(o.taxDelivery !== undefined && title === '回奏入档' && { receivedDateText: formatMingShort(o.taxDelivery) }) };
    }
    this.#archive.push(entry);
    return event;
  }

  #receiveFinal(o: Order) {
    o.status = 'registered';
    if (o.background) return this.#register(o, o.finish, '勘合入档', o.title, 'info');
    const ck = this.#court.get(o.region)!;
    const report = this.#localReports.get(o.id)!;
    this.#localReports.delete(o.id);
    ck.closed = o.finish;
    ck.arrived = this.#day;
    ck.localBalance += report.credit;
    ck.version++;
    const spec = policies[o.region][o.policy];
    const documents = report.relief;
    if (documents && documents.governorClaim !== documents.warehouseReceipt) {
      const shortfall = documents.governorClaim - documents.warehouseReceipt;
      const evidence = {
        grossAppropriated: o.gross, reportedReceived: documents.warehouseReceipt, shortfallAmount: shortfall,
        governorReport: `抚臣报支赈银 ${money(documents.governorClaim)} 两，称已设厂。`,
        censorMemorial: `巡按踏勘，东关未见散粥，计 ${money(documents.censorCount)} 两无领状，请查。`,
        transitLedger: `起解 ${money(o.gross)} 两，脚耗 ${money(documents.freightCharged)} 两，县库新收 ${money(documents.warehouseReceipt)} 两。`,
      };
      ck.audit = { orderId: o.id, status: 'pending', documents, evidence };
      ck.line1 = `差额待核。原拨 ${money(o.gross)} 两，除脚耗尚差 ${money(shortfall)} 两。`;
      ck.line2 = '抚臣支销与府仓底册抵牾，请核对三证。';
      ck.lamps[0] = lamp('府仓存粮', '约 14 日', 'crit');
      ck.slots[spec.slots[0]] = 0;
      ck.snapshots.push(entry(ck.snapshots.length + 1, 0, o.finish, this.#day, ck.line1));
      return this.#register(o, o.finish, '差额待核', ck.line1, 'warn', [
        { label: '待核差额', amount: shortfall },
        { label: '府仓报收', amount: documents.warehouseReceipt },
      ]);
    }

    for (const slot of spec.slots) ck.slots[slot] = 2;
    let summary = o.title + '办竣入档。';
    let detail = '';
    const amounts: MemorialAmount[] = [];
    switch (o.policy) {
      case 'yanan_relief':
      case 'yanan_canal':
        ck.lamps[0] = lamp('府仓存粮', `约 ${report.grainDays} 日`, report.grainDays <= 20 ? 'crit' : report.grainDays <= 40 ? 'warn' : 'ok');
        if (o.policy === 'yanan_relief') ck.lamps[1] = lamp('饥民态势', '安堵复业', 'ok');
        summary = o.policy === 'yanan_relief' ? '东关施粥，西路复驿，饥民领种归耕。' : '引延支渠通水，低田得灌。';
        detail = `府库原存并新收计 ${money(ck.localBalance)} 两。`;
        amounts.push({ label: '府库实收', amount: report.credit });
        break;
      case 'yuegang_relax_quota': {
        const remaining = 110 - report.quotaIssued;
        ck.lamps[0] = lamp('尚余船引', `${remaining} / 110 引`, remaining >= 30 ? 'ok' : remaining >= 10 ? 'warn' : 'crit');
        summary = `督饷馆回奏，岁额110引，已发${report.quotaIssued}引，尚余${remaining}引。`;
        detail = `本次新增引税水饷 ${money(report.credit)} 两。`;
        amounts.push({ label: '引税水饷实收', amount: report.credit });
        break;
      }
      case 'yuegang_navy_escort':
        ck.lamps[1] = lamp('外洋靖安', '商路安澜', 'ok');
        summary = '圭屿哨船已备，商舶随护航舟师归港。';
        detail = `护航银实收 ${money(report.credit)} 两。`;
        amounts.push({ label: '护航银实收', amount: report.credit });
        break;
      case 'suzhou_defer_arrears':
        ck.lamps = [lamp('上期应解', '奉旨缓征', 'warn'), lamp('机坊生计', '复机织造', 'ok'), lamp('圩田水患', '河圩已修', 'ok')];
        summary = '苏州缓征欠银，圩岸已修，临河机坊复织。';
        detail = `本季京解后移 ${money(o.gross)} 两，太仓仍留预额。`;
        break;
      case 'suzhou_strict_press':
        ck.lamps[0] = lamp('上期应解', '欠银已解', 'ok');
        ck.lamps[1] = lamp('机坊生计', '质机歇业', 'crit');
        summary = '催解欠银入太仓，小户典质织机，已有歇业。';
        detail = '太仓实收 ' + money(report.taicangReceipt) + ' 两。';
        amounts.push({ label: '太仓实收', amount: report.taicangReceipt });
        break;
      case 'ningyuan_pay_arrears':
        ck.lamps[0] = lamp('宁远营饷', '月饷已清', 'ok');
        summary = '毕自肃、朱梅按册唱筹散饷，各营军心渐定。';
        amounts.push({ label: '军镇实收', amount: report.credit });
        break;
      case 'ningyuan_fortify_towers':
        ck.lamps[1] = lamp('空心敌台', '台垛完固', 'ok');
        summary = '宁远工竣册到，四角空心敌台补砌完固。';
        amounts.push({ label: '军镇实收', amount: report.credit });
        break;
    }
    if (!ck.audit) { ck.line1 = summary; ck.line2 = detail || '结册与到京日俱已载入营造志。'; }
    ck.snapshots.push(entry(ck.snapshots.length + 1, 2, o.finish, this.#day, summary));
    return this.#register(o, o.finish, '回奏入档', summary, 'info', amounts);
  }

  verifyDiscrepancyReport(region: RegionId) {
    const ck = this.#court.get(region)!;
    const audit = ck.audit;
    if (!audit) return fail('NO_PENDING_DISCREPANCY');
    const { evidence } = audit;
    if (audit.status === 'pending') {
      const { governorClaim, freightCharged, warehouseReceipt, censorCount } = audit.documents;
      if (governorClaim + freightCharged !== evidence.grossAppropriated ||
          governorClaim - warehouseReceipt !== censorCount || censorCount !== evidence.shortfallAmount) {
        return fail('EVIDENCE_MISMATCH');
      }
      audit.status = 'verified';
      ck.line1 = `三证对勘，查实侵吞赈银 ${money(evidence.shortfallAmount)} 两。`;
      ck.line2 = '都察院请旨按律追赃。';
      ck.version++;
      this.#commands.push({ type: 'verify', region });
    }
    return { ok: true as const, verifiedShortfall: evidence.shortfallAmount };
  }

  executeAntiCorruptionClawback(region: RegionId) {
    const ck = this.#court.get(region)!;
    const audit = ck.audit;
    if (!audit) return fail('NO_VERIFIED_GUILT');
    if (audit.status !== 'verified') return fail('MUST_VERIFY_BEFORE_PUNISH');
    const refund = this.#ledger.refundGrant(audit.orderId, 'POST_DELIVERY_CLAWBACK', this.#day, audit.evidence.shortfallAmount);
    if (!refund.ok) return refund;
    const order = this.#orders.get(audit.orderId)!;
    order.status = 'resolved';
    this.#worldTruth.scenario = 'normal_relief';
    delete ck.audit;
    ck.line1 = `赃银 ${money(refund.returned)} 两追还太仓，县库旧存无亏。`;
    ck.line2 = '都察院覆奏，请择廉干重发实赈。';
    ck.version++;
    this.#register(order, this.#day, '追赃结案', ck.line1, 'info', [{ label: '追还太仓', amount: refund.returned }]);
    this.#commands.push({ type: 'clawback', region });
    return { ok: true as const, recoveredSilver: refund.returned, newVersion: ck.version };
  }
}

