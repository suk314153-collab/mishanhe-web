import { resolveAsset } from "../resolveAsset";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ArchiveSnapshotEntry, CourtKnownSnapshot, RegionId, SlotViewState } from '../core/types';
import type { MemorialEntry } from '../core';
import './scrollPlate.css';

export interface LivingScrollCanvasProps {
  snapshot: CourtKnownSnapshot;
  activeCourierProgress?: number | null;
  chronicleMode: boolean;
  onCloseChronicle: () => void;
  onSelectRegion: (id: RegionId) => void;
  folioCollapsed: boolean;
}

type Point = readonly [number, number];
export type YananPlate = 'dry' | 'canal' | 'relief';
const W = 1180, H = 684;
const regions: [RegionId, string][] = [['suzhou', '苏州'], ['yanan', '延安'], ['ningyuan', '宁远'], ['yuegang', '月港']];
const art = resolveAsset("/assets/art/");
const sceneFile = (region: RegionId, relief: boolean) =>
  art + ({ suzhou: 'suzhou/suzhou_r2_handscroll_scene.png', ningyuan: 'ningyuan/ningyuan_r2_handscroll_scene.png',
    yuegang: 'yuegang/yuegang_r2_handscroll_scene.png', yanan: relief ? 'yanan/yanan_r2_relief_scene.png' : 'yanan/yanan_r2_handscroll_scene.png' })[region];

const yananReliefSlots = ['s1_porridge', 's2_post_road', 's3_terrace_farm', 's4_pref_granary'];

export function yananPlateFor(snapshot: CourtKnownSnapshot): YananPlate {
  if (snapshot.regionId !== 'yanan') return 'dry';
  const completed = new Set(snapshot.slots.filter(slot=>slot.stage>=2).map(slot=>slot.id));
  if (!completed.has('e1_canal')) return 'dry';
  return yananReliefSlots.every(id=>completed.has(id)) ? 'relief' : 'canal';
}

const captions = {
  dry: '旱荒未解', canal: '渠水初通', relief: '实赈复业',
  arrears: '月饷积欠 · 十三营待哺', camp: '京饷散放 · 十三营初定',
  tower: '敌台修备 · 火器严整', fortified: '饷足台固 · 孤城安澜',
  silt: '河淤停机 · 岁赋待议', looms: '宽限纾困 · 机杼复鸣', tax: '严催起解 · 岁赋入库',
  mist: '私枭暗渡 · 船引待发', escort: '福船巡洋 · 商路肃清',
  pier: '宽引通洋 · 番银归港', port: '海晏船通 · 番银充盈',
};
type ScrollPhase = keyof typeof captions;

export function cityScrollStateFor(snapshot: CourtKnownSnapshot, archive: readonly MemorialEntry[]) {
  const complete = (id: string) => snapshot.slots.some(slot => slot.id === id && slot.stage >= 2);
  let phase: ScrollPhase;
  switch (snapshot.regionId) {
    case 'yanan':
      phase = yananPlateFor(snapshot);
      break;
    case 'ningyuan':
      phase = complete('ningyuan_camp') ? (complete('ningyuan_tower') ? 'fortified' : 'camp')
        : complete('ningyuan_tower') ? 'tower' : 'arrears';
      break;
    case 'yuegang':
      phase = complete('escort_fleet') ? (complete('duxiang_pier') ? 'port' : 'escort')
        : complete('duxiang_pier') ? 'pier' : 'mist';
      break;
    case 'suzhou':
      phase = complete('suzhou_looms') ? 'looms' : complete('suzhou_polder') && archive.some(entry =>
        entry.regionId === 'suzhou' && entry.policyId === 'suzhou_strict_press' && entry.title === '回奏入档') ? 'tax' : 'silt';
      break;
  }
  return { phase, caption: captions[phase] };
}

// Alpha only, traced along the water inside the aligned 1180 × 684 impression.
const canalMask = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><filter id="soft" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="2.2"/></filter>
  <path id="water" d="M772 452 C765 461 751 468 757 476 S778 487 792 494 C805 501 783 502 791 510 S816 520 834 523 S869 527 884 536 S904 550 920 556 S948 565 970 572 S1004 584 1024 591 S1045 596 1052 599 M850 512 Q844 514 837 522"/></defs>
  <g fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round">
    <use href="#water" stroke-width="12" filter="url(#soft)"/><use href="#water" stroke-width="4"/>
  </g>
