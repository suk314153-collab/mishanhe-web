import { useState, type SyntheticEvent } from 'react';
import { formatMingDate, formatMingShort, type TaicangSeasonLedger } from '../core';

const money = new Intl.NumberFormat('zh-CN');

function showOpenedDetails(event: SyntheticEvent<HTMLDetailsElement>) {
  if (event.currentTarget.open) event.currentTarget.querySelector('summary')?.scrollIntoView({ block: 'start' });
}

interface AtlasSeasonLedgerProps {
  ledgers: TaicangSeasonLedger[];
  onOpenReport: (report: TaicangSeasonLedger['reports'][number]) => void;
}

export default function AtlasSeasonLedger({ ledgers, onOpenReport }: AtlasSeasonLedgerProps) {
  const [selectedDay, setSelectedDay] = useState('current');
  const season = ledgers.find(ledger => String(ledger.firstDay) === selectedDay) ?? ledgers[0];
  const { closing, movements, reports, waiting } = season;
  const income = movements.filter(movement => movement.delta > 0).reduce((sum, movement) => sum + movement.delta, 0);
  const outgo = movements.filter(movement => movement.delta < 0).reduce((sum, movement) => sum - movement.delta, 0);
  const balances = [['期初实存', season.openingCash], ['本期入库', income], ['本期出库', outgo],
    [season.closed ? '封账实存' : '今日实存', closing.actual], ['预留', closing.reserved], ['可拨', closing.available]] as const;

  return <div className="atlas-paper-body atlas-season" data-closed={season.closed}>
    <div className="atlas-season-selector">
      <select aria-label="查阅季账" value={selectedDay} onChange={event => setSelectedDay(event.target.value)}>
        <option value="current">本季在录</option>
        {ledgers.slice(1).map(ledger => <option key={ledger.firstDay} value={ledger.firstDay}>{formatMingDate(ledger.lastDay, false)}封账</option>)}
      </select>
      <p>{formatMingDate(season.firstDay, false)} 至 {formatMingShort(season.lastDay)}</p>
    </div>
    <dl className="atlas-season-balances">
      {balances.map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{money.format(amount)}</dd></div>)}
    </dl>
    <details className="atlas-vault-detail atlas-season-movements" key={season.firstDay + '-cash'} onToggle={showOpenedDetails}>
      <summary>逐笔收支 · {movements.length} 笔</summary>
      {movements.length === 0 ? <p className="atlas-secondary">本期暂无入库或出库。</p> :
        <ul className="atlas-season-entries">{movements.map((entry, index) => <li key={index}>
          <span><strong>{entry.title}</strong><small>{formatMingShort(entry.day)} · {entry.kind}</small></span>
          <span className="atlas-season-amount">{entry.delta > 0 ? '+' : '−'}{money.format(Math.abs(entry.delta))}</span>
        </li>)}</ul>}
    </details>
    <details className="atlas-vault-detail atlas-season-reports" key={season.firstDay + '-reports'} onToggle={showOpenedDetails}>
      <summary>四城奏报 · 到 {reports.length} · 待 {waiting.length}</summary>
      <p className="atlas-secondary">太仓按入库日记银，奏报按到京日入档。</p>
      {reports.length === 0 && waiting.length === 0 && <p className="atlas-secondary">本期暂无结案或待报。</p>}
      <ul className="atlas-season-entries">
        {reports.map(report => <li key={report.orderId + report.arrivedDay + report.status}>
          <button type="button" onClick={() => onOpenReport(report)}>
            <strong>{report.title} · {report.status}</strong>
            <small>{formatMingShort(report.closedDay)}结册 · {formatMingShort(report.arrivedDay)}到京</small>
          </button>
        </li>)}
        {waiting.map(order => <li key={order.orderId}><span>{order.title}</span>
          <span>{order.treasuryReceived ? '已入库 · 候报' : order.expectedTaxTransit ? '预计京解在途' : '候报'}</span>
        </li>)}
      </ul>
    </details>
  </div>;
}
