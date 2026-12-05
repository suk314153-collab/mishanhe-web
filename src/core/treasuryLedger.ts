import type { VaultRow } from './types';

export type RefundTier = 'RESERVED_CANCEL' | 'IN_TRANSIT_RECALL' | 'POST_DELIVERY_CLAWBACK';
type GrantState = 'RESERVED' | 'IN_TRANSIT' | 'DELIVERED' | 'REFUNDED_T1' | 'REFUNDED_T2' | 'CLAWED_BACK_T3';
export interface VaultSpec { id: string; title: string; initial: number }
const opening: VaultSpec[] = [
  { id: 'taicang', title: '太仓总库', initial: 124500 },
  { id: 'neitang', title: '内帑御库', initial: 36000 },
  { id: 'liaoxiang', title: '辽饷专库', initial: 24000 },
  { id: 'minxiang', title: '闽藩留存库', initial: 4800 },
  { id: 'caoyun', title: '漕河大工库', initial: 18000 },
  { id: 'yanan_county', title: '延安府县库', initial: 8000 },
  { id: 'yuegang_port', title: '月港督饷库', initial: 6420 },
  { id: 'suzhou_pref', title: '苏州府库', initial: 32000 },
  { id: 'ningyuan_guard', title: '宁远军镇库', initial: 9500 },
];

export interface Remittance {
  id: string;
  sourceId: string;
  destId: string;
  state: GrantState;
  grossAmount: number;
  estimatedFreightLoss: number;
  estimatedNet: number;
  inTransitAmount: number;
  actualFreightLoss: number;
  embezzledAmount: number;
  embezzledUnrecovered: number;
  netReceived: number;
  returnedFromDest: number;
  refundedAmount: number;
  createdDay: number;
  dispatchedDay: number;
  deliveredDay: number;
}

interface LedgerAuditEntry {
  day: number;
  event: RefundTier | 'EXTERNAL_REVENUE' | 'RESERVE' | 'DISPATCH' | 'DELIVER';
  ref: string;
  amount: number;
  cash?: { vaultId: string; delta: number }[];
}

const fail = (error: string) => ({ ok: false as const, error });
const integer = (n: number) => Number.isSafeInteger(n) && n >= 0;
const rate = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;

export class TreasuryLedger {
  #vaults = new Map<string, Omit<VaultRow, 'available'>>();
  #grants = new Map<string, Remittance>();
  #audit: LedgerAuditEntry[] = [];
  #initial = 0;
  #inflow = 0;
  #loss = 0;
  #pending = 0;

  constructor(specs: readonly VaultSpec[] = opening) {
    for (const { id, title, initial } of specs) {
      if (!id || this.#vaults.has(id) || !integer(initial) || !integer(this.#initial + initial)) {
        throw new RangeError('库目或开库金额无效');
      }
      this.#vaults.set(id, { id, title, actual: initial, reserved: 0 });
      this.#initial += initial;
    }
  }

