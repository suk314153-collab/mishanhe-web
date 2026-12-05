import { resolveAsset } from '../resolveAsset';
import { useEffect, useState } from 'react';
import {
  CABINET_FACTION_LABELS,
  COURT_FACTION_LABELS,
  OFFICE_POWERS,
  OFFICE_TITLES,
  TAX_POLICY_INFO,
  cabinetModifiers,
  nextCabinetCandidate,
  officerDisplayName,
  officerStats,
  publicSupportOutcome,
  revealCabinetIntegrity,
  type FamilyState,
  type ImperialOfficer,
  type OfficeId,
  type ReformId,
  type ReformState,
  type TaxRatePolicy,
} from '../engine/imperialCabinet';
import type { FiscalState } from '../engine/mingFiscalModel';
import type { FactionId } from '../scenes/campaign/courtPolitics';
import type { StormDirector } from '../scenes/campaign/stormDirector';
import './spatialPanels.css';

const FAMILY_ACTIONS: Array<{ key: keyof Omit<FamilyState, 'publicSupport'>; label: string; hint: string }> = [
  { key: 'liaoxiZuWu', label: '辽西祖吴 · 犒赏安边', hint: '耗 1.5 万两 · 关宁军心 +6' },
  { key: 'jiangnanQianXu', label: '江南钱徐 · 勒限清丈', hint: '追缴隐田折银 +2.5 万两' },
  { key: 'minhaiZheng', label: '闽海郑氏 · 发引抽税', hint: '收洋市船引银 +2.2 万两' },
  { key: 'shanxiFanWang', label: '山陕范氏 · 严缉私铁', hint: '罚没走私赎银 +2.8 万两' },
];

