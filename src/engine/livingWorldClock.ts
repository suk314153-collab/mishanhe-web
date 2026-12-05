/** Player-facing calendar and slow-moving court processes.  It deliberately
 * knows no hidden world state: callers pass only the public process values. */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type ProcessStage = 'envoy_traveling' | 'stalled' | 'releasing_by_xun' | 'archived';
export interface ActiveProcess { id:string; stage:ProcessStage; progress:number; entropy:number; stalledDays?:number; }
export interface LivingWorldDate { day:number; solarDate:string; reignYear:number; lunarMonth:number; lunarDay:number; solarTerm:string; season:Season; seasonHint:string; modifiers:{ foodMoraleDrain:number; irrigationProgress:number; canalSpeed:number; floodRisk:number; autumnGrainDiscount:number; frontierMuster:number; winterFrontierCost:number; bohaiFrozen:boolean; }; }

const MS_DAY=86_400_000;
const start=Date.UTC(1628,1,5);
const terms:[string,number,number][]=[['小寒',1,5],['大寒',1,20],['立春',2,4],['雨水',2,19],['惊蛰',3,5],['春分',3,20],['清明',4,4],['谷雨',4,20],['立夏',5,5],['小满',5,21],['芒种',6,5],['夏至',6,21],['小暑',7,7],['大暑',7,22],['立秋',8,7],['处暑',8,23],['白露',9,7],['秋分',9,23],['寒露',10,8],['霜降',10,23],['立冬',11,7],['小雪',11,22],['大雪',12,7],['冬至',12,22]];
// The opening almanac is fixed to preserve the existing Day 39 = 二月初十
// campaign convention; later months deliberately use
// the public, alternating court almanac cadence instead of exposing simulation data.
const monthLength=(index:number)=>index===0?30:index%2===1?29:30;
const solarTerm=(date:Date)=>{ const y=date.getUTCFullYear(); const stamp=Date.UTC(y,date.getUTCMonth(),date.getUTCDate()); let chosen=terms[terms.length-1][0]; for(const [name,m,d] of terms){if(stamp>=Date.UTC(y,m-1,d)) chosen=name;} return chosen; };
export function livingWorldDate(day:number):LivingWorldDate {
  const safe=Math.max(0,Math.min(5923,Math.floor(day)));
  const date=new Date(start+safe*MS_DAY); let rest=safe, index=0;
  while(rest>=monthLength(index)){rest-=monthLength(index);index++;}
  const lunarMonth=index%12+1, lunarDay=rest+1;
  const season:Season=lunarMonth<=3?'spring':lunarMonth<=6?'summer':lunarMonth<=9?'autumn':'winter';
  const hints={spring:'春耕春荒',summer:'伏汛梅雨',autumn:'秋收备虏',winter:'严寒冰封'} as const;
  return {day:safe,solarDate:date.toISOString().slice(0,10),reignYear:Math.floor(index/12)+1,lunarMonth,lunarDay,solarTerm:solarTerm(date),season,seasonHint:hints[season],modifiers:{foodMoraleDrain:season==='spring'?1.25:1,irrigationProgress:season==='spring'?1.15:1,canalSpeed:season==='summer'?1.2:1,floodRisk:season==='summer'?1.2:1,autumnGrainDiscount:season==='autumn'?.5:1,frontierMuster:season==='autumn'?1.2:season==='winter'?1.35:1,winterFrontierCost:season==='winter'?1.15:1,bohaiFrozen:season==='winter'}};
}
/** Advance public orders one day.  Every tenth day releases a visible batch;
 * completed reforms slowly relapse unless the caller refreshes their evidence. */
export function advanceActiveProcesses(processes:readonly ActiveProcess[], date:LivingWorldDate):ActiveProcess[]{return processes.map(p=>{const next={...p}; if(next.stage==='envoy_traveling'){next.progress=Math.min(100,next.progress+4);if(next.progress>=100)next.stage='stalled';}else if(next.stage==='stalled'){next.stalledDays=(next.stalledDays??0)+1;if((next.stalledDays??0)>=3)next.stage='releasing_by_xun';}else if(next.stage==='releasing_by_xun'){if(date.day%10===0)next.progress=Math.min(100,next.progress+12);if(next.progress>=100)next.stage='archived';}if(next.stage==='archived')next.entropy=Math.min(100,next.entropy+(date.season==='summer'?0.35:0.18));return next;});}
