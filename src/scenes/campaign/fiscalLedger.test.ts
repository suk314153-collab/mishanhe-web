import { describe,expect,it } from 'vitest';
import { SandtableCampaignEngine } from '../../core/sandtableEngine';
import { beginCutClanStipends } from '../../engine/mingFiscalModel';
import { StormDirector } from './stormDirector';
const make=()=>new StormDirector(new SandtableCampaignEngine('normal_relief'));
describe('账本统一：以帝国量级财政模型为准',()=>{
 it('opens with 95 taicang and 88 neitang, with -110 quarterly projection',()=>{const d=make();expect(d.cash()).toBe(950000);expect(d.fiscal.neitangSilver).toBe(88);expect(Math.round(d.quarterNet()/10000)).toBe(-110);});
 it('technology and scene spending use the same ledger',()=>{const d=make();expect(d.upgradeTech('artillery').ok).toBe(true);expect(d.cash()).toBe(940000);d.world.sceneSpend+=5000;expect(d.cash()).toBe(935000);});
 it('draws neitang after taicang then records arrears',()=>{const d=make();d.world.sceneSpend+=1000000;expect(d.cash()).toBe(0);expect(d.fiscal.neitangSilver).toBe(83);d.world.sceneSpend+=900000;expect(d.cash()).toBe(0);expect(d.fiscal.neitangSilver).toBe(0);expect(d.fiscal.arrearsWan).toBe(7);});
 it('reform clocks remain independent from the single quarter settlement',()=>{const d=make();for(const ev of d.events)ev.phase='done';d.fiscalReforms={...d.fiscalReforms,...beginCutClanStipends(d.fiscal)};for(let i=0;i<45;i+=1)d.stepDay();expect(d.fiscalReforms.cutClanStipends?.enacted).toBe(true);for(let i=0;i<45;i+=1)d.stepDay();expect(d.lastSettledDay).toBe(90);});
});
