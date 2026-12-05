import { resolveAsset } from "../resolveAsset";
import { useEffect, useState } from 'react';
import { assignProductionLine, createProductionState, productionMultiplier, type EquipmentType, type ProductionState } from '../engine/productionLines';
import type { Arsenal, WorkshopOrder, WorkshopGoods } from '../engine/militaryTraining';
import type { TechTrack } from '../scenes/campaign/stormDirector';
import { ArsenalUnitSpriteIcon } from './ArsenalUnitSpriteIcon';
import './spatialPanels.css';
import './stage3Panels.css';

const tracks: Array<[TechTrack, string]> = [['agri', '水利农政'], ['craft', '百工冶铸'], ['navy', '远洋福船'], ['artillery', '西洋火器']];
const stock: [WorkshopGoods, string][] = [['polearmsArmor', '刀枪铠甲'], ['musketsPowder', '鸟铳火药'], ['heavyCavalryHorses', '重甲战马'], ['heavyCannonsCarts', '红夷炮车']];

export function TiangongForgeSpatialPanel({ arsenal, queue, production = createProductionState(), onProductionChange = () => {}, onClose, onQueue, onResearch = () => {} }: { arsenal: Arsenal; queue: WorkshopOrder[]; production?: ProductionState; onProductionChange?: (next: ProductionState) => void; onClose: () => void; onQueue: (id: WorkshopGoods) => void; onResearch?: (track: TechTrack) => void }) {
  const [tab, setTab] = useState<'study' | 'arsenal'>('study');
  useEffect(() => { const key = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [onClose]);
  return <section className="spatial-panel" role="dialog" aria-modal="true" aria-label="工部尚书天工两院"><div className="spatial-stage forge-stage" style={{ backgroundImage: `url('${resolveAsset("/assets/panel_war_forge_bright.jpg")}')` }}><button className="spatial-close" onClick={onClose}>收卷退班</button>
    <div className="folio-tabs" role="tablist"><button className={tab === 'study' ? 'is-active' : ''} onClick={() => setTab('study')}>钦天格物</button><button className={tab === 'arsenal' ? 'is-active' : ''} onClick={() => setTab('arsenal')}>四大武库</button></div>
    <div className="forge-single-page">
      {tab === 'study' && <section className="spatial-card forge-page"><header><small>工部尚书 · 实学督造</small><b>钦天格物四条研发轨</b><em>尚书加成：试制与营造工期 -30%</em></header><div className="track-grid">{tracks.map(([id, track], index) => <article className="tech-scroll" key={id}><b>{track}</b><p>译书立局　→　样机试制　→　量产列装</p><progress value={(index + 1) * 24} max="100" /><button type="button" onClick={() => onResearch(id)}>呈验试作</button></article>)}</div></section>}
      {tab === 'arsenal' && <section className="spatial-card forge-page"><header><small>右院 · 炉火与验收</small><b>四大武库与锻造线</b></header><div className="production-lines">{production.lines.map((line, index) => <label className="production-line" key={line.id}><b>军工锻造线 {index + 1}</b><select value={line.equipment ?? ''} onChange={event => { const next = structuredClone(production); assignProductionLine(next, line.id, event.target.value as EquipmentType); onProductionChange(next); }}><option value="">待派匠作</option>{stock.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select><span>熟练 {Math.round(line.efficiency * 100)}% · 日产 ×{productionMultiplier(line).toFixed(2)}</span></label>)}</div><div className="stock-grid">{stock.map(([id, label]) => { const order = queue.find(item => item.goods === id); return <article className="stock-card" key={id}><ArsenalUnitSpriteIcon kind={id} alt={label} /><b>{label}</b><p>可用库存 {arsenal[id].toLocaleString()}</p><small>{order ? `尚余 ${order.daysRemaining} 日，待产线熟成` : '缺料警示：无'}</small><button type="button" disabled={!!order} onClick={() => onQueue(id)}>{order ? '在造中' : '开炉排产'}</button></article>; })}</div></section>}
    </div>
  </div></section>;
}
