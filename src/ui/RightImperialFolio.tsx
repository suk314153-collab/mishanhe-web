import type { CourtKnownSnapshot, ImperialMacroSummary, PreviewOutcome } from '../core/types';
import memorialTexts from '../../public/data/memorial_texts.json';

export type SilverRatio = .25 | .5 | 1;

interface FolioProps {
  snapshot: CourtKnownSnapshot;
  macro: ImperialMacroSummary;
  selected: string | null;
  preview: PreviewOutcome | null;
  ratio: SilverRatio;
  sealed: boolean;
  open: boolean;
  comparing: boolean;
  onSelect: (id: string) => void;
  onRatio: (ratio: SilverRatio) => void;
  onSeal: () => void;
  onToggle: () => void;
  onCompare: () => void;
  onSources: () => void;
}

/** Traced from the approved R2 impression. Traditional reading order is 皇帝 / 行寶. */
const sealFace = 'M90,122 83,122 76,120 66,122 64,120 44,122 43,120 35,120 26,122 24,120 22,122 21,120 7,120 2,115 4,111 2,97 2,95 2,92 2,91 2,62 2,61 2,60 2,47 4,46 7,48 8,47 6,42 10,37 8,32 10,29 7,30 2,30 4,29 2,11 6,8 4,5 6,2 14,2 29,0 42,0 43,2 52,0 53,2 75,2 76,0 92,2 93,0 92,3 94,4 96,2 101,0 102,4 108,2 110,4 112,4 119,4 121,2 126,4 128,9 126,35 128,38 124,41 128,46 126,53 128,70 126,72 128,92 126,99 128,102 126,108 128,112 124,115 126,118 122,122 114,120ZM118,114 120,113 118,110 118,99 120,99 122,104 124,100 122,86 120,87 122,95 120,96 118,95 118,59 120,57 118,49 118,10 93,10 90,10 88,8 86,10 79,10 76,5 74,4 76,8 73,8 70,10 55,10 56,8 52,6 54,9 52,10 45,10 34,10 33,10 26,10 24,9 25,8 22,8 21,10 12,11 12,17 8,17 12,21 12,47 10,50 6,50 10,56 12,57 12,70 8,73 8,76 6,78 9,80 10,76 12,77 12,110 8,110 8,106 6,110 7,112 10,114 35,110 53,112 55,112 62,112 66,112 117,112 118,113 114,114ZM66,8 67,6 60,7ZM105,36 100,34 98,36 88,34 81,36 74,36 72,34 72,27 70,19 72,16 77,18 82,12 88,15 84,17 85,18 89,18 103,18 98,15 100,14 105,14 112,19 108,33ZM17,34 16,33 17,30 21,28 23,28 32,20 37,14 40,16 38,20 34,24ZM16,26 14,23 16,20 19,20 25,14 28,17 28,19 25,22ZM41,26 38,23 41,20 50,20 54,18 60,20 62,21 57,24 48,24 43,24ZM10,23 9,20 8,23ZM96,25 104,24 104,23 103,22 100,22 83,22 76,23 77,26ZM96,32 103,32 104,29 84,28 82,30 78,30 78,32ZM26,60 24,59 22,56 24,55 24,42 22,42 17,46 15,46 12,42 15,40 23,36 29,30 32,34 28,37 28,45 28,58ZM53,62 49,60 42,54 45,54 48,56 52,56 52,35 42,36 36,38 34,36 36,32 38,34 40,32 47,30 49,32 63,30 66,33 62,38 58,36 56,37 56,51 56,52 56,58ZM76,33 75,32 74,32 74,34ZM4,44 2,42 2,41 2,35 4,32 6,32 6,38 4,40 6,43ZM112,60 103,58 86,58 68,60 66,57 69,54 76,54 88,53 87,50 76,50 74,48 75,46 87,46 87,42 71,44 70,41 72,38 85,38 86,38 108,38 110,40 106,42 105,42 94,42 94,46 100,44 106,47 104,50 94,50 94,53 113,54 114,52 116,56ZM122,43 122,42 120,42 121,44ZM54,46 54,44 54,46ZM26,110 22,108 28,106 32,102 28,102 25,104 22,101 24,85 22,82 23,80 27,82 28,80 24,80 22,78 24,76 28,76 22,74 20,80 17,84 15,82 14,81 16,78 18,69 20,66 21,68 34,66 34,63 36,60 40,62 42,66 57,66 60,69 60,75 64,79 62,82 60,82 56,79 55,74 51,78 48,79 50,80 53,78 54,80 53,82 40,82 38,81 40,79 38,73 40,72 54,71 48,70 46,68 43,70 39,68 34,71 38,73 32,75 33,76 35,76 36,77 32,80 36,80 38,81 34,84 26,84 30,86 38,84 41,84 52,84 54,86 52,95 54,100 51,102 46,102 51,104 54,106 54,108 50,110 44,103 44,102 34,102 34,106ZM91,110 88,107 88,88 80,89 82,92 80,99 77,102 74,100 76,95 76,86 78,84 79,84 87,84 87,80 73,80 72,82 72,90 70,92 67,92 66,90 66,86 66,78 68,76 82,76 80,70 71,72 68,69 72,66 87,66 86,62 89,60 94,64 91,66 109,66 112,68 109,72 103,70 98,68 102,72 101,76 114,74 118,77 114,88 112,90 110,89 110,80 92,79 94,84 103,84 106,86 104,88 106,99 103,102 96,98 96,96 100,96 100,89 97,88 94,88 94,107ZM122,69 122,68 122,69ZM94,75 95,70 87,70 84,71 86,76ZM24,73 32,71 26,70 22,72ZM11,74 10,74 11,74ZM46,76 44,74 42,74 44,76ZM46,80 45,78 42,79 43,80ZM48,89 48,86 28,88 29,90ZM44,93 48,92 34,92 28,93ZM8,95 8,92 8,95ZM48,98 49,96 28,97 29,98ZM8,102 8,100 8,102ZM90,115 90,114 86,114 87,116ZM94,115 94,114 92,114 93,116ZM50,116 60,115 45,114 44,116ZM84,117 84,114 82,116ZM110,119 116,118 110,118 110,119Z';

