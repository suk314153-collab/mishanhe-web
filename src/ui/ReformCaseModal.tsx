import { resolveAsset } from '../resolveAsset';
import { useEffect } from 'react';
import type { ReformId, ReformState } from '../engine/imperialCabinet';
import './reformCaseModal.css';

const CASES: Record<ReformId, { title: string; image: string; prep: string; verdict: string; reward: string; relapse: string; days: number }> = {
  camp_audit: {
    title: '京营与九边核饷案',
    image: resolveAsset('/assets/event_camp_audit.jpg'),
    prep: '核验火房灶册、点名清册，并备妥八万两安家实饷。',
    verdict: '按册唱筹，裁汰老弱空额，军饷直发兵卒手中。',
    reward: '预期节流：岁省冒饷最高 40.0 万两',
    relapse: '若久发半饷，将领仍会借故虚报逃亡空额。',
    days: 110,
  },
  land_hidden: {
    title: '江南豪右隐田清丈案',
    image: resolveAsset('/assets/event_land_hidden.jpg'),
    prep: '调取鱼鳞图册与巡按御史覆核黄册，两相印证诡寄田亩。',
    verdict: '先宽小户积欠，再按亩追缴豪绅投献隐田正银。',
    reward: '预期增收：太仓岁增最高 37.5 万两',
    relapse: '东林清流权重逾五成时，江南士绅易联名阻挠清丈。',
    days: 120,
  },
  smuggle_pass: {
    title: '月港船引与严缉私枭案',
    image: resolveAsset('/assets/event_smuggle_pass.jpg'),
    prep: '锦衣卫拿获沿海私枭账目，重定东西洋官督引票。',
    verdict: '开洋抽十税一，水师护航商舶，化私税为朝廷正课。',
    reward: '预期增收：市舶番银岁增最高 15.0 万两',
    relapse: '海防空虚时，私商易重勾外洋截留引银。',
    days: 90,
  },
  court_clash: {
    title: '中枢文武权责听断案',
    image: resolveAsset('/assets/event_court_clash.jpg'),
    prep: '调齐兵部调兵符验与言官纠弹原疏，当廷质证。',
    verdict: '明定督师临阵专断之权，禁科道言官空言掣肘军机。',
    reward: '预期成效：消除文武倾轧，前线军令畅行',
    relapse: '偏信孤臣或滥下严旨，皆会令边帅寒心。',
    days: 90,
  },
};

const PHASE_LABELS: Record<ReformState['phase'], string> = {
  preparing: '搜集三证筹备中',
  hearing: '御前廷辩核实中',
  enacting: '诏令推行收效中',
  complete: '大政办竣归档',
  failed: '受阻中辍',
};

export function ReformCaseModal({
  reform,
  state,
  onClose,
  onStart,
}: {
  reform: ReformId;
  state?: ReformState;
  onClose: () => void;
  onStart: (id: ReformId) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const c = CASES[reform];
  const days = state?.days ?? 0;
  const percent = Math.min(100, Math.round((days / c.days) * 100));
  const phaseText = state ? PHASE_LABELS[state.phase] : '待立专案';

  return (
    <aside
      className="reform-case"
      role="dialog"
      aria-modal="true"
      aria-label={c.title}
      onPointerDown={event => event.stopPropagation()}
      onClick={onClose}
    >
      <div className="reform-scroll" onClick={e => e.stopPropagation()}>
        <header className="reform-head">
          <div>
            <small>钦命督办专案 · {phaseText}</small>
            <h2>{c.title}</h2>
          </div>
          <button type="button" className="reform-close" onClick={onClose}>
            合卷 (ESC)
          </button>
        </header>
        <div className="reform-scene">
          <img
            src={c.image}
            alt=""
            onError={event => {
              event.currentTarget.style.display = 'none';
            }}
          />
          <span>{c.reward}{state && state.savingsWan > 0 ? `（已实收 ${state.savingsWan.toFixed(1)} 万两）` : ''}</span>
        </div>
        <p><b>三证筹备：</b>{c.prep}</p>
        <p><b>圣裁方略：</b>{c.verdict}</p>
        <div className="reform-progress">
          <i style={{ width: `${percent}%` }} />
          <span>督办进度：{days} / {c.days} 日（{percent}%）</span>
        </div>
        <em>复发警示：{c.relapse}</em>
        <button className="reform-start" type="button" onClick={() => onStart(reform)}>
          {days > 0 ? '催督六部加速核办（立即推进 15 日并实收节流）' : '钦定立案 · 即刻查办'}
        </button>
      </div>
    </aside>
  );
}
