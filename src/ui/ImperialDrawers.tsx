import { resolveAsset } from "../resolveAsset";
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ActiveEdictOrder, CourtKnownSnapshot, DrumAlertEvent, ImperialMacroSummary, RegionId, VaultRow } from '../core/types';
import type { DrawerName } from './TopEbonyBeam';
import memorialTexts from '../../public/data/memorial_texts.json';
import catalog from '../../public/data/regional_catalog.json';

interface DrawerProps {
  section: DrawerName;
  snapshot: CourtKnownSnapshot;
  macro: ImperialMacroSummary;
  vaults: VaultRow[];
  orders: ActiveEdictOrder[];
  alerts: DrumAlertEvent[];
  day: number;
  corruptBranch: boolean;
  craftStep: number;
  onClose: () => void;
  onTransfer: () => void;
  onRecall: (id: string) => void;
  onBranch: (corrupt: boolean) => void;
  onCraftStep: () => void;
  onVerify: () => void;
  onRecover: () => void;
  onVisit: (region: RegionId) => void;
}

const number = new Intl.NumberFormat('zh-CN');
const chapter = {treasury:'三库一粮',court:'朝堂政务',alerts:'堂鼓急报',craft:'天工格物',sources:'溯源考据'};
const fallbackProcesses = ['取得书样','勘水择地','拨料试作','回验推广'];
const fallbackInstructions = ['录取水法图样，交匠师辨识机轴。','察河岸高下，择浅湾安设水筒。','备木料，按图试作旋筒提水。','验出水多寡，录其法以授邻圩。','四步已成，水法试作入档。'];
const numerals = ['壹','贰','叁','肆','伍','陆','柒','捌','玖','拾'];

interface CraftPlate { file: string; genre: string; name: string; note: string; source: string; missing?: boolean }
interface CopyPlate { index?: number; title?: string; classic_source?: string; asset?: string; caption?: string; qa_status?: string }
interface CopyStep { title?: string; instruction?: string }
const craftDoc = (memorialTexts as unknown as { craft_compendium_ten?: {
  plates?: CopyPlate[]; featured_experiment?: { steps?: CopyStep[]; completed_note?: string; source_citation?: string; summary_maxim?: string };
} }).craft_compendium_ten;
/**
 * 晚明考工十谱。参校书目限 1636 年以前已行世之书（不引《天工开物》1637、《农政全书》1639）。
 * 第壹谱为链板「翻车」（龙骨水车），与首屏《泰西水法》龙尾螺旋车是两种器，切勿混称。
 */