export function MaterialDefs() {
  return <svg className="material-defs" aria-hidden="true"><defs>
    <filter id="paper-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".43 .77" numOctaves="3" stitchTiles="stitch" seed="12"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <filter id="seal-pores" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".46 .38" numOctaves="2" seed="19" result="grit"/>
      <feColorMatrix in="grit" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  11 0 0 0 -6.8" result="pores"/>
      <feComposite in="SourceGraphic" in2="pores" operator="out"/>
    </filter>
    {/* 落印：印泥孔隙 + 横向飞白（印面受力不匀处缺色）+ 纸纤维轻微吃墨位移 */}
    <filter id="seal-impression" x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".5 .4" numOctaves="2" seed="19" result="grit"/>
      <feColorMatrix in="grit" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  12 0 0 0 -7.6" result="pores"/>
      <feTurbulence type="fractalNoise" baseFrequency=".022 .62" numOctaves="2" seed="7" result="streak"/>
      <feColorMatrix in="streak" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  14 0 0 0 -9.1" result="dry"/>
      <feComposite in="SourceGraphic" in2="pores" operator="out" result="inked"/>
      <feComposite in="inked" in2="dry" operator="out" result="flying"/>
      <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="fibre"/>
      <feDisplacementMap in="flying" in2="fibre" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    {/* 预选虚印：印面未着泥，只见石面阴影的淡影，边缘略虚 */}
    <filter id="seal-ghost" x="-6%" y="-6%" width="112%" height="112%"><feGaussianBlur stdDeviation=".7"/></filter>
    <linearGradient id="aged-bronze" x2=".1" y2="1" gradientUnits="objectBoundingBox">
      <stop stopColor="#d7c08b"/><stop offset=".16" stopColor="#b79b62"/><stop offset=".48" stopColor="#8d7546"/><stop offset=".8" stopColor="#6b5935"/><stop offset="1" stopColor="#4a3e27"/>
    </linearGradient>
    <radialGradient id="bronze-patina" cx=".22" cy=".72" r=".5"><stop stopColor="#5f7560" stopOpacity=".42"/><stop offset="1" stopColor="#5f7560" stopOpacity="0"/></radialGradient>
    <linearGradient id="lacquer-handle" x2="0" y2="1"><stop stopColor="#3b271d"/><stop offset=".24" stopColor="#975c34"/><stop offset=".46" stopColor="#653523"/><stop offset="1" stopColor="#392820"/></linearGradient>
    <linearGradient id="brush-hair" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#5e1a10"/><stop offset=".2" stopColor="#8e2c1b"/><stop offset=".55" stopColor="#a84a2f"/><stop offset=".82" stopColor="#d2b48a"/><stop offset="1" stopColor="#efe0bf"/></linearGradient>
  </defs></svg>;
}

