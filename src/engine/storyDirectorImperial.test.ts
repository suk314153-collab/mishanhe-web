import { describe,expect,it } from 'vitest';
import { LATE_MING_EXAMS,StoryDirector,evaluateMingEnding,type StorySnapshot } from './storyDirector';
const snap=(day:number):StorySnapshot=>({day,stability:50,cities:{}});
describe('late Ming story examinations',()=>{
 it('registers eight examinations through the fifteenth year',()=>{expect(LATE_MING_EXAMS).toHaveLength(8);const d=new StoryDirector();const m=d.tick(snap(711)).memorial!;expect(m.options).toHaveLength(4);expect(m.options.some(o=>/\+\d|叛变率/.test(o.label))).toBe(false);expect(m.options[0].ministerWhisper).toBeTruthy();});
 it('distinguishes all four annal endings',()=>{expect(evaluateMingEnding({dynastySurvives:true,shengjingRecovered:true,northernFrontHeld:true,southernRealmHeld:true,beijingHeld:true}).ending).toBe('restoration');expect(evaluateMingEnding({dynastySurvives:false,shengjingRecovered:false,northernFrontHeld:false,southernRealmHeld:false,beijingHeld:false}).praise).toContain('煤山');});
});
