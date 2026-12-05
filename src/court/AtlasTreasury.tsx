import { useRef, useState } from 'react';
import type { GovernanceKernel, TaicangSeasonLedger, VaultRow } from '../core';
import AtlasSeasonLedger from './AtlasSeasonLedger';
import './atlasTreasury.css';

const transferLimit = 6000;
const silver = new Intl.NumberFormat('zh-CN');

interface AtlasTreasuryProps {
  kernel: GovernanceKernel;
  vaultRows: VaultRow[];
  onLedgerChanged: () => void;
  onOpenReport: (report: TaicangSeasonLedger['reports'][number]) => void;
}

export default function AtlasTreasury({ kernel, vaultRows, onLedgerChanged, onOpenReport }: AtlasTreasuryProps) {
  const [drafting, setDrafting] = useState(false);
  const [receipt, setReceipt] = useState('');
  const [viewSeason, setViewSeason] = useState(false);
  const draftButton = useRef<HTMLButtonElement>(null);
  const macro = kernel.getImperialMacroSummary();
  const quote = kernel.previewNeitangTransfer(transferLimit);
  const liaoxiangShare = Math.round(macro.liaoxiangAnnualWan * 100 / macro.annualRevenueWan);

  function confirmTransfer() {
    if (!drafting || !quote.amount) return;
    const result = kernel.transferNeitangToTaicang(quote.amount);
    setReceipt(result.ok ? `已拨 ${silver.format(result.transferred)} 两入太仓。` : '拨补未成，请核对内帑可拨。');
    if (result.ok) onLedgerChanged();
    setDrafting(false);
    draftButton.current?.focus();
  }

  return <>
    <header className="atlas-paper-head atlas-paper-head-with-scroll">
      <span>户部</span><h2>{viewSeason ? '太仓季账' : '钱粮'}</h2><p>现银以两计</p>
      <button type="button" className="atlas-open-scroll" onClick={() => setViewSeason(!viewSeason)}>{viewSeason ? '钱粮' : '季账'}</button>
    </header>
    {viewSeason ? <AtlasSeasonLedger ledgers={kernel.getTaicangSeasonLedgers()} onOpenReport={onOpenReport}/> : <>
    <div className="atlas-paper-body atlas-treasury-body">
      <section className="atlas-treasury-pressure" aria-labelledby="atlas-treasury-pressure-title">
        <div className="atlas-section-title">
          <h3 id="atlas-treasury-pressure-title">岁额与仓粮</h3><span>开局标定</span>
        </div>
        <dl className="atlas-treasury-baseline">
          <div><dt>账面岁入</dt><dd><strong>{macro.annualRevenueWan}</strong> 万两</dd></div>
          <div><dt>辽饷岁支</dt><dd><strong>{macro.liaoxiangAnnualWan}</strong> 万两</dd></div>
          <div><dt>京通仓粮</dt><dd><strong>{macro.jingtongGrainWanShi}</strong> 万石</dd></div>
        </dl>
        <p className="atlas-liaoxiang-share">辽饷约占账面岁入 <strong>{liaoxiangShare}%</strong></p>
      </section>
      <section className="atlas-transfer" aria-labelledby="atlas-transfer-title">
        <div className="atlas-section-title">
          <h3 id="atlas-transfer-title">内帑拨补太仓</h3>
          {macro.neitangShirkingLevel > 0 && <span>已动支 {macro.neitangShirkingLevel} 次</span>}
        </div>
        <p className="atlas-transfer-impact">常规催解 <strong>{quote.efficiencyBefore}%</strong>
          {drafting && quote.efficiencyAfter < quote.efficiencyBefore && <><span> → </span><strong>{quote.efficiencyAfter}%</strong></>}
          {drafting && quote.efficiencyAfter === quote.efficiencyBefore && <span> · 已至下限</span>}
        </p>
        <p role="status" className="atlas-transfer-status">
          {drafting ? <>拟拨 <strong>{silver.format(quote.amount)} 两</strong>，用印后即时入账。</>
            : receipt || (quote.amount > 0 ? '内帑可应急拨补，动支会影响常规催解。' : '内帑已无可拨银。')}
        </p>
      </section>
      <details className="atlas-vault-detail">
        <summary>九库实存、预留与可拨</summary>
        <p className="atlas-secondary">地方库按最近回奏列示。</p>
        <table className="atlas-ledger"><thead><tr><th scope="col">库目</th><th scope="col">实存</th><th scope="col">预留</th><th scope="col">可拨</th></tr></thead><tbody>
          {vaultRows.map(vault => <tr key={vault.id} data-vault={vault.id}>
            <th scope="row">{vault.title}</th><td>{silver.format(vault.actual)}</td><td>{silver.format(vault.reserved)}</td><td>{silver.format(vault.available)}</td>
          </tr>)}
        </tbody></table>
      </details>
    </div>
    <footer className="atlas-paper-foot atlas-transfer-foot">
      <button ref={draftButton} className={drafting ? 'atlas-transfer-cancel' : 'atlas-transfer-open'} type="button"
        disabled={!drafting && !quote.amount} onClick={() => { setDrafting(!drafting); setReceipt(''); }}>
        {drafting ? '撤回票拟' : '拟拨内帑'}
      </button>
      {drafting ? <button className="atlas-transfer-confirm" type="button" onClick={confirmTransfer} disabled={!quote.amount}>用印拨补</button>
        : quote.amount > 0 && <span>可拟拨 {silver.format(quote.amount)} 两</span>}
    </footer>
    </>}
  </>;
}
