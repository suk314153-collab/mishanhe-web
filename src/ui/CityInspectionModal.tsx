import { resolveAsset } from '../resolveAsset';
import { useEffect, useMemo, useState } from 'react';
import {
  FACTION_BADGE_LABELS,
  getCityActionSpec,
  getCityPlanByName,
  type CityActionSpec,
} from '../engine/cityPlanAdapter';
import './spatialPanels.css';

type CityStats = {
  morale: number;
  grainDays: number;
  defense: number;
  registeredPop?: number;
  garrisonTroops?: number;
  scouted?: boolean;
};

type LegacyAction = { label: string; execute: () => { ok: boolean; error?: string } };
type Room = 'water' | 'market' | 'defense';

export type CityActionExecutionResult = {
  ok: boolean;
  message: string;
  cooldownRemaining?: number;
};

/** City scene shell: three mutually exclusive local bureaus. Military recruitment remains at the War Ministry. */
export function CityInspectionModal({
  title,
  src,
  stats,
  actions,
  cooldownLookup,
  onExecuteAction,
  onClose,
  onOpenWar,
}: {
  title: string;
  src: string;
  stats: CityStats;
  actions: Partial<Record<Room, LegacyAction[]>>;
  cooldownLookup?: (actionLabel: string) => number;
  onExecuteAction?: (spec: CityActionSpec) => CityActionExecutionResult;
  onClose: () => void;
  onOpenWar?: () => void;
}) {
  const [openPlaque, setOpenPlaque] = useState<string>();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string }>();
  const plan = useMemo(() => getCityPlanByName(title), [title]);
  const plaques = plan?.plaques ?? [
    { id: 'water', title: '地方政务', subtitle: '地方民生与道路勘办', actions: ['开常平仓设厂赈济饥民', '兴造龙骨水车引渠灌旱塬'] },
    { id: 'market', title: '市井钱粮', subtitle: '户口、仓储与市贸', actions: ['携鱼鳞图册履亩查隐田', '裁撤税监宽恤织染机户'] },
    { id: 'defense', title: '城防驿道', subtitle: '城垣、驿站与防务', actions: ['修缮瓮城与烽火墩台', '请拨红夷重炮镇守城头'] },
  ];
  const plaque = plaques.find(item => item.id === openPlaque);
  const factionKey = plan?.faction ?? 'ming';
  const foreign = factionKey !== 'ming';
  const factionBadge = FACTION_BADGE_LABELS[factionKey] ?? (foreign ? '域外藩部' : '大明疆土');

  // The city plan is the visual source of truth: every one of the 53 city interiors keeps its bright regional painting.
  const background = plan ? resolveAsset(plan.sceneImage) : src;

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (openPlaque) {
        setOpenPlaque(undefined);
        setFeedback(undefined);
      } else {
        onClose();
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [openPlaque, onClose]);

  const act = (label: string) => {
    const spec = getCityActionSpec(label, foreign);
    if (onExecuteAction) {
      const res = onExecuteAction(spec);
      setFeedback({ ok: res.ok, text: res.message });
      return;
    }
    const legacy = Object.values(actions).flat().find(item => item?.label === label);
    const result = legacy?.execute();
    setFeedback({
      ok: !result || result.ok,
      text: result && !result.ok ? '此项尚未具备执行条件，请核太仓存银。' : `${spec.receipt}（${spec.tag}）`,
    });
  };

  const statusLine = foreign
    ? stats.scouted && (stats.garrisonTroops ?? 0) > 0
      ? `侦知敌军 ${(stats.garrisonTroops ?? 0).toLocaleString()} 人 · 防御 ${stats.defense}`
      : '敌营兵马待夜不收侦缉'
    : `驻军 ${(stats.garrisonTroops ?? 0).toLocaleString()} 人 · 民心 ${stats.morale} · 存粮 ${stats.grainDays} 日`;

  return (
    <section
      className="city-inspection"
      role="dialog"
      aria-modal="true"
      aria-label={title + (foreign ? '边情' : '视事')}
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
    >
      <div className="city-inspection-stage" style={{ backgroundImage: `url('${background}')` }}>
        <header className="city-register">
          <em className={'city-faction-pill ' + (foreign ? 'is-foreign' : 'is-ming')}>{factionBadge}</em>
          <strong>{title}</strong>
          <span>{plan?.histRole ?? '地方军民情势待核'}</span>
          <i>{statusLine}</i>
          {!foreign && onOpenWar && (
            <button type="button" className="city-war-link" onClick={onOpenWar}>
              兵部调拨 →
            </button>
          )}
          <button type="button" className="city-back" onClick={onClose}>
            返回山河舆图 (ESC)
          </button>
        </header>

        {!plaque && (
          <div className="city-gate" aria-label="地域政务分类">
            {plaques.map(item => (
              <button
                type="button"
                key={item.id}
                className="city-portal"
                onClick={() => {
                  setFeedback(undefined);
                  setOpenPlaque(item.id);
                }}
              >
                <b>{item.title}</b>
                <small>{item.subtitle}</small>
              </button>
            ))}
          </div>
        )}

        {plaque && (
          <section className="city-subscene" aria-label={plaque.title}>
            <div className="city-subscene-copy">
              <header className="city-subscene-nav">
                <button
                  type="button"
                  className="city-switch"
                  onClick={() => {
                    setFeedback(undefined);
                    setOpenPlaque(undefined);
                  }}
                >
                  ← 换看他署
                </button>
                <nav aria-label="切换地方官署">
                  {plaques.map(item => (
                    <button
                      type="button"
                      key={item.id}
                      className={item.id === plaque.id ? 'is-active' : ''}
                      onClick={() => {
                        setFeedback(undefined);
                        setOpenPlaque(item.id);
                      }}
                    >
                      {item.title}
                    </button>
                  ))}
                </nav>
              </header>

              <h2>{plaque.title}</h2>
              <p>{plaque.subtitle}</p>

              {plaque.actions.map(label => {
                const spec = getCityActionSpec(label, foreign);
                const cd = cooldownLookup ? cooldownLookup(label) : 0;
                return (
                  <button
                    type="button"
                    key={label}
                    className="city-action-btn"
                    disabled={cd > 0}
                    onClick={() => act(label)}
                  >
                    <span className="city-action-title">
                      {label}
                      {cd > 0 && <em>办毕待复 · 余 {cd} 日</em>}
                    </span>
                    <small className="city-action-spec">{spec.tag}</small>
                  </button>
                );
              })}

              {feedback && (
                <aside className={feedback.ok ? 'is-ok' : 'is-err'} role="status">
                  {feedback.text}
                </aside>
              )}
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
