import { resolveAsset } from "../resolveAsset";
import { useEffect, useId, useRef } from 'react';
import type { RegionId } from '../core/types';

export interface KunyuWorldMapModalProps { open:boolean; currentRegion:RegionId; onSelectRegion:(id:RegionId)=>void; onClose:()=>void; }
const west=-39, S=1734/360, X=-west*S, Y=359;
type Geo=readonly[number,number];
type Post={id:RegionId|'court';name:string;anchor:Geo;box:readonly[number,number]};
const at=([lon,lat]:Geo)=>[X+(lon<west?lon+360:lon)*S,Y-lat*S] as const;
const xy=(p:Geo)=>at(p).join(',');
const ports={moon:[117.8,24.4],hirado:[129.55,33.37],nagasaki:[129.87,32.75],manila:[120.98,14.6],palembang:[104.76,-2.99],malacca:[102.25,2.2],acapulco:[-99.88,16.85],callao:[-77.15,-12.06],arica:[-70.32,-18.48],potosi:[-65.75,-19.58]} as const satisfies Record<string,Geo>;
const posts:Post[]=[
  {id:'yanan',name:'延安府',anchor:[109.5,36.6],box:[469,140]},
  {id:'court',name:'京师御前',anchor:[116.4,39.9],box:[602,30]},
  {id:'ningyuan',name:'宁远卫',anchor:[120.35,40.6],box:[765,28]},
  {id:'suzhou',name:'苏州府',anchor:[120.6,31.3],box:[885,135]},
  {id:'yuegang',name:'海澄月港',anchor:ports.moon,box:[519,244]},
];
const southeast:Geo[]=[ports.moon,[118.2,21.3],[116.3,17.3],[111,10],[108.4,5],[106.9,.5]];
const permitted:Geo[][]=[
  [ports.moon,[118.6,22],[120.1,20.7],[120.2,17.1],[119.8,15],ports.manila],
  [...southeast,[106,-1.9],ports.palembang],
  [...southeast,[104.7,1.7],[104.5,1.1],[103.6,1.16],ports.malacca],
];
const clandestine:Geo[][]=[
  [ports.moon,[120.5,25],[123,27.2],[126.4,29.7],ports.hirado],
  [[119.6,21.4],[123.8,24],[126.7,27.5],[128.9,30.7],ports.nagasaki],
];
const silverPassage:Geo[]=[ports.potosi,ports.arica,[-72.4,-17.2],[-76,-15.5],ports.callao,[-82.4,-6],[-83.8,.8],[-87.6,6.6],[-96.2,13.2],ports.acapulco,[-109,13],[-126,10.6],[-148,12],[-169,13.2],[171,12.4],[153,13],[136,14.8],[126.5,14.2],[124.4,12.8],[122,12.4],[120.7,13.5],ports.manila,[119,15.5],[118.4,18.3],[117.7,21.2],ports.moon];
const routePath=(points:Geo[])=>'M'+points.map(xy).join(' L');
const ming:Geo[]=[[98,24],[99,27],[101.5,28.1],[103.7,31.5],[104.5,32.4],[104.9,34.7],[101.7,36.5],[99,38.5],[97.3,39.8],[98.4,40],[103,38.9],[106.5,39.1],[107,37.7],[111,39.1],[113,40.7],[116,40.6],[118.5,40.2],[120,40.9],[121.3,41.1],[121.5,40.1],[120.7,39.6],[118.9,39.1],[117.7,38.7],[118.5,37.9],[120.8,37.9],[122.8,37.5],[122.6,36.8],[120.4,35.8],[119.6,34.6],[122.4,31.6],[122.4,28.5],[120.4,26.1],[119.3,24.7],[117.1,23],[113.7,21.7],[110.7,20],[109,20],[109.3,21.2],[108,21.6],[106.6,22.3],[105,23],[103,22.5],[101.7,22.4],[100.6,21.5],[99.4,22.2]];
const gold='#d8ba82',privateInk='#b8523b',silver='#9bc8bf';

