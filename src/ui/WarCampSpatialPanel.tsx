import { resolveAsset } from "../resolveAsset";
import { useEffect, useMemo, useState } from 'react';
import type { StormDirector } from '../scenes/campaign/stormDirector';
import type { Arsenal, MilitaryUnit } from '../engine/militaryTraining';
import './spatialPanels.css';
import './stage3Panels.css';

type WarTab = 'draft' | 'drill' | 'reinforce';
const tabs: Array<[WarTab, string]> = [['draft', '调丁核饷'], ['drill', '京边实练'], ['reinforce', '残营补额']];
const campNames: Record<string, string> = { shuntian: '京师三大营', ningyuan: '宁远前锋营', xian: '西安秦军营', dengzhou: '登州水师营', suzhou: '苏州驻营', yanan: '延安驻营', tianjin: '天津驻营', shanhai: '山海关驻营' };
const campaignCell: Record<string, string> = { shuntian: 'jingshi' };

export function WarCampSpatialPanel({ training, arsenal, reinforcementCityId, director, onClose, onForge, onReinforce, onDraft = () => {}, onDrill = () => {} }: { training: Record<string, MilitaryUnit>; arsenal: Arsenal; reinforcementCityId?: string; director: StormDirector; onClose: () => void; onForge: () => void; onReinforce: (id: string) => void; onDispatch?: (id: string) => void; onDraft?: (size: number) => void; onDrill?: (id: string) => void }) {
  const [tab, setTab] = useState<WarTab>('draft');
  const [notice, setNotice] = useState('候补新丁由兵部统一点验，军令既出不可重复拨发。');
  const camps = useMemo(() => ['shuntian', 'ningyuan', 'xian', 'dengzhou'].map(id => [id, training[id]] as const).filter(([, unit]) => !!unit), [training]);
  const targets = useMemo(() => { const requested = reinforcementCityId && training[reinforcementCityId] ? [reinforcementCityId] : []; const priority = ['ningyuan', 'suzhou', 'yanan', 'dengzhou']; return [...requested, ...priority.filter(id => id in training && !requested.includes(id))].slice(0, 4); }, [reinforcementCityId, training]);
  useEffect(() => { const key = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [onClose]);
  const order = (id: string) => { const unit = training[id]; if (!unit) return; const result = director.reinforceGarrison(campaignCell[id] ?? id, unit.troops, unit.training); if (result.ok) { setNotice(`军令 ${result.army.id} 已发：扣候补新丁 500、太仓银 ${result.costWan.toFixed(1)} 万两、京师粮仓 ${result.foodCost} 万石，尚余 ${result.days} 日。`); onReinforce(id); } else setNotice(result.error === 'EN_ROUTE' ? '该城补兵已在途，军令未重复开列。' : result.error === 'NO_RECRUITS' ? '兵部候补新丁不足 500。' : result.error === 'NO_GRAIN' ? '京师粮仓不足 2 万石，暂缓补额。' : '太仓银不足 0.5 万两，暂缓补额。'); };
  return <section className="spatial-panel" role="dialog" aria-modal="true" aria-label="兵部尚书总校场"><div className="spatial-stage war-stage" style={{ backgroundImage: `url('${resolveAsset("/assets/panel_war_forge_bright.jpg")}')` }}>
    <button className="spatial-close" onClick={onClose}>收卷退班</button>
    <div className="folio-tabs" role="tablist">{tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>{label}</button>)}</div>
    <div className="war-single-page">
      {tab === 'draft' && <section className="spatial-card war-page"><header><small>兵部黄册 · 调丁核饷</small><b>候补新丁与军饷点验</b></header><p>候补新丁：{(director.world.reinforcementPool ?? 0).toLocaleString()} 人　安家银：每千人 1 万两</p><div className="levy-row">{[3000, 5000, 10000].map(size => <button key={size} type="button" disabled={director.fiscal.taicangSilver < size / 1000} onClick={() => { const result = director.recruitReinforcements(size); if (result.ok) { onDraft(size); setNotice(`已实发安家银 ${result.costWan.toFixed(1)} 万两，候补新丁 +${result.recruits.toLocaleString()}。`); } else setNotice('太仓银不足，无法核发本次安家银。'); }}>{size.toLocaleString()} 抽丁<br /><small>安家银 {size / 1000} 万两</small></button>)}</div><p className="war-notice">{notice}</p></section>}
      {tab === 'drill' && <section className="spatial-card war-page"><header><small>京边实练 · 四大基地</small><b>操练与军械状态</b></header><div className="base-grid">{camps.map(([id, unit]) => <article key={id}><b>{campNames[id]}</b><span>驻军 {unit.troops.toLocaleString()} · 操练 {unit.training.toFixed(1)}</span><progress value={unit.training} max="100" /><button type="button" onClick={() => onDrill(id)}>校阅营伍</button></article>)}</div><p>鸟铳火药 {arsenal.musketsPowder.toLocaleString()}　<button type="button" onClick={onForge}>转工部造械</button></p></section>}
      {tab === 'reinforce' && <section className="spatial-card war-page"><header><small>前线残营 · 一城一令</small><b>兵部拨丁补额</b></header><p className="war-notice">{notice}</p><div className="reinforce-grid">{targets.map(id => { const unit = training[id], cell = campaignCell[id] ?? id; const state = director.reinforcementStatus(cell); const shownTroops = state.garrison; const shownTraining = state.training ?? unit.training; const disabled = !!state.army || (director.world.reinforcementPool ?? 0) < 500 || director.fiscal.taicangSilver < .5 || (director.economy.city('shuntian')?.foodStore ?? 0) < 2; return <article key={id}><b>{campNames[id] ?? '前线驻营'}</b><span>现额 {shownTroops.toLocaleString()} 人 · 操练 {shownTraining.toFixed(1)}</span><button type="button" disabled={disabled} onClick={() => order(id)}>{state.army ? `补兵在途 · 剩 ${state.remainingDays} 日` : '兵部拨丁补额 · 500 人 / 0.5 万两 / 粮 2 万石'}</button></article>; })}</div></section>}
    </div>
  </div></section>;
}
