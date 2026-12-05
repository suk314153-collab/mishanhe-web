import { resolveAsset } from '../resolveAsset';
import { useEffect, useMemo, useState } from 'react';
import type { StormDirector } from '../scenes/campaign/stormDirector';
import type { Arsenal, MilitaryUnit } from '../engine/militaryTraining';
import './spatialPanels.css';
import './stage3Panels.css';

type WarTab = 'draft' | 'drill' | 'reinforce';
const tabs: Array<[WarTab, string]> = [
  ['draft', '州府青壮抽丁'],
  ['drill', '京边四大营实练'],
  ['reinforce', '前线残营补额'],
];

const campNames: Record<string, string> = {
  shuntian: '京师三大营',
  ningyuan: '宁远前锋营',
  xian: '西安秦军营',
  dengzhou: '登州水师营',
  suzhou: '苏州驻营',
  yanan: '延安驻营',
  tianjin: '天津驻营',
  shanhai: '山海关驻营',
};
const campaignCell: Record<string, string> = { shuntian: 'jingshi' };

export function WarCampSpatialPanel({
  training,
  arsenal,
  empireYoungLaborWan,
  reinforcementCityId,
  director,
  onClose,
  onForge,
  onReinforce,
  onDraft = () => {},
  onDrill = () => {},
}: {
  training: Record<string, MilitaryUnit>;
  arsenal: Arsenal;
  empireYoungLaborWan?: number;
  reinforcementCityId?: string;
  director: StormDirector;
  onClose: () => void;
  onForge: () => void;
  onReinforce: (id: string) => void;
  onDispatch?: (id: string) => void;
  onDraft?: (size: number) => void;
  onDrill?: (id: string) => void;
}) {
  const [tab, setTab] = useState<WarTab>('draft');
  const [notice, setNotice] = useState('天下征兵权严归朝廷兵部统辖：每募新丁皆自京畿、秦晋、中原在册青壮丁口实额抽调。');
  const camps = useMemo(() => ['shuntian', 'ningyuan', 'xian', 'dengzhou'].map(id => [id, training[id]] as const).filter(([, unit]) => !!unit), [training]);
  const targets = useMemo(() => {
    const requested = reinforcementCityId && training[reinforcementCityId] ? [reinforcementCityId] : [];
    const priority = ['ningyuan', 'suzhou', 'yanan', 'dengzhou'];
    return [...requested, ...priority.filter(id => id in training && !requested.includes(id))].slice(0, 4);
  }, [reinforcementCityId, training]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const order = (id: string) => {
    const unit = training[id];
    if (!unit) return;
    const result = director.reinforceGarrison(campaignCell[id] ?? id, unit.troops, unit.training);
    if (result.ok) {
      setNotice(`军令 ${result.army.id} 已发：扣候补新丁 500、太仓银 ${result.costWan.toFixed(1)} 万两、京师仓粮 ${result.foodCost} 万石，行军约 ${result.days} 日抵营。`);
      onReinforce(id);
    } else {
      setNotice(
        result.error === 'EN_ROUTE'
          ? '该城补兵队伍已在驿道行军途中，军令不重复签发。'
          : result.error === 'NO_RECRUITS'
            ? '兵部候补新丁池不足 500 人，请先至「州府青壮抽丁」募兵。'
            : result.error === 'NO_GRAIN'
              ? '京师漕仓存粮不足 2 万石，暂缓发兵。'
              : '太仓现银不足 0.5 万两，暂缓拨补。',
      );
    }
  };

  return (
    <section
      className="spatial-panel"
      role="dialog"
      aria-modal="true"
      aria-label="兵部尚书总校场"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
    >
      <div className="spatial-stage war-stage" style={{ backgroundImage: `url('${resolveAsset('/assets/panel_war_forge_bright.jpg')}')` }}>
        <button type="button" className="spatial-close" onClick={onClose}>
          收卷退班 (ESC)
        </button>

        <div className="folio-tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'is-active' : ''}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="war-single-page">
          {tab === 'draft' && (
            <section className="spatial-card war-page">
              <header>
                <small>兵部清册 · 户口青壮联动征募</small>
                <b>候补新丁池与各省青壮兵源核验</b>
              </header>
              <p className="war-stat-banner">
                兵部在册候补新丁：<strong>{(director.world.reinforcementPool ?? 0).toLocaleString()} 人</strong>
                {empireYoungLaborWan !== undefined && (
                  <>　｜　大明在册青壮总劳力：<strong>{empireYoungLaborWan.toFixed(1)} 万人</strong></>
                )}
                　｜　安家银标准：每千丁 1.0 万两
              </p>
              <div className="levy-row-clean">
                {[
                  [3000, '轻度按籍抽丁', '耗太仓安家银 3.0 万两 · 分摊抽调直隶秦晋青壮 0.3 万（不伤农本）'],
                  [5000, '常例募兵入营', '耗太仓安家银 5.0 万两 · 分摊抽调八府青壮 0.5 万充入京营候补'],
                  [10000, '紧急大举抽丁', '耗太仓安家银 10.0 万两 · 抽调青壮 1.0 万（连抽过甚将拉低州府农矿劳力）'],
                ].map(([size, title, sub]) => {
                  const num = size as number;
                  return (
                    <button
                      key={num}
                      type="button"
                      className="levy-card-btn"
                      disabled={director.fiscal.taicangSilver < num / 1000}
                      onClick={() => {
                        const result = director.recruitReinforcements(num);
                        if (result.ok) {
                          onDraft(num);
                          setNotice(`已核发安家银 ${result.costWan.toFixed(1)} 万两，自顺天、开封、西安、太原等府抽调青壮 +${result.recruits.toLocaleString()} 名入候补营！`);
                        } else {
                          setNotice('太仓现银不足，无法核发本次募兵安家银。');
                        }
                      }}
                    >
                      <div className="levy-card-head">
                        <b>征募 {num.toLocaleString()} 名新丁 · {title}</b>
                        <em>安家银 {num / 1000} 万两</em>
                      </div>
                      <small>{sub}</small>
                    </button>
                  );
                })}
              </div>
              <p className="war-notice">{notice}</p>
            </section>
          )}

          {tab === 'drill' && (
            <section className="spatial-card war-page">
              <header>
                <small>京边实练 · 慢训强军（绝无一键秒满）</small>
                <b>四大驻营操练度与武库鸟铳</b>
              </header>
              <div className="base-grid">
                {camps.map(([id, unit]) => (
                  <article key={id}>
                    <b>{campNames[id]}</b>
                    <span>驻军 {unit.troops.toLocaleString()} 人 · 操练度 {unit.training.toFixed(1)} / 100</span>
                    <progress value={unit.training} max="100" />
                    <button type="button" onClick={() => onDrill(id)}>
                      亲临校阅督操（精进七日实练）
                    </button>
                  </article>
                ))}
              </div>
              <p className="war-stat-banner">
                工部现存鸟铳火药：<strong>{arsenal.musketsPowder.toLocaleString()}</strong>　红夷炮车：<strong>{arsenal.heavyCannonsCarts.toLocaleString()}</strong>　
                <button type="button" onClick={onForge}>
                  转赴钦天工部查看产线 →
                </button>
              </p>
            </section>
          )}

          {tab === 'reinforce' && (
            <section className="spatial-card war-page">
              <header>
                <small>前线残营 · 一城一令真实行军</small>
                <b>兵部拨丁补额（抵达后按新老兵比例折算操练度）</b>
              </header>
              <p className="war-notice">{notice}</p>
              <div className="reinforce-grid">
                {targets.map(id => {
                  const unit = training[id];
                  const cell = campaignCell[id] ?? id;
                  const state = director.reinforcementStatus(cell);
                  const shownTroops = state.garrison;
                  const shownTraining = state.training ?? unit.training;
                  const disabled =
                    !!state.army ||
                    (director.world.reinforcementPool ?? 0) < 500 ||
                    director.fiscal.taicangSilver < 0.5 ||
                    (director.economy.city('shuntian')?.foodStore ?? 0) < 2;
                  return (
                    <article key={id}>
                      <b>{campNames[id] ?? '前线驻营'}</b>
                      <span>现额 {shownTroops.toLocaleString()} 人 · 操练 {shownTraining.toFixed(1)}</span>
                      <button type="button" disabled={disabled} onClick={() => order(id)}>
                        {state.army ? `补兵在途行军中 · 剩 ${state.remainingDays} 日` : '签发补额军令 · 500 丁 / 0.5 万两 / 京仓粮 2 万石'}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