/** 镇纸：细长铜条，中有小钮；铸字微凸，下缘积暗包浆，左下一抹铜绿。 */
function Bronze({label, small=false}: {label: string; small?: boolean}) {
  const w = small ? 96 : 116;
  return <svg className={'bronze '+(small?'small-bronze':'')} viewBox={`0 0 ${w} 46`} aria-hidden="true">
    <ellipse cx={w/2} cy="42" rx={w/2-6} ry="3.2" fill="#2f241a" opacity=".22"/>
    <path d={`M${w/2-9} 9q9-8 18 0`} fill="#7d6840" stroke="#4d3f27" strokeWidth="1.2"/>
    <path d={`M9 10Q${w/2} 6 ${w-9} 10Q${w-3} 12 ${w-3} 22L${w-3} 30Q${w-4} 38 ${w-11} 38L11 39Q3 38 3 30L3 21Q4 11 9 10Z`} fill="url(#aged-bronze)" stroke="#4d3f27" strokeWidth="1.4"/>
    <path d={`M9 10Q${w/2} 6 ${w-9} 10Q${w-3} 12 ${w-3} 22L${w-3} 30Q${w-4} 38 ${w-11} 38L11 39Q3 38 3 30L3 21Q4 11 9 10Z`} fill="url(#bronze-patina)"/>
    <path d={`M10 12.5Q${w/2} 9 ${w-10} 12.5`} fill="none" stroke="#f4e2b1" strokeWidth="1.3" opacity=".7"/>
    <path d={`M6 32Q8 36 13 36L${w-12} 35.5`} fill="none" stroke="#2c2317" strokeWidth="1" opacity=".45"/>
    <text x={w/2} y="32" textAnchor="middle" fill="#f0dcaa" opacity=".55" transform="translate(0 .9)">{label}</text>
    <text x={w/2} y="32" textAnchor="middle" fill="#2b2116">{label}</text>
  </svg>;
}

/** 朱笔斜搁：笔头由锋尖浓朱渐至笔腹宿朱、根部本色白毫；竹管有节，漆箍压腰。 */
function VermilionBrush() {
  return <svg className="resting-brush" viewBox="0 0 260 60" aria-hidden="true">
    <ellipse cx="150" cy="45" rx="104" ry="3.4" fill="#3a2b1d" opacity=".16" transform="rotate(10 150 45)"/>
    <g transform="translate(8 9) rotate(10)">
      <path d="M0 0C10 -1.4 24 -6.4 40 -7.6Q60 -8.4 70 -5.6L70 5.6Q60 8.4 40 7.6C24 6.4 10 1.4 0 0Z" fill="url(#brush-hair)"/>
      <path d="M3 0C18 -2.6 34 -4.8 56 -4.2M6 .4C22 2.6 40 4.2 60 3.6M20 -.6 66 -.8" fill="none" stroke="#4d140b" strokeWidth=".7" opacity=".5"/>
      <path d="M0 0C6 -.5 11 -2 15 -3.4" fill="none" stroke="#c6604a" strokeWidth=".8" opacity=".55"/>
      <path d="M69 -7.4h12v14.8H69q-2.6-7.4 0-14.8Z" fill="#2e2a24"/><path d="M71.5 -7v14m7-14v14" stroke="#a89474" strokeWidth=".9"/>
      <path d="M81 -6.2Q150 -6.8 250 -5.2v10.4L81 6.2Z" fill="url(#lacquer-handle)"/>
      <path d="M86 -3.2l158 -1" stroke="#d6a57b" strokeWidth=".9" opacity=".55"/>
      <path d="M132 -6.4v12.8M196 -5.8v11.6" stroke="#2a1a12" strokeWidth="1.6" opacity=".55"/>
      <path d="M244 -5.4q7 5.4 0 10.8" fill="none" stroke="#2a1a12" strokeWidth="1.2"/>
    </g>
  </svg>;
}

