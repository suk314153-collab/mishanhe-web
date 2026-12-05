import { MING_FOCUSES, startNationalFocus, type FocusTreeState, type MingFocusId } from '../engine/nationalFocusTree';
import './nationalFocus.css';

const branches: Array<{ title: string; ids: MingFocusId[] }> = [
  { title: '中枢政体 · 二线互斥', ids: ['focus_imperial_will','focus_strict_kaocheng','focus_grand_council','focus_scholar_cabinet','focus_trade_notes','focus_dual_treasury'] },
  { title: '工战法门 · 三选一', ids: ['focus_taiyuan_furnace','focus_foshan_wanggong','focus_doctrine_firepower','focus_doctrine_cavalry','focus_doctrine_navy'] },
  { title: '天朝疆略 · 自由经略', ids: ['focus_liaoxi_plan','focus_reclaim_liaoyang','focus_nurgan_restored','focus_ordos_tuntian','focus_pacify_mongols','focus_pacify_minhai','focus_tributary_order'] },
];
const reason: Record<string,string> = { FOCUS_ACTIVE:'已有国策在推进', ALREADY_COMPLETED:'已颁行', PREREQUISITE_MISSING:'前置未成', MUTUALLY_EXCLUSIVE:'与既定国策相斥' };

export function NationalFocusModal({ state, onChange, onClose }: { state: FocusTreeState; onChange: (next: FocusTreeState) => void; onClose: () => void }) {
  const start = (id: MingFocusId) => { const next = structuredClone(state); const result = startNationalFocus(next, id); if (result.ok) onChange(next); };
  return <section className="focus-modal" role="dialog" aria-modal="true" aria-label="帝国国策树" onPointerDown={e=>e.stopPropagation()}>
    <div className="focus-paper"><button className="focus-close" onClick={onClose}>收卷</button><header><small>内阁票拟 · 六十日成一国策</small><h2>帝国国策树</h2><p>后金、蒙古暗中各循 65 日国策：{state.laterJin.daysRemaining} / {state.mongols.daysRemaining} 日</p></header>
    <div className="focus-branches">{branches.map(branch => <section key={branch.title}><h3>{branch.title}</h3><div className="focus-nodes">{branch.ids.map(id => { const item=MING_FOCUSES[id], activeFocus=state.active?.id===id?state.active:undefined, done=state.completed.includes(id); const locked = !done && !activeFocus && (!!state.active || !item.prerequisites.every(x=>state.completed.includes(x)) || !!item.mutuallyExclusive?.some(x=>state.completed.includes(x))); const lockedReason = state.active ? 'FOCUS_ACTIVE' : !item.prerequisites.every(x=>state.completed.includes(x)) ? 'PREREQUISITE_MISSING' : item.mutuallyExclusive?.some(x=>state.completed.includes(x)) ? 'MUTUALLY_EXCLUSIVE' : ''; return <button key={id} className={'focus-node '+(done?'is-done ':activeFocus?'is-active ':locked?'is-locked ':'')} disabled={done||locked} onClick={()=>start(id)} title={lockedReason?reason[lockedReason]:undefined}><b>{item.name}</b><small>{done?'已颁行':activeFocus?`推进 ${60-activeFocus.daysRemaining}/60 日`:`前置：${item.prerequisites.length?item.prerequisites.map(x=>MING_FOCUSES[x].name).join('、'):'无'}${item.mutuallyExclusive?.length?' · 互斥':''}`}</small>{activeFocus&&<progress value={60-activeFocus.daysRemaining} max="60"/>}</button>; })}</div></section>)}</div>
    </div></section>;
}
