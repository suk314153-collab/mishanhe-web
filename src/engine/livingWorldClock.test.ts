import { describe, expect, it } from 'vitest';
import { advanceActiveProcesses, livingWorldDate } from './livingWorldClock';
describe('living world clock',()=>{
 it('anchors the opening almanac',()=>{const d=livingWorldDate(0);expect(d).toMatchObject({solarDate:'1628-02-05',reignYear:1,lunarMonth:1,lunarDay:1,solarTerm:'立春',season:'spring'});expect(livingWorldDate(39)).toMatchObject({lunarMonth:2,lunarDay:10});});
 it('bounds the seventeen year campaign',()=>expect(livingWorldDate(5923).day).toBe(5923));
 it('releases public processes by xun and lets archived work relapse',()=>{let p=advanceActiveProcesses([{id:'x',stage:'releasing_by_xun',progress:88,entropy:0}],livingWorldDate(10))[0];expect(p.stage).toBe('archived');p=advanceActiveProcesses([p],livingWorldDate(11))[0];expect(p.entropy).toBeGreaterThan(0);});
});
