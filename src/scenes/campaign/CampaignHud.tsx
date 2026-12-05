import { useEffect, useRef, useState } from 'react';
import { formatMingDate } from '../../core/mingCalendar';
import { nodeById } from '../warZoneData';
import { SPEEDS, type CampaignOutcome, type Memorial, type Speed, type StormDirector, FINAL_DATE_TEXT, FINAL_DAY } from './stormDirector';
import type { MingEndingResult } from '../../engine/storyDirector';

/** 首局仅出现一次的轻提示；不夺走地图、奏折或时间轴的操作权。 */
export function OnboardingGuide({ step, whisper, onDismiss }: { step: 1 | 2 | 3; whisper: boolean; onDismiss: () => void }) {
  const copy = step === 1
    ? '初临御案（1/3）：待首份急奏展开（或先点延安预备），拍板盖「皇帝行寶」'
    : step === 2
      ? '军政布防（2/3）：点京师等有兵城池，调一队兵赴宣府或察哈尔'
      : '富国强兵（3/3）：点右下「天工格物」试作一期，或在城卷里点「投资扩产」';
  return <aside className={'cp-guide' + (whisper ? ' is-whisper' : '')} aria-live="polite" onPointerDown={e => e.stopPropagation()}>
    <p>{whisper ? '初政已通，此后江山尽归陛下亲裁' : copy}</p>
    {!whisper && <button type="button" onClick={onDismiss}>略过</button>}
  </aside>;
}

export function OutcomeScroll({ outcome, ending, onRestart, onExit, onEndless }: { outcome: CampaignOutcome | null; ending?: MingEndingResult; onRestart: () => void; onExit?: () => void; onEndless?: () => void }) {
  if (!outcome) return null;
  const s = outcome.stats;
  return <aside className={'cp-outcome is-' + outcome.status} role="dialog" aria-modal="true" aria-label="终局结算战报" onPointerDown={e => e.stopPropagation()}>
    <div className="cp-outcome-paper">
      <p className="cp-eyebrow">崇祯元年 · 终局结算战报</p><h2>{outcome.title}</h2><p className="cp-body">{outcome.reason}</p>{ending&&<p className="cp-body"><b>《明史·赞曰》· {ending.ending}</b><br/>{ending.praise}</p>}
      <dl><div><dt>第 {outcome.day} 日</dt><dd>现银 {Math.max(0, s.silverNow).toLocaleString()} 两</dd></div><div><dt>岁入净额</dt><dd>{s.netSeasonTax.toLocaleString()} 两</dd></div><div><dt>战功</dt><dd>{s.battlesWon} 胜 / {s.battlesLost} 负</dd></div><div><dt>民心</dt><dd>{s.avgMorale} · 流寇 {s.banditCount} 处</dd></div></dl>
      <div className="cp-outcome-actions"><button type="button" onClick={onExit ?? onRestart}>合卷封档</button>{onEndless && <button type="button" onClick={onEndless}>继续经略天下</button>}</div>
    </div>
  </aside>;
}

/** 右上：纪日 + 极简无框「停 / 1x / 2x」，空格瞬停 */
export function CampaignClock({ director, onExitToTitle }: { director: StormDirector; onExitToTitle?: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || (e.target as HTMLElement)?.closest?.('input, textarea')) return;
      e.preventDefault();
      director.toggleSpace();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [director]);
  const label = (s: Speed) => (s === 0 ? '停' : s + 'x');
  return (
    <div className="cp-clock" onPointerDown={e => e.stopPropagation()}>
      <span className="cp-date">{formatMingDate(director.kernelDay, false)}</span>
      <span className="cp-goal" data-goal-days={Math.max(0, FINAL_DAY - director.day)} title={`终局：守住京师至${FINAL_DATE_TEXT}（1644 年甲申）。途中元年大考、中兴之兆只记里程碑，不收官。`}>距甲申 {Math.max(1, Math.ceil((FINAL_DAY - director.day) / 365))} 年</span>
      <span className="cp-speeds" role="group" aria-label="时间流速">
        {SPEEDS.map(s => (
          <button key={s} type="button" className={director.speed === s ? 'is-on' : ''} disabled={director.blocked && s > 0} data-speed={s}
            aria-pressed={director.speed === s} onClick={() => director.setSpeed(s)}>{label(s)}</button>
        ))}
      </span>
      {director.blocked && <span className="cp-drum">堂鼓暂候</span>}
      {onExitToTitle && <button type="button" className="cp-exit" data-cmd="save-exit" onClick={onExitToTitle}>掩卷</button>}
    </div>
  );
}