function ImperialSeal({sealed}: {sealed:boolean}) {
  return <svg className={'imperial-seal '+(sealed?'struck':'unstruck')} viewBox="0 0 130 124" aria-hidden="true">
    {sealed
      ? <path d={sealFace} fillRule="evenodd" filter="url(#seal-impression)"/>
      : <g filter="url(#seal-ghost)">
          <path d="M6 5Q65 3 124 5L125 118Q65 121 5 119Z" fill="currentColor" opacity=".07"/>
          <path d={sealFace} fillRule="evenodd" opacity=".5"/>
        </g>}
  </svg>;
}

/** 阳文小朱印「溯源」：刀刻边栏，左上崩一角，印泥带孔隙。 */
function SourceSeal() {
  return <svg className="source-seal" viewBox="0 0 74 44" aria-hidden="true">
    <g filter="url(#seal-pores)" fill="currentColor">
      <path fillRule="evenodd" d="M5 3.4 69.6 2.6 71 41.2 3 41.8ZM8 6.4 7 38.6 67.8 38.2 66.8 5.8 14 6.2 11 9.2Z"/>
      <text x="37" y="31.5" textAnchor="middle" fontSize="23" fontWeight="700" letterSpacing="1">溯源</text>
    </g>
  </svg>;
}

/** 阴文小朱印「营造志」：与「溯源」阳文印对仗成一组藏书印；朱底留白字，边角略残。 */
function CompareSeal() {
  return <svg className="compare-seal" viewBox="0 0 74 44" aria-hidden="true">
    <g filter="url(#seal-pores)" fill="currentColor">
      <path d="M3.6 3 70.4 3.8 70.8 41 3 40.4Z"/>
    </g>
    <text x="37" y="29.5" textAnchor="middle" fontSize="19" fontWeight="700" letterSpacing="1" fill="#efe4cb">营造志</text>
  </svg>;
}

function BrushTick() {
  return <svg className="brush-tick" viewBox="0 0 45 48" aria-hidden="true">
    <defs><clipPath id="tick-nib"><path d="M2 32q4-10 8-8l5 10Q24 18 43 2 30 20 17 42l-6 3Q8 34 2 32Z"/></clipPath></defs>
    <path className="tick-stroke" clipPath="url(#tick-nib)" d="M1 25q7-2 12 15Q27 18 44 0" fill="none" stroke="currentColor" strokeWidth="16" pathLength="1"/>
  </svg>;
}

// 文案底本 memorial_texts.json 由多席共编，结构可能演进：只按可选字段读取，缺字段即回落到内核原文。
interface RegionCopy {
  tiehuang_line1?: string; tiehuang_line2?: string;
  proposals?: Record<string, { enacted_vermilion_note?: string }>;
}
const copyDoc = memorialTexts as unknown as { regions?: Record<string, RegionCopy> };
const regionCopy = (id: string): RegionCopy => copyDoc.regions?.[id] ?? {};

/** 首屏用贴黄摘由，完整奏报留在溯源。 */
function openingLines(s: CourtKnownSnapshot): [string, string] {
  if (s.discrepancyPendingVerify && s.discrepancyCase) {
    const { grossAppropriated, shortfallAmount } = s.discrepancyCase;
    return [
      `原拨${grossAppropriated.toLocaleString('zh-CN')}，除耗差${shortfallAmount.toLocaleString('zh-CN')}两待核`,
      '账册抵牾，请点「溯源」核对三证',
    ];
  }
  const opening = s.registeredSnapshots.length === 1 && s.registeredSnapshots[0]?.summary === s.memorialLine1;
  const copy = regionCopy(s.regionId);
  return opening && copy.tiehuang_line1 && copy.tiehuang_line2 ? [copy.tiehuang_line1, copy.tiehuang_line2] : [s.memorialLine1, s.memorialLine2];
}