</svg>`);

function path(ctx: CanvasRenderingContext2D, points: readonly Point[], fill?: string, ink?: string, width = 1) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  if (ink) { ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke(); }
}

export function CityScrollPlate({region, phase, loading, keepCanalOverlay}: {region:RegionId; phase:ScrollPhase; loading?:'lazy'; keepCanalOverlay?:boolean}) {
  const relief=phase==='relief';
  const showCanal=region==='yanan' && (phase==='canal' || (relief && keepCanalOverlay));
  const alt={
    suzhou:'苏州府水巷，织工晾晒蓝布，船工与挑夫在石桥下的河埠接缆运粮。',
    yuegang:'月港石埠，帆船泊岸，船工系缆，挑夫在红砖瓦屋前搬运货箱。',
    yanan:relief?'延安复业图，城门外棚下分种，延河对岸的水渠灌入梯田。'
      :phase==='canal'?'延安渠工图，梯田挡墙下的支渠已通水，城门和田亩仍为旱情原貌。'
      :'延安旱情图，黄土崖下露出干裂梯田，百姓在城门外的棚下歇息，驿马停在路旁。',
    ningyuan:'宁远卫，青灰城垣外临海阶，敌台下驻扎军营。',
  }[region];
  return <><img draggable={false} alt={alt} src={sceneFile(region,relief)} loading={loading}/>
    {['camp','tower','escort','pier','looms','tax'].includes(phase) &&
      <img className="ls-reported-detail" draggable={false} alt="" src={sceneFile(region,false)} loading={loading}/>}
    {showCanal&&<img draggable={false} alt="" className="ls-canal-impression" src={sceneFile('yanan',true)} loading={loading}
      style={{mask:`url("data:image/svg+xml,${canalMask}") center / 100% 100% no-repeat`}}/>}
  </>;
}

// Coordinates on the 1180 × 684 impression. Ripples stay within small open-water patches.
const yananAtmosphere:{water:Point[]; roofs:Point[]; road:Point[]}={
  water:[[686,429],[601,494],[702,552],[866,626]],
  roofs:[[116,313],[511,322]],
  road:[[54,656],[153,632],[228,603],[274,582],[278,533],[250,473],[250,441],[260,395],[271,347]],
};
const atmosphere: Record<RegionId|'yananRelief',{water:Point[]; roofs:Point[]; road:Point[]}> = {
  suzhou:{water:[[306,399],[363,417],[552,360],[532,507],[575,615]],roofs:[[68,171],[388,71]],road:[[906,167],[846,254],[790,338],[724,431],[643,492]]},
  yuegang:{
    water:[[92,433],[124,507],[228,538],[167,600],[250,625]],
    roofs:[[743,179],[907,257]],
    road:[[923,372],[935,406],[926,449],[907,474],[812,497],[770,528],[731,552],[690,585]],
  },
  yanan:yananAtmosphere,
  yananRelief:{...yananAtmosphere, water:[...yananAtmosphere.water,[775,487],[840,517],[916,554]]},
  // Ningyuan's open water is the sunlit Bohai inlet at left; the right foreground is tents.
  ningyuan:{water:[[128,286],[216,336],[304,384]],roofs:[[373,150],[556,153]],road:[[548,662],[625,584],[592,529],[660,488],[737,451],[806,385],[852,363]]},
};

function Ambient({region,relief,progress}: {region:RegionId;relief:boolean;progress?:number|null}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const motion=useRef({from:0,to:0,since:0,shown:false});
  useLayoutEffect(()=>{
    const m=motion.current,now=performance.now();
    const prior=m.from+(m.to-m.from)*Math.min(1,(now-m.since)/550);
    m.shown=typeof progress==='number' && Number.isFinite(progress);
    m.to=m.shown ? Math.min(1,Math.max(0,progress!)) : 0;
    m.from=Math.min(prior,m.to); m.since=now;
  },[progress]);
  useEffect(()=>{
    const c=ref.current?.getContext('2d'); if(!c)return;
    const {water,roofs,road}=atmosphere[region==='yanan'&&relief?'yananRelief':region];
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0;
    const draw=(now:number)=>{
      const t=media.matches?0:now/1000;
      c.clearRect(0,0,W,H);
      water.forEach(([x,y],k)=>{
        for(let i=0;i<10;i++){
          const phase=t*.86+i*2.17+k*1.9;
          const px=x+Math.sin(i*7+k)*18+Math.sin(phase)*3, py=y+i*2.35;
          const length=7+(i%4)*3+3*Math.sin(phase);
          // Broken, tapered strokes give the water a pressed-and-lifted brush rhythm.
          c.globalAlpha=.13+.28*(.5+.5*Math.sin(phase));
          c.lineCap='round'; c.beginPath(); c.moveTo(px-length,py+.7); c.quadraticCurveTo(px,py-1.15,px+length*.72,py);
          c.strokeStyle=i%3===0?'#b8d9cb':region==='ningyuan'?'#ede2bb':'#ffe3a3'; c.lineWidth=i%3===0?.8:1.45; c.stroke();
          if(i%3===0){c.globalAlpha*=.5;c.fillStyle='#ddf1df';c.beginPath();c.ellipse(px+length*.26,py-1,2.2,.72,0,0,Math.PI*2);c.fill();}
        }
      });
      roofs.forEach(([x,y],k)=>{
        for(let i=0;i<13;i++){
          const p=(t*.096+i/13+k*.36)%1;
          const px=x+17*p*p+Math.sin(p*6+t*.44+k)*5*p,py=y-54*p;
          const r=4+10*p,g=c.createRadialGradient(px,py,0,px,py,r);
          g.addColorStop(0,'#eee8d9b8');g.addColorStop(.45,'#d5d7c588');g.addColorStop(1,'#747d6900');
          c.globalAlpha=.25*Math.sin(Math.PI*p);c.fillStyle=g;c.fillRect(px-r,py-r,r*2,r*2);
        }
      });
      if(region==='ningyuan'){
        const flutter=Math.sin(t*1.35)*1.6;
        // A moving fold inside the painted pennant, attached at its hoist.
        c.globalAlpha=.55;
        c.beginPath();c.moveTo(906,294);
        c.bezierCurveTo(911,306,913+flutter,325,919+flutter,336);
        c.strokeStyle='#ead8af';c.lineWidth=1.1;c.stroke();
      }
      if(region==='suzhou'){
        c.globalAlpha=.58;
        for(const [x,y,len] of [[787,14,67],[808,6,51],[829,3,49]]){
          const sway=Math.sin(t*.69+x*.008)*2.2;
          c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-3+sway,y+len*.6,x-12+sway,y+len);
          c.strokeStyle='#6b7445';c.lineWidth=1.2;c.stroke();
          for(let j=1;j<6;j++){
            const px=x-j*1.6+sway*j/6,py=y+j*len/6;
            path(c,[[px,py],[px-4,py+4],[px-7,py+12],[px-2,py+6]],'#77844b');
          }
        }
      }
      const m=motion.current;
      if(m.shown){
        const tween=media.matches?1:Math.max(0,Math.min(1,(now-m.since)/550));
        const p=m.from+(m.to-m.from)*tween;
        for(let i=16;i>=0;i--){
          const f=Math.max(0,p-i*.004)*(road.length-1),j=Math.min(road.length-2,Math.floor(f));
          const [x,y]=road[j],[ex,ey]=road[j+1],px=x+(ex-x)*(f-j),py=y+(ey-y)*(f-j);
          c.globalAlpha=(17-i)/17*.82;c.fillStyle=i<3?'#b24b31':'#ffe0a0';
          c.shadowColor='#ffc976';c.shadowBlur=i===0?13:0;c.beginPath();c.ellipse(px,py,4.5-i*.15,2.7-i*.11,-.4,0,Math.PI*2);c.fill();
        }
        const f=Math.min(1,p)*(road.length-1),j=Math.min(road.length-2,Math.floor(f));
        const [x,y]=road[j],[ex,ey]=road[j+1],px=x+(ex-x)*(f-j),py=y+(ey-y)*(f-j);
        for(let r=18;r>3;r-=5){c.globalAlpha=.035+(18-r)*.003;c.strokeStyle='#ffd98b';c.lineWidth=1.1;c.beginPath();c.ellipse(px,py+r*.13,r,r*.31,0,0,Math.PI*2);c.stroke();}
        c.shadowBlur=0;
      }
      c.globalAlpha=1;
      if(!media.matches&&!document.hidden)frame=requestAnimationFrame(draw);
    };
    const restart=()=>{cancelAnimationFrame(frame); draw(performance.now());};
    restart();media.addEventListener('change',restart);document.addEventListener('visibilitychange',restart);
    return ()=>{cancelAnimationFrame(frame);media.removeEventListener('change',restart);document.removeEventListener('visibilitychange',restart);};
  },[region,relief,progress]);
  return <canvas ref={ref} width={W} height={H} aria-hidden="true"/>;
}

// Site anchors and brush strokes follow the R2 plates in plate pixels.
type PaintedSite = {at:Point; span:Point; lines:string};
const paintedSites: Record<string,PaintedSite> = {
  suzhou_looms:{at:[250,179],span:[186,56],lines:'M-91 -13 Q-51 -12 -14 -7 T77 3 M-80 -9 Q-27 -5 43 2 M44 3 l24 2 11 -3'},
  suzhou_polder:{at:[881,584],span:[186,62],lines:'M-85 -20 Q-46 -15 -8 -4 T82 21 M-67 -9 Q-31 -3 8 8 T67 23 M32 5 l-3 6'},
  ningyuan_tower:{at:[736,193],span:[172,58],lines:'M-87 -8 Q-36 -6 7 -4 L81 -11 M-70 -3 L7 1 65 -5 M7 -3 l0 17'},
  ningyuan_camp:{at:[986,332],span:[142,68],lines:'M-68 3 Q-40 -12 -16 -30 Q6 -8 54 5 M-57 7 Q-13 13 22 16 L61 8'},
  duxiang_pier:{at:[492,595],span:[128,58],lines:'M-57 1 Q-26 7 10 9 T59 4 M-47 12 Q-10 19 35 18'},
  escort_fleet:{at:[198,523],span:[140,52],lines:'M-66 5 Q-36 -6 -8 -4 T64 -7 M-50 15 Q-17 6 13 8 T51 2'},
  shipyard_slip:{at:[751,621],span:[136,66],lines:'M-60 22 Q-25 8 7 -7 T62 -23 M-46 29 Q-9 14 27 -1 L57 -15'},
  s1_porridge:{at:[265,547],span:[112,48],lines:'M-49 8 Q-24 -8 4 -6 Q19 -5 32 3 M-40 15 Q-14 7 21 8'},
  s2_post_road:{at:[142,628],span:[136,56],lines:'M-61 17 Q-27 15 6 4 T64 -18 M-49 23 Q-11 17 23 6 L57 -8'},
  s3_terrace_farm:{at:[954,466],span:[134,62],lines:'M-62 -13 Q-30 -8 -2 -2 T64 9 M-58 -4 Q-18 6 10 9 L60 18'},
  s4_pref_granary:{at:[214,225],span:[132,56],lines:'M-59 -12 Q-25 -9 8 -4 T61 14 M-47 -4 Q-11 -1 43 12'},
  e1_canal:{at:[710,545],span:[120,66],lines:'M-55 -20 Q-30 -8 -6 -3 T55 17 M-46 -9 Q-17 2 13 7 T53 25'},
};
const reliefSites: Partial<Record<string,PaintedSite>> = {
  s3_terrace_farm:{...paintedSites.s3_terrace_farm,at:[960,448]},
  e1_canal:{at:[847,518],span:[152,86],lines:'M-72 -31 Q-41 -23 -12 -5 T69 36'},
};
const canalOnlyAnchor: Point = [892,492];
function SiteDrawing({slot,site,width,height}:{slot:SlotViewState;site?:PaintedSite;width:number;height:number}){
  const [w,h]=site?.span??[width,height];
  const line=site?.lines??'M-78 16 Q-40 4 -6 -11 T65 -30 M-52 18 Q-16 6 18 -9 L58 -22';
  return <svg aria-hidden="true" className="ls-trace" width={w} height={h}
    viewBox={site?`${-w/2} ${-h/2} ${w} ${h}`:'-90 -40 180 80'} fill="none">
    <path d={line} stroke="#f3dfa5" strokeWidth="3.2" opacity=".18"/>
    <path d={line} stroke="#dec084" strokeWidth="1.35" strokeLinecap="round" strokeDasharray="13 3 1 4 6 3"/>
    {slot.ghostPreview&&<g fill="#ffe9aa" className="ls-motes">
      <circle cx="-38" cy="-6" r="1.25"/><circle cx="8" cy="1" r=".9"/><circle cx="37" cy="4" r="1.45"/>
    </g>}
  </svg>;
}

const sliceFolders:Record<string,string>={
  suzhou_looms:'suzhou/slices', duxiang_pier:'yuegang/slices', s1_porridge:'yanan/slices',
  ningyuan_tower:'ningyuan/slices/corner_tower', ningyuan_camp:'ningyuan/slices/thirteen_banners',
};
const sliceFile=(slot:SlotViewState, stage=slot.stage)=>{
  const folder=sliceFolders[slot.id];
  return folder ? art+folder+'/Stage'+Math.min(3,Math.max(0,stage))+'.png' : undefined;
};
function slotPoint(region:RegionId, slot:SlotViewState, site?:PaintedSite): Point {
  return site?.at??[slot.pos[0]*W/(region==='yanan'?832:984),slot.pos[1]*H/(region==='yanan'?696:684)];
}
function Slots({snapshot,phase,selected,select}: {snapshot:CourtKnownSnapshot;phase:YananPlate;selected:string|null;select:(s:string|null)=>void}){
  const region=snapshot.regionId;
  return <>{snapshot.slots.map(slot=>{
    if(!slot.ghostPreview && slot.stage<1)return null;
    const wetSite=phase==='relief'||(phase==='canal'&&slot.id==='e1_canal');
    const site=(wetSite?reliefSites[slot.id]:undefined)??paintedSites[slot.id];
    const [x,y]=phase==='canal'&&slot.id==='e1_canal'?canalOnlyAnchor:slotPoint(region,slot,site);
    const width=slot.size[0]*W/(region==='yanan'?832:984);
    const height=slot.size[1]*H/(region==='yanan'?696:684);
    return <div key={slot.id} className="ls-anchor" style={{left:x/W*100+'%',top:y/H*100+'%'}}>
      {(slot.ghostPreview||slot.stage===1)&&<SiteDrawing slot={slot} site={site} width={width} height={height}/>}
      {slot.stage>=1&&<button type="button" className="ls-slot-hit" style={{left:-48,top:-48}}
        aria-expanded={selected===slot.id} aria-label={slot.name+' · 政绩铭记'} onClick={e=>{e.stopPropagation();select(selected===slot.id?null:slot.id);}}>
        <span aria-hidden="true" className={slot.stage===1?'ls-dial':'ls-pin'}>{slot.stage===1?
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor"><ellipse cx="16" cy="19" rx="12" ry="7"/>
            <path d="M5 20l3-1m3 5 1-2m5 3v-2m6-1-2-2m5-2-3-1M10 20l8-14-1 13Z"/></svg>:'记'}</span>
      </button>}
      {slot.stage===1&&slot.etaDays>=0&&<small className="ls-eta" style={{left:0,top:19}}>据报尚需约 {slot.etaDays} 日</small>}
      {selected===slot.id&&slot.stage>=1&&<aside role="status" className="ls-bamboo" style={{[x>W*.55?'right':'left']:45,bottom:18}} onClick={e=>e.stopPropagation()}>
        {sliceFile(slot)&&<img alt="" src={sliceFile(slot)}/>}
        {slot.id==='ningyuan_tower'&&<img alt="台上炮位" src={art+'ningyuan/slices/hongyi_battery/Stage'+Math.min(3,slot.stage)+'.png'}/>}
        <strong>{slot.achievementTitle}</strong><p>{slot.achievementDesc}</p>
      </aside>}
    </div>;
  })}</>;
}

function Bookmarks({region,onSelect}:{region:RegionId;onSelect:(id:RegionId)=>void}){
  return <nav className="ls-tabs" aria-label="四城画卷">{regions.map(([id,label])=>
    <button type="button" key={id} aria-label={label+'画卷'} aria-current={id===region?'location':undefined} onClick={()=>onSelect(id)}>
      <span className="ls-wood"><i aria-hidden="true"/>{label}</span>
    </button>)}</nav>;
}

function ArchiveDate({entry,first}:{entry?:ArchiveSnapshotEntry;first?:boolean}){
  return <div className={'ls-date '+(first?'ls-first':'ls-last')}>
    <b>{first?'初录':'近录'}</b><span>{entry?.arrivedDateText || '尚无入档'}</span>
    {entry&&<small>{entry.closedDateText} 封报</small>}
  </div>;
}

function Chronicle({snapshot,phase,onClose}:{snapshot:CourtKnownSnapshot;phase:YananPlate;onClose:()=>void}){
  const root=useRef<HTMLElement>(null),close=useRef<HTMLButtonElement>(null);
  const [split,setSplit]=useState(50);
  const entries=snapshot.registeredSnapshots;
  const first=entries.reduce<ArchiveSnapshotEntry|undefined>((a,b)=>!a||b.seq<a.seq?b:a,undefined);
  const last=entries.reduce<ArchiveSnapshotEntry|undefined>((a,b)=>!a||b.seq>a.seq?b:a,undefined);
  const update=(clientX:number)=>{
    const bounds=root.current?.getBoundingClientRect();
    if(bounds?.width)setSplit(Math.max(3,Math.min(97,(clientX-bounds.left)/bounds.width*100)));
  };
  useEffect(()=>{
    const previous=document.activeElement;close.current?.focus({preventScroll:true});
    return ()=>{if(previous instanceof HTMLElement && previous.isConnected)previous.focus({preventScroll:true});};
  },[]);
  function impression(entry?:ArchiveSnapshotEntry){
    if(!entry)return <div className="ls-unfiled">待奏报入档</div>;
    const style=entry.stage===0?'grayscale(.62) saturate(.58) brightness(.86) contrast(.94)':entry.stage===1?'saturate(.78)':undefined;
    return <div className="ls-plane" style={{filter:style}}><CityScrollPlate region={snapshot.regionId} phase={entry===first?'dry':phase}/>
      {snapshot.regionId==='suzhou'&&<div className="ls-old-ink"/>}
      </div>;
  }
  return <section ref={root} className="ls-root ls-archive" role="dialog" aria-modal="true" aria-label={snapshot.cityTitle+'营造志'}
    onKeyDown={e=>{
      if(e.key==='Escape'){e.preventDefault();onClose();}
      if(e.key==='Tab'){
        const slider=root.current?.querySelector<HTMLElement>('[role=slider]');
        if(e.shiftKey && document.activeElement===close.current){e.preventDefault();slider?.focus();}
        if(!e.shiftKey && document.activeElement===slider){e.preventDefault();close.current?.focus();}
      }
    }}>
    {impression(last)}
    <div className="ls-archive-left" style={{clipPath:`inset(0 ${100-split}% 0 0)`}}>{impression(first)}</div>
    <header className="ls-title"><h2>{snapshot.cityTitle}</h2><p>营造志 · 今昔合勘</p></header>
    <ArchiveDate entry={first} first/><ArchiveDate entry={last}/>
    <button type="button" className="ls-close" onClick={onClose} ref={close}><span>× 收起营造志</span></button>
    <div className="ls-ruler-hit" role="slider" tabIndex={0} aria-label="今昔铜界尺" aria-valuemin={3} aria-valuemax={97}
      aria-valuenow={Math.round(split)} aria-valuetext={'初录占 '+Math.round(split)+'%'} style={{left:split+'%'}}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);update(e.clientX);}}
      onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))update(e.clientX);}}
      onKeyDown={e=>{
        const next=({ArrowLeft:split-2,ArrowRight:split+2,Home:3,End:97} as Record<string,number>)[e.key];
        if(next!==undefined){e.preventDefault();setSplit(Math.max(3,Math.min(97,next)));}
      }}><span className="ls-ruler"><i>‹ ◆ ›</i></span></div>
  </section>;
}

export function LivingScrollCanvas({snapshot,activeCourierProgress,chronicleMode,onCloseChronicle,onSelectRegion,folioCollapsed}:LivingScrollCanvasProps){
  const [picked,setPicked]=useState<string|null>(null);
  const region=snapshot.regionId;
  const phase=yananPlateFor(snapshot);
  useEffect(()=>{setPicked(null);},[region,chronicleMode]);
  return <><style>{scrollCss}</style>{chronicleMode?<Chronicle snapshot={snapshot} phase={phase} onClose={onCloseChronicle}/>:<section
    aria-label={snapshot.cityTitle+'活画卷'} className={'ls-root ls-live'+(folioCollapsed?' ls-wide':'')} onClick={()=>setPicked(null)}
    onKeyDown={e=>{if(e.key==='Escape')setPicked(null);}}>
    <div className="ls-plane" key={region}>
      <CityScrollPlate region={region} phase={phase}/>
      {region==='suzhou'&&<div className="ls-old-ink"/>}
      <Ambient region={region} relief={phase==='relief'} progress={activeCourierProgress}/>
      <Slots snapshot={snapshot} phase={phase} selected={picked} select={setPicked}/>
    </div>
    <header className="ls-title"><h2>{snapshot.cityTitle}</h2><p>{snapshot.citySubtitle}</p></header>
    <Bookmarks region={region} onSelect={onSelectRegion}/>
  </section>}</>;
}

const scrollCss = `
@font-face{font-family:ScrollSong;src:url('${resolveAsset("/assets/fonts/NotoSerifSC-VF.ttf")}') format('truetype');font-weight:200 900;font-display:swap}
.ls-root{position:absolute;overflow:hidden;isolation:isolate;container-type:size;font:400 24px/1.4 ScrollSong,"Songti SC",SimSun,serif;color:#25251f;background:#e9dfc9;font-variant-numeric:tabular-nums}
.ls-live{left:0;top:96px;bottom:0;width:1180px;transition:width .65s cubic-bezier(.22,.64,.3,1)}
.ls-live.ls-wide{width:100%}.ls-archive{inset:0;z-index:80}
.ls-live:not(.ls-wide)::after{content:"";position:absolute;z-index:5;pointer-events:none;top:0;right:0;bottom:0;width:92px;background:linear-gradient(90deg,transparent 0%,#e9dfc920 29%,#e9dfc978 70%,#e9dfc9de 100%);filter:blur(1.2px)}
.ls-plane{position:absolute;width:max(100cqw,172.515cqh);aspect-ratio:1180/684;left:50%;top:50%;transform:translate(-50%,-50%);isolation:isolate}
.ls-plane>img:not(.ls-slice),.ls-plane>canvas,.ls-old-ink{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;user-select:none}
.ls-wide .ls-plane{animation:ls-pan 28s ease-in-out infinite alternate}
@keyframes ls-pan{to{transform:translate(-50.28%,-50.12%) scale(1.014)}}
.ls-old-ink{background:radial-gradient(ellipse 370px 115px at 12% 0%,#ede4d1 0% 56%,#eee5d2f5 65%,transparent 100%);background-size:100% 100%}
.ls-title{position:absolute;z-index:6;left:0;top:0;padding:14px 90px 60px 44px;pointer-events:none;background:radial-gradient(ellipse at 31% 25%,#f1e9d8fa 0%,#f0e8d6e8 30%,#f0e8d694 49%,transparent 73%)}
.ls-title h2,.ls-title p{margin:0;mix-blend-mode:multiply}
.ls-title h2{font:600 56px/1.24 ScrollSong,SimSun,serif;letter-spacing:.09em}
.ls-title p{margin-top:2px;font-size:24px;color:#514d40;letter-spacing:.045em}
.ls-root button{font:inherit;color:inherit;border:0;background:transparent;padding:0;cursor:pointer;appearance:none;box-shadow:none}
.ls-root button:focus-visible,.ls-ruler-hit:focus-visible{outline:3px solid #cfaa67;outline-offset:-4px}
.ls-tabs{position:absolute;left:0;top:clamp(150px,26%,210px);width:96px;display:grid;grid-auto-rows:96px}
.ls-tabs button{position:relative;width:96px;height:96px;display:flex;align-items:center;justify-content:flex-start;text-align:center}
.ls-wood{position:relative;display:grid;place-content:center;width:36px;height:78px;opacity:.86;writing-mode:vertical-rl;letter-spacing:.14em;font-size:23px;color:#cbbba0;text-shadow:0 1px #211b16;border-radius:0 6px 14px 0;background:repeating-linear-gradient(87deg,transparent 0 4px,#d0ab6712 5px,transparent 6px 12px),repeating-radial-gradient(ellipse 16px 160px at 15% 145%,transparent 0 5px,#ad936312 6px,transparent 7px 11px),linear-gradient(96deg,#2d2822,transparent 51%,#2d2822 96%) #3f352b;box-shadow:inset -1px 0 #9a825680,inset 0 1px #b39a6b60,1px 2px 4px #241e232d;transition:width .2s}
.ls-tabs [aria-current] .ls-wood{width:58px;opacity:1;color:#f6e4ba;background-color:#804336;box-shadow:inset -2px 0 #c3a06a,inset 0 1px #c2a56e,inset 0 -2px #34291f,1px 3px 5px #241e2345}
.ls-tabs [aria-current] .ls-wood::after{content:"";position:absolute;bottom:7px;right:5px;width:8px;height:9px;border:1px solid #bc7056;border-radius:1px 2px 0 2px;background:linear-gradient(90deg,transparent 42%,#c68d66 45% 52%,transparent 56%),repeating-linear-gradient(12deg,#903e30 0 3px,#c18860 4px,#983e2e 5px)}
.ls-wood i{display:none}
.ls-tabs [aria-current] .ls-wood i{display:block;position:absolute;right:4px;top:-6px;width:7px;height:22px;background:repeating-linear-gradient(145deg,#e0c68d 0 2px,#916847 3px);border-radius:95% 0 85% 10%;transform:rotate(22deg);transform-origin:bottom}
.ls-anchor{position:absolute;width:0;height:0}.ls-trace{position:absolute;transform:translate(-50%,-50%);overflow:visible;pointer-events:none;filter:drop-shadow(0 0 2px #ad854650)}
.ls-motes{animation:ls-dust 4.8s ease-in-out infinite alternate}
@keyframes ls-dust{from{opacity:.22;transform:translateY(1px)}to{opacity:.85;transform:translateY(-3px)}}
.ls-slot-hit{position:absolute;width:96px;height:96px;display:grid;place-items:center}
.ls-pin{display:grid;place-content:center;width:30px;height:30px;border-radius:50%;font-size:18px;color:#f4dfb7;background:repeating-conic-gradient(from 15deg,#716243 0 2deg,transparent 3deg 30deg),radial-gradient(circle,#696745 54%,#ac925d 55%,#514e38 69%,#bc9a63 71%);box-shadow:0 1px 3px #27271c}
.ls-dial{width:29px;height:29px;color:#806236;filter:drop-shadow(0 1px 1px #fff1bf)}.ls-dial svg{width:100%;stroke-width:1.65}
.ls-eta{position:absolute;transform:translateX(-50%);font-size:17px;line-height:1.3;white-space:nowrap;color:#50412a;text-shadow:0 0 2px #fff2cf,0 1px 3px #fff1cb;pointer-events:none}
.ls-anchor:has(.ls-bamboo){z-index:2}.ls-bamboo{position:absolute;width:344px;padding:17px 24px;box-sizing:border-box;color:#332e21;background:radial-gradient(ellipse 10px 4px at 8% 80%,#815b3133,transparent),repeating-linear-gradient(1deg,transparent 0 3px,#8b69331a 4px,transparent 6px),linear-gradient(98deg,#b69961,#e1c995 9%,#eddbad 53%,#cbb17e);border-radius:11px 24px 15px 7px;box-shadow:0 4px 10px #312b2250}
.ls-bamboo img{float:right;width:84px;height:60px;object-fit:contain}.ls-bamboo strong{font-size:24px}.ls-bamboo p{font-size:21px;margin:6px 0 0}
.ls-archive-left{position:absolute;inset:0}.ls-unfiled{position:absolute;inset:0;display:grid;place-content:center;color:#71664e;background:radial-gradient(ellipse,#f1e8d4,#d9c9a7)}
.ls-date{position:absolute;z-index:3;bottom:28px;max-width:42%;padding:12px 26px;border-radius:3px 16px 9px 2px;box-shadow:0 2px 8px #302c272e;pointer-events:none}.ls-first{left:36px;color:#605c50;background:linear-gradient(100deg,#bcb3a0b8,#ded5c0a8);filter:saturate(.56) contrast(.9)}.ls-last{right:36px;color:#453a28;background:linear-gradient(100deg,#e7d6a9ed,#f1e2c3e6);box-shadow:0 2px 11px #80603a42}.ls-date b{color:#873f2f;margin-right:15px}.ls-date small{display:block;font-size:18px;color:#5a5548}
.ls-close{position:absolute;right:28px;top:0;height:96px;min-width:190px;z-index:7}.ls-close span{display:grid;place-items:center;min-height:72px;padding:10px 22px;border-radius:48% 52% 44% 55%;background:linear-gradient(135deg,#8b7651 0 6%,#dcc28c 10% 28%,#9a8156 52%,#c6aa75 76%,#69583f);box-shadow:0 3px 5px #302d22aa,inset 0 1px #f8e4b4,inset 0 -2px #655037;text-shadow:0 1px #f4ddb0}
.ls-ruler-hit{position:absolute;top:96px;bottom:0;width:96px;margin-left:-48px;cursor:ew-resize;touch-action:none;user-select:none}
.ls-ruler{pointer-events:none;position:absolute;top:-96px;bottom:0;left:calc(50% - 10px);width:20px;background:repeating-linear-gradient(0deg,transparent 0 7px,#59482e 7px 8px,transparent 8px 15px) left/7px 100% no-repeat,repeating-linear-gradient(0deg,transparent 0 31px,#4a3b28 31px 33px,transparent 33px 62px) right/11px 100% no-repeat,linear-gradient(102deg,#5a4b34 0 8%,#b5965e 19%,#f1d891 43%,#b08c50 58%,#e4c77e 76%,#594a35);box-shadow:3px 0 7px #342b2166,-2px 0 3px #fff0c266,inset 1px 0 #fff1bcaa,inset -1px 0 #58452e}.ls-ruler::before{content:"";position:absolute;inset:0;background:linear-gradient(125deg,transparent 0 42%,#fff7ca77 48%,transparent 54%);mix-blend-mode:screen}.ls-ruler i{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:64px;height:48px;border-radius:50%;font:20px/48px Georgia,serif;text-align:center;color:#514631;background:radial-gradient(ellipse at 34% 24%,#f0dba1,#b59a66 44%,#85724e 66%,#d8bd86 75%,#645539);box-shadow:2px 3px 6px #3f342d99,inset 0 1px #fff0b8}
@media(prefers-reduced-motion:reduce){.ls-live,.ls-wood{transition:none}.ls-wide .ls-plane,.ls-motes{animation:none}}
`;

export default LivingScrollCanvas;
