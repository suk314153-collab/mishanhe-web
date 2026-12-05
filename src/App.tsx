import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { GovernanceKernel, formatMingDate } from './core';
import type { DrumAlertEvent, RegionId, SpeedMode } from './core/types';
import { LivingScrollCanvas } from './canvas/LivingScrollCanvas';
import { SuzhouR2Sample } from './canvas/SuzhouR2Sample';
import { KunyuWorldMapModal } from './canvas/KunyuWorldMapModal';
import { TopEbonyBeam } from './ui/TopEbonyBeam';
import type { DrawerName } from './ui/TopEbonyBeam';
import { MaterialDefs, RightImperialFolio } from './ui/RightImperialFolio';
import type { SilverRatio } from './ui/RightImperialFolio';
import { ImperialDrawers, orderReportsForReading } from './ui/ImperialDrawers';
import { useImperialSoundscape } from './audio/imperialSoundscape';
import catalog from '../public/data/regional_catalog.json';

const STAGE_WIDTH=1734, STAGE_HEIGHT=780;
function fitStage() { return Math.min(window.innerWidth/STAGE_WIDTH,window.innerHeight/STAGE_HEIGHT); }

function verifyHotzones(stage: HTMLElement) {
  const frame=stage.getBoundingClientRect(), scale=frame.width/STAGE_WIDTH;
  const issues:string[]=[];
  // Include the canvas team's native controls as well as named Folio hotzones.
  const elements=stage.querySelectorAll<HTMLElement>('[data-hotzone], button, [role="slider"], [role="button"]');
  const zones=Array.from(elements).flatMap(el=>{
    if(el.closest('[inert],[hidden],[aria-hidden="true"]') || getComputedStyle(el).visibility==='hidden')return [];
    const r=el.getBoundingClientRect();
    if(!r.width || !r.height)return [];
    const id=el.dataset.hotzone || el.getAttribute('aria-label') || el.textContent?.trim() || el.className;
    return [{id,x:(r.left-frame.left)/scale,y:(r.top-frame.top)/scale,width:r.width/scale,height:r.height/scale}];
  });
  const epsilon=.001;
  zones.forEach((z,i)=>{
    if(z.width+epsilon<96 || z.height+epsilon<96)issues.push(`${z.id} 热区不足 96×96`);
    for(const other of zones.slice(i+1)){
      const w=Math.min(z.x+z.width,other.x+other.width)-Math.max(z.x,other.x);
      const h=Math.min(z.y+z.height,other.y+other.height)-Math.max(z.y,other.y);
      if(w>epsilon && h>epsilon)issues.push(`${z.id} 与 ${other.id} 重叠 ${(w*h).toFixed(2)} px²`);
    }
  });
  return {ok:issues.length===0,scale,zones,issues};
}
declare global {
  interface Window { __MISHANHE_DEBUG__?: {verifyHotzones:()=>ReturnType<typeof verifyHotzones>}; }
}
interface Draft { policy:string; ratio:SilverRatio; order?:string; }
function demo(corrupt:boolean) {
  return { kernel:GovernanceKernel.createDemo1628M02D10(corrupt?'embezzlement_6000':'normal_relief'),
    drafts:{} as Partial<Record<RegionId,Draft>>, craftStep:0 };
}
const errors:Record<string,string>={
  VERSION_CONFLICT:'新奏已到，请重阅票拟。',ALREADY_ENACTED:'此案已有裁决。',INSUFFICIENT_AVAILABLE:'库银不足，请减拟拨额。',
  INSUFFICIENT_NEITANG:'内帑已无可拨银。',ORDER_NOT_RECALLABLE:'银令已交割。',MUST_VERIFY_BEFORE_PUNISH:'请先核对三证。',
};

