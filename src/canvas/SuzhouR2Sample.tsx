import { useState, type CSSProperties } from 'react';
import type { CourtKnownSnapshot, ImperialMacroSummary, PreviewOutcome } from '../core/types';
import './suzhouR2Sample.css';

const plate = new URL('../../docs/target/ART-STYLE-SUZHOU_R2_1734x780.png', import.meta.url).href;
const riverPolicy = 'suzhou_defer_arrears';
const taxPolicy = 'suzhou_strict_press';
const money = (amount: number) => amount.toLocaleString('en-US');

interface SampleProps {
  scale: number;
  stageRef: React.Ref<HTMLDivElement>;
  snapshot: CourtKnownSnapshot;
  macro: ImperialMacroSummary;
  selected: string | null;
  preview: PreviewOutcome | null;
  sealed: boolean;
  registered: boolean;
  date: string;
  notice: string;
  onSelect: (policy: string) => void;
  onSeal: () => void;
  onAdvance: () => void;
  onReturn: () => void;
}

export function SuzhouR2Sample(p: SampleProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const phase = p.registered ? 'SETTLED' : p.sealed ? 'COMMITTED' : p.selected ? 'PREVIEW' : 'IDLE';
  const river = p.selected === riverPolicy;
  const scale = p.scale * 2;
  const proposal = p.snapshot.proposals.find(item => item.policyId === p.selected);
  const latestReport = p.snapshot.registeredSnapshots.at(-1);
  const phaseText = {
    IDLE: '尚未票拟',
    PREVIEW: '票拟预演',
    COMMITTED: '已发令 · 候报',
    SETTLED: river ? '回奏抵京 · 圩岸告成' : '回奏抵京 · 欠银已解',
  }[phase];
  let detail = '选右侧一签，核对拟拨与民生取舍。';
  let guidance = '';
  if (p.registered) {
    detail = river ? '圩岸已修，临河机坊复织。' : '欠银已解，已有织户质机歇业。';
    guidance = '点右签「奏报」核对账目。';
    if (reportOpen && latestReport) {
      detail = p.snapshot.memorialLine2;
      guidance = (river ? '机坊复织' : '部分织户歇业') + ' · 到京 ' + latestReport.arrivedDateText;
    }
  } else if (p.sealed) {
    detail = reportOpen ? '回奏尚未入档。' : river ? '银额已预留，河工仍候回奏。' : '催解旨已发，实收仍候回奏。';
    guidance = '点右签「进五日」继续候报。';
  } else if (reportOpen) {
    detail = '回奏尚未入档。';
  } else if (p.preview) {
    detail = river ? '通漕复织可期，本季京解后移。' : '太仓可补边饷，小户有歇机之虞。';
  }
  const terms = p.preview && (river
    ? '拟缓征 ' + money(p.preview.grossAmount) + ' 两　太仓可拨 ' + p.preview.macroTaicangAfterWan.toFixed(1) + ' 万两'
    : p.preview.summaryLine);

  return <main className="r2-viewport">
    <div className="r2-frame" style={{ width: 867 * scale, height: 390 * scale }}>
      <div className="r2-stage" ref={p.stageRef} data-phase={phase} style={{
        transform: scale === 1 ? undefined : 'scale(' + scale + ')', '--r2-plate': 'url("' + plate + '")',
      } as CSSProperties}>
        <div className="r2-scroll" aria-hidden="true">
          {river && (phase === 'PREVIEW' || phase === 'SETTLED') &&
            <div className="r2-river-layer"><div className="r2-river-plate"/></div>}
        </div>
        <div className="r2-paper" aria-hidden="true"/>
        <div className="r2-top r2-beam" aria-hidden="true"/>
        <div className="r2-bottom r2-beam" aria-hidden="true"/>
        <p className="r2-date">{p.date}</p>
        <span className="r2-urgent" aria-hidden="true"/>
        <button className="r2-return" data-hotzone="r2-overview" aria-label="合卷，返回总览" onClick={p.onReturn}>
          <span className="r2-copper" aria-hidden="true"/>
        </button>

        <section className="r2-book" aria-label="苏州河工奏疏">
          <p className="r2-heading">工部题本</p>
          <h1>苏州河工</h1>
          <p className="r2-ledger">太仓可拨 <strong>{p.macro.taicangLiquidWan.toFixed(1)}</strong> 万两　内帑 <strong>{p.macro.neitangLiquidWan.toFixed(1)}</strong> 万两</p>
          <p className="r2-memorial">河淤阻漕，织户待粮。<br/>请留民力浚河，接续机坊。</p>
          <h2 className="r2-status" role="status" data-r2-status>{phaseText}</h2>
          {p.selected && <p className="r2-decision">
            {phase === 'PREVIEW' && <span className="r2-tick" aria-hidden="true">✓</span>}
            {river ? '宽限欠银，先浚河道' : '严旨追比，督解欠银'}
          </p>}
          <p className="r2-detail">{detail}{guidance && <><br/>{guidance}</>}</p>
          {!p.notice && phase === 'PREVIEW' && <p className="r2-terms">{terms}</p>}
          {p.notice && <p className="r2-note" role="alert">{p.notice}</p>}
        </section>

        <button className="r2-tab r2-tab-one" data-hotzone="r2-relief" aria-pressed={river}
          disabled={p.sealed} onClick={() => { setReportOpen(false); p.onSelect(riverPolicy); }}><span>宽限</span></button>
        <button className="r2-tab r2-tab-two" data-hotzone="r2-tax" aria-pressed={p.selected === taxPolicy}
          disabled={p.sealed} onClick={() => { setReportOpen(false); p.onSelect(taxPolicy); }}><span>严催</span></button>
        <button className="r2-tab r2-tab-three" data-hotzone="r2-advance" data-next={phase === 'COMMITTED'} disabled={!p.sealed || p.registered}
          onClick={p.onAdvance}><span>进五日</span></button>
        <button className="r2-tab r2-tab-four" data-hotzone="r2-report" data-next={phase === 'SETTLED'} aria-pressed={reportOpen}
          onClick={() => setReportOpen(!reportOpen)}><span>奏报</span></button>

        <button className="r2-seal" data-hotzone="r2-seal" disabled={p.sealed || !p.preview || !proposal || proposal.lockedByActiveOrder}
          onClick={() => { setReportOpen(false); p.onSeal(); }}>
          <span className="r2-imprint" aria-hidden="true"/>
          <span className="r2-seal-caption">{p.sealed ? '已用印' : '用印颁行'}</span>
        </button>
      </div>
    </div>
  </main>;
}