export function ImperialCourtSpatialPanel({
  director,
  cabinet,
  onAppoint,
  onCabinetReplaceAll,
  taxPolicy = 'standard',
  onTaxPolicyChange,
  onDispatchGovernor,
  onOpenForge,
  fiscal,
  reforms,
  onClose,
  onReform,
  onCutClan,
  onPurgeGhost,
}: {
  director: StormDirector;
  cabinet: Record<OfficeId, ImperialOfficer>;
  onAppoint?: (officer: ImperialOfficer) => void;
  onCabinetReplaceAll?: (next: Record<OfficeId, ImperialOfficer>) => void;
  taxPolicy?: TaxRatePolicy;
  onTaxPolicyChange?: (policy: TaxRatePolicy) => void;
  onDispatchGovernor?: (cityId: string, governorName: string) => void;
  onOpenForge?: () => void;
  fiscal: FiscalState;
  reforms: Record<ReformId, ReformState>;
  onClose: () => void;
  onReform: (id: ReformId) => void;
  onCutClan: () => void;
  onPurgeGhost: () => void;
}) {
  const [mobileTab, setMobileTab] = useState<'roster' | 'policy'>('roster');
  const [notice, setNotice] = useState('中枢六部铨选：八席堂官具「治政·统兵·智略·清廉」四维并各掌专属部务，未知清廉可遣锦衣卫暗查。');
  const [families, setFamilies] = useState<FamilyState>({
    liaoxiZuWu: 55,
    jiangnanQianXu: 48,
    minhaiZheng: 52,
    shanxiFanWang: 42,
    publicSupport: 58,
  });
  const [familyCooldown, setFamilyCooldown] = useState<Record<string, number>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const offices = Object.values(cabinet);
  const mods = cabinetModifiers(cabinet);

  const rotateMinister = (current: ImperialOfficer) => {
    const candidate = nextCabinetCandidate(current);
    const st = officerStats(candidate);
    onAppoint?.(candidate);
    setNotice(
      `吏部奉旨任免：改授【${officerDisplayName(candidate)}】掌${OFFICE_TITLES[candidate.office]}（政${st.politics} 兵${st.command} 智${st.wisdom} 廉${st.integrityKnown ? st.integrity : '？'}）——${candidate.bio ?? ''}`,
    );
  };

  const spyCheckIntegrity = () => {
    if (director.fiscal.taicangSilver < 1.0) {
      setNotice('太仓现银不足 1.0 万两，暂难派飞鱼服彻查百官底细。');
      return;
    }
    director.fiscal.taicangSilver -= 1.0;
    const revealed = revealCabinetIntegrity(cabinet);
    onCabinetReplaceAll?.(revealed);
    setNotice('锦衣卫北镇抚司暗访归报：八席堂官与候任名臣之真实「清廉度」已全部查明现形！');
  };

  const getOfficeAction = (office: OfficeId): { label: string; title: string; run: () => void } => {
    const rPct = (id: ReformId) => Math.min(100, Math.round((reforms[id].days / 110) * 100));
    switch (office) {
      case 'grand_secretary':
        return {
          label: `文武调停 ${rPct('court_clash')}%`,
          title: '内阁首辅专责：调停京堂言路与边帅龃龉',
          run: () => onReform('court_clash'),
        };
      case 'eunuch_seal':
        return {
          label: '发内帑济边',
          title: '司礼监专责：拨内帑体己银 5.0 万两充入太仓救急',
          run: () => {
            if (director.fiscal.neitangSilver < 5.0) {
              setNotice('大内承运库内帑不足 5.0 万两。');
              return;
            }
            director.fiscal.neitangSilver -= 5.0;
            director.fiscal.taicangSilver += 5.0;
            setNotice('司礼监奉旨开启大内承运库，拨内帑银 5.0 万两济助太仓正饷！');
          },
        };
      case 'revenue':
        return {
          label: `江南清丈 ${rPct('land_hidden')}%`,
          title: '户部尚书专责：履亩清核江南豪绅诡寄隐田',
          run: () => onReform('land_hidden'),
        };
      case 'war':
        return {
          label: `京营核饷 ${rPct('camp_audit')}%`,
          title: '兵部尚书专责：点验三大营与九边冒名空额',
          run: () => onReform('camp_audit'),
        };
      case 'works':
        return {
          label: '钦天军工',
          title: '工部尚书专责：直入钦天三槽格物研发与四大武库产线',
          run: () => {
            if (onOpenForge) {
              onOpenForge();
              return;
            }
            setNotice('工部主理钦天三科研槽与四大武库产线，智略越高研发越快！');
          },
        };
      case 'personnel_censorate':
        return {
          label: '外放抚陕',
          title: '吏部都察院专责：耗银 1.2 万两钦派能臣抚治延安旱区',
          run: () => {
            if (director.fiscal.taicangSilver < 1.2) {
              setNotice('太仓现银不足 1.2 万两。');
              return;
            }
            director.fiscal.taicangSilver -= 1.2;
            onDispatchGovernor?.('yanan', '洪承畴');
            director.world.moraleShift.yanan = (director.world.moraleShift.yanan ?? 0) + 8;
            setNotice('吏部奉旨外放【洪承畴】驰驿督陕安民，延安饥民止逃归耕、民心 +8！');
          },
        };
      case 'brocade_guard':
        return {
          label: `边关缉私 ${rPct('smuggle_pass')}%`,
          title: '锦衣卫专责：查缉张家口私通铁锅硝磺与月港船引案',
          run: () => onReform('smuggle_pass'),
        };
      case 'field_commander':
        return {
          label: '校阅关宁',
          title: '前敌督师专责：耗银 1.0 万两犒赏检阅宁远山海关防线',
          run: () => {
            if (director.fiscal.taicangSilver < 1.0) {
              setNotice('太仓现银不足 1.0 万两。');
              return;
            }
            director.fiscal.taicangSilver -= 1.0;
            director.world.moraleShift.ningyuan = (director.world.moraleShift.ningyuan ?? 0) + 6;
            director.world.moraleShift.shanhai = (director.world.moraleShift.shanhai ?? 0) + 5;
            setNotice('前敌督师登坛大阅关宁诸营，宁远与山海关将士欢声雷动、士气大振！');
          },
        };
    }
  };

  const handleFamily = (item: (typeof FAMILY_ACTIONS)[number]) => {
    const until = familyCooldown[item.key] ?? -1;
    if (director.day < until) {
      setNotice(`「${item.label.split(' · ')[0]}」尚余 ${until - director.day} 日冷却。`);
      return;
    }
    if (item.key === 'liaoxiZuWu') {
      if (director.fiscal.taicangSilver < 1.5) {
        setNotice('太仓现银不足 1.5 万两。');
        return;
      }
      director.fiscal.taicangSilver -= 1.5;
      director.world.moraleShift.ningyuan = (director.world.moraleShift.ningyuan ?? 0) + 6;
      setNotice('颁赐辽西祖氏将门犒赏，宁远军心 +6！');
    } else if (item.key === 'jiangnanQianXu') {
      director.fiscal.taicangSilver += 2.5;
      setNotice('都察院严追江南豪右诡寄田粮，太仓实增 +2.5 万两！');
    } else if (item.key === 'minhaiZheng') {
      director.fiscal.taicangSilver += 2.2;
      setNotice('月港督饷馆核发洋引，闽海郑氏输纳番银 +2.2 万两！');
    } else {
      director.fiscal.taicangSilver += 2.8;
      setNotice('北镇抚司严查张家口边商账册，罚没私铁赎银 +2.8 万两！');
    }
    setFamilies(prev => ({ ...prev, [item.key]: Math.min(100, prev[item.key] + 8) }));
    setFamilyCooldown(prev => ({ ...prev, [item.key]: director.day + 20 }));
  };

  const seat = (o: ImperialOfficer) => {
    const act = getOfficeAction(o.office);
    const displayName = officerDisplayName(o);
    const st = officerStats(o);
    const lowIntegrity = st.integrityKnown && st.integrity < 60;
    return (
      <article className="spatial-card office-seat" key={o.office}>
        <div className="office-seat-info">
          <div className="office-seat-title">
            <b>{OFFICE_TITLES[o.office]}</b>
            <span className="office-minister-name">{displayName}</span>
            <span className="office-faction-chip">{CABINET_FACTION_LABELS[o.faction]}</span>
          </div>
          <div className="office-four-stats">
            <span>政 <b>{st.politics}</b></span>
            <span>兵 <b>{st.command}</b></span>
            <span>智 <b>{st.wisdom}</b></span>
            <span className={lowIntegrity ? 'is-corrupt' : st.integrityKnown ? 'is-clean' : 'is-unknown'}>
              廉 <b>{st.integrityKnown ? st.integrity : '？'}</b>
            </span>
          </div>
          <small title={OFFICE_POWERS[o.office]}>{OFFICE_POWERS[o.office]}</small>
        </div>
        <div className="office-seat-actions">
          <button
            type="button"
            className="reform-pill"
            onClick={act.run}
            title={act.title}
          >
            {act.label}
          </button>
          <button type="button" className="appoint-btn" onClick={() => rotateMinister(o)}>
            廷推换任
          </button>
        </div>
      </article>
    );
  };

  return (
    <section
      className="spatial-panel"
      role="dialog"
      aria-modal="true"
      aria-label="朝廷六部四维铨选与度支制衡"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
    >
      <div
        className="spatial-stage court-bright-stage"
        style={{ backgroundImage: `url('${resolveAsset('/assets/palace_imperial_map.jpg')}')` }}
      >
        <button type="button" className="spatial-close" onClick={onClose}>
          退朝 (ESC)
        </button>

        <div className="court-mobile-switch">
          <button type="button" className={mobileTab === 'roster' ? 'is-active' : ''} onClick={() => setMobileTab('roster')}>
            八席重臣四维铨选
          </button>
          <button type="button" className={mobileTab === 'policy' ? 'is-active' : ''} onClick={() => setMobileTab('policy')}>
            户部税制·四派与世家
          </button>
        </div>

        <div className={'spatial-grid court-v3-grid mode-' + mobileTab}>
          <section className="spatial-card imperial-fiscal">
            <b>中枢度支总账 · 堂官四维实时加成</b>
            <div className="fiscal-line">
              <span>太仓 <strong>{fiscal.taicangSilver.toFixed(1)} 万</strong></span>
              <span>内帑 <strong>{fiscal.neitangSilver.toFixed(1)} 万</strong></span>
              <span>宁远欠饷 <strong>{fiscal.ningyuanArrearsWan.toFixed(1)} 万</strong></span>
              <span>执行力 <strong>{director.courtMetrics().executionEfficiency}%</strong></span>
            </div>
            <p className="court-mod-strip">
              变法 <b>×{mods.reformSpeed.toFixed(2)}</b> · 科研提速 <b>+{mods.researchBonusPct}%</b> · 漕损 <b>{(mods.transportLoss * 100).toFixed(1)}%</b>
            </p>
            <p className="court-live-notice">{notice}</p>
          </section>

          <div className="office-column left">{offices.slice(0, 4).map(seat)}</div>
          <div className="office-column right">{offices.slice(4).map(seat)}</div>

          <section className="spatial-card imperial-balance">
            <div className="balance-col">
              <b>户部全国赋役诏令（{TAX_POLICY_INFO[taxPolicy].badge}）与四派制衡</b>
              <div className="tax-policy-row">
                {(['light', 'standard', 'surtax'] as TaxRatePolicy[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    className={taxPolicy === mode ? 'is-active' : ''}
                    title={TAX_POLICY_INFO[mode].desc}
                    onClick={() => {
                      onTaxPolicyChange?.(mode);
                      setNotice(`户部奉旨改行【${TAX_POLICY_INFO[mode].label}】：${TAX_POLICY_INFO[mode].desc}`);
                    }}
                  >
                    {TAX_POLICY_INFO[mode].label.split('（')[0]}
                  </button>
                ))}
              </div>
              <div className="faction-list">
                {(Object.entries(director.court.factions) as Array<[FactionId, number]>).map(([id, p]) => (
                  <div className="faction-row-line" key={id}>
                    <span className="faction-name">{COURT_FACTION_LABELS[id] ?? id}</span>
                    <i className="faction-bar" style={{ '--power': `${p}%` } as React.CSSProperties} />
                    <em>{p}%</em>
                    <button
                      type="button"
                      onClick={() => {
                        const r = director.promoteFaction(id);
                        setNotice(r.ok ? `已温旨擢用${COURT_FACTION_LABELS[id]}臣工（耗银 1 万两）。` : '冷却中或太仓不足。');
                      }}
                    >
                      擢用
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const r = director.curbFaction(id);
                        setNotice(r.ok ? `已严旨裁抑${COURT_FACTION_LABELS[id]}（耗银 1 万两）。` : '冷却中或太仓不足。');
                      }}
                    >
                      裁抑
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="balance-col">
              <b>吏部外放 · 厂卫暗查 · 四大世家（民心 {families.publicSupport}）</b>
              <div className="family-row">
                <button type="button" className="is-highlight" onClick={spyCheckIntegrity}>
                  锦衣暗查百官清廉（1万两）
                </button>
                <button
                  type="button"
                  className="is-highlight"
                  onClick={() => {
                    if (director.fiscal.taicangSilver < 1.2) {
                      setNotice('太仓现银不足 1.2 万两，暂难发给钦差行粮。');
                      return;
                    }
                    director.fiscal.taicangSilver -= 1.2;
                    onDispatchGovernor?.('yanan', '卢象升');
                    director.world.moraleShift.yanan = (director.world.moraleShift.yanan ?? 0) + 8;
                    setNotice('吏部奉旨：钦派能臣驰驿抚治延安旱区，免除饥民逃亡并提振民心 +8！');
                  }}
                >
                  吏部钦派抚臣救陕（1.2万）
                </button>
                {FAMILY_ACTIONS.map(item => (
                  <button key={item.key} type="button" title={item.hint} onClick={() => handleFamily(item)}>
                    {item.label}
                  </button>
                ))}
                <button type="button" onClick={() => { onCutClan(); setNotice('已颁《核减宗室藩禄令》，四十五日渐进节流！'); }}>
                  核减宗禄
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...families };
                    publicSupportOutcome(next, 'self_reproach_edict');
                    setFamilies(next);
                    setNotice('已颁《罪己诏》抚慰四方，天下民心支持 +12！');
                  }}
                >
                  下罪己诏
                </button>
                <button type="button" onClick={() => { onPurgeGhost(); setNotice('已点验京营九边清退空饷！'); }}>
                  清退空饷
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