/** 左下边角：一行风闻，轻浮淡出，不挡操作 */
export function RumorLine({ director }: { director: StormDirector }) {
  const [shown, setShown] = useState<Array<{ id: number; text: string; at: number }>>([]);
  const seen = useRef(0);
  useEffect(() => {
    const fresh = director.rumors.filter(r => r.id > seen.current);
    if (!fresh.length) return;
    seen.current = fresh[fresh.length - 1].id;
    const now = performance.now();
    setShown(list => [...list, ...fresh.map(r => ({ id: r.id, text: r.text, at: now }))].slice(-2));
  });
  useEffect(() => {
    const timer = window.setInterval(() => setShown(list => list.filter(r => performance.now() - r.at < 7000)), 500);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="cp-rumors" aria-live="polite">
      {shown.map(r => <p key={r.id} className="cp-rumor">{r.text}</p>)}
    </div>
  );
}

/** 左侧：排队中的奏折挂成垂丝竹签，点一枚镜头滑过去 */
export function PendingSlips({ director, onFocus }: { director: StormDirector; onFocus: (cell: string) => void }) {
  const items = director.pending();
  if (!items.length) return null;
  return (
    <div className="cp-slips" onPointerDown={e => e.stopPropagation()}>
      {items.map(item => (
        <button key={item.id} type="button" className={'cp-slip kind-' + item.kind} data-pending={item.id} onClick={() => onFocus(item.cell)}>
          <i className="cp-slip-thread" />
          <span>{(item.kind === 'crisis' ? '急奏' : '回奏') + (nodeById(item.cell)?.name ?? '')}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * 右侧半幅熟宣奏折：镜头滑到事发地后展开；拍板时盖「皇帝行寶」，印落后收卷、恢复流淌。
 */
export function MemorialFolio({ memorial, visible, onDecide, sealSrc }: { memorial: Memorial | null; visible: boolean; onDecide: (optionId: string) => void; sealSrc?: string }) {
  const [stamping, setStamping] = useState<string | null>(null);
  const [shown, setShown] = useState<Memorial | null>(memorial);
  useEffect(() => { if (memorial) { setShown(memorial); setStamping(null); } }, [memorial]);
  const open = visible && !!memorial;
  const m = shown;
  const pick = (id: string) => {
    if (stamping) return;
    setStamping(id);
    window.setTimeout(() => onDecide(id), 720);
  };
  return (
    <aside className={'cp-folio' + (open ? ' is-open' : '') + (m?.kind === 'report' ? ' is-report' : '')} aria-hidden={!open} onPointerDown={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}>
      {m && (
        <div className="cp-folio-paper">
          <p className="cp-eyebrow">{m.eyebrow}</p>
          <h2>{m.title}</h2>
          {m.paragraphs.map((text, i) => <p key={i} className="cp-body">{text}</p>)}
          {m.evidence && (
            <dl className="cp-evidence">
              {m.evidence.map(ev => <div key={ev.label}><dt>{ev.label}</dt><dd>{ev.text}</dd></div>)}
            </dl>
          )}
          <div className="cp-options">
            {m.options.map(opt => (
              <button key={opt.id} type="button" className={'cp-option' + (stamping === opt.id ? ' is-picked' : '')} data-option={opt.id} disabled={!!stamping && stamping !== opt.id} onClick={() => pick(opt.id)}>
                <span>{opt.label}</span>
                {opt.hint && <small>{opt.hint}</small>}
              </button>
            ))}
          </div>
          {stamping && (sealSrc
            ? <div className="cp-seal" aria-label="皇帝行寶"><img src={sealSrc} alt="皇帝行寶" draggable={false} /></div>
            : <div className="cp-seal is-text" aria-label="皇帝行寶"><span>皇帝</span><span>行寶</span></div>)}
        </div>
      )}
    </aside>
  );
}