  get initialTotal() { return this.#initial; }
  get externalInflow() { return this.#inflow; }
  get wastageTotal() { return this.#loss; }
  get embezzledPending() { return this.#pending; }
  get inTransitTotal() { return this.getInTransitTotal(); }

  getVault(id: string): VaultRow {
    const v = this.#vaults.get(id);
    if (!v) throw new RangeError('未知库目 ' + id);
    return { ...v, available: v.actual - v.reserved };
  }

  getAllVaults() { return Array.from(this.#vaults.keys(), id => this.getVault(id)); }
  getAvailable(id: string) { return this.getVault(id).available; }
  getActual(id: string) { return this.getVault(id).actual; }
  getAuditLog() {
    return this.#audit.map(entry => ({ ...entry, ...(entry.cash && { cash: entry.cash.map(change => ({ ...change })) }) }));
  }
  getInTransitTotal() {
    let total = 0;
    for (const grant of this.#grants.values()) total += grant.inTransitAmount;
    return total;
  }
  getRemittance(id: string) {
    const grant = this.#grants.get(id);
    return grant && { ...grant };
  }

  addExternalRevenue(id: string, amount: number, reason: string, day: number) {
    const vault = this.#vaults.get(id);
    if (!vault || !integer(amount) || !amount || !integer(this.#initial + this.#inflow + amount)) {
      return fail('INVALID_REVENUE');
    }
    vault.actual += amount;
    this.#inflow += amount;
    this.#audit.push({ day, event: 'EXTERNAL_REVENUE', ref: reason, amount, cash: [{ vaultId: id, delta: amount }] });
    return { ok: true as const, vault: this.getVault(id) };
  }

  dispatchExternalRevenue(id: string, sourceId: string, destId: string, amount: number, reason: string, day: number) {
    if (!id || this.#grants.has(id)) return fail('INVALID_REMITTANCE_ID');
    if (!this.#vaults.has(sourceId) || !this.#vaults.has(destId)) return fail('UNKNOWN_VAULT');
    const deposit = this.addExternalRevenue(sourceId, amount, reason, day);
    if (!deposit.ok) return deposit;
    // 本批税银在地方交运，源库只过账，银两随即转为在途。
    this.reserveGrant(id, sourceId, destId, amount, 0, day);
    return this.dispatchGrant(id, day);
  }

  reserveGrant(id: string, sourceId: string, destId: string, grossAmount: number, wastageRate: number, day: number) {
    const src = this.#vaults.get(sourceId);
    if (this.#grants.has(id)) return fail('DUPLICATE_REMITTANCE_ID');
    if (!src || !this.#vaults.has(destId)) return fail('UNKNOWN_VAULT');
    if (!id || !integer(grossAmount) || !grossAmount || !rate(wastageRate)) return fail('INVALID_AMOUNT');
    if (grossAmount > src.actual - src.reserved) return fail('INSUFFICIENT_AVAILABLE');
    const loss = Math.round(grossAmount * wastageRate);
    const grant: Remittance = {
      id, sourceId, destId, grossAmount, state: 'RESERVED', estimatedFreightLoss: loss,
      estimatedNet: grossAmount - loss, inTransitAmount: 0, actualFreightLoss: 0,
      embezzledAmount: 0, embezzledUnrecovered: 0, netReceived: 0, returnedFromDest: 0,
      refundedAmount: 0, createdDay: day, dispatchedDay: -1, deliveredDay: -1,
    };
    src.reserved += grossAmount;
    this.#grants.set(id, grant);
    this.#audit.push({ day, event: 'RESERVE', ref: id, amount: grossAmount });
    return { ok: true as const, remittance: { ...grant } };
  }

  dispatchGrant(id: string, day: number) {
    const grant = this.#grants.get(id);
    if (!grant || grant.state !== 'RESERVED') return fail('INVALID_STATE_FOR_DISPATCH');
    const src = this.#vaults.get(grant.sourceId)!;
    src.reserved -= grant.grossAmount;
    src.actual -= grant.grossAmount;
    grant.inTransitAmount = grant.grossAmount;
    grant.state = 'IN_TRANSIT';
    grant.dispatchedDay = day;
    this.#audit.push({ day, event: 'DISPATCH', ref: id, amount: grant.grossAmount, cash: [{ vaultId: grant.sourceId, delta: -grant.grossAmount }] });
    return { ok: true as const, remittance: { ...grant } };
  }

  deliverGrant(id: string, day: number, embezzledAmount = 0) {
    const grant = this.#grants.get(id);
    if (!grant || grant.state !== 'IN_TRANSIT') return fail('INVALID_STATE_FOR_DELIVER');
    if (!integer(embezzledAmount)) return fail('INVALID_AMOUNT');
    const dest = this.#vaults.get(grant.destId)!;
    const destBefore = dest.actual;
    grant.embezzledAmount = Math.min(grant.estimatedNet, embezzledAmount);
    grant.embezzledUnrecovered = grant.embezzledAmount;
    grant.actualFreightLoss = grant.estimatedFreightLoss;
    grant.netReceived = grant.estimatedNet - grant.embezzledAmount;
    grant.inTransitAmount = 0;
    grant.deliveredDay = day;
    grant.state = 'DELIVERED';
    dest.actual += grant.netReceived;
    this.#pending += grant.embezzledAmount;
    this.#loss += grant.actualFreightLoss;
    this.#audit.push({ day, event: 'DELIVER', ref: id, amount: grant.netReceived, cash: [{ vaultId: grant.destId, delta: grant.netReceived }] });
    return { ok: true as const, remittance: { ...grant }, destBefore, destAfter: dest.actual };
  }

  refundGrant(id: string, tier: RefundTier, day: number, clawbackAmount = -1, recallWastageRate = 0.01) {
    const g = this.#grants.get(id);
    if (!g) return fail('UNKNOWN_REMITTANCE');
    const src = this.#vaults.get(g.sourceId)!;
    const dest = this.#vaults.get(g.destId)!;
    let returned = 0, loss = 0, fromEmbezzled = 0, fromDestVault = 0;
    switch (tier) {
      case 'RESERVED_CANCEL':
        if (g.state !== 'RESERVED') return fail('TIER1_REQUIRES_RESERVED');
        returned = g.grossAmount;
        src.reserved -= returned;
        g.state = 'REFUNDED_T1';
        break;
      case 'IN_TRANSIT_RECALL':
        if (g.state !== 'IN_TRANSIT') return fail('TIER2_REQUIRES_IN_TRANSIT');
        if (!rate(recallWastageRate)) return fail('INVALID_RATE');
        loss = Math.round(g.inTransitAmount * recallWastageRate);
        returned = g.inTransitAmount - loss;
        this.#loss += loss;
        g.actualFreightLoss += loss;
        g.inTransitAmount = 0;
        src.actual += returned;
        g.state = 'REFUNDED_T2';
        break;
      case 'POST_DELIVERY_CLAWBACK': {
        if (g.state !== 'DELIVERED') return fail('TIER3_REQUIRES_DELIVERED');
        if (clawbackAmount !== -1 && !integer(clawbackAmount)) return fail('INVALID_AMOUNT');
        const balance = Math.min(g.netReceived - g.returnedFromDest, dest.actual - dest.reserved);
        const maximum = g.embezzledUnrecovered + balance;
        returned = clawbackAmount === -1 ? maximum : Math.min(maximum, clawbackAmount);
        if (!returned) return fail('NOTHING_RECOVERABLE');
        fromEmbezzled = Math.min(returned, g.embezzledUnrecovered);
        fromDestVault = returned - fromEmbezzled;
        g.embezzledUnrecovered -= fromEmbezzled;
        g.returnedFromDest += fromDestVault;
        this.#pending -= fromEmbezzled;
        dest.actual -= fromDestVault;
        src.actual += returned;
        if (!g.embezzledUnrecovered && g.returnedFromDest === g.netReceived) g.state = 'CLAWED_BACK_T3';
        break;
      }
      default: return fail('UNKNOWN_REFUND_TIER');
    }
    g.refundedAmount += returned;
    const cash = tier === 'RESERVED_CANCEL' ? [] : [{ vaultId: g.sourceId, delta: returned }];
    if (fromDestVault) cash.push({ vaultId: g.destId, delta: -fromDestVault });
    this.#audit.push({ day, event: tier, ref: id, amount: returned, cash });
    return { ok: true as const, tier, returned, loss, fromEmbezzled, fromDestVault, remittance: { ...g } };
  }

  verifyConservation() {
    const rows = this.getAllVaults();
    const sumActual = rows.reduce((total, row) => total + row.actual, 0);
    const sumReserved = rows.reduce((total, row) => total + row.reserved, 0);
    const inTransitTotal = this.inTransitTotal;
    const expectedTotal = this.initialTotal + this.externalInflow;
    const accountedTotal = sumActual + inTransitTotal + this.wastageTotal + this.embezzledPending;
    return {
      ok: expectedTotal === accountedTotal && rows.every(v => v.available >= 0 && v.reserved >= 0),
      expectedTotal, accountedTotal, delta: accountedTotal - expectedTotal, sumActual, sumReserved,
      inTransitTotal, wastageTotal: this.wastageTotal, embezzledPending: this.embezzledPending,
    };
  }
}

