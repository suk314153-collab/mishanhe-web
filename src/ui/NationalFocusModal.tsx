import { useEffect, useState } from 'react';
import { MING_FOCUSES, startNationalFocus, type FocusTreeState, type MingFocusId } from '../engine/nationalFocusTree';
import './nationalFocus.css';

const SPIRIT_NAMES: Partial<Record<MingFocusId, string>> = {
  focus_imperial_will: '厂卫缉贪肃纪',
  focus_strict_kaocheng: '六部严考成法',
  focus_grand_council: '军机直达九边',
  focus_scholar_cabinet: '泰西实学入阁',
  focus_trade_notes: '盐钞通商惠工',
  focus_dual_treasury: '两京度支互济',
  focus_taiyuan_furnace: '晋铁总炉满产',
  focus_foshan_wanggong: '佛山王恭扩线',
  focus_doctrine_firepower: '偏厢车营火海',
  focus_doctrine_cavalry: '关宁铁骑机动',
  focus_doctrine_navy: '福船远洋海权',
  focus_liaoxi_plan: '锦宁督师防线',
  focus_nurgan_restored: '奴儿干都司重开',
};

const reasonText: Record<string, string> = {
  FOCUS_ACTIVE: '当前已有国策在推进中（一次专办一策）',
  ALREADY_COMPLETED: '此项国策已颁行天下',
  PREREQUISITE_MISSING: '前置节点尚未完成',
  MUTUALLY_EXCLUSIVE: '与已选定的治国路线互斥锁死',
};

