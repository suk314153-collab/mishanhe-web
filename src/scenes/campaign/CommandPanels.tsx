import { useEffect, useState } from 'react';
import type { SpriteUrls } from '../spriteAtlas';
import { nodeById } from '../warZoneData';
import { MIN_FLEET, UNIT_NAME, total, troops, troopsText, type Troops, type UnitKind } from './armySystem';
import { INDUSTRY_COST, TECH_COST, TECH_INFO, type StormDirector, type TechTrack } from './stormDirector';

const KINDS: UnitKind[] = ['foot', 'horse', 'navy'];
const wan = (n: number) => (n / 10000).toFixed(n % 10000 ? 1 : 0);

/** 城市小卷里的「驻军 · 调兵 · 扩产」 */
export function GarrisonSection({ director, cell, onStartDispatch, onUpgradeIndustry }: { director: StormDirector; cell: string; onStartDispatch: (t: Troops) => void; onUpgradeIndustry?: (cell: string) => unknown }) {
  const g = director.garrisonOf(cell);
  const [pick, setPick] = useState<Record<UnitKind, 0 | 0.5 | 1>>({ foot: 0, horse: 0, navy: 0 });
  const [open, setOpen] = useState(false);
  const can = director.canCommand(cell);
  const send = troops(...KINDS.map(k => Math.round(g[k] * pick[k] / 500) * 500) as [number, number, number]);
  const industry = director.industryOf(cell);
  const cash = director.cash();
  const seaHint = ['lvshun', 'dengzhou', 'suzhou', 'yuegang'].includes(cell) && send.navy < MIN_FLEET;
  return (
    <div className="cmd-section">
      {total(g) > 0 && <p className="cmd-garrison"><b>驻军</b>{KINDS.map(kind => <span key={kind} className="cmd-unit">{UNIT_NAME[kind]} {wan(g[kind])}万</span>)}</p>}
      {can && !open && <button type="button" className="cmd-btn" data-cmd="open-dispatch" onClick={() => setOpen(true)}>调兵</button>}
      {can && open && (
        <div className="cmd-dispatch">
          {KINDS.filter(k => g[k] > 0).map(k => (
            <div key={k} className="cmd-row">
              <span className="cmd-kind">{UNIT_NAME[k]} {wan(g[k])}万</span>
              <span className="cmd-seg" role="group" aria-label={UNIT_NAME[k] + '调出数量'}>
                {([0, 0.5, 1] as const).map(v => (
                  <button key={v} type="button" className={pick[k] === v ? 'is-on' : ''} data-pick={k + '-' + v} onClick={() => setPick(p => ({ ...p, [k]: v }))}>{v === 0 ? '不调' : v === 0.5 ? '半数' : '全部'}</button>
                ))}
              </span>
            </div>
          ))}
          <div className="cmd-actions">
            <button type="button" className="cmd-btn is-primary" data-cmd="pick-target" disabled={total(send) <= 0} onClick={() => onStartDispatch(send)}>
              选目的地{total(send) > 0 ? `（${wan(total(send))}万）` : ''}
            </button>
            <button type="button" className="cmd-btn is-ghost" onClick={() => setOpen(false)}>罢</button>
          </div>
          {seaHint && <small className="cmd-sea-hint">海路须编入水师（≥0.1万），纯步骑仅可走陆路</small>}
        </div>
      )}
      {industry && (
        <button type="button" className="cmd-industry" data-cmd="industry" disabled={industry.level >= industry.maxLevel || cash < INDUSTRY_COST} onClick={() => onUpgradeIndustry?.(cell) ?? director.upgradeIndustry(cell)}>
          <span>投资扩产 · {industry.label}　{industry.level}/2 级</span>
          <small>{industry.level >= 2 ? '已扩至满级' : industry.level === 1 && industry.techTier === 0 ? `升 2 级须先试作【${TECH_INFO[industry.track].name}】·受该格物每期 +25% 加成` : `需银 ${wan(INDUSTRY_COST)} 万两 · 受【${TECH_INFO[industry.track].name}】加成（当前 ${industry.techTier} 期）${cash < INDUSTRY_COST ? '（国库不足）' : ''}`}</small>
        </button>
      )}
    </div>
  );
}

/** 选目的地时浮在地图上方的一行提示 */
export function TargetHint({ from, send, count, onCancel }: { from: string; send: Troops; count: number; onCancel: () => void }) {
  const seaHint = ['lvshun', 'dengzhou', 'suzhou', 'yuegang'].includes(from) && send.navy < MIN_FLEET;
  return (
    <div className="cmd-hint" onPointerDown={e => e.stopPropagation()}>
      <span>调{nodeById(from)?.name}{troopsText(send)}：{seaHint ? '海路须编入水师（≥0.1万），纯步骑仅可走陆路；' : ''}点亮起的城池为目的地（{count} 处可达）</span>
      <button type="button" data-cmd="cancel-target" onClick={onCancel}>取消</button>
    </div>
  );
}

/** 右下角「天工格物」入口与面板（结算走内核 upgradeTechnology） */
export function TianGong({ director, sprites, hidden, onUpgrade, onOpenChange }: { director: StormDirector; sprites: SpriteUrls; hidden: boolean; onUpgrade?: (track: TechTrack) => unknown; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const tech = director.engine.getTechnology();
  const cash = director.cash();
  useEffect(() => { if (hidden && open) { setOpen(false); onOpenChange?.(false); } }, [hidden, onOpenChange, open]);
  if (hidden) return null;
  return (
    <>
      <button type="button" className="tg-entry" data-cmd="tiangong" aria-expanded={open} onPointerDown={e => e.stopPropagation()} onClick={() => setOpen(o => { onOpenChange?.(!o); return !o; })}>
        {sprites.techCraft && <img src={sprites.techCraft} alt="" draggable={false} />}
        <span>天工格物</span>
      </button>
      <aside className={'tg-panel' + (open ? ' is-open' : '')} aria-hidden={!open} onPointerDown={e => e.stopPropagation()} onWheel={e => e.stopPropagation()}>
        <div className="tg-paper">
          <header>
            <h3>天工格物</h3>
            <small>现银 {wan(cash)} 万两 · 每期试作 {wan(TECH_COST)} 万两</small>
            <button type="button" onClick={() => { setOpen(false); onOpenChange?.(false); }}>合卷</button>
          </header>
          {(Object.keys(TECH_INFO) as TechTrack[]).map(track => {
            const info = TECH_INFO[track];
            const tier = tech[track];
            return (
              <div key={track} className="tg-row" data-track={track}>
                {sprites[info.sprite] && <img src={sprites[info.sprite]} alt="" draggable={false} />}
                <div className="tg-text">
                  <b>{info.name}</b>
                  <span className="tg-tier" aria-label={`第 ${tier} 期`}>{[1, 2, 3].map(i => <i key={i} className={i <= tier ? 'is-on' : ''} />)}</span>
                  <small>{info.effect}</small>
                </div>
                <button type="button" data-tech={track} disabled={tier >= 3 || cash < TECH_COST} onClick={() => onUpgrade?.(track) ?? director.upgradeTech(track)}>
                  {tier >= 3 ? '已成' : '试作'}
                </button>
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