const fallbackPlates: CraftPlate[] = [
  { file:'plate_01_nongsang_shuili', genre:'农桑水利', name:'翻车（龙骨水车）',
    note:'二人踏轴，木链刮板循槽而上，挈河水入圩田。江南低田多赖此器。此为链板翻车，与泰西龙尾螺旋车非一物。', source:'王祯《农书》 · 农器图谱' },
  { file:'plate_02_gucang_jizhu', genre:'谷仓积贮', name:'预备仓廒',
    note:'架木离地，板壁透风，防潮防鼠。丰年籴入，荒岁平粜，地方备荒之本。', source:'林希元《荒政丛言》' },
  { file:'plate_03_taoye_zhuzhao', genre:'陶冶铸造', name:'冶炉与木扇鼓风',
    note:'砖砌高炉，木扇推拉鼓风，铁汁出炉入范。火候全凭匠目观焰色。', source:'王祯《农书》 · 水排图' },
  { file:'plate_04_bingxie_yingzao', genre:'兵械营造', name:'红夷炮与炮车',
    note:'巨铳安于双轮车架，前列土篓为障，城头居高发弹。辽左守城，倚之为重器。', source:'茅元仪《武备志》（1621） · 火器图说' },
  { file:'plate_05_zhouji_haiyun', genre:'舟楫海运', name:'福船',
    note:'尖底高艏，三桅布帆，吃水深而耐风涛。海澄商舶贩东西洋，多用此式。', source:'张燮《东西洋考》（1617）' },
  { file:'plate_06_zhiran_jizhu', genre:'织染机杼', name:'提花织机',
    note:'花本悬于楼上，挽花工依本提综，织工投梭打纬。苏杭缎匹、上用袍料皆出此机。', source:'王圻《三才图会》 · 器用（1609）' },
  { file:'plate_07_muzuo_yinggou', genre:'木作营构', name:'梁架与绳墨',
    note:'立柱架梁，悬垂取正，曲尺校方。营造先定规矩，尺寸差一分，梁架歪一寸。', source:'午荣《鲁班经》（万历刊本）' },
  { file:'plate_08_yanjing_kuangye', genre:'盐井矿冶', name:'卓筒井天车',
    note:'竹木搭天车，转轮汲卤，竹筒深入井底。川中井盐由此而出，煎卤成盐。', source:'苏轼《东坡志林》 · 卓筒井条' },
  { file:'plate_09_duliang_yingsuan', genre:'度量营算', name:'算盘与戥秤',
    note:'珠算定数，戥秤权银。户部钱粮出入、州县解银收兑，皆凭此二器核对分毫。', source:'程大位《算法统宗》（1592）' },
  { file:'plate_10_yiyao_jisheng', genre:'医药济生', name:'煎药灶与惠民药局',
    note:'砖灶列罐煎药，大釜熬汤。疫岁惠民药局按方施药，以济贫病。', source:'李时珍《本草纲目》（1593）' },
];

/** 十谱以文案底本为准（题、图说、参校），缺项回落本地底稿；qa_status 为 needs_redraw* 的图版不上册，只录其说。 */
const plates: CraftPlate[] = fallbackPlates.map((base, i) => {
  const c = craftDoc?.plates?.find(pl => pl.index === i + 1);
  if (!c) return base;
  const [genre, name] = (c.title ?? '').split(/\s*·\s*/);
  const file = c.asset?.match(/(plate_[\w]+)\.png$/)?.[1] ?? base.file;
  return { file, genre: genre || base.genre, name: name || base.name, note: c.caption ?? base.note,
    source: c.classic_source ?? base.source, missing: base.missing || /^needs_redraw/.test(c.qa_status ?? '') };
});
const docSteps = craftDoc?.featured_experiment?.steps;
const processes = docSteps?.length === 4 && docSteps.every(s => s.title) ? docSteps.map(s => s.title!) : fallbackProcesses;
const instructions = docSteps?.length === 4 && docSteps.every(s => s.instruction)
  ? [...docSteps.map(s => s.instruction!), craftDoc?.featured_experiment?.completed_note ?? fallbackInstructions[4]] : fallbackInstructions;
const screwSource = craftDoc?.featured_experiment?.source_citation ?? '熊三拔、徐光启《泰西水法》 · 万历四十年（1612）';
const screwMaxim = craftDoc?.featured_experiment?.summary_maxim ?? '旋轴引水，循筒而升，出于高渠。';

function Page({title,children}: {title:string;children:ReactNode}) {
  return <section className="book-leaf"><h2>{title}</h2>{children}</section>;
}

const reportUrgency = { info: 0, warn: 1, crit: 2 };

export function orderReportsForReading(reports: readonly DrumAlertEvent[]): DrumAlertEvent[] {
  return [...reports].reverse().sort((a,b)=>
    b.day-a.day || reportUrgency[b.severity]-reportUrgency[a.severity]
      || Number(b.title==='回奏入档')-Number(a.title==='回奏入档'));
}

