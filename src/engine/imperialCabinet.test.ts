import { describe,expect,it } from 'vitest';
import { advanceReform,appoint,cabinetModifiers,createImperialCabinet,publicSupportOutcome,startReform,type FamilyState } from './imperialCabinet';
describe('imperial cabinet',()=>{
 it('appoints eight offices and turns capability into production modifiers',()=>{const c=createImperialCabinet();appoint(c,{id:'xu',office:'works',ability:100,faction:'neutral',specialty:'artillery'});expect(cabinetModifiers(c).artilleryOutput).toBeGreaterThan(1.2);});
 it('requires evidence, commissioner and silver before camp audit savings accrue',()=>{const c=createImperialCabinet(),r=startReform('camp_audit');advanceReform(r,{kitchenLedger:true},c,20);expect(r.phase).toBe('hearing');advanceReform(r,{uprightCommissioner:true,eightWanAllocated:true},c,15);expect(r.phase).toBe('enacting');advanceReform(r,{},c,90);expect(r.savingsWan).toBeCloseTo(40,0);});
 it('tracks four family houses and makes high popular support raise volunteers',()=>{const f:FamilyState={liaoxiZuWu:50,jiangnanQianXu:50,minhaiZheng:50,shanxiFanWang:50,publicSupport:65};expect(publicSupportOutcome(f,'self_reproach_edict')).toBe('white_clad_volunteers');});
});
