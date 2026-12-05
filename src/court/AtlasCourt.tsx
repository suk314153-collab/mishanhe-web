import { useRef, useState } from 'react';
import { formatMingDate, formatMingShort } from '../core';
import type { ActiveEdictOrder, DrumAlertEvent, MemorialEntry, RegionId } from '../core';
import { CityScrollPlate, cityScrollStateFor } from '../canvas/LivingScrollCanvas';
import AtlasTreasury from './AtlasTreasury';
import { openAtlasSave, type AtlasScenario } from './atlasSave';
import './atlasCourt.css';

const regions = [
  { id: 'ningyuan', name: '宁远', chapter: '孤城寒甲', x: 61, y: 23 },
  { id: 'yanan', name: '延安', chapter: '饥塬星火', x: 39, y: 43 },
  { id: 'suzhou', name: '苏州', chapter: '锦绣暗蠹', x: 65, y: 57 },
  { id: 'yuegang', name: '月港', chapter: '断帆银潮', x: 64, y: 81 },
] as const;
const modes = [
  { id: 'court', mark: '舆', name: '山河' },
  { id: 'reports', mark: '奏', name: '奏报' },
  { id: 'treasury', mark: '库', name: '钱粮' },
  { id: 'dispatch', mark: '驿', name: '驿程' },
] as const;
const ratios = [[0.25, '二五成'], [0.5, '半数'], [1, '足额']] as const;
type Mode = typeof modes[number]['id'];
type Draft = { policy: string; ratio: number };
const money = new Intl.NumberFormat('zh-CN');
const silver = (amount: number) => money.format(amount) + ' 两';
function dispatchEstimate(order: ActiveEdictOrder) {
  const date = '预计' + formatMingShort(order.etaNextPhaseDay) + '日';
  const tax = order.policyId === 'suzhou_strict_press';
  switch (order.phase) {
    case 'EDICT_IN_TRANSIT': return order.etaHandoffDay
      ? date + '银队启程，预计' + formatMingShort(order.etaHandoffDay) + '日抵府交割' : date + '抵府交割';
    case 'SILVER_IN_TRANSIT': return date + (tax ? '入太仓' : '银抵府库交割');
    case 'CONSTRUCTING': return date + (tax ? '结册起解' : '封报起程');
    case 'REPORT_RETURNING': return date + '回奏到京';
  }
}
const failed: Record<string, string> = {
  VERSION_CONFLICT: '新奏已到，请重阅票拟。',
  ALREADY_ENACTED: '此案已有裁决。',
  INSUFFICIENT_AVAILABLE: '库银不足，请减拟拨额。',
  MUST_VERIFY_BEFORE_PUNISH: '请先核对三证。',
};