export function ImperialDrawers(p: DrawerProps) {
  const dialog=useRef<HTMLElement>(null);
  const closing=useRef(false);
  const [historyPage,setHistoryPage]=useState(0);
  const [indexOpen,setIndexOpen]=useState(false);
  const [plate,setPlate]=useState(0);
  useEffect(()=>{
    const previous=document.activeElement;
    dialog.current?.querySelector<HTMLButtonElement>('.close-book')?.focus({preventScroll:true});
    return ()=>{if(previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true});};
  },[]);
  // 翻到十谱 / 翻回水车时，焦点随书页落到对页同一位置的签条上，不丢在已卸载的按钮里。
  const pageTurned=useRef(false);
  useEffect(()=>{
    if(!pageTurned.current){pageTurned.current=true;return;}
    dialog.current?.querySelector<HTMLButtonElement>('[data-hotzone="craft-index"]')?.focus({preventScroll:true});
  },[indexOpen]);
  const s=p.snapshot, m=p.macro;
  const entries = [...p.orders].reverse();
  const dispatch = entries[Math.min(historyPage,entries.length-1)];
  const reports = orderReportsForReading(p.alerts);
  const report = reports[Math.min(historyPage,reports.length-1)];
  const sameDay = report ? reports.filter(entry=>entry.day===report.day) : [];
  const otherRegions = [...new Set(sameDay.filter(entry=>entry.regionId!==report?.regionId).map(entry=>catalog.regions[entry.regionId].short_title))];
  function paging(count:number) {
    if(count<2) return null;
    return <div className="book-paging"><button data-hotzone="prev-entry" disabled={historyPage===0} onClick={()=>setHistoryPage(n=>n-1)}>前条</button><span>{Math.min(historyPage+1,count)} / {count}</span><button data-hotzone="next-entry" disabled={historyPage>=count-1} onClick={()=>setHistoryPage(n=>n+1)}>后条</button></div>;
  }
  function closeBook(keyboard:boolean) {
    if(closing.current)return;
    const book=dialog.current?.querySelector('.bound-book');
    if(keyboard || !book || matchMedia('(prefers-reduced-motion: reduce)').matches){p.onClose();return;}
    closing.current=true;
    const turn=book.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(16px)'}],
      {duration:150,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
    turn.onfinish=p.onClose;
  }
  return <section className="book-screen" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="chapter-title" onKeyDown={e=>{
    if(e.key==='Escape'){e.stopPropagation();closeBook(true);}
    if(e.key!=='Tab')return;
    const buttons=Array.from(dialog.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    if(e.shiftKey && document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1)?.focus();}
    if(!e.shiftKey && document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0]?.focus();}
  }}>
    <article className="bound-book xuan">
      <svg className="paper-grain" aria-hidden="true"><rect width="100%" height="100%" filter="url(#paper-grain)"/></svg>
      <svg className="binding-thread" viewBox="0 0 34 710" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 64h23v580H2M2 238h23M2 468h23" stroke="#89775d" strokeWidth="2" fill="none"/>
        {[64,238,468,644].map(y=><g key={y}><circle cx="25" cy={y} r="3" fill="#75644c"/><path d={`M0 ${y+2}Q15 ${y+3} 25 ${y}`} stroke="#c3b598" strokeWidth="2.5" fill="none"/></g>)}
      </svg>
      <header className="book-header"><h1 id="chapter-title">{chapter[p.section]}</h1><button data-hotzone="close-book" className="close-book" onClick={e=>closeBook(e.detail===0)}><span>合卷归案</span></button></header>
      <div className="facing-pages">
        {p.section==='treasury'&&<>
          <Page title="崇祯元年 · 钱粮总数">
            <p className="treasury-major">太仓可拨　<b>{m.taicangLiquidWan.toFixed(1)}</b> 万两 <em>{m.treasuryWarning}</em></p>
            <p className="treasury-major">内帑　　　<b>{m.neitangLiquidWan.toFixed(1)}</b> 万两</p>
            <p>岁入 {m.annualRevenueWan} 万两　辽饷 {m.liaoxiangAnnualWan} 万两</p>
            <p>京通仓粮　{m.jingtongGrainWanShi} 万石</p>
            <button className="ink-action" data-hotzone="release-neitang" onClick={p.onTransfer}>发内帑济边 · 六千两</button>
            <p className="marginalia">外臣推诿 · 第 {m.neitangShirkingLevel} 级<br/>{m.neitangWarningText}</p>
            <p className="fine-print">总览为游戏标定，太仓和内帑按可拨银折算。</p>
          </Page>
          <Page title="九库守恒总账"><table className="ledger"><caption>银数以两计</caption><thead><tr><th>库名</th><th>实存</th><th>预留</th><th>可拨</th></tr></thead>
            <tbody>{p.vaults.map(v=><tr key={v.id}><th>{v.title}</th>{[v.actual,v.reserved,v.available].map((n,i)=><td key={i}>{number.format(n)}</td>)}</tr>)}</tbody>
          </table></Page>
        </>}
        {p.section==='court'&&<>
          <Page title="圣旨三时轴"><p className="marginalia">传旨赴任 → 银粮交割 → 回奏入档</p>{dispatch?<>
            <h3>{dispatch.regionTitle}</h3><p>{dispatch.policyTitle}</p><p>{dispatch.phaseLabel} · 拟拨 {number.format(dispatch.grossAmount)} 两</p>
            <p className="marginalia">第 {dispatch.issuedDay} 日颁旨{dispatch.etaNextPhaseDay>p.day && ` · 下程约余 ${dispatch.etaNextPhaseDay-p.day} 日`}</p>
            {dispatch.canRecall&&<button className="ink-action" data-hotzone="recall" onClick={()=>p.onRecall(dispatch.orderId)}>发金牌追令撤回</button>}{paging(entries.length)}
          </>:<p>尚无在途圣旨。</p>}</Page>
          <Page title="延安赈济分支"><p className="marginalia">两案各自纪日、记账。换案后可随时调回。</p>
            <div className="branch-marks">{[false,true].map(corrupt=><button data-hotzone={corrupt?'branch-short':'branch-normal'} key={String(corrupt)} aria-pressed={p.corruptBranch===corrupt} onClick={()=>p.onBranch(corrupt)}>{corrupt?'贪墨 6,000 两':'正常赈济'}</button>)}</div>
            <button className="ink-action" data-hotzone="visit-yanan" onClick={()=>p.onVisit('yanan')}>调阅延安题本</button>
            <h3>急报匣</h3><p>{reports[0]?.title??'驿路平静，暂无急报。'}</p>
          </Page>
        </>}
        {p.section==='alerts'&&<>
          <Page title="急报匣">{report?<><p className="marginalia">{report.dateText}{sameDay.length>1 && ' · 同日第 '+(sameDay.indexOf(report)+1)+' / '+sameDay.length+' 封'}</p><h3>{report.title}</h3><p>{report.detail}</p>{paging(reports.length)}</>:<p>暂无堂鼓急报。</p>}</Page>
          <Page title="涉事题本">{report?<>
            <p className="marginalia">{catalog.regions[report.regionId].short_title}</p>
            <button data-hotzone="visit-report" className="ink-action" onClick={()=>p.onVisit(report.regionId)}>调阅本府奏折</button>
            {otherRegions.length>0 && <p className="marginalia">同日另有 {otherRegions.join('、')}</p>}
          </>:<p>新抵京的急报将在此存档。</p>}</Page>
        </>}
        {p.section==='craft'&&!indexOpen&&<>
          <section className="book-leaf craft-feature">
            <h2>龙尾螺旋水车</h2>
            <p className="marginalia">{screwSource}</p>
            <figure className="plate-figure featured-plate">
              <img src={resolveAsset("/assets/art/compendium/plate_00_taixishuifa_longwei.png")} alt="泰西水法 · 龙尾螺旋水车剖视图" width={558} height={464} draggable={false}/>
            </figure>
            <p className="screw-maxim">{screwMaxim}</p>
            <button className="ink-action" data-hotzone="craft-index" aria-pressed={false} onClick={()=>setIndexOpen(true)}>阅考工十谱 · 参校书目</button>
          </section>
          <section className="book-leaf craft-trial"><h2>水法试作</h2>
            <p className="marginalia" aria-live="polite">{p.craftStep>=processes.length ? instructions[processes.length] : `今当第${numerals[p.craftStep]}步 · ${processes[p.craftStep]}`}</p>
            <ol className="craft-steps">{processes.map((step,i)=>{
              const done=i<p.craftStep;
              return <li key={step}><button data-hotzone={'craft-step-'+(i+1)} className={done?'is-done':i===p.craftStep?'is-current':''} disabled={i!==p.craftStep} onClick={p.onCraftStep}>
                <span className="step-numeral">{numerals[i]}</span>
                <span className="step-body">
                  <span className="step-title">{step}{done && <em className="kaocheng-stamp">已考成</em>}</span>
                  <span className="step-note">{docSteps?.[i]?.instruction ?? fallbackInstructions[i]}</span>
                </span>
              </button></li>;
            })}</ol>
          </section>
        </>}
        {p.section==='craft'&&indexOpen&&(()=>{
          const cur=plates[plate];
          return <>
            <section className="book-leaf plate-leaf">
              <h2>第{numerals[plate]}谱 · {cur.genre}</h2>
              <figure className="plate-figure" key={plate}>
                {cur.missing
                  ? <div className="plate-missing" role="img" aria-label={cur.name+'图版待补刻'}><span>图版待补刻</span><small>此谱暂录其说</small></div>
                  : <img src={resolveAsset(`/assets/art/compendium/${cur.file}.png`)} alt={cur.genre+' · '+cur.name+' 刻本版画'} width={558} height={464} draggable={false}/>}
              </figure>
            </section>
            <section className="book-leaf plate-notes">
              <h2>{cur.name}</h2>
              <p className="plate-note">{cur.note}</p>
              <p className="marginalia">参校 · {cur.source}</p>
              <nav className="plate-index" aria-label="考工十谱目录" onKeyDown={e=>{
                const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
                if(!step)return;
                e.preventDefault();
                const next=(plate+step+plates.length)%plates.length;
                setPlate(next);
                e.currentTarget.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
              }}>
                {plates.map((pl,i)=><button key={pl.file} data-hotzone={'plate-'+(i+1)} aria-pressed={plate===i} aria-label={`第${numerals[i]}谱 ${pl.genre}`} onClick={()=>setPlate(i)}>
                  <span><small>{numerals[i]}</small>{pl.genre.slice(0,2)}</span>
                </button>)}
              </nav>
              <button className="ink-action plate-back" data-hotzone="craft-index" aria-pressed={true} onClick={()=>setIndexOpen(false)}>回看泰西水法 · 龙尾车</button>
            </section>
          </>;
        })()}
        {p.section==='sources'&&<>
          <Page title={s.cityTitle+' · 史源'}><p>{s.memorialLine1}{s.memorialLine2}</p>{s.traceSources.map((t,i)=><div className="source-entry" key={i}><h3>{t.source}</h3><p>{t.tag} · {t.note}</p></div>)}</Page>
          <Page title="三方奏对">{s.discrepancyPendingVerify||s.verifiedGuilt?<><h3>{s.verifiedGuilt?'三证已合 · 查实短少':'差额待核'}</h3>
            {s.discrepancyCase&&<><p>拨出 {number.format(s.discrepancyCase.grossAppropriated)} 两，报收 {number.format(s.discrepancyCase.reportedReceived)} 两。</p>
              <dl className="evidence">{[['抚臣',s.discrepancyCase.governorReport],['言官',s.discrepancyCase.censorMemorial],['关津',s.discrepancyCase.transitLedger]].map(([name,note])=><div key={name}><dt>{name}</dt><dd>{note}</dd></div>)}</dl></>}
            {s.verifiedGuilt?<button data-hotzone="recover" className="ink-action" onClick={p.onRecover}>按律拿问 · 追赃缴回</button>:<button data-hotzone="verify" className="ink-action" onClick={p.onVerify}>核对抚臣、言官、关津三证</button>}
          </>:<p>本案无待核差额。</p>}</Page>
        </>}
      </div>
    </article>
  </section>;
}
