import type { ImperialMacroSummary, SpeedMode } from '../core/types';

export type DrawerName = 'treasury' | 'court' | 'alerts' | 'craft' | 'sources';

interface BeamProps {
  macro: ImperialMacroSummary;
  date: string;
  speed: SpeedMode;
  onSpeed: (speed: SpeedMode) => void;
  onAdvance: () => void;
  onMap: () => void;
  onReturn: () => void;
  onOpen: (drawer: DrawerName) => void;
}

function SilkBookmark() {
  return <svg className="silk" viewBox="0 0 66 156" aria-hidden="true">
    <defs>
      <linearGradient id="silk-fold"><stop stopColor="#63291e"/><stop offset=".18" stopColor="#b05439"/><stop offset=".32" stopColor="#8e3123"/><stop offset=".78" stopColor="#aa4632"/><stop offset="1" stopColor="#63291e"/></linearGradient>
      <pattern id="silk-weft" width="5" height="6" patternUnits="userSpaceOnUse"><path d="M0 2l2 2 3-3" fill="none" stroke="#edd298" strokeWidth=".6" opacity=".42"/></pattern>
    </defs>
    <path id="silk-shape" d="M9 -4 Q28 2 51 -3 Q54 28 50 71 Q50 88 35 98 L30 105 Q27 96 14 92 Q9 91 10 73Z" fill="url(#silk-fold)" stroke="#723523"/>
    <use href="#silk-shape" fill="url(#silk-weft)" style={{fill:'url(#silk-weft)'}}/>
    <path d="M13 1 Q17 45 14 85 Q25 89 30 96 M47 2 Q50 49 46 76 Q44 85 36 89" fill="none" stroke="#cfaa73" strokeWidth="1.2"/>
    <text x="31" y="38" textAnchor="middle" fill="#f2dfaf">急<tspan x="31" dy="33">报</tspan></text>
    <g className="tassel" fill="none" stroke="#873825" strokeLinecap="round">
      <path d="M30 98q9 3 4 10q-5 6 2 10" strokeWidth="3"/>
      {[0,1,2,3,4,5,6].map(i => <path key={i} d={`M${34+i/2} 117 Q${27+i} 131 ${38+i*1.5} ${145+i%3*3}`} strokeWidth={i%2 ? 1.4 : .8}/>)}
      <path d="M32 109l6 1m-6 3 7 1" stroke="#c29e5d" strokeWidth="2"/>
    </g>
  </svg>;
}

/**
 * 乌木顶梁：一条水平基线贯通全梁。`onReturn` 仍留在 BeamProps 中以免改动 App，
 * 但「←原案」已从梁上撤去（左缘四城与舆图已足够回转），故此处不解构。
 */
export function TopEbonyBeam({macro,date,speed,onSpeed,onAdvance,onMap,onOpen}: BeamProps) {
  // 三层明度：主数（太仓/内帑/纪日）最亮，器名次之，功能签（舆图·时轴·催驿·政务）最暗——灰度下层级仍成立。
  return <header className="ebony-beam">
    <strong className="game-name">觅山河</strong>
    <button className="beam-tool" data-hotzone="map" onClick={onMap}><span>舆图</span></button>
    <button className="beam-amount" data-hotzone="treasury" onClick={()=>onOpen('treasury')}>
      <span className="beam-label">太仓可拨</span><b>{macro.taicangLiquidWan.toFixed(1)}</b><small>万两</small>
      {macro.treasuryWarning && <em className="treasury-alarm">{macro.treasuryWarning}</em>}
    </button>
    <button className="beam-amount" data-hotzone="neitang" onClick={()=>onOpen('treasury')}>
      <span className="beam-label">内帑</span><b>{macro.neitangLiquidWan.toFixed(1)}</b><small>万两</small>
    </button>
    <div className="beam-clock" role="group" aria-label="时轴">
      {([['paused','暂停'],['normal','常速'],['fast','疾行']] as const).map(([mode,label]) =>
        <button key={mode} className="beam-tool speed-mark" data-hotzone={'speed-'+mode} aria-pressed={speed===mode} onClick={()=>onSpeed(mode)}><span>{label}</span></button>)}
      <button className="beam-tool advance-mark" data-hotzone="advance" aria-label="催驿五日" onClick={onAdvance}><span>催驿<small aria-hidden="true">+5</small></span></button>
    </div>
    <time className="beam-date">{date}</time>
    <button className="beam-tool" data-hotzone="court" onClick={()=>onOpen('court')}><span>朝堂政务</span></button>
    <button className="beam-tool" data-hotzone="craft" onClick={()=>onOpen('craft')}><span>天工格物</span></button>
    <button className="bookmark" data-hotzone="alerts" aria-label="急报" onClick={()=>onOpen('alerts')}><SilkBookmark/></button>
  </header>;
}