export function NationalFocusModal({
  state,
  onChange,
  onClose,
}: {
  state: FocusTreeState;
  onChange: (next: FocusTreeState) => void;
  onClose: () => void;
}) {
  const [mobileTab, setMobileTab] = useState<0 | 1 | 2>(0);
  const [inspectId, setInspectId] = useState<MingFocusId>(state.active?.id ?? 'focus_scholar_cabinet');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const start = (id: MingFocusId) => {
    setInspectId(id);
    const next = structuredClone(state);
    const result = startNationalFocus(next, id);
    if (result.ok) onChange(next);
  };

  const renderNode = (id: MingFocusId) => {
    const item = MING_FOCUSES[id];
    const activeFocus = state.active?.id === id ? state.active : undefined;
    const done = state.completed.includes(id);
    const prereqMet = item.prerequisites.every(x => state.completed.includes(x));
    const exclusiveBlocked = !!item.mutuallyExclusive?.some(x => state.completed.includes(x) || state.active?.id === x);
    const locked = !done && !activeFocus && (!!state.active || !prereqMet || exclusiveBlocked);
    const lockedReason = exclusiveBlocked
      ? 'MUTUALLY_EXCLUSIVE'
      : !prereqMet
        ? 'PREREQUISITE_MISSING'
        : state.active
          ? 'FOCUS_ACTIVE'
          : '';

    return (
      <div
        key={id}
        className={
          'focus-node ' +
          (inspectId === id ? 'is-inspected ' : '') +
          (done ? 'is-done ' : activeFocus ? 'is-active ' : exclusiveBlocked ? 'is-excluded ' : locked ? 'is-locked ' : 'is-ready ')
        }
        onMouseEnter={() => setInspectId(id)}
        onClick={() => setInspectId(id)}
      >
        <div className="focus-node-top">
          <b>{item.name}</b>
          <em>
            {done
              ? '已颁行'
              : activeFocus
                ? `${60 - activeFocus.daysRemaining}/60日`
                : exclusiveBlocked
                  ? '互斥锁死'
                  : prereqMet
                    ? '60日'
                    : '待前置'}
          </em>
        </div>
        <span className="focus-effect">{item.effect}</span>
        {activeFocus && <progress value={60 - activeFocus.daysRemaining} max="60" />}
        {!done && !activeFocus && !exclusiveBlocked && (
          <button
            type="button"
            className="focus-enact-btn"
            disabled={locked}
            title={lockedReason ? reasonText[lockedReason] : '钦定推行此项国策'}
            onClick={e => {
              e.stopPropagation();
              start(id);
            }}
          >
            {prereqMet ? (state.active ? '他策推进中' : '朱批钦定推行') : `需先成：${item.prerequisites.map(p => MING_FOCUSES[p].name).join('、')}`}
          </button>
        )}
      </div>
    );
  };

  const inspected = MING_FOCUSES[inspectId];
  const earnedSpirits = state.completed.map(id => SPIRIT_NAMES[id]).filter(Boolean);

  return (
    <section
      className="focus-modal"
      role="dialog"
      aria-modal="true"
      aria-label="帝国国策拓扑总谱"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
      onClick={onClose}
    >
      <div className="focus-paper" onClick={e => e.stopPropagation()}>
        <header className="focus-head">
          <div className="focus-head-main">
            <small>内阁票拟 · 司礼批红 · 三脉递进与路线互斥国策谱（每策 60 日）</small>
            <h2>大明中兴国策总谱</h2>
            <div className="focus-spirits-bar">
              <span className="spirit-tag is-warn">国运警兆：太仓五月生死线</span>
              <span className="spirit-tag">敌国暗策：后金 {state.laterJin.daysRemaining}日 · 蒙古 {state.mongols.daysRemaining}日</span>
              {earnedSpirits.map(sp => (
                <span key={sp} className="spirit-tag is-buff">国运加成：{sp}</span>
              ))}
            </div>
          </div>
          <aside className="focus-inspector">
            <small>票拟详单 · {inspected.name}</small>
            <p>{inspected.effect}</p>
          </aside>
          <button type="button" className="focus-close" onClick={onClose}>
            收卷 (ESC)
          </button>
        </header>

        <nav className="focus-mobile-tabs" aria-label="手机横屏国策分卷">
          <button type="button" className={mobileTab === 0 ? 'is-active' : ''} onClick={() => setMobileTab(0)}>
            中枢政体树（二线互斥）
          </button>
          <button type="button" className={mobileTab === 1 ? 'is-active' : ''} onClick={() => setMobileTab(1)}>
            军工与三军学说树
          </button>
          <button type="button" className={mobileTab === 2 ? 'is-active' : ''} onClick={() => setMobileTab(2)}>
            天朝四方疆略树
          </button>
        </nav>

        <div className="focus-branches">
          {/* Branch 1: Dual Mutually Exclusive Central Politics Tree */}
          <section className={'focus-branch-col ' + (mobileTab === 0 ? 'is-mobile-on' : '')}>
            <div className="focus-branch-head">
              <h3>中枢政体 · 乾纲厂卫与东林实学</h3>
              <small>两条路线彻底互斥，择一立朝纲</small>
            </div>
            <div className="focus-mutex-banner">
              <span>乾纲厂卫线</span>
              <b>◄══ 路线互斥 ! ══►</b>
              <span>实学众正线</span>
            </div>
            <div className="focus-dual-lanes">
              <div className="focus-lane">
                {renderNode('focus_imperial_will')}
                <i className="tree-arrow" aria-hidden="true">↓</i>
                {renderNode('focus_strict_kaocheng')}
                <i className="tree-arrow" aria-hidden="true">↓</i>
                {renderNode('focus_grand_council')}
              </div>
              <div className="focus-lane">
                {renderNode('focus_scholar_cabinet')}
                <i className="tree-arrow" aria-hidden="true">↓</i>
                {renderNode('focus_trade_notes')}
                <i className="tree-arrow" aria-hidden="true">↓</i>
                {renderNode('focus_dual_treasury')}
              </div>
            </div>
          </section>

          {/* Branch 2: Industrial Chain + 3-Way Doctrine Fork */}
          <section className={'focus-branch-col ' + (mobileTab === 1 ? 'is-mobile-on' : '')}>
            <div className="focus-branch-head">
              <h3>工战法门 · 军工扩产与三军学说</h3>
              <small>先筑晋铁佛山军工，再择一立军魂</small>
            </div>
            <div className="focus-lane">
              {renderNode('focus_taiyuan_furnace')}
              <i className="tree-arrow" aria-hidden="true">↓</i>
              {renderNode('focus_foshan_wanggong')}
            </div>
            <div className="focus-mutex-banner is-compact">
              <b>▼ 三军学说 · 三选一互斥 ▼</b>
            </div>
            <div className="focus-lane">
              {renderNode('focus_doctrine_firepower')}
              {renderNode('focus_doctrine_cavalry')}
              {renderNode('focus_doctrine_navy')}
            </div>
          </section>

          {/* Branch 3: Three Theatre Chains */}
          <section className={'focus-branch-col ' + (mobileTab === 2 ? 'is-mobile-on' : '')}>
            <div className="focus-branch-head">
              <h3>天朝疆略 · 辽西、漠南与闽海</h3>
              <small>三条战区经略树可自由穿插推进</small>
            </div>
            <div className="focus-subchain">
              <span className="subchain-label">辽东复土链</span>
              {renderNode('focus_liaoxi_plan')}
              <i className="tree-arrow" aria-hidden="true">↓</i>
              {renderNode('focus_reclaim_liaoyang')}
              <i className="tree-arrow" aria-hidden="true">↓</i>
              {renderNode('focus_nurgan_restored')}
            </div>
            <div className="focus-dual-lanes" style={{ marginTop: 6 }}>
              <div className="focus-lane">
                <span className="subchain-label">塞北屯抚链</span>
                {renderNode('focus_ordos_tuntian')}
                <i className="tree-arrow" aria-hidden="true">↓</i>
                {renderNode('focus_pacify_mongols')}
              </div>
              <div className="focus-lane">
                <span className="subchain-label">洋市朝贡链</span>
                {renderNode('focus_pacify_minhai')}
                <i className="tree-arrow" aria-hidden="true">↓</i>
                {renderNode('focus_tributary_order')}
              </div>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
