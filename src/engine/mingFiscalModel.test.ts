import { describe,expect,it } from 'vitest';
import { advanceFiscalLedgerDays,createMingFiscalState,militaryQuarterlyExpense,receiveConfiscationConvoy,settleQuarterBooks } from './mingFiscalModel';
describe('imperial-scale fiscal model',()=>{
 it('opens at 95 + 88 and exhausts exactly at the end of day 150',()=>{const s=createMingFiscalState();advanceFiscalLedgerDays(s,149);expect(s.taicangSilver+s.neitangSilver).toBeCloseTo(1.22,2);advanceFiscalLedgerDays(s,1);expect(s.taicangSilver).toBe(0);expect(s.neitangSilver).toBe(0);expect(s.totalArrears).toBe(0);});
 it('uses national quarterly scale and records arrears rather than instant defeat',()=>{const s=createMingFiscalState(),r=settleQuarterBooks(s);expect(r.revenueWan).toBe(195);expect(r.expenditureWan).toBe(305);expect(r.netWan).toBe(-110);expect(s.ningyuanArrearsWan).toBe(45);expect(s.bankrupt).toBe(false);});
 it('declares bankruptcy only after a stagnant quarter at 240 arrears',()=>{const s=createMingFiscalState();s.taicangSilver=0;s.neitangSilver=0;s.totalArrears=s.arrearsWan=240;settleQuarterBooks(s);expect(s.bankrupt).toBe(true);});
 it('models thirty percent ghost-pay waste and sixty-five confiscation batches',()=>{const s=createMingFiscalState();expect(militaryQuarterlyExpense(s).ghostWasteWan).toBe(40.5);receiveConfiscationConvoy(s);expect(s.taicangSilver).toBe(160);});
});