function Compass(){return <g className="ky-compass" transform="translate(57 45)" aria-hidden="true"><circle r="28"/><circle r="22"/><path d="M0-25 6 0 0 25-6 0Z"/><path d="M-25 0 0 6 25 0 0-6Z"/></g>;}
function PortLabel({p,dx,dy,children}:{p:Geo;dx:number;dy:number;children:string}){const [x,y]=at(p);return <g className="ky-port"><circle cx={x} cy={y} r="3.2"/><path d={`M${x} ${y}l${dx*.66} ${dy*.66}`}/><text x={x+dx} y={y+dy} textAnchor={dx<0?'end':'start'}>{children}</text></g>;}
function Silver({p}:{p:Geo}){const [x,y]=at(p);return <g className="ky-silver" transform={`translate(${x} ${y})`} aria-hidden="true"><path d="m-8-2 5 1 3-2 4 2 5-1-3 5q-6 4-12 0Z"/></g>;}

function Atlas({currentRegion,onSelectRegion,onClose}:Omit<KunyuWorldMapModalProps,'open'>){
  const uid=useId().replace(/[^\w-]/g,''),id=(s:string)=>`${uid}-${s}`;
  const dialog=useRef<HTMLDivElement>(null);
  useEffect(()=>{const previous=document.activeElement;dialog.current?.querySelector<HTMLElement>('[data-dismiss]')?.focus({preventScroll:true});return()=>{if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});};},[]);
  const choose=(region:RegionId|'court')=>{if(region!=='court')onSelectRegion(region);onClose();};
  const leader=(from:Geo,to:readonly[number,number])=>{const [x,y]=at(from);return `M${x} ${y}L${to[0]+75} ${to[1]+48}`;};
  return <div className="ky-atlas" role="dialog" aria-modal="true" aria-label="崇祯元年全球坤舆总图" ref={dialog} onKeyDown={e=>{
    if(e.key==='Escape'){e.preventDefault();onClose();}
    if(e.key==='Tab'){const b=dialog.current?.querySelectorAll<HTMLButtonElement>('button');if(!b?.length)return;const first=b[0],last=b[b.length-1];if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}}
  }}>
    <style>{mapCss}</style><img className="ky-relief" draggable={false} alt="" src={resolveAsset("/assets/art/world/kunyu_1628_rectified_1734x780.png")}/>
    <svg className="ky-sheet" viewBox="0 0 1734 780" aria-label="大明四城、东西洋船引与番银东流航路"><defs>
      <linearGradient id={id('shade')} x2="0" y2="1"><stop stopColor="#193435" stopOpacity=".16"/><stop offset=".72" stopColor="#152b2e" stopOpacity=".09"/><stop offset="1" stopColor="#142b2d" stopOpacity=".75"/></linearGradient>
      <radialGradient id={id('title')}><stop offset=".36" stopColor="#1b3335" stopOpacity=".9"/><stop offset="1" stopColor="#1b3335" stopOpacity="0"/></radialGradient>
      <filter id={id('blur')} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
      <rect width="1734" height="780" fill={`url(#${id('shade')})`}/>
      <g className="ky-graticule">{Array.from({length:12},(_,i)=><path key={i} d={`M${at([i*30-30,0])[0]} 0v644`}/>)}{[-45,-15,0,15,45,75].map(lat=><path key={lat} d={`M0 ${Y-lat*S}h1734`}/>)}</g>
      <g stroke="#C89B54" strokeLinejoin="round">
        <path d={routePath(ming)+'Z'} fill="none" strokeWidth="6" opacity=".32" filter={`url(#${id('blur')})`}/>
        <path d={routePath(ming)+'Z'} fill="#eac582" fillOpacity=".22" strokeWidth="2"/>
        <ellipse cx={at([109.7,19.1])[0]} cy={at([109.7,19.1])[1]} rx="6" ry="4.5" fill="#eac582" fillOpacity=".22" strokeWidth="2"/>
      </g>
      <g className="ky-routes">
        {permitted.map((r,i)=><path key={i} className="official" d={routePath(r)}/>)}
        {clandestine.map((r,i)=><path key={i} className="private" d={routePath(r)}/>)}
        <path className="silver" d={routePath(silverPassage)}/>
        <path className="ky-flow" pathLength="100" stroke="#e6efd6" strokeDasharray="1.1 98.9" d={routePath(silverPassage)}/>
      </g>
      <Silver p={[-130,10.9]}/><Silver p={[161,12.7]}/><Silver p={[-84.2,1.5]}/><g className="ky-ocean"><text x="1090" y="470">大东洋</text><text x="469" y="477">小西洋</text></g><text className="ky-ming" x="675" y="219">大 明</text>
      <g className="ky-leaders">{posts.map(p=><g key={p.id}><path d={leader(p.anchor,p.box)}/><circle cx={at(p.anchor)[0]} cy={at(p.anchor)[1]} r="4"/></g>)}</g>
      <PortLabel p={ports.hirado} dx={18} dy={-20}>平户</PortLabel><PortLabel p={ports.nagasaki} dx={40} dy={14}>长崎</PortLabel><PortLabel p={ports.manila} dx={26} dy={27}>马尼拉</PortLabel><PortLabel p={ports.palembang} dx={-23} dy={26}>旧港</PortLabel><PortLabel p={ports.malacca} dx={-28} dy={-14}>满剌加</PortLabel><PortLabel p={ports.acapulco} dx={22} dy={-19}>阿卡普尔科</PortLabel><PortLabel p={ports.callao} dx={-20} dy={-14}>卡亚俄</PortLabel><PortLabel p={ports.arica} dx={-18} dy={23}>阿里卡</PortLabel><PortLabel p={ports.potosi} dx={23} dy={11}>波托西银山</PortLabel>
      <text className="ky-note" x="934" y="241">赴日禁给官引 · 私枭暗渡</text><text className="ky-lane" x="1070" y="325">番银东流</text><ellipse cx="119" cy="42" rx="294" ry="137" fill={`url(#${id('title')})`}/><g className="ky-heading"><text x="55" y="76">坤舆总图</text><text x="58" y="111">崇祯元年　戊辰 · 一六二八</text></g>
      <g className="ky-case" transform="translate(38 662)"><path d="M18 1h1600q12 0 16 12v62q0 14-17 14H17Q1 89 1 74V18Q1 2 18 1Z"/><Compass/><text className="ky-case-title" x="126" y="55">月港船引 · 岁额百十引</text><text className="ky-case-copy" x="442" y="55">《东西洋考》　官引通两洋 · 赴日禁给官引</text>{[[gold,'','官引正路'],[privateInk,'9 5 2 5','违禁私贩'],[silver,'5 6','番银东流']].map(([color,dash,label],i)=><g key={label} transform={`translate(${1030+i*205} 53)`}><path d="M0 0h45" stroke={color} strokeWidth="3" strokeDasharray={dash}/><text x="57" y="7">{label}</text></g>)}</g>
    </svg>
    {posts.map(({id:region,name,box:[left,top]})=><button type="button" key={region} className="ky-post" style={{left,top}} aria-current={region===currentRegion?'location':undefined} aria-label={region==='court'?'返回京师御前':'前往'+name} onClick={()=>choose(region)}><span><i>◆</i>{name}</span></button>)}<button type="button" data-dismiss className="ky-dismiss" onClick={onClose}><span>×　收图</span></button>
  </div>;
}
export function KunyuWorldMapModal(props:KunyuWorldMapModalProps){return props.open?<Atlas {...props}/>:null;}
const mapCss=`
@font-face{font-family:KunyuSong;src:url('${resolveAsset("/assets/fonts/NotoSerifSC-VF.ttf")}') format('truetype');font-weight:200 900;font-display:swap}
.ky-atlas{position:absolute;inset:0;z-index:120;isolation:isolate;overflow:hidden;background:#162A2E;color:#eadfc4;font:400 24px/1.3 KunyuSong,SimSun,serif}
.ky-relief,.ky-sheet{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;user-select:none}
.ky-sheet text{font-family:inherit}
.ky-graticule{fill:none;stroke:#d0c99f;stroke-width:.7;stroke-dasharray:2 10;opacity:.2}
.ky-routes path{fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:2.4}
.official{stroke:${gold}}
.private{stroke:${privateInk};stroke-dasharray:9 5 2 5}
.silver{stroke:${silver};stroke-dasharray:5 6}
.ky-flow{stroke-width:3}
.ky-silver{fill:${silver};stroke:#18363a;stroke-width:1}
.ky-ocean{fill:#c5d6c8;opacity:.42;font-size:27px;letter-spacing:15px}
.ky-ming{fill:#f1cd82;opacity:.78;font-size:24px;letter-spacing:7px}
.ky-port{fill:#eee5cf;stroke:#c8b582;stroke-width:1}
.ky-port text{stroke:#1a3538;stroke-width:4;paint-order:stroke fill;font-size:18px}
.ky-note,.ky-lane{paint-order:stroke fill;stroke:#183438;stroke-width:5}
.ky-note{fill:#d48b73;font-size:18px}
.ky-lane{fill:${silver};font-size:20px;letter-spacing:5px}
.ky-heading{fill:#f0e3c4;font-size:49px;letter-spacing:7px;font-weight:600}
.ky-heading text+text{fill:#c6b58b;font-size:19px;font-weight:400;letter-spacing:2px}
.ky-leaders path{fill:none;stroke:#d8ba82;stroke-width:1.3}
.ky-leaders circle{fill:#9e503b;stroke:#f0cf8a;stroke-width:1.3}
.ky-case>path{fill:#203a38;stroke:#9f9064;stroke-width:1.3}
.ky-case-title{fill:#e7d6a9;font-size:25px;letter-spacing:2px}
.ky-case-copy{fill:#d7d1bb;font-size:22px}
.ky-case>g>text{fill:#ddd7c2;font-size:18px}
.ky-compass{fill:none;stroke:#c9b275;stroke-width:1.2}
.ky-compass path:first-of-type{fill:#cfb979}
.ky-atlas button{position:absolute;display:grid;place-content:center;width:150px;height:96px;border:0;padding:0;background:transparent;color:inherit;font:inherit;cursor:pointer}
.ky-post span{display:flex;align-items:center;gap:7px;white-space:nowrap;padding:7px 12px 8px;color:#f1deb7;font-size:23px;letter-spacing:1px;background:linear-gradient(110deg,#192a29,#4b5142 52%,#1e3130);clip-path:polygon(5% 12%,94% 0,100% 83%,9% 100%,0 38%);box-shadow:inset 0 1px #bda771,inset 0 -1px #80704b,2px 3px 7px #07171999}
.ky-post i{color:#b85f43;font:12px Georgia}
.ky-post[aria-current] span{background:linear-gradient(110deg,#49352d,#6e4937 52%,#3c3029);box-shadow:inset 0 1px #d0ae70,inset 0 -1px #8f7048}
.ky-dismiss{left:1540px;top:20px;width:146px!important;height:96px!important}
.ky-dismiss span{white-space:nowrap;padding:9px 11px;color:#e8d5a7;font-size:24px;letter-spacing:2px;background:linear-gradient(112deg,#211f1b,#383024 52%,#211f1b);border:1px solid #baa06b;clip-path:polygon(8% 0,100% 9%,92% 100%,0 89%);box-shadow:inset 0 1px #dec98d80,inset 0 -1px #17130f,2px 3px 7px #06191a99}
.ky-atlas button:focus-visible{outline:2px solid #e0c27f;outline-offset:-5px}
@media (prefers-reduced-motion:no-preference){.ky-flow{animation:ky-flow 14s linear infinite}
.ky-silver{animation:ky-glint 3.5s ease-in-out infinite}}
@keyframes ky-flow{stroke-dashoffset:-100}
@keyframes ky-glint{0%,100%{opacity:.45}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.ky-flow,.ky-silver{animation:none}}`;
export default KunyuWorldMapModal;
