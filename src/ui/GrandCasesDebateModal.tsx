import { useEffect, useState } from 'react';
import {
  CHONGZHEN_THREE_CASES,
  getNextActiveCase,
  type GrandCaseId,
  type ThreeCasesState,
} from '../engine/dramaticArcs';
import type { FiscalState } from '../engine/mingFiscalModel';
import { resolveAsset } from '../resolveAsset';
import './grandCasesDebate.css';

export function GrandCasesDebateModal({
  state,
  initialCaseId,
  day,
  fiscal,
  onSelectVerdict,
  onClose,
}: {
  state: ThreeCasesState;
  initialCaseId?: GrandCaseId;
  day: number;
  fiscal: FiscalState;
  onSelectVerdict: (caseId: GrandCaseId, verdictId: string) => string;
  onClose: () => void;
}) {
  const [activeCaseId, setActiveCaseId] = useState<GrandCaseId>(
    initialCaseId ?? getNextActiveCase(state),
  );
  const currentCase =
    CHONGZHEN_THREE_CASES.find(c => c.id === activeCaseId) ?? CHONGZHEN_THREE_CASES[0];
  const [volume, setVolume] = useState<1 | 2>(currentCase.order <= 4 ? 1 : 2);
  const [mobilePane, setMobilePane] = useState<'debate' | 'verdict'>('debate');
  const [stampingId, setStampingId] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<string>('');

  useEffect(() => {
    if (initialCaseId) {
      setActiveCaseId(initialCaseId);
      const found = CHONGZHEN_THREE_CASES.find(c => c.id === initialCaseId);
      if (found) setVolume(found.order <= 4 ? 1 : 2);
    }
  }, [initialCaseId]);

  useEffect(() => {
    setVolume(currentCase.order <= 4 ? 1 : 2);
  }, [currentCase.order]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const flagsSet = new Set(state.butterflyFlags);
  const speeches = currentCase.speeches(flagsSet);
  const verdicts = currentCase.verdicts(flagsSet);
  const resolvedVerdictId = state.resolvedVerdicts[currentCase.id];

  const isCaseUnlocked = (idx: number) => {
    const c = CHONGZHEN_THREE_CASES[idx];
    if (idx === 0) return true;
    const prev = CHONGZHEN_THREE_CASES[idx - 1];
    return day >= c.unlockDay || Boolean(state.resolvedVerdicts[prev.id]);
  };

  const handleStamp = (verdictId: string) => {
    if (resolvedVerdictId || stampingId) return;
    setStampingId(verdictId);
    window.setTimeout(() => {
      const receipt = onSelectVerdict(currentCase.id, verdictId);
      setLastReceipt(receipt);
      setStampingId(null);
    }, 320);
  };

  const nextUnresolved = CHONGZHEN_THREE_CASES.find(
    (c, idx) => c.id !== currentCase.id && !state.resolvedVerdicts[c.id] && isCaseUnlocked(idx),
  );

  const visibleCases = CHONGZHEN_THREE_CASES.filter(c =>
    volume === 1 ? c.order <= 4 : c.order >= 5,
  );

  return (
    <section
      className="grand-cases-modal"
      role="dialog"
      aria-modal="true"
      aria-label="崇祯十七年八大连环案廷议交锋"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
    >
      <div
        className="grand-cases-stage"
        style={{ backgroundImage: `url('${resolveAsset(currentCase.bgImage)}')` }}
      >
        <div className="grand-cases-paper">
          <header className="gc-header">
            <div className="gc-vol-switcher" role="group" aria-label="上下卷切换">
              <button
                type="button"
                className={volume === 1 ? 'is-active' : ''}
                onClick={() => setVolume(1)}
              >
                上卷·初政(1-4)
              </button>
              <button
                type="button"
                className={volume === 2 ? 'is-active' : ''}
                onClick={() => setVolume(2)}
              >
                下卷·决胜(5-8)
              </button>
            </div>

            <div className="gc-chain-tabs" role="tablist" aria-label="八大连环案进度">
              {visibleCases.map(c => {
                const idx = c.order - 1;
                const done = Boolean(state.resolvedVerdicts[c.id]);
                const unlocked = isCaseUnlocked(idx);
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={!unlocked}
                    className={
                      'gc-chain-tab' +
                      (c.id === currentCase.id ? ' is-active' : '') +
                      (done ? ' is-done' : '')
                    }
                    onClick={() => {
                      setActiveCaseId(c.id);
                      setLastReceipt('');
                      setMobilePane('debate');
                    }}
                  >
                    <small>
                      {done ? `✓ 第${c.order}案已断` : unlocked ? `● 第${c.order}案廷议` : `第${c.order}案待启`}
                    </small>
                    <b>{c.title.split('：')[0]}</b>
                  </button>
                );
              })}
            </div>

            <div className="gc-treasury-chip">
              <span>太仓 <b>{fiscal.taicangSilver.toFixed(1)}</b> 万</span>
              <span>内帑 <b>{fiscal.neitangSilver.toFixed(1)}</b> 万</span>
              <span>稳固 <b>{fiscal.stability}</b></span>
            </div>

            <button type="button" className="gc-close-btn" onClick={onClose}>
              暂退廷议 (ESC)
            </button>
          </header>

          <div className="gc-title-banner">
            <div>
              <span className="gc-season-pill">{currentCase.seasonTag}</span>
              <h2>{currentCase.title}</h2>
              <p className="gc-premise">{currentCase.premise}</p>
            </div>
            <aside className="gc-causal-echo">
              <b>蝴蝶效应因果链</b>
              <span>{currentCase.causalEcho(flagsSet)}</span>
            </aside>
          </div>

          <div className="gc-mobile-switch">
            <button
              type="button"
              className={mobilePane === 'debate' ? 'is-active' : ''}
              onClick={() => setMobilePane('debate')}
            >
              群臣当廷交锋（{speeches.length}位重臣）
            </button>
            <button
              type="button"
              className={mobilePane === 'verdict' ? 'is-active' : ''}
              onClick={() => setMobilePane('verdict')}
            >
              御前用宝裁断（{verdicts.length}策）
            </button>
          </div>

          <div className={'gc-body-grid pane-' + mobilePane}>
            <section className="gc-speeches-col" aria-label="群臣当廷交锋实录">
              <div className="gc-col-head">
                <b>丹墀廷辩 · 群臣锋芒交锋</b>
                <small>四派立场各异，皆关乎钱粮兵马实数</small>
              </div>
              <div className="gc-speeches-list">
                {speeches.map(sp => (
                  <article key={sp.speaker} className={'gc-speech-card stance-' + sp.stanceType}>
                    <img
                      className="gc-minister-avatar"
                      src={resolveAsset(sp.portrait)}
                      alt={sp.speaker}
                    />
                    <div className="gc-speech-copy">
                      <div className="gc-speech-meta">
                        <b>{sp.speaker}</b>
                        <span>{sp.officeTitle}</span>
                        <em>{sp.factionTag}</em>
                      </div>
                      <p>{sp.line}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="gc-verdicts-col" aria-label="圣心独断与蝴蝶效应">
              <div className="gc-col-head">
                <b>圣心独断 · 钤盖「皇帝行宝」</b>
                <small>{resolvedVerdictId ? '本案已朱批归入起居注' : '三策择一钦定，不可悔改'}</small>
              </div>

              <div className="gc-verdicts-list">
                {verdicts.map(v => {
                  const isChosen = resolvedVerdictId === v.id;
                  const isStamping = stampingId === v.id;
                  return (
                    <button
                      type="button"
                      key={v.id}
                      disabled={Boolean(resolvedVerdictId) || Boolean(stampingId)}
                      className={
                        'gc-verdict-btn' +
                        (isChosen ? ' is-chosen' : '') +
                        (resolvedVerdictId && !isChosen ? ' is-muted' : '')
                      }
                      onClick={() => handleStamp(v.id)}
                    >
                      <div className="gc-verdict-top">
                        <b>{v.title}</b>
                        <span className="gc-verdict-badge">{v.badge}</span>
                      </div>
                      <span className="gc-verdict-effect">{v.effectTag}</span>
                      <small className="gc-verdict-butterfly">{v.butterflyHint}</small>
                      {(isChosen || isStamping) && (
                        <i className="gc-imperial-seal">
                          皇帝
                          <br />
                          行寶
                        </i>
                      )}
                    </button>
                  );
                })}
              </div>

              {(lastReceipt || resolvedVerdictId) && (
                <div className="gc-receipt-bar">
                  <p>
                    <b>朱批实效：</b>
                    {lastReceipt ||
                      verdicts.find(v => v.id === resolvedVerdictId)?.sealReceipt}
                  </p>
                  <div className="gc-receipt-actions">
                    {nextUnresolved && (
                      <button
                        type="button"
                        className="gc-next-case-btn"
                        onClick={() => {
                          setActiveCaseId(nextUnresolved.id);
                          setLastReceipt('');
                          setMobilePane('debate');
                        }}
                      >
                        传召下一案：{nextUnresolved.title.split('：')[0]} →
                      </button>
                    )}
                    <button type="button" className="gc-done-btn" onClick={onClose}>
                      退朝施政
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