export default function App() {
  const [showSuzhouSample,setShowSuzhouSample]=useState(()=>new URLSearchParams(window.location.search).get('sample')==='suzhou-r2');
  const [games]=useState(()=>({ordinary:demo(false),shortfall:demo(true)}));
  const [corrupt,setCorrupt]=useState(false);
  const game=corrupt?games.shortfall:games.ordinary;
  const kernel=game.kernel;
  const [,refresh]=useReducer((n:number)=>n+1,0);
  const [scale,setScale]=useState(fitStage);
  const stage=useRef<HTMLDivElement>(null);
  const [region,setRegion]=useState<RegionId>('suzhou');
  const previousRegion=useRef<RegionId>('suzhou');
  const [drawer,setDrawer]=useState<DrawerName|null>(null);
  const [open,setOpen]=useState(true);
  const [map,setMap]=useState(false);
  const [compare,setCompare]=useState(false);
  const [speed,setSpeed]=useState<SpeedMode>('paused');
  const [drumPause,setDrumPause]=useState<{lead:DrumAlertEvent;count:number}|null>(null);
  const alert=drumPause?.lead;
  const [notice,setNotice]=useState('');
  const [flight,setFlight]=useState<{order:string;region:RegionId;issued:number;days:number}|null>(null);
  const [launch,setLaunch]=useState(0);
  const overlay=Boolean(drawer)||map||compare;
  const modalOpener=useRef<HTMLElement|null>(null);
  useImperialSoundscape(stage,{
    region,surface:showSuzhouSample?'suzhou-r2':'imperial',
    alertKey:alert?`${alert.day}:${alert.regionId}:${alert.title}`:null,
    sealedKey:flight?.order??null,
  });
  useLayoutEffect(()=>{
    const resize=()=>setScale(fitStage());
    window.addEventListener('resize',resize); resize();
    window.__MISHANHE_DEBUG__={verifyHotzones:()=>verifyHotzones(stage.current!)};
    return ()=>{window.removeEventListener('resize',resize);delete window.__MISHANHE_DEBUG__;};
  },[]);
  useEffect(()=>{
    if(!notice)return;
    const timer=window.setTimeout(()=>setNotice(''),3400);
    return ()=>clearTimeout(timer);
  },[notice]);

  const advance=useCallback((days:number)=>{
    setDrumPause(null);
    for(let i=0;i<days;i++){
      const reports=kernel.advanceDays(1);
      if(reports.length){
        setDrumPause({lead:orderReportsForReading(reports)[0],count:reports.length});
        setSpeed('paused');
        break;
      }
    }
    refresh();
  },[kernel]);
  useEffect(()=>{
    if(speed==='paused' || overlay)return;
    const timer=window.setInterval(()=>{if(!document.hidden)advance(1);},speed==='fast'?420:1600);
    return ()=>clearInterval(timer);
  },[advance,speed,overlay]);

  const base=kernel.buildCourtKnownSnapshot(region);
  const draft=game.drafts[region];
  const choice=(draft&&base.proposals.find(c=>c.policyId===draft.policy))||base.proposals.find(c=>!c.lockedByActiveOrder);
  const ratio=draft?.ratio??1;
  const sealed=Boolean(draft?.order);
  const snapshot=choice && !sealed && open && !choice.lockedByActiveOrder
    ? kernel.buildCourtKnownSnapshot(region,choice.policyId,ratio) : base;
  const preview=choice&&!sealed?kernel.previewPolicy(region,choice.policyId,ratio):null;
  const macro=kernel.getImperialMacroSummary();
  const orders=kernel.getActiveOrders();
  const progress=flight && flight.region===region && orders.some(o=>o.orderId===flight.order) && kernel.currentDay-flight.issued<flight.days
    ? Math.min(.99,(kernel.currentDay-flight.issued+launch*.48)/flight.days) : null;
  useEffect(()=>{
    if(!flight)return;
    setLaunch(0);
    const timer=window.setTimeout(()=>setLaunch(1),80);
    return ()=>clearTimeout(timer);
  },[flight]);
  function visit(id:RegionId) {
    if(id!==region) previousRegion.current=region;
    setRegion(id);setOpen(true);setMap(false);setCompare(false);setDrawer(null);setNotice('');
  }
  function openDrawer(which:DrawerName) {
    modalOpener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    setDrawer(which);if(which==='alerts')setDrumPause(null);
  }
  function closeDrawer() {
    setDrawer(null);requestAnimationFrame(()=>modalOpener.current?.focus({preventScroll:true}));
  }
  function report(result:{ok:boolean;error?:string},success:string) {
    setNotice(result.ok?success:errors[result.error??'']??'此项未办成，请重阅案情。');refresh();
  }
  function select(policy:string,nextRatio:SilverRatio=ratio) {
    game.drafts[region]={policy,ratio:nextRatio};setNotice('');refresh();
  }
  function enact() {
    if(!choice||!preview||sealed)return;
    const result=kernel.enactPolicy(region,choice.policyId,ratio,snapshot.caseVersion);
    if(!result.ok){report(result,'');return;}
    game.drafts[region]={policy:choice.policyId,ratio,order:result.orderId};
    setFlight({order:result.orderId,region,issued:kernel.currentDay,days:preview.courierDays});refresh();
  }
  function recall(id:string) {
    const result=kernel.recallOrder(id);
    if(result.ok){
      for(const saved of Object.values(game.drafts))if(saved.order===id)delete saved.order;
      if(flight?.order===id)setFlight(null);
    }
    report(result,result.ok?`金牌追回，可还 ${result.returned.toLocaleString()} 两。`:'');
  }
  if (showSuzhouSample) {
    const registered = Boolean(draft?.order && kernel.getMemorialArchive().some(
      entry => entry.orderId === draft.order && entry.title === '回奏入档',
    ));
    return <SuzhouR2Sample scale={scale} stageRef={stage} snapshot={base} macro={macro}
      selected={draft?.policy ?? null} preview={draft ? preview : null}
      sealed={sealed} registered={registered} date={formatMingDate(kernel.currentDay)} notice={notice}
      onSelect={select} onSeal={enact} onAdvance={()=>advance(5)}
      onReturn={()=>{
        const url=new URL(window.location.href);
        url.searchParams.delete('sample');
        window.history.replaceState(null,'',url);
        setShowSuzhouSample(false);
      }}/>;
  }
  return <main className="imperial-viewport"><div className="imperial-frame" style={{width:STAGE_WIDTH*scale,height:STAGE_HEIGHT*scale}}>
    <div className="imperial-stage" ref={stage} style={{transform:`scale(${scale})`}}>
      <MaterialDefs/>
      <div inert={map||Boolean(drawer)}>
        <LivingScrollCanvas snapshot={snapshot} activeCourierProgress={progress} chronicleMode={compare} onCloseChronicle={()=>setCompare(false)} onSelectRegion={visit} folioCollapsed={!open}/>
      </div>
      <div inert={overlay}>
        <TopEbonyBeam macro={macro} date={formatMingDate(kernel.currentDay)} speed={speed}
          onSpeed={v=>{setDrumPause(null);setSpeed(v);}} onAdvance={()=>advance(5)} onMap={()=>setMap(true)}
          onReturn={()=>visit(previousRegion.current)} onOpen={openDrawer}/>
        <RightImperialFolio snapshot={snapshot} macro={macro} selected={choice?.policyId??null} preview={preview} ratio={ratio} sealed={sealed}
          open={open} comparing={compare} onSelect={select} onRatio={r=>{if(choice)select(choice.policyId,r);}}
          onSeal={enact} onToggle={()=>setOpen(v=>!v)} onCompare={()=>setCompare(true)} onSources={()=>openDrawer('sources')}/>
        {drumPause && <aside className="drum-banner" role="status">
          堂鼓缓停 · {drumPause.count>1 && catalog.regions[drumPause.lead.regionId].short_title+' · '}
          {drumPause.lead.title}{drumPause.count>1 ? ' · 同日 '+drumPause.count+' 封' : '　'+drumPause.lead.dateText}
        </aside>}
      </div>
      <KunyuWorldMapModal open={map} currentRegion={region} onSelectRegion={visit} onClose={()=>setMap(false)}/>
      {drawer && <ImperialDrawers key={drawer} section={drawer} snapshot={snapshot} macro={macro} vaults={kernel.getVaultRows()} orders={orders} alerts={kernel.getMemorialArchive()}
        day={kernel.currentDay} corruptBranch={corrupt} craftStep={game.craftStep} onClose={closeDrawer} onVisit={visit}
        onTransfer={()=>{const res=kernel.transferNeitangToTaicang(6000);report(res,res.ok?`内帑拨补 ${res.transferred.toLocaleString()} 两，已解太仓。`:'');}}
        onBranch={v=>{if(v!==corrupt){setCorrupt(v);setSpeed('paused');setDrumPause(null);setFlight(null);setNotice('已调阅该分支存案。');}}}
        onRecall={recall} onCraftStep={()=>{game.craftStep=Math.min(4,game.craftStep+1);refresh();}}
        onVerify={()=>report(kernel.verifyDiscrepancyReport(region),'三证已合，查实短少。')}
        onRecover={()=>{const res=kernel.executeAntiCorruptionClawback(region);if(res.ok)delete game.drafts[region];report(res,res.ok?`结案，追缴 ${res.recoveredSilver.toLocaleString()} 两。`:'');}}/>}
      {notice&&<aside role="status" className="command-note">{notice}</aside>}
    </div></div></main>;
}
