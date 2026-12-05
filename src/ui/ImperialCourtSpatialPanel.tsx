import { resolveAsset } from '../resolveAsset';
import { useEffect, useState } from 'react';
import {
  CABINET_FACTION_LABELS,
  COURT_FACTION_LABELS,
  OFFICE_TITLES,
  SPECIALTY_LABELS,
  cabinetModifiers,
  nextCabinetCandidate,
  officerDisplayName,
  publicSupportOutcome,
  type FamilyState,
  type ImperialOfficer,
  type OfficeId,
  type ReformId,
  type ReformState,
} from '../engine/imperialCabinet';
import type { FiscalState } from '../engine/mingFiscalModel';
import type { FactionId } from '../scenes/campaign/courtPolitics';
import type { StormDirector } from '../scenes/campaign/stormDirector';
import './spatialPanels.css';

const REFORM_NAMES: Record<ReformId, string> = {
  camp_audit: '京营核饷',
  land_hidden: '江南清丈',
  smuggle_pass: '月港船引',
  court_clash: '文武制衡',
};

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
  fiscal: FiscalState;
  reforms: Record<ReformId, ReformState>;
  onClose: () => void;
  onReform: (id: ReformId) => void;
  onCutClan: () => void;
  onPurgeGhost: () => void;
}) {
  const [notice, setNotice] = useState('廷推铨选：点击「廷推换任」可轮换崇祯朝名臣，实时改变工期、漕损与练兵效率。');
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
  const keys = Object.keys(reforms) as ReformId[];
  const mods = cabinetModifiers(cabinet);

  const rotateMinister = (current: ImperialOfficer) => {
    const candidate = nextCabinetCandidate(current);
    onAppoint?.(candidate);
    setNotice(
      `吏部奉旨铨叙：改任【${officerDisplayName(candidate)}】掌${OFFICE_TITLES[candidate.office]}（能力 ${candidate.ability} · ${SPECIALTY_LABELS[candidate.specialty]}）——${candidate.bio ?? ''}`,
    );
  };

  const handleFamily = (item: (typeof FAMILY_ACTIONS)[number]) => {
    const until = familyCooldown[item.key] ?? -1;
    if (director.day < until) {
      setNotice(`「${item.label.split(' · ')[0]}」方才奉旨处置，尚需 ${until - director.day} 日方可再议。`);
      return;
    }
    if (item.key === 'liaoxiZuWu') {
      if (director.fiscal.taicangSilver < 1.5) {
        setNotice('太仓现银不足 1.5 万两，暂难颁赐关宁将门犒赏。');
        return;
      }
      director.fiscal.taicangSilver -= 1.5;
      director.world.moraleShift.ningyuan = (director.world.moraleShift.ningyuan ?? 0) + 6;
      setNotice('已颁内廷犒赏安抚辽西祖大寿、吴襄将门，宁远军心 +6！');
    } else if (item.key === 'jiangnanQianXu') {
      director.fiscal.taicangSilver += 2.5;
      setNotice('都察院履亩严追江南豪右诡寄田粮，太仓实增 +2.5 万两！');
    } else if (item.key === 'minhaiZheng') {
      director.fiscal.taicangSilver += 2.2;
      setNotice('月港督饷馆核发东西洋船引，闽海郑氏输纳洋税 +2.2 万两！');
    } else {
      director.fiscal.taicangSilver += 2.8;
      setNotice('北镇抚司严查张家口互市账册，罚没山陕口商私铁银 +2.8 万两！');
    }
    setFamilies(prev => ({ ...prev, [item.key]: Math.min(100, prev[item.key] + 8) }));
    setFamilyCooldown(prev => ({ ...prev, [item.key]: director.day + 20 }));
  };

  const seat = (o: ImperialOfficer, i: number) => {
    const reform = keys[i % keys.length];
    const rState = reforms[reform];
    const pct = Math.min(100, Math.round((rState.days / 110) * 100));
    const displayName = officerDisplayName(o);
    return (
      <article className="spatial-card office-seat" key={o.office}>
        <div className="office-seat-info">
          <div className="office-seat-title">
            <b>{OFFICE_TITLES[o.office]}</b>
            <span className="office-minister-name">{displayName}</span>
            <em>能 {o.ability}</em>
          </div>
          <small>
            {CABINET_FACTION_LABELS[o.faction]} · {SPECIALTY_LABELS[o.specialty]}
          </small>
        </div>
        <div className="office-seat-actions">
          <button
            type="button"
            className="reform-pill"
            onClick={() => onReform(reform)}
            title={`查看督办专案：${REFORM_NAMES[reform]}`}
          >
            {REFORM_NAMES[reform]} {pct}%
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
      aria-label="朝廷百官与派系制衡"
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
        <div className="spatial-grid">
          <section className="spatial-card imperial-fiscal">
            <b>中轴御座 · 五个月生死度支总账</b>
            <div className="fiscal-line">
              <span>太仓 <strong>{fiscal.taicangSilver.toFixed(1)} 万</strong></span>
              <span>内帑 <strong>{fiscal.neitangSilver.toFixed(1)} 万</strong></span>
              <span>月均赤字 <strong>36.6 万</strong></span>
              <span>宁远欠饷 <strong>{fiscal.ningyuanArrearsWan.toFixed(1)} 万</strong></span>
            </div>
            <p className="court-mod-strip">
              执行力 <b>{director.courtMetrics().executionEfficiency}%</b> · 变法 <b>×{mods.reformSpeed.toFixed(2)}</b> · 营造 <b>×{mods.constructionSpeed.toFixed(2)}</b> · 漕损 <b>{(mods.transportLoss * 100).toFixed(1)}%</b>
            </p>
            <p className="court-live-notice">{notice}</p>
          </section>

          <div className="office-column left">{offices.slice(0, 4).map(seat)}</div>
          <div className="office-column right">{offices.slice(4).map((o, i) => seat(o, i + 4))}</div>

          <section className="spatial-card imperial-balance">
            <div className="balance-col">
              <b>朝堂四派权重制衡（单派逾 50% 则掣肘政令）</b>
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
                        setNotice(r.ok ? `已温旨擢用${COURT_FACTION_LABELS[id]}臣工（耗银 1 万两）。` : '擢用冷却中或太仓不足 1 万两。');
                      }}
                    >
                      擢用
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const r = director.curbFaction(id);
                        setNotice(r.ok ? `已严旨裁抑${COURT_FACTION_LABELS[id]}气焰（耗银 1 万两）。` : '裁抑冷却中或太仓不足 1 万两。');
                      }}
                    >
                      裁抑
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="balance-col">
              <b>四大世家博弈与乾纲圣裁（民心支持 {families.publicSupport}）</b>
              <div className="family-row">
                {FAMILY_ACTIONS.map(item => (
                  <button key={item.key} type="button" title={item.hint} onClick={() => handleFamily(item)}>
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    onCutClan();
                    setNotice('已颁行《核减宗室藩禄令》：四十五日内逐步节流充边！');
                  }}
                >
                  核减宗禄
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...families };
                    const res = publicSupportOutcome(next, 'self_reproach_edict');
                    setFamilies(next);
                    setNotice(
                      res === 'white_clad_volunteers'
                        ? '《罪己诏》颁布天下，士民感泣，白衣义勇踊跃输助（民心支持大振）！'
                        : '已颁《罪己诏》抚慰四方，天下民心支持 +12。',
                    );
                  }}
                >
                  下罪己诏
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPurgeGhost();
                    const next = { ...families };
                    publicSupportOutcome(next, 'execute_cruel_official');
                    setFamilies(next);
                    setNotice('已点验京营九边清退空饷、枭首贪酷蠹吏，军民称快！');
                  }}
                >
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
