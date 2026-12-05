import { resolveAsset } from '../resolveAsset';
import { useEffect, useState } from 'react';
import type { StormDirector } from '../scenes/campaign/stormDirector';
import type { SpyTarget } from '../scenes/campaign/courtPolitics';
import { FactionSpriteIcon } from './FactionSpriteIcon';
import './spatialPanels.css';

const TARGET_LABELS: Record<SpyTarget, string> = {
  six_ministries: '内阁六部堂官',
  jiangnan_customs: '江南织造钞关',
  shanxi_market: '张家口互市边商',
};

const TARGET_LIST: Array<[SpyTarget, string]> = [
  ['six_ministries', '内阁六部堂官'],
  ['jiangnan_customs', '江南织造钞关'],
  ['shanxi_market', '张家口互市边商'],
];

const FRONTIER_TARGETS: Array<[string, string]> = [
  ['shengjing', '盛京汗廷'],
  ['liaoyang', '辽阳重镇'],
  ['guangning', '广宁军屯'],
  ['lvshun', '旅顺海口'],
];

export function JinyiweiSpatialPanel({
  director,
  onClose,
  onScout,
}: {
  director: StormDirector;
  onClose: () => void;
  onScout: (cell: string) => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [notice, setNotice] = useState('北镇抚司密档：派遣缇骑潜伏 15 日可获贪墨铁证，亦可遣夜不收出关破除敌境迷雾。');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const cases = director.court.blackmailCases;
  const activeInfiltrations = Object.entries(director.court.infiltrations) as [SpyTarget, number][];
  const selectedCase = cases[selectedIdx] ?? cases[0];

  return (
    <section
      className="spatial-panel"
      role="dialog"
      aria-modal="true"
      aria-label="锦衣卫北镇抚司"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
    >
      <div className="spatial-stage" style={{ backgroundImage: `url('${resolveAsset('/assets/panel_jinyiwei.jpg')}')` }}>
        <button type="button" className="spatial-close" onClick={onClose}>
          封匣退班 (ESC)
        </button>
        <div className="spatial-grid">
          <section className="spatial-card spy-shelves">
            {Array.from({ length: 8 }, (_, i) => {
              const c = cases[i];
              const inf = !c ? activeInfiltrations[i - cases.length] : undefined;
              return (
                <button
                  type="button"
                  className={'dossier ' + (!c && !inf ? 'is-shadow' : '') + (c && selectedIdx === i ? ' is-selected' : '')}
                  key={i}
                  onClick={() => {
                    if (c) setSelectedIdx(i);
                  }}
                >
                  <FactionSpriteIcon kind="spy" />
                  <span>
                    {c
                      ? `${c.officer}黑材料`
                      : inf
                        ? `${TARGET_LABELS[inf[0]]}（余${Math.max(1, inf[1] - director.day)}日）`
                        : '待缉访密匣'}
                  </span>
                </button>
              );
            })}
          </section>

          <section className="spatial-card spy-desk">
            <b>北镇抚司案牍 · 三证核验</b>
            <p>
              {selectedCase
                ? `已截获【${selectedCase.officer}】私受贿银 ${(selectedCase.silver / 10000).toFixed(1)} 万两之往来私书与票号底账，人证物证俱全，请皇爷朱砂定夺：`
                : activeInfiltrations.length > 0
                  ? `缇骑正在【${TARGET_LABELS[activeInfiltrations[0][0]]}】暗中缉访账册，第 ${activeInfiltrations[0][1]} 日即可成卷归匣。`
                  : '当前尚无已成卷之贪墨铁证。请自右侧指派飞鱼服缇骑潜伏缉访（耗银 1.5 万两，15 日成卷）。'}
            </p>
            <div className="seal-actions">
              <button
                type="button"
                disabled={!selectedCase}
                onClick={() => {
                  if (!selectedCase) return;
                  const r = director.blackmailOfficer(selectedCase.target);
                  setNotice(
                    r.ok
                      ? `朱砂密旨留中！${selectedCase.officer}战栗戴罪效命，未来 360 日全局政令执行力锁定 100% 且零贪墨！`
                      : '此案无法留中。',
                  );
                }}
              >
                密旨留中震慑<br />
                <small>360 日执行力锁 100%</small>
              </button>
              <button
                type="button"
                disabled={!selectedCase}
                onClick={() => {
                  if (!selectedCase) return;
                  const r = director.imprisonOfficer(selectedCase.target);
                  setNotice(
                    r.ok
                      ? `缇骑拿问下诏狱抄家！追缴赃银 ${(selectedCase.silver / 10000).toFixed(1)} 万两充入太仓，并重挫其背后党羽！`
                      : '此案无法拿问。',
                  );
                }}
              >
                缇骑拿问抄家<br />
                <small>立追赃银充太仓</small>
              </button>
            </div>
            <p className="spy-notice">{notice}</p>
          </section>

          <section className="spatial-card spy-dispatch">
            <b>京内缉访 · 每次 1.5 万两（15 日成案）</b>
            {TARGET_LIST.map(([id, label]) => {
              const due = director.court.infiltrations[id];
              const cowed = (director.court.cowedUntil[id] ?? 0) > director.day;
              return (
                <div className="spy-target" key={id}>
                  <span>
                    {label}
                    <small>
                      {due ? ` · 潜伏中（余 ${Math.max(1, due - director.day)} 日）` : cowed ? ' · 已震慑戴罪' : ' · 待派缇骑'}
                    </small>
                  </span>
                  <button
                    type="button"
                    disabled={!!due}
                    onClick={() => {
                      const r = director.infiltrateSpy(id);
                      setNotice(
                        r.ok
                          ? `飞鱼服缇骑已潜入【${label}】，15 日后密折归匣！`
                          : r.error === 'NO_SILVER'
                            ? '太仓现银不足 1.5 万两。'
                            : '缇骑方才出动，请明日再派。',
                      );
                    }}
                  >
                    {due ? '缉访中' : '派遣'}
                  </button>
                </div>
              );
            })}

            <b style={{ marginTop: 6 }}>塞外夜不收 · 破迷雾 30 日（1.2 万两）</b>
            <div className="spy-frontier-grid">
              {FRONTIER_TARGETS.map(([cell, name]) => {
                const until = director.court.scoutedEnemyCells[cell] ?? 0;
                const active = until > director.day;
                return (
                  <button
                    key={cell}
                    type="button"
                    disabled={active}
                    onClick={() => {
                      onScout(cell);
                      const ok = (director.court.scoutedEnemyCells[cell] ?? 0) > director.day;
                      setNotice(ok ? `夜不收已探明【${name}】真实兵力，30 日内舆图迷雾尽散！` : '夜不收冷却未满或太仓不足 1.2 万两。');
                    }}
                  >
                    {active ? `${name}（余${until - director.day}日）` : `侦缉${name}`}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