export function RightImperialFolio(p: FolioProps) {
  const s=p.snapshot;
  const choices=s.proposals;
  // 主标四字大书，副题宿墨小字随行（「苏州河工 · 丝业与圩政」→ 苏州河工 / 丝业与圩政）
  const [mainTitle, subTitle] = s.folioTitle.split(/\s*·\s*/);
  return <>
    <section className={'imperial-folio '+(p.open?'':'rolled')} aria-label="御前奏折" inert={!p.open}>
      <div className="folio-sheet xuan"><svg className="paper-grain" aria-hidden="true"><rect width="100%" height="100%" filter="url(#paper-grain)"/></svg></div>
      <i className="fore-edge" aria-hidden="true"/>
      <div className="folio-writing">
        <div className="folio-brow"><p>{s.folioEyebrow}<span> · {s.lastArrivedDateText.replace(/^.*?年/,'')}入档</span></p>
          <button data-hotzone="fold" aria-label="合卷" onClick={p.onToggle}><Bronze label="合卷"/></button>
        </div>
        <h1>{mainTitle}{subTitle && <small>{subTitle}</small>}</h1>
        <p className="annual-context">岁入 <b>{p.macro.annualRevenueWan}</b> 万两　 辽饷 <b>{p.macro.liaoxiangAnnualWan}</b> 万两</p>
        <ul className="vital-lamps">{s.vitalLamps.slice(0,3).map(lamp=><li key={lamp.label} data-level={lamp.level} aria-label={lamp.label+' · '+lamp.value} title={lamp.label+' · '+lamp.value}><i aria-hidden="true"/><span>{lamp.value}</span></li>)}</ul>
        <div className="memorial-lines">{openingLines(s).map((line,i)=><p key={i} title={[s.memorialLine1,s.memorialLine2][i]}>{line}</p>)}</div>
        <div className="draft-heading"><h2>内阁票拟</h2>{choices.some(c=>c.scalable) && <div aria-label="拨银成数">
          {([[.25,'二五成'],[.5,'半数'],[1,'足额']] as const).map(([r,label])=><button data-hotzone={'ratio-'+r} key={r} disabled={p.sealed || !choices.some(c=>c.scalable && !c.lockedByActiveOrder)} aria-pressed={p.ratio===r} onClick={()=>p.onRatio(r)}><span>{label}</span></button>)}
        </div>}</div>
        <div className="proposal-lines">{choices.map((c,index)=>{
          const active=p.selected===c.policyId;
          const amount=active && p.preview && c.scalable ? p.preview.grossAmount : undefined;
          const title=amount===undefined ? c.title : c.title.replace(/\d+(?:\.\d+)?\s*万两/,(amount/10000).toFixed(1)+'万两');
          return <button key={c.policyId} data-hotzone={'proposal-'+c.policyId} className={'proposal proposal-'+index} disabled={c.lockedByActiveOrder} aria-pressed={active} title={c.lockedByActiveOrder?c.lockLabel:c.subtitle} onClick={()=>p.onSelect(c.policyId)}>
            <span className="proposal-text">{active && <BrushTick/>}{title}</span>
            {active && <span className={'endorsement'+(p.sealed?' is-sealed':'')}>{c.vermilionEndorsement}
              {p.sealed
                ? <small className="edict-note">{regionCopy(s.regionId).proposals?.[c.policyId]?.enacted_vermilion_note ?? '钦此 · 旨已发抄'}</small>
                : p.preview && <small title={p.preview.summaryLine}>{p.preview.summaryLine.split('，')[0]} · 太仓可拨 {p.preview.macroTaicangAfterWan.toFixed(1)} 万两</small>}
            </span>}
          </button>;
        })}</div>
        <button data-hotzone="sources" className="source-mark" aria-label="溯源" onClick={p.onSources}><SourceSeal/>{s.discrepancyPendingVerify&&<i aria-label="差额待核"/>}</button>
        <button data-hotzone="compare" className="compare-mark" aria-label="营造志" aria-pressed={p.comparing} onClick={p.onCompare}><CompareSeal/></button>
        <button data-hotzone="imperial-seal" className={'seal-control'+(p.sealed?' is-sealed':'')} disabled={p.sealed || !p.selected || choices.find(c=>c.policyId===p.selected)?.lockedByActiveOrder} onClick={p.onSeal}><ImperialSeal sealed={p.sealed}/><span>{p.sealed?'已用印颁行':'用印颁行'}</span></button>
      </div>
      <VermilionBrush/>
    </section>
    {!p.open && <button className="unroll" data-hotzone="unroll" onClick={p.onToggle}>展卷阅奏</button>}
  </>;
}
