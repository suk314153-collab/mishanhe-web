import { resolveAsset } from "../resolveAsset";
import { useEffect, useMemo, useState } from 'react';
import { getCityPlanByName } from '../engine/cityPlanAdapter';
import './spatialPanels.css';

type CityStats = { morale: number; grainDays: number; defense: number; registeredPop?: number; garrisonTroops?: number; scouted?: boolean };
type LegacyAction = { label: string; execute: () => { ok: boolean; error?: string } };
type Room = 'water' | 'market' | 'defense';

/** City scene shell: three mutually exclusive local bureaus. Military recruitment remains at the War Ministry. */
export function CityInspectionModal({ title, src, stats, actions, onClose }: { title: string; src: string; stats: CityStats; actions: Partial<Record<Room, LegacyAction[]>>; onClose: () => void; onOpenWar?: () => void }) {
  const [openPlaque, setOpenPlaque] = useState<string>();
  const [feedback, setFeedback] = useState('');
  const plan = useMemo(() => getCityPlanByName(title), [title]);
  const plaques = plan?.plaques ?? [
    { id: 'water', title: '地方政务', subtitle: '地方民生与道路勘办', actions: ['核验地方实情', '递送巡察文书'] },
    { id: 'market', title: '市井钱粮', subtitle: '户口、仓储与市贸', actions: ['核对仓储账目', '催办商税回报'] },
    { id: 'defense', title: '城防驿道', subtitle: '城垣、驿站与防务', actions: ['查验城防器械', '督催驿道公文'] },
  ];
  const plaque = plaques.find(item => item.id === openPlaque);
  const foreign = plan?.faction !== 'ming';
  // The city plan is the visual source of truth. Morale affects the briefing, never the
  // regional painting: every one of the 53 city interiors keeps its bright base scene.
  const background = plan ? resolveAsset(plan.sceneImage) : src;
  useEffect(() => { const key = (event: KeyboardEvent) => { if (event.key !== 'Escape') return; if (openPlaque) setOpenPlaque(undefined); else onClose(); }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, [openPlaque, onClose]);
  const act = (label: string) => {
    const legacy = Object.values(actions).flat().find(item => item?.label === label);
    const result = legacy?.execute();
    setFeedback(result && !result.ok ? '此项尚未具备执行条件，请待朝廷复核。' : `已发出「${label}」：文书在途，地方官署待次日回报。`);
  };
  const statusLine = foreign
    ? (stats.scouted && (stats.garrisonTroops ?? 0) > 0 ? `侦知敌军 ${(stats.garrisonTroops ?? 0).toLocaleString()} 人` : '敌情待侦缉')
    : `驻军 ${(stats.garrisonTroops ?? 0).toLocaleString()} 人 · 粮况 ${stats.grainDays} 日`;
  return <section className="city-inspection" role="dialog" aria-modal="true" aria-label={title + (foreign ? '边情' : '视事')}>
    <div className="city-inspection-stage" style={{ backgroundImage: `url('${background}')` }}>
      <header className="city-register"><strong>{title}</strong><span>{plan?.histRole ?? '地方军民情势待核'}</span><i>{statusLine}</i><button type="button" className="city-back" onClick={onClose}>返回山河舆图 (ESC)</button></header>
      {!plaque && <div className="city-gate" aria-label="地域政务分类">{plaques.map(item => <button type="button" key={item.id} className="city-portal" onClick={() => { setFeedback(''); setOpenPlaque(item.id); }}><b>{item.title}</b><small>{item.subtitle}</small></button>)}</div>}
      {plaque && <section className="city-subscene" aria-label={plaque.title}><div className="city-subscene-copy"><header className="city-subscene-nav"><button type="button" className="city-switch" onClick={() => setOpenPlaque(undefined)}>← 换看他署</button><nav aria-label="切换地方官署">{plaques.map(item => <button type="button" key={item.id} className={item.id === plaque.id ? 'is-active' : ''} onClick={() => { setFeedback(''); setOpenPlaque(item.id); }}>{item.title}</button>)}</nav></header><h2>{plaque.title}</h2><p>{plaque.subtitle}</p>{plaque.actions.map(label => <button type="button" key={label} onClick={() => act(label)}>{label}</button>)}{feedback && <aside role="status">{feedback}<progress value="42" max="100" /></aside>}</div></section>}
    </div>
  </section>;
}
