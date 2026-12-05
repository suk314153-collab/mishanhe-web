import { useEffect, useState } from 'react';
import {
  DEFAULT_PROLOGUE_CHOICES,
  QIANQING_PROLOGUE_BEATS,
  type PrologueChoices,
  type PrologueOptionDef,
} from '../engine/dramaticArcs';
import { resolveAsset } from '../resolveAsset';
import './openingPrologue.css';

export const PROLOGUE_SKIP_KEY = 'mishanhe_prologue_done_v3';

export function hasSeenPrologue() {
  try {
    return localStorage.getItem(PROLOGUE_SKIP_KEY) === '1';
  } catch {
    return false;
  }
}

export function OpeningPrologue({
  onDone,
}: {
  onDone: (skipped: boolean, choices: PrologueChoices) => void;
}) {
  const [beatIdx, setBeatIdx] = useState(0);
  const [choices, setChoices] = useState<PrologueChoices>(DEFAULT_PROLOGUE_CHOICES);
  const [pickedOption, setPickedOption] = useState<PrologueOptionDef | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  const beat = QIANQING_PROLOGUE_BEATS[beatIdx];

  const finish = (skipped: boolean, finalChoices = choices) => {
    try {
      localStorage.setItem(PROLOGUE_SKIP_KEY, '1');
    } catch {
      /* ignore private mode */
    }
    onDone(skipped, finalChoices);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finish(true);
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && !showSummary) {
        if (!beat.choiceKey || pickedOption) {
          e.preventDefault();
          advanceBeat();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const selectOption = (opt: PrologueOptionDef) => {
    if (!beat.choiceKey) return;
    const next = { ...choices, [beat.choiceKey]: opt.id } as PrologueChoices;
    setChoices(next);
    setPickedOption(opt);
  };

  const advanceBeat = () => {
    if (beatIdx >= QIANQING_PROLOGUE_BEATS.length - 1) {
      setShowSummary(true);
      return;
    }
    setPickedOption(null);
    setBeatIdx(i => i + 1);
  };

  const summaryItems = QIANQING_PROLOGUE_BEATS.filter(b => b.choiceKey).map(b => {
    const chosenId = choices[b.choiceKey!];
    const opt = b.options?.find(o => o.id === chosenId) ?? b.options?.[0];
    return { watchTime: b.watchTime.split(' · ')[1] ?? b.watchTime, opt };
  });

  return (
    <main className="opening-prologue" aria-label="乾清宫深夜险境序章">
      <img
        className="prologue-image"
        src={resolveAsset(showSummary ? '/assets/court_throne_bright.jpg' : beat.bgImage)}
        alt=""
      />
      <div className="prologue-dialogue-shade" />

      <header className="prologue-topbar">
        <div className="prologue-watch-pill">
          <span className="prologue-danger-dot" />
          <b>{showSummary ? '崇祯元年二月初十 · 奉天门升殿' : beat.watchTime}</b>
          <em>{showSummary ? '乾清宫三更定策完毕' : `${beat.location} · ${beat.tensionLabel}`}</em>
        </div>

        <div className="prologue-progress-steps" aria-label="序章推进进度">
          {QIANQING_PROLOGUE_BEATS.map((b, idx) => (
            <span
              key={b.id}
              className={
                'prologue-step-dot' +
                (showSummary || idx < beatIdx ? ' is-done' : idx === beatIdx ? ' is-current' : '') +
                (b.choiceKey ? ' is-choice' : '')
              }
            >
              {idx + 1}
            </span>
          ))}
        </div>

        <button type="button" className="prologue-skip-btn" onClick={() => finish(true)}>
          径入奉天殿 · 跳过序章 (ESC)
        </button>
      </header>

      {!showSummary ? (
        <section className="prologue-stage-wrap">
          <div className="prologue-xuan-card">
            {beat.portrait && (
              <figure className="prologue-portrait-box">
                <img src={resolveAsset(beat.portrait)} alt={beat.speaker} />
              </figure>
            )}

            <div className="prologue-main-copy">
              <div className="prologue-speaker-row">
                <span className="prologue-speaker-tag">{beat.speaker}</span>
                <small>{beat.speakerRole}</small>
                <i className="prologue-act-num">
                  第 {beatIdx + 1} / {QIANQING_PROLOGUE_BEATS.length} 幕
                </i>
              </div>

              <p className="prologue-narrative-text">{beat.text}</p>

              {beat.choiceKey && beat.options && !pickedOption && (
                <div className="prologue-choices-grid" role="group" aria-label="乾清宫生死抉择">
                  {beat.options.map(opt => (
                    <button
                      type="button"
                      key={opt.id}
                      className="prologue-choice-card"
                      onClick={() => selectOption(opt)}
                    >
                      <div className="prologue-choice-head">
                        <b>{opt.label}</b>
                        <span>{opt.stance}</span>
                      </div>
                      <small>{opt.gameplayBuff}</small>
                    </button>
                  ))}
                </div>
              )}

              {pickedOption && (
                <div className="prologue-aftermath-box">
                  <div className="prologue-aftermath-seal">钦定</div>
                  <div>
                    <b>已择：{pickedOption.label}</b>
                    <p>{pickedOption.dramaOutcome}</p>
                    <em>{pickedOption.gameplayBuff}</em>
                  </div>
                </div>
              )}

              {(!beat.choiceKey || pickedOption) && (
                <div className="prologue-next-bar">
                  <span>
                    {beat.choiceKey
                      ? '此策已载入《崇祯起居注》，将直接生效于开局朝局'
                      : '轻触下方按钮或按空格键推进更漏'}
                  </span>
                  <button type="button" className="prologue-next-btn" onClick={advanceBeat}>
                    {beatIdx === QIANQING_PROLOGUE_BEATS.length - 1
                      ? '捧玺升殿 · 核验登极底牌 →'
                      : '推进下一更 →'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="prologue-stage-wrap">
          <div className="prologue-xuan-card is-summary">
            <div className="prologue-main-copy">
              <div className="prologue-speaker-row">
                <span className="prologue-speaker-tag">乾清宫惊夜定策录</span>
                <small>天启七年八月廿二至崇祯元年立春 · 三道底牌已入档</small>
              </div>
              <div className="prologue-summary-list">
                {summaryItems.map((item, i) => (
                  <div key={i} className="prologue-summary-item">
                    <span>第 {i + 1} 策 · {item.watchTime}</span>
                    <b>{item.opt?.label}</b>
                    <em>{item.opt?.gameplayBuff}</em>
                  </div>
                ))}
              </div>
              <div className="prologue-next-bar">
                <span>奉天门百官八席已齐班候旨，崇祯元年三大连环案即将呈递御前！</span>
                <button
                  type="button"
                  className="prologue-next-btn is-throne"
                  onClick={() => finish(false, choices)}
                >
                  升座奉天殿 · 亲政听朝
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
