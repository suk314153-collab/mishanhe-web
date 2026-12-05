import { useEffect, useState } from 'react';
import { formatMingDate } from '../core/mingCalendar';
import type { FiscalState } from '../engine/mingFiscalModel';
import type { ImperialOfficer, OfficeId, ReformState } from '../engine/imperialCabinet';
import type { StormDirector, TechTrack } from '../scenes/campaign/stormDirector';
import type { Arsenal, MilitaryUnit, WorkshopOrder } from '../engine/militaryTraining';
import type { ProductionState } from '../engine/productionLines';
import { MinisterSpriteIcon, type MinisterSprite } from './MinisterSpriteIcon';
import { WarCampSpatialPanel } from './WarCampSpatialPanel';
import { JinyiweiSpatialPanel } from './JinyiweiSpatialPanel';
import { TiangongForgeSpatialPanel } from './TiangongForgeSpatialPanel';
import './courtThronePov.css';

type Seat = { name: string; office: OfficeId; x: number; y: number; sprite: MinisterSprite; bow: MinisterSprite; scale: number; depth: 10 | 20 | 30 | 40; right?: boolean };
const seats: Seat[] = [
  { name:'内阁首辅', office:'grand_secretary', x:36.7,y:71.4,sprite:'cabinet_stand',bow:'cabinet_bow',scale:.96,depth:40 }, { name:'户部尚书',office:'revenue',x:38.6,y:63.9,sprite:'cabinet_stand',bow:'cabinet_bow',scale:.84,depth:30 },
  { name:'吏部尚书',office:'personnel_censorate',x:40.4,y:58.2,sprite:'civil_stand',bow:'civil_bow',scale:.74,depth:20 }, { name:'工部尚书',office:'works',x:41.7,y:53.3,sprite:'civil_stand',bow:'civil_bow',scale:.65,depth:10 },
  { name:'司礼监掌印',office:'eunuch_seal',x:63.3,y:71.4,sprite:'spy_stand',bow:'spy_bow',scale:.96,depth:40,right:true }, { name:'兵部尚书',office:'war',x:61.4,y:63.9,sprite:'war_stand',bow:'war_bow',scale:.84,depth:30,right:true },
  { name:'都察院／刑部',office:'personnel_censorate',x:59.4,y:58.2,sprite:'civil_stand',bow:'civil_bow',scale:.74,depth:20,right:true }, { name:'锦衣卫指挥使',office:'brocade_guard',x:58.2,y:53.3,sprite:'spy_stand',bow:'spy_bow',scale:.65,depth:10,right:true },
];

export function CourtThronePovScene({director,cabinet,fiscal,reforms,training,arsenal,queue,production,onProductionChange,onClose,onReform,onForge,onResearch,onReinforce,onDispatch,onDraft,onDrill}:{director:StormDirector;cabinet:Record<OfficeId,ImperialOfficer>;fiscal:FiscalState;reforms:Record<string,ReformState>;training:Record<string,MilitaryUnit>;arsenal:Arsenal;queue:WorkshopOrder[];production:ProductionState;onProductionChange:(next:ProductionState)=>void;onClose:()=>void;onReform:(id:'land_hidden')=>void;onForge:(id:keyof Arsenal)=>void;onResearch:(track:TechTrack)=>void;onReinforce:(id:string)=>void;onDispatch:(id:string)=>void;onDraft:(size:number)=>void;onDrill:(id:string)=>void}) {
  void cabinet; void reforms;
  const [chosen,setChosen]=useState<Seat>(); const [panel,setPanel]=useState<'war'|'spy'|'forge'>();
  useEffect(()=>{ const key=(e:KeyboardEvent)=>{ if(e.key!=='Escape') return; if(panel) setPanel(undefined); else if(chosen) setChosen(undefined); else onClose(); }; addEventListener('keydown',key); return()=>removeEventListener('keydown',key); },[panel,chosen,onClose]);
  const showOfficeSpeaker = chosen && (panel === 'war' || panel === 'forge');
  return <main className="throne-scene"><div className="throne-stage" onClick={() => { if (chosen && !panel) setChosen(undefined); }}><div className="throne-background" />
    {seats.map(seat => <button key={seat.name} className={'throne-seat ' + (seat.right ? 'is-right ' : '') + (chosen === seat ? 'is-empty' : '')} style={{ left: seat.x + '%', top: seat.y + '%', zIndex: seat.depth, '--s': seat.scale } as React.CSSProperties} onClick={event => { event.stopPropagation(); setChosen(seat); }} aria-label={seat.name}><MinisterSpriteIcon kind={seat.sprite} /><span>{seat.name}</span></button>)}
    {chosen && !panel && <div className="throne-speaker"><MinisterSpriteIcon kind={chosen.bow} /></div>}</div>
    {chosen && !panel && <Scroll seat={chosen} fiscal={fiscal} close={() => setChosen(undefined)} reform={() => onReform('land_hidden')} open={setPanel} />}
    {!panel && <p className="throne-ledger">{formatMingDate(director.kernelDay, false)}　太仓 {fiscal.taicangSilver.toFixed(1)} 万两　内帑 {fiscal.neitangSilver.toFixed(1)} 万两</p>}
    {!panel && <nav className="throne-nav"><button type="button" onClick={onClose}>退朝观图</button></nav>}
    {panel === 'war' && <WarCampSpatialPanel training={training} arsenal={arsenal} director={director} onClose={() => setPanel(undefined)} onForge={() => setPanel('forge')} onReinforce={onReinforce} onDispatch={onDispatch} onDraft={onDraft} onDrill={onDrill} />}
    {panel === 'spy' && <JinyiweiSpatialPanel director={director} onClose={() => setPanel(undefined)} onScout={() => {}} />}
    {panel === 'forge' && <TiangongForgeSpatialPanel arsenal={arsenal} queue={queue} production={production} onProductionChange={onProductionChange} onClose={() => setPanel(undefined)} onQueue={onForge} onResearch={onResearch} />}
    {showOfficeSpeaker && <div className="throne-office-speaker" aria-hidden="true"><MinisterSpriteIcon kind={chosen.bow} /></div>}</main>;
}
function Scroll({seat,fiscal,close,reform,open}:{seat:Seat;fiscal:FiscalState;close:()=>void;reform:()=>void;open:(p:'war'|'spy'|'forge')=>void}) {
  let body=<><h2>{seat.name}</h2><p>奏议须经传令、出库与实收归档。</p></>;
  if(seat.office==='revenue') body=<><h2>户部 · 五个月生死账</h2><p>太仓 {fiscal.taicangSilver.toFixed(1)} 万两；宁远欠饷 {fiscal.ningyuanArrearsWan.toFixed(1)} 万两。</p><button onClick={reform}>江南清丈：十五日分批见效</button></>;
  if(seat.office==='works') body=<><h2>工部 · 钦天格物与四库</h2><p>水利、火器、垦田均须试作、验收、列装递进。</p><button onClick={()=>open('forge')}>展开天工院</button></>;
  if(seat.office==='war') body=<><h2>兵部 · 总校场整编调防</h2><p>军饷、抽丁、训练及前线残营核补，皆由朝廷兵部统筹。</p><button onClick={()=>open('war')}>展开兵部校场</button></>;
  if(seat.office==='brocade_guard') body=<><h2>锦衣卫 · 四镇缇骑潜伏</h2><p>密折与证词须三证相合，方可拿问抄家。</p><button onClick={()=>open('spy')}>展开密折</button></>;
  return <aside className="throne-scroll" onClick={e=>e.stopPropagation()}><button className="scroll-close" onClick={close}>收卷归班</button>{body}</aside>;
}
