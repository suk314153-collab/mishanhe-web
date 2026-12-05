import { useEffect } from 'react';
import { MING_FOCUSES, startNationalFocus, type FocusTreeState, type MingFocusId } from '../engine/nationalFocusTree';
import './nationalFocus.css';

const branches: Array<{ title: string; subtitle: string; ids: MingFocusId[] }> = [
  {
    title: '中枢政体 · 乾纲与实学互斥',
    subtitle: '重整厂卫严考成，或礼聘实学通钞法（二选一）',
    ids: ['focus_imperial_will', 'focus_strict_kaocheng', 'focus_grand_council', 'focus_scholar_cabinet', 'focus_trade_notes', 'focus_dual_treasury'],
  },
  {
    title: '工战法门 · 军工与三军学说',
    subtitle: '晋铁佛山扩产，车营 / 铁骑 / 福船三学说择一立军',
    ids: ['focus_taiyuan_furnace', 'focus_foshan_wanggong', 'focus_doctrine_firepower', 'focus_doctrine_cavalry', 'focus_doctrine_navy'],
  },
  {
    title: '天朝疆略 · 四方经略次第',
    subtitle: '辽西复土、河套屯垦、闽海招安与藩属朝贡',
    ids: ['focus_liaoxi_plan', 'focus_reclaim_liaoyang', 'focus_nurgan_restored', 'focus_ordos_tuntian', 'focus_pacify_mongols', 'focus_pacify_minhai', 'focus_tributary_order'],
  },
];

const reason: Record<string, string> = {
  FOCUS_ACTIVE: '当前已有国策在推进中（一次专办一策）',
  ALREADY_COMPLETED: '此项国策已颁行天下',
  PREREQUISITE_MISSING: '前置国策尚未完成',
  MUTUALLY_EXCLUSIVE: '与已选定的路线相斥',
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const start = (id: MingFocusId) => {
    const next = structuredClone(state);
    const result = startNationalFocus(next, id);
    if (result.ok) onChange(next);
  };

  return (
    <section
      className="focus-modal"
      role="dialog"
      aria-modal="true"
      aria-label="帝国国策树"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
      onClick={onClose}
    >
      <div className="focus-paper" onClick={e => e.stopPropagation()}>
        <header className="focus-head">
          <div>
            <small>内阁票拟 · 司礼批红 · 六十日成一国策</small>
            <h2>大明中兴国策总谱</h2>
            <p>
              当前进度：{state.active ? `正在推行「${MING_FOCUSES[state.active.id].name}」（余 ${state.active.daysRemaining} 日）` : '待钦定新国策'}　｜　敌国暗策倒计时：后金 {state.laterJin.daysRemaining} 日 · 蒙古 {state.mongols.daysRemaining} 日（每成一策天下烽烟 +5%）
            </p>
          </div>
          <button type="button" className="focus-close" onClick={onClose}>
            收卷 (ESC)
          </button>
        </header>

        <div className="focus-branches">
          {branches.map(branch => (
            <section key={branch.title} className="focus-branch-col">
              <div className="focus-branch-head">
                <h3>{branch.title}</h3>
                <small>{branch.subtitle}</small>
              </div>
              <div className="focus-nodes">
                {branch.ids.map(id => {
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
                    <button
                      type="button"
                      key={id}
                      className={
                        'focus-node ' +
                        (done ? 'is-done ' : activeFocus ? 'is-active ' : exclusiveBlocked ? 'is-excluded ' : locked ? 'is-locked ' : 'is-ready ')
                      }
                      disabled={done || locked}
                      onClick={() => start(id)}
                      title={lockedReason ? reason[lockedReason] : '点击钦定推行此国策（60 日）'}
                    >
                      <div className="focus-node-top">
                        <b>{item.name}</b>
                        <em>
                          {done
                            ? '已颁行'
                            : activeFocus
                              ? `${60 - activeFocus.daysRemaining}/60 日`
                              : exclusiveBlocked
                                ? '已互斥'
                                : prereqMet
                                  ? '可钦定'
                                  : '待前置'}
                        </em>
                      </div>
                      <span className="focus-effect">{item.effect}</span>
                      {!done && !activeFocus && item.prerequisites.length > 0 && (
                        <small className="focus-prereq">
                          需先成：{item.prerequisites.map(x => MING_FOCUSES[x].name).join('、')}
                        </small>
                      )}
                      {activeFocus && <progress value={60 - activeFocus.daysRemaining} max="60" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
