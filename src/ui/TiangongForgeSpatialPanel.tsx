import { resolveAsset } from '../resolveAsset';
import { useEffect, useState } from 'react';
import {
  assignProductionLine,
  createProductionState,
  productionMultiplier,
  type EquipmentType,
  type ProductionState,
} from '../engine/productionLines';
import {
  RESEARCH_NODES,
  RESEARCH_TRACK_TITLES,
  assignResearchSlot,
  canStartResearchNode,
  createInitialResearchState,
  type ImperialResearchState,
  type ResearchNodeId,
} from '../engine/imperialResearch';
import type { Arsenal, WorkshopGoods, WorkshopOrder } from '../engine/militaryTraining';
import type { TechTrack } from '../scenes/campaign/stormDirector';
import { ArsenalUnitSpriteIcon } from './ArsenalUnitSpriteIcon';
import './spatialPanels.css';
import './stage3Panels.css';

const TRACK_ORDER: TechTrack[] = ['agri', 'artillery', 'craft', 'navy'];
const STOCK_ITEMS: Array<[WorkshopGoods, string, string]> = [
  ['polearmsArmor', '刀枪绵甲', '消耗晋铁 · 整编长枪步营必备'],
  ['musketsPowder', '斑鸠鸟铳与火药', '消耗精铁硝磺 · 整编神机火铳营'],
  ['heavyCavalryHorses', '重甲战马', '边市茶马与太仆寺孳牧 · 整编关宁铁骑'],
  ['heavyCannonsCarts', '西洋红夷炮车', '消耗洋铜晋铁 · 攻城守关大杀器'],
];