export default function AtlasCourt() {
  const [save] = useState(() => openAtlasSave());
  const [scenario, setScenario] = useState<AtlasScenario>(save.active);
  const [saveWarning, setSaveWarning] = useState(save.warning);
  const [restored, setRestored] = useState(save.restored);
  const [region, setRegion] = useState<RegionId>('yanan');
  const [mode, setMode] = useState<Mode>('court');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selectedReport, setSelectedReport] = useState<MemorialEntry | null>(null);
  const [notice, setNotice] = useState('');
  const [latest, setLatest] = useState<{ report: DrumAlertEvent; count: number } | null>(null);
  const [, setVersion] = useState(0);
  const scrollDialog = useRef<HTMLDialogElement>(null);

  const kernel = save.sessions[scenario];
  const snapshot = kernel.buildCourtKnownSnapshot(region);
  const active = mode === 'dispatch' ? kernel.getActiveOrders().reverse() : [];
  const vaultRows = kernel.getVaultRows();
  const taicang = vaultRows.find(vault => vault.id === 'taicang')!;
  const neitang = vaultRows.find(vault => vault.id === 'neitang')!;
  const selected = regions.find(item => item.id === region)!;
  const choice = snapshot.proposals.find(proposal => proposal.policyId === draft?.policy && !proposal.lockedByActiveOrder);
  const preview = draft && choice ? kernel.previewPolicy(region, choice.policyId, draft.ratio) : null;
  const mobilePreview = preview?.policyId === 'suzhou_strict_press' ? preview.summaryLine.split('，')[0]
    : preview && preview.grossAmount > 0 ? '拟拨 ' + silver(preview.grossAmount) : '票拟成数';
  const archive = mode === 'reports' || region === 'suzhou' ? kernel.getMemorialArchive() : [];
  const scroll = cityScrollStateFor(snapshot, archive);

  const refresh = () => setVersion(version => version + 1);

  function commit() {
    setSaveWarning(save.write(scenario));
    setRestored(false);
    refresh();
  }

  function showRegion(id: RegionId) {
    setRegion(id);
    setMode('court');
    setDraft(null);
    setNotice('');
  }

  function openMode(next: Mode) {
    setMode(next);
    setSelectedReport(null);
    setNotice('');
  }

  function openScroll(trigger: HTMLButtonElement, id: RegionId) {
    trigger.focus();
    setRegion(id);
    scrollDialog.current?.showModal();
  }

  function recall(order: ActiveEdictOrder) {
    const result = kernel.requestOrderRecall(order.orderId);
    if (!result.ok) {
      setNotice('此令已过可撤回的驿程。');
      return;
    }
    const refund = result.tier === 'NONE' ? '本令未拨银。'
      : result.tier === 'RESERVED_CANCEL' ? '已解除预留，原库恢复可拨 ' + silver(result.returned) + '。'
      : '退回原库 ' + silver(result.returned) + '，追令损耗 ' + silver(result.loss) + '。';
    setNotice(order.regionTitle + '「' + order.policyTitle + '」已撤回。' + refund);
    commit();
  }

  function advance(days: number) {
    setNotice('');
    for (let step = 0; step < days; step++) {
      const arrived = kernel.advanceDays(1);
      if (arrived.length === 0) continue;
      const lead = arrived.find(report => report.severity === 'crit') ?? arrived.find(report => report.severity === 'warn') ?? arrived[0];
      setLatest({ report: lead, count: arrived.length });
      break;
    }
    commit();
  }

  function enact() {
    if (!choice || !draft) return;
    const result = kernel.enactPolicy(region, choice.policyId, draft.ratio, snapshot.caseVersion);
    setNotice(result.ok ? '旨意已发，候地方回奏。' : failed[result.error] ?? '此案未能颁行。');
    if (result.ok) {
      setDraft(null);
      commit();
    } else refresh();
  }

  function handleDiscrepancy() {
    const result = snapshot.verifiedGuilt
      ? kernel.executeAntiCorruptionClawback(region)
      : kernel.verifyDiscrepancyReport(region);
    setNotice(result.ok ? snapshot.verifiedGuilt ? '赃银已归太仓，可重发赈银。' : '三证对勘，已核实差额。' : '本案尚不能办理。');
    if (result.ok) commit();
    else refresh();
  }

  return <main className="atlas-court">
    <header className="atlas-header">
      <div className="atlas-brand"><span aria-hidden="true">觅</span><div><h1>觅山河</h1><p>崇祯十七年</p></div></div>
      <div className="atlas-date"><span>纪日</span><strong>{formatMingDate(kernel.currentDay)}</strong></div>
      <div className="atlas-header-totals">
        <button type="button" onClick={() => openMode('treasury')}><span>太仓可拨</span><strong>{silver(taicang.available)}</strong></button>
        <button type="button" onClick={() => openMode('treasury')}><span>内帑可拨</span><strong>{silver(neitang.available)}</strong></button>
      </div>
      <label className="atlas-scenario"><span>案卷</span><select value={scenario} title="案卷进度自动保存在当前浏览器" onChange={event => {
        const next = event.currentTarget.value === 'shortfall' ? 'shortfall' : 'normal';
        setScenario(next);
        setSaveWarning(save.write(next));
        setRestored(false);
        showRegion('yanan');
        setLatest(null);
      }}><option value="normal">常卷</option><option value="shortfall">延安查贪</option></select></label>
    </header>

    <div className="atlas-workspace">
      <section className="atlas-map" aria-label="四城舆图">
        <div className="atlas-map-heading"><h2>四城形势</h2>
          {saveWarning && <p className="atlas-save-warning" role="status">{saveWarning}</p>}
        </div>
        <nav className="atlas-modes" aria-label="朝堂册页">{modes.map(item =>
          <button key={item.id} type="button" aria-current={mode === item.id ? 'page' : undefined} onClick={() => openMode(item.id)}>
            <span aria-hidden="true">{item.mark}</span>{item.name}
          </button>
        )}</nav>
        <div className="atlas-geography"><div className="atlas-map-plane">
          <div className="atlas-map-art" aria-hidden="true"/>
          <span className="atlas-map-capital" aria-hidden="true">京师</span>
          {regions.map(city => {
            const state = city.id === region ? snapshot : kernel.buildCourtKnownSnapshot(city.id);
            const concern = state.vitalLamps.find(lamp => lamp.level === 'crit' || lamp.level === 'warn') ?? state.vitalLamps[0];
            return <button className="atlas-marker" data-region={city.id} key={city.id} type="button" style={{ left: city.x + '%', top: city.y + '%' }}
              aria-pressed={region === city.id} aria-label={'调阅' + city.name} onClick={() => showRegion(city.id)}>
              <span className="atlas-marker-pin" data-level={concern.level} aria-hidden="true"/>
              <span><strong>{city.name}</strong><small>{concern.value}</small></span>
            </button>;
          })}
        </div></div>
        <footer className="atlas-map-footer">
          {latest
            ? <button type="button" className="atlas-report-notice" onClick={() => openMode('reports')}><small>急报</small>{latest.report.title}{latest.count > 1 && ' · 同日 ' + latest.count + ' 封'}</button>
            : <span className="atlas-report-notice"><small>{restored ? '已续卷' : '形势'}</small>{snapshot.cityTitle} · {snapshot.vitalLamps[0].value}</span>}
          <div><button type="button" onClick={() => advance(1)}>次日</button><button type="button" onClick={() => advance(5)}>催驿五日 <i aria-hidden="true">›</i></button></div>
        </footer>
      </section>

      <aside className="atlas-paper" aria-label="御前案卷" data-mode={mode}>
        {mode === 'court' && <>
          <header className="atlas-paper-head atlas-paper-head-with-scroll">
            <span>{selected.chapter}</span><h2>{snapshot.cityTitle}</h2><p>{snapshot.citySubtitle}</p>
            <button className="atlas-open-scroll" type="button" aria-haspopup="dialog" onClick={event => openScroll(event.currentTarget, region)}>观卷</button>
          </header>
          <div className="atlas-paper-body" key={region}>
            <div className="atlas-indicators">{snapshot.vitalLamps.slice(0, 2).map(lamp =>
              <div key={lamp.label}><span>{lamp.label}</span><strong data-level={lamp.level}>{lamp.value}</strong></div>
            )}</div>
            <section className="atlas-memorial">
              <div className="atlas-section-title"><h3>{snapshot.folioTitle.split(' · ')[0]}</h3><span>{snapshot.lastArrivedDateText}入档</span></div>
              <p>{snapshot.memorialLine1}</p><p className="atlas-secondary">{snapshot.memorialLine2}</p>
            </section>
            {snapshot.discrepancyCase && <section className="atlas-audit">
              <details><summary>阅三方证据</summary><p>{snapshot.discrepancyCase.governorReport}</p><p>{snapshot.discrepancyCase.censorMemorial}</p><p>{snapshot.discrepancyCase.transitLedger}</p></details>
              <button className="atlas-paper-action" type="button" onClick={handleDiscrepancy}>{snapshot.verifiedGuilt ? '追赃缴回太仓' : '核对三证'}</button>
            </section>}
            <section className="atlas-edicts">
              <div className="atlas-section-title"><h3>内阁票拟</h3><span>{choice ? '预演未入档' : snapshot.countdownText}</span></div>
              {snapshot.proposals.map(proposal =>
                <button type="button" key={proposal.policyId} className="atlas-edict" data-policy={proposal.policyId} disabled={proposal.lockedByActiveOrder}
                  aria-pressed={draft?.policy === proposal.policyId} onClick={() => { setDraft({ policy: proposal.policyId, ratio: 1 }); setNotice(''); }}>
                  <span><strong>{proposal.title}</strong><small>{proposal.lockedByActiveOrder ? proposal.lockLabel : proposal.subtitle}</small></span><i aria-hidden="true">›</i>
                </button>
              )}
              {preview && draft && <div className="atlas-preview">
                <div className="atlas-ratios" aria-label="票拟成数">{ratios.map(([ratio, label]) =>
                  <button type="button" key={ratio} aria-pressed={draft.ratio === ratio} onClick={() => setDraft({ ...draft, ratio })}>{label}</button>)}</div>
                <p>{preview.summaryLine}</p>
              </div>}
            </section>
          </div>
          <footer className="atlas-paper-foot">
            <span role="status" className={choice && !notice ? 'atlas-draft-hint' : undefined}>{notice || (choice ? '核对票拟后颁行' : '请选择一道票拟')}</span>
            {preview && draft && !notice && <label className="atlas-mobile-preview">
              <span>{mobilePreview}</span>
              <select aria-label="票拟成数" value={draft.ratio} onChange={event => setDraft({ ...draft, ratio: Number(event.currentTarget.value) })}>
                {ratios.map(([ratio, label]) => <option key={ratio} value={ratio}>{label}</option>)}
              </select>
            </label>}
            <button type="button" disabled={!preview} onClick={enact}>用印颁行</button>
          </footer>
        </>}

        {mode === 'reports' && <>
          <header className="atlas-paper-head"><span>御前存档</span><h2>奏报</h2><p>依到京日期查阅各府案情</p></header>
          <div className="atlas-paper-body" key={selectedReport ? selectedReport.orderId + '-' + selectedReport.day + selectedReport.title : 'report-index'}>
            {selectedReport ? <>
              <button className="atlas-paper-action" type="button" onClick={() => setSelectedReport(null)}>‹ 奏报目录</button>
              <section className="atlas-report">
                <div className="atlas-section-title"><h3>{selectedReport.title}</h3><span>{selectedReport.dateText}</span></div>
                <p>{selectedReport.detail}</p>
                {selectedReport.caseRecord && <><h3>{selectedReport.caseRecord.policyTitle}</h3><p className="atlas-secondary">{selectedReport.caseRecord.issuedDateText}用印 · {selectedReport.caseRecord.closedDateText}{selectedReport.caseRecord.receivedDateText ? '结册' : '封报'}</p>
                  {selectedReport.caseRecord.receivedDateText && <p className="atlas-secondary">{selectedReport.caseRecord.receivedDateText}入太仓</p>}
                  <dl className="atlas-account">{selectedReport.caseRecord.amounts.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{silver(row.amount)}</dd></div>)}</dl></>}
                <div className="atlas-report-actions">
                  <button className="atlas-paper-action" type="button" onClick={() => showRegion(selectedReport.regionId)}>调阅本府最新奏折 ›</button>
                  <button className="atlas-paper-action" type="button" aria-haspopup="dialog" onClick={event => openScroll(event.currentTarget, selectedReport.regionId)}>展阅本府画卷</button>
                </div>
              </section>
            </> : archive.length === 0 ? <p className="atlas-empty">尚无新报入档。</p> : archive.reverse().map((report, index) =>
              <button type="button" className="atlas-edict" key={report.orderId + '-' + index} onClick={() => setSelectedReport(report)}>
                <span><strong>{regions.find(city => city.id === report.regionId)?.name} · {report.title}</strong><small>{report.dateText}</small></span><i aria-hidden="true">›</i>
              </button>)}
          </div>
        </>}

        {mode === 'treasury' && <AtlasTreasury kernel={kernel} vaultRows={vaultRows} onLedgerChanged={commit} onOpenReport={entry => {
          const report = kernel.getMemorialArchive().find(item => item.orderId === entry.orderId &&
            item.day === entry.arrivedDay && item.title === entry.status);
          if (!report) return;
          openMode('reports');
          setSelectedReport(report);
        }}/>}

        {mode === 'dispatch' && <>
          <header className="atlas-paper-head"><span>传旨与银粮</span><h2>驿程</h2><p>交割、开工与回奏</p></header>
          {notice && <p className="atlas-recall-notice" role="status">{notice}</p>}
          <div className="atlas-paper-body">{active.length ? active.map(order =>
            <section className="atlas-dispatch" key={order.orderId} data-order-id={order.orderId}>
              <div className="atlas-section-title"><h3>{order.regionTitle}</h3><span>{order.phaseLabel}</span></div>
              <p>{order.policyTitle}{order.grossAmount > 0 && ' · ' + silver(order.grossAmount)}</p>
              <p className="atlas-secondary">{formatMingDate(order.issuedDay)}用印</p>
              {order.etaNextPhaseDay > kernel.currentDay && <p className="atlas-secondary">{dispatchEstimate(order)}</p>}
              {order.canRecall && <button className="atlas-recall" type="button" onClick={() => recall(order)}>发金牌追令撤回</button>}
            </section>) : <p className="atlas-empty">尚无在途政令。</p>}</div>
        </>}
      </aside>
    </div>
    {(mode === 'court' || mode === 'reports') && <dialog className="atlas-scroll-dialog" ref={scrollDialog} aria-labelledby="atlas-scroll-title">
      <header className="atlas-scroll-head">
        <h2 id="atlas-scroll-title">{selected.name}画卷</h2><p>{scroll.caption}</p>
        <form method="dialog"><button type="submit">合卷</button></form>
      </header>
      <div className="atlas-scroll-plate" data-phase={scroll.phase}>
        <CityScrollPlate region={region} phase={scroll.phase} loading="lazy"/>
      </div>
    </dialog>}
  </main>;
}
