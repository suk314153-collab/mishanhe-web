import { useLayoutEffect, useRef, useState } from 'react';
import { CityScrollPlate, yananPlateFor } from '../canvas/LivingScrollCanvas';
import { formatMingDate, GovernanceKernel } from '../core';
import './yananSample.css';

const policies = [
  { id: 'yanan_relief', name: '赈济复驿', benefit: '施粥、复驿，发给春种' },
  { id: 'yanan_canal', name: '疏浚支渠', benefit: '引延水入渠，灌溉低田' },
] as const;
const plateNotes = {
  dry: '旱情旧貌',
  canal: '支渠通水',
  relief: '两案齐报 · 延安复业',
};
const money = new Intl.NumberFormat('zh-CN');

export default function YananSample() {
  const [kernel] = useState(() => new GovernanceKernel());
  const [, redraw] = useState(0);
  const [showAtlas, setShowAtlas] = useState(true);
  const [draft, setDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const mapButton = useRef<HTMLButtonElement>(null);
  const returnButton = useRef<HTMLButtonElement>(null);
  const moveKeyboardFocus = useRef(false);

  useLayoutEffect(() => {
    if (!moveKeyboardFocus.current) return;
    moveKeyboardFocus.current = false;
    (showAtlas ? mapButton : returnButton).current?.focus();
  }, [showAtlas]);

  const snapshot = kernel.buildCourtKnownSnapshot('yanan');
  const phase = yananPlateFor(snapshot);
  const reliefReported = snapshot.slots.some(slot => slot.id === 's1_porridge' && slot.stage >= 2);
  const orders = kernel.getActiveOrders().filter(order => order.regionId === 'yanan');
  const reliefPending = orders.some(order => order.policyId === 'yanan_relief');
  const canalPending = orders.some(order => order.policyId === 'yanan_canal');
  const sceneNote = phase === 'canal' ? plateNotes.canal + (reliefPending ? ' · 赈济候报' : ' · 赈济未发')
    : reliefReported && phase === 'dry' ? '实赈已报' + (canalPending ? ' · 浚渠候报' : ' · 浚渠未发')
    : plateNotes[phase];
  const proposal = snapshot.proposals.find(item => item.policyId === draft && !item.lockedByActiveOrder);
  const preview = proposal ? kernel.previewPolicy('yanan', proposal.policyId, 1) : null;

  function advance(days: number) {
    setNotice('');
    for (let i = 0; i < days; i++) {
      const report = kernel.advanceDays(1).find(entry => entry.regionId === 'yanan');
      if (!report) continue;
      setShowAtlas(false);
      break;
    }
    redraw(version => version + 1);
  }

  function issue() {
    if (!proposal) return;
    const result = kernel.enactPolicy('yanan', proposal.policyId, 1, snapshot.caseVersion);
    setNotice(result.ok ? '已用印，候地方回奏' : '未能颁行，请重新核对票拟');
    setDraft(null);
    redraw(version => version + 1);
  }

  return <div className="ys-viewport"><main className="ys-stage" aria-label="延安府青绿样片">
    <section className="ys-land" aria-label="延安舆图与画卷">
      <header className="ys-masthead">
        <h1>觅山河<span>崇祯十七年</span></h1>
        {!showAtlas && <button ref={returnButton} className="ys-city-tab" type="button" onClick={event => {
          moveKeyboardFocus.current = event.detail === 0;
          setShowAtlas(true);
        }}>
          览舆图 <span aria-hidden="true">↗</span>
        </button>}
      </header>
      <figure className="ys-scene">
        {showAtlas
          ? <div className="ys-atlas" data-view="atlas">
              <button ref={mapButton} className="ys-marker" type="button" onClick={event => {
                moveKeyboardFocus.current = event.detail === 0;
                setShowAtlas(false);
              }}><i aria-hidden="true"/>延安府</button>
            </div>
          : <div className="ys-plate" data-phase={phase}>
              <svg className="ys-filters" aria-hidden="true" width="0" height="0">
                <filter id="ys-canal-color" colorInterpolationFilters="sRGB">
                  <feColorMatrix type="matrix" values="
                    .17 .56 .06 0 -.02
                    .19 .64 .07 0 .08
                    .18 .60 .06 0 .07
                    0 0 0 1 0
                  "/>
                </filter>
              </svg>
              <CityScrollPlate region="yanan" phase={phase} keepCanalOverlay/>
            </div>}
      </figure>
      <footer className="ys-time">
        <span role="status">{sceneNote}</span>
        <button type="button" onClick={() => advance(1)}>次日</button>
        <button type="button" onClick={() => advance(5)}>催驿五日 <span aria-hidden="true">›</span></button>
      </footer>
    </section>
    <aside className="ys-paper" aria-label="延安奏疏">
      <header className="ys-heading">
        <span>饥塬星火</span><time>{formatMingDate(kernel.currentDay)}</time>
        <h2>延安府</h2><p>太仓可拨 <strong>{kernel.getImperialMacroSummary().taicangLiquidWan.toFixed(1)} 万两</strong></p>
      </header>
      <section className="ys-memorial" aria-label="最新回奏">
        <div><h3>{snapshot.lastArrivedDateText}入档</h3><span>{snapshot.vitalLamps[0].label} <strong>{snapshot.vitalLamps[0].value}</strong></span></div>
        <p>{snapshot.memorialLine1}</p>
      </section>
      <section className="ys-policies" aria-label="内阁票拟">
        <h3>内阁票拟</h3>
        {policies.map(policy => {
          const item = snapshot.proposals.find(row => row.policyId === policy.id);
          if (!item) return null;
          const received = policy.id === 'yanan_relief' ? reliefReported : phase !== 'dry';
          const order = orders.find(row => row.policyId === policy.id);
          return <button className="ys-policy" type="button" key={policy.id} data-policy={policy.id}
            disabled={received || item.lockedByActiveOrder} aria-pressed={draft === policy.id} onClick={() => {
              setDraft(policy.id);
              setNotice('');
              setShowAtlas(false);
            }}>
            <span><strong>{policy.name}</strong><small>{policy.benefit}</small></span>
            <span className="ys-policy-value" data-received={received}>{received ? '已回奏' : order?.phaseLabel ?? `${money.format(item.baseAmount)} 两`}</span>
          </button>;
        })}
      </section>
      <footer className="ys-endorsement">
        <p role="status">{preview ? <>太仓拟拨 <strong>{money.format(preview.grossAmount)} 两</strong><small>御印颁行后，成果候地方回奏</small></> : notice || (phase === 'relief' ? '赈济与渠工均已回奏' : '择一案票拟，再用印颁行')}</p>
        <button className="ys-seal" type="button" aria-label="用印颁行" disabled={!preview} onClick={issue}>
          <span aria-hidden="true">用印<br/>颁行</span>
        </button>
      </footer>
    </aside>
  </main></div>;
}