export function TiangongForgeSpatialPanel({
  arsenal,
  queue,
  production = createProductionState(),
  onProductionChange = () => {},
  researchState = createInitialResearchState(),
  onResearchStateChange,
  worksWisdom = 95,
  mineralSupplyRatio = 1,
  onClose,
  onQueue,
  onResearch = () => {},
}: {
  arsenal: Arsenal;
  queue: WorkshopOrder[];
  production?: ProductionState;
  onProductionChange?: (next: ProductionState) => void;
  researchState?: ImperialResearchState;
  onResearchStateChange?: (next: ImperialResearchState, chosenTrack?: TechTrack) => void;
  worksWisdom?: number;
  mineralSupplyRatio?: number;
  onClose: () => void;
  onQueue: (id: WorkshopGoods) => void;
  onResearch?: (track: TechTrack) => void;
}) {
  const [tab, setTab] = useState<'study' | 'arsenal'>('study');
  const [selectedSlot, setSelectedSlot] = useState<1 | 2 | 3>(1);
  const [notice, setNotice] = useState('选择上方「钦天研发槽」，再点击下方科技树节点即可立项攻关。');

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const pickTech = (nodeId: ResearchNodeId) => {
    const def = RESEARCH_NODES[nodeId];
    const check = canStartResearchNode(researchState, nodeId);
    if (!check.ok) {
      setNotice(`无法立项：${check.reason}`);
      return;
    }
    const next = structuredClone(researchState);
    const ok = assignResearchSlot(next, selectedSlot, nodeId, worksWisdom);
    if (!ok) {
      setNotice('所选研发槽尚未解锁，请先选择第 1 或第 2 研发槽。');
      return;
    }
    if (onResearchStateChange) {
      onResearchStateChange(next, def.track);
    } else {
      onResearch(def.track);
    }
    const slotObj = next.slots.find(s => s.slotId === selectedSlot)!;
    setNotice(`已指派【第 ${selectedSlot} 槽 · ${slotObj.scholar}】攻关「${def.name}」，预计 ${slotObj.daysRemaining} 日告成！`);
  };

  return (
    <section
      className="spatial-panel"
      role="dialog"
      aria-modal="true"
      aria-label="钦天格物科研槽与四大武库产线"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
    >
      <div className="spatial-stage forge-stage" style={{ backgroundImage: `url('${resolveAsset('/assets/panel_war_forge_bright.jpg')}')` }}>
        <button type="button" className="spatial-close" onClick={onClose}>
          收卷退班 (ESC)
        </button>

        <div className="folio-tabs" role="tablist">
          <button type="button" className={tab === 'study' ? 'is-active' : ''} onClick={() => setTab('study')}>
            钦天科研槽 · 四系格物谱
          </button>
          <button type="button" className={tab === 'arsenal' ? 'is-active' : ''} onClick={() => setTab('arsenal')}>
            官局军工坊 · 武库产线
          </button>
        </div>

        <div className="forge-single-page">
          {tab === 'study' && (
            <section className="spatial-card forge-page">
              <div className="hoi-slots-strip">
                {researchState.slots.map(slot => {
                  const activeDef = slot.activeNodeId ? RESEARCH_NODES[slot.activeNodeId] : undefined;
                  const pct = activeDef && slot.totalDays > 0 ? Math.round(((slot.totalDays - slot.daysRemaining) / slot.totalDays) * 100) : 0;
                  return (
                    <button
                      type="button"
                      key={slot.slotId}
                      disabled={!slot.unlocked}
                      className={'hoi-slot-card ' + (selectedSlot === slot.slotId ? 'is-selected ' : '') + (!slot.unlocked ? 'is-locked' : '')}
                      onClick={() => setSelectedSlot(slot.slotId)}
                    >
                      <div className="hoi-slot-top">
                        <b>第 {slot.slotId} 研发槽 · {slot.scholar}</b>
                        <em>{slot.unlocked ? `提速 +${slot.speedBonusPct}%` : '待国策解锁'}</em>
                      </div>
                      <span>
                        {!slot.unlocked
                          ? slot.unlockHint
                          : activeDef
                            ? `正在攻关：${activeDef.name}（余 ${slot.daysRemaining} 日）`
                            : '空闲待命 · 点击下方科技树派发课题'}
                      </span>
                      {activeDef && <progress value={pct} max="100" />}
                    </button>
                  );
                })}
              </div>

              <div className="hoi-tech-branches">
                {TRACK_ORDER.map(track => {
                  const nodes = Object.values(RESEARCH_NODES)
                    .filter(n => n.track === track)
                    .sort((a, b) => a.tier - b.tier);
                  return (
                    <div className="hoi-tech-row" key={track}>
                      <div className="hoi-tech-label">
                        <b>{RESEARCH_TRACK_TITLES[track]}</b>
                      </div>
                      <div className="hoi-tech-chain">
                        {nodes.map((node, idx) => {
                          const done = researchState.completed.includes(node.id);
                          const activeSlot = researchState.slots.find(s => s.activeNodeId === node.id);
                          const check = canStartResearchNode(researchState, node.id);
                          return (
                            <div className="hoi-tech-step" key={node.id}>
                              {idx > 0 && <i className="hoi-chain-arrow">→</i>}
                              <button
                                type="button"
                                className={'hoi-tech-node ' + (done ? 'is-done ' : activeSlot ? 'is-active ' : check.ok ? 'is-ready ' : 'is-locked')}
                                disabled={done || !!activeSlot || !check.ok}
                                onClick={() => pickTech(node.id)}
                                title={node.effect}
                              >
                                <div className="hoi-tech-node-head">
                                  <small>{node.year}年</small>
                                  <em>{done ? '已列装' : activeSlot ? `槽${activeSlot.slotId}·${activeSlot.daysRemaining}日` : `${node.days}日`}</em>
                                </div>
                                <b>{node.name}</b>
                                <span>{node.effect}</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="war-notice">{notice}</p>
            </section>
          )}

          {tab === 'arsenal' && (
            <section className="spatial-card forge-page">
              <header className="forge-arsenal-head">
                <div>
                  <small>王恭厂与佛山官局 · 连续排产工匠熟练度最高 100%（换产回落至 30%）</small>
                  <b>全国军工锻造产线（已开 {production.lines.length} 坊）</b>
                </div>
                <span className={'mineral-supply-pill ' + (mineralSupplyRatio < 0.85 ? 'is-low' : '')}>
                  州府矿冶铁铜供给率：{Math.round(mineralSupplyRatio * 100)}%
                </span>
              </header>

              <div className="production-lines">
                {production.lines.map((line, index) => (
                  <label className="production-line" key={line.id}>
                    <div className="prod-line-top">
                      <b>第 {index + 1} 号官局匠作坊</b>
                      <em>熟练 {Math.round(line.efficiency * 100)}% · 产出 ×{(productionMultiplier(line) * mineralSupplyRatio).toFixed(2)}</em>
                    </div>
                    <select
                      value={line.equipment ?? ''}
                      onChange={event => {
                        const next = structuredClone(production);
                        assignProductionLine(next, line.id, event.target.value as EquipmentType);
                        onProductionChange(next);
                      }}
                    >
                      <option value="">—— 点击指派军械产线 ——</option>
                      {STOCK_ITEMS.map(([id, label]) => (
                        <option key={id} value={id}>
                          持续锻造：{label}
                        </option>
                      ))}
                    </select>
                    <progress value={Math.round(line.efficiency * 100)} max="100" />
                  </label>
                ))}
              </div>

              <div className="stock-grid">
                {STOCK_ITEMS.map(([id, label, desc]) => {
                  const order = queue.find(item => item.goods === id);
                  const assignedCount = production.lines.filter(l => l.equipment === id).length;
                  return (
                    <article className="stock-card-clean" key={id}>
                      <ArsenalUnitSpriteIcon kind={id} alt={label} />
                      <div className="stock-card-body">
                        <div className="stock-card-title">
                          <b>{label}</b>
                          <span>库存 {arsenal[id].toLocaleString()}</span>
                        </div>
                        <small>{order ? `加急督造中：尚余 ${order.daysRemaining} 日入库 (+1,200)` : `${desc} · 常驻产线 ${assignedCount} 坊`}</small>
                      </div>
                      <button type="button" className="stock-order-btn" disabled={!!order} onClick={() => onQueue(id)}>
                        {order ? `在造 ${order.daysRemaining}日` : '加拨急造一批'}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
