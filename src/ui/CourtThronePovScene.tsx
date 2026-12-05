import { useEffect, useState } from 'react';
import { formatMingDate } from '../core/mingCalendar';
import type { FiscalState } from '../engine/mingFiscalModel';
import {
  TAX_POLICY_INFO,
  cabinetModifiers,
  officerDisplayName,
  officerStats,
  type ImperialOfficer,
  type OfficeId,
  type ReformId,
  type ReformState,
  type TaxRatePolicy,
} from '../engine/imperialCabinet';
import type { ImperialResearchState } from '../engine/imperialResearch';
import type { StormDirector, TechTrack } from '../scenes/campaign/stormDirector';
import type { Arsenal, MilitaryUnit, WorkshopOrder } from '../engine/militaryTraining';
import type { ProductionState } from '../engine/productionLines';
import { MinisterSpriteIcon, type MinisterSprite } from './MinisterSpriteIcon';
import { WarCampSpatialPanel } from './WarCampSpatialPanel';
import { JinyiweiSpatialPanel } from './JinyiweiSpatialPanel';
import { TiangongForgeSpatialPanel } from './TiangongForgeSpatialPanel';
import './courtThronePov.css';

type SeatId = 'grand_secretary' | 'revenue' | 'personnel' | 'works' | 'eunuch_seal' | 'war' | 'censorate' | 'brocade_guard';

type Seat = {
  seatId: SeatId;
  shortRole: string;
  name: string;
  office: OfficeId;
  x: number;
  y: number;
  sprite: MinisterSprite;
  bow: MinisterSprite;
  scale: number;
  depth: 10 | 20 | 30 | 40;
  right?: boolean;
};

const seats: Seat[] = [
  { seatId: 'grand_secretary', shortRole: '首辅', name: '内阁首辅', office: 'grand_secretary', x: 36.7, y: 71.4, sprite: 'cabinet_stand', bow: 'cabinet_bow', scale: 0.96, depth: 40 },
  { seatId: 'revenue', shortRole: '户部', name: '户部尚书', office: 'revenue', x: 38.6, y: 63.9, sprite: 'cabinet_stand', bow: 'cabinet_bow', scale: 0.84, depth: 30 },
  { seatId: 'personnel', shortRole: '吏部', name: '吏部尚书', office: 'personnel_censorate', x: 40.4, y: 58.2, sprite: 'civil_stand', bow: 'civil_bow', scale: 0.74, depth: 20 },
  { seatId: 'works', shortRole: '工部', name: '工部尚书', office: 'works', x: 41.7, y: 53.3, sprite: 'civil_stand', bow: 'civil_bow', scale: 0.65, depth: 10 },
  { seatId: 'eunuch_seal', shortRole: '司礼', name: '司礼监掌印', office: 'eunuch_seal', x: 63.3, y: 71.4, sprite: 'spy_stand', bow: 'spy_bow', scale: 0.96, depth: 40, right: true },
  { seatId: 'war', shortRole: '兵部', name: '兵部尚书', office: 'war', x: 61.4, y: 63.9, sprite: 'war_stand', bow: 'war_bow', scale: 0.84, depth: 30, right: true },
  { seatId: 'censorate', shortRole: '都察', name: '都察院／刑部', office: 'personnel_censorate', x: 59.4, y: 58.2, sprite: 'civil_stand', bow: 'civil_bow', scale: 0.74, depth: 20, right: true },
  { seatId: 'brocade_guard', shortRole: '锦衣', name: '锦衣卫指挥使', office: 'brocade_guard', x: 58.2, y: 53.3, sprite: 'spy_stand', bow: 'spy_bow', scale: 0.65, depth: 10, right: true },
];

export function CourtThronePovScene({
  director,
  cabinet,
  fiscal,
  reforms,
  training,
  arsenal,
  queue,
  production,
  onProductionChange,
  researchState,
  onResearchStateChange,
  empireYoungLaborWan,
  mineralSupplyRatio,
  taxPolicy = 'standard',
  onTaxPolicyChange,
  onClose,
  onOpenCabinetPanel,
  onOpenFocus,
  onOpenGrandCases,
  grandCasesBadge,
  onReform,
  onForge,
  onResearch,
  onReinforce,
  onDispatch,
  onDraft,
  onDrill,
}: {
  director: StormDirector;
  cabinet: Record<OfficeId, ImperialOfficer>;
  fiscal: FiscalState;
  reforms: Record<string, ReformState>;
  training: Record<string, MilitaryUnit>;
  arsenal: Arsenal;
  queue: WorkshopOrder[];
  production: ProductionState;
  onProductionChange: (next: ProductionState) => void;
  researchState?: ImperialResearchState;
  onResearchStateChange?: (next: ImperialResearchState, track?: TechTrack) => void;
  empireYoungLaborWan?: number;
  mineralSupplyRatio?: number;
  taxPolicy?: TaxRatePolicy;
  onTaxPolicyChange?: (next: TaxRatePolicy) => void;
  onClose: () => void;
  onOpenCabinetPanel?: () => void;
  onOpenFocus?: () => void;
  onOpenGrandCases?: () => void;
  grandCasesBadge?: string;
  onReform: (id: ReformId) => void;
  onForge: (id: keyof Arsenal) => void;
  onResearch: (track: TechTrack) => void;
  onReinforce: (id: string) => void;
  onDispatch: (id: string) => void;
  onDraft: (size: number) => void;
  onDrill: (id: string) => void;
}) {
  void reforms;
  const [chosen, setChosen] = useState<Seat>();
  const [panel, setPanel] = useState<'war' | 'spy' | 'forge'>();
  const [receipt, setReceipt] = useState('');

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (panel) setPanel(undefined);
      else if (chosen) {
        setChosen(undefined);
        setReceipt('');
      } else onClose();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [panel, chosen, onClose]);

  const selectSeat = (seat: Seat) => {
    setChosen(seat);
    setReceipt('');
    // Direct spatial entry for specialized imperial bureaus (War, Works, Brocade Guard) with kneeling minister alongside!
    if (seat.seatId === 'war') setPanel('war');
    else if (seat.seatId === 'works') setPanel('forge');
    else if (seat.seatId === 'brocade_guard') setPanel('spy');
  };

  const showOfficeSpeaker = chosen && (panel === 'war' || panel === 'forge');

  return (
    <main className="throne-scene">
      <div
        className="throne-stage"
        onClick={() => {
          if (chosen && !panel) {
            setChosen(undefined);
            setReceipt('');
          }
        }}
      >
        <div className="throne-background" />
        {seats.map(seat => {
          const officer = cabinet[seat.office];
          const rawName = officer ? officerDisplayName(officer) : seat.name;
          const ministerName =
            seat.seatId === 'personnel' && rawName === '曹于汴'
              ? '王永光'
              : seat.seatId === 'personnel' && rawName === '刘宗周'
                ? '闵洪学'
                : rawName;
          return (
            <div
              key={seat.seatId}
              className={'throne-seat ' + (seat.right ? 'is-right ' : '') + (chosen?.seatId === seat.seatId ? 'is-empty' : '')}
              style={{ left: seat.x + '%', top: seat.y + '%', zIndex: seat.depth, '--s': seat.scale } as React.CSSProperties}
            >
              <div className="throne-seat-art" aria-hidden="true">
                <MinisterSpriteIcon kind={seat.sprite} />
              </div>
              <button
                type="button"
                className="throne-seat-hit"
                onClick={event => {
                  event.stopPropagation();
                  selectSeat(seat);
                }}
                aria-label={`${seat.name} ${ministerName}`}
              />
              <button
                type="button"
                className="throne-seat-tag"
                onClick={event => {
                  event.stopPropagation();
                  selectSeat(seat);
                }}
              >
                <em>{seat.shortRole}</em>
                <b>{ministerName}</b>
              </button>
            </div>
          );
        })}
        {chosen && !panel && (
          <div className="throne-speaker">
            <MinisterSpriteIcon kind={chosen.bow} />
          </div>
        )}
      </div>

      {chosen && !panel && (
        <Scroll
          seat={chosen}
          cabinet={cabinet}
          director={director}
          fiscal={fiscal}
          taxPolicy={taxPolicy}
          onTaxPolicyChange={onTaxPolicyChange}
          receipt={receipt}
          setReceipt={setReceipt}
          close={() => {
            setChosen(undefined);
            setReceipt('');
          }}
          openCabinet={onOpenCabinetPanel}
          openFocus={onOpenFocus}
          reform={onReform}
        />
      )}

      {!panel && (
        <p className="throne-ledger">
          {formatMingDate(director.kernelDay, false)}　太仓 <b>{fiscal.taicangSilver.toFixed(1)}</b> 万两　内帑 <b>{fiscal.neitangSilver.toFixed(1)}</b> 万两
          {empireYoungLaborWan !== undefined && <>　在册青壮 <b>{empireYoungLaborWan.toFixed(0)}</b> 万</>}
          {'　'}赋制：<b>{TAX_POLICY_INFO[taxPolicy].badge}</b>
        </p>
      )}
      {!panel && (
        <nav className="throne-nav" aria-label="早朝快捷入口">
          {onOpenGrandCases && (
            <button type="button" className="is-cases" onClick={onOpenGrandCases}>
              八案廷议 {grandCasesBadge ?? ''}
            </button>
          )}
          {onOpenCabinetPanel && (
            <button type="button" onClick={onOpenCabinetPanel}>
              六部铨选
            </button>
          )}
          {onOpenFocus && (
            <button type="button" onClick={onOpenFocus}>
              国策总谱
            </button>
          )}
          <button type="button" className="is-primary" onClick={onClose}>
            展阅山河舆图 (Tab / ESC)
          </button>
        </nav>
      )}

      {panel === 'war' && (
        <WarCampSpatialPanel
          training={training}
          arsenal={arsenal}
          empireYoungLaborWan={empireYoungLaborWan}
          director={director}
          onClose={() => {
            setPanel(undefined);
            setChosen(undefined);
          }}
          onForge={() => setPanel('forge')}
          onReinforce={onReinforce}
          onDispatch={onDispatch}
          onDraft={onDraft}
          onDrill={onDrill}
        />
      )}
      {panel === 'spy' && (
        <JinyiweiSpatialPanel
          director={director}
          onClose={() => {
            setPanel(undefined);
            setChosen(undefined);
          }}
          onScout={cell => director.spyEnemy(cell)}
        />
      )}
      {panel === 'forge' && (
        <TiangongForgeSpatialPanel
          arsenal={arsenal}
          queue={queue}
          production={production}
          onProductionChange={onProductionChange}
          researchState={researchState}
          onResearchStateChange={onResearchStateChange}
          worksWisdom={officerStats(cabinet.works).wisdom}
          mineralSupplyRatio={mineralSupplyRatio}
          onClose={() => {
            setPanel(undefined);
            setChosen(undefined);
          }}
          onQueue={onForge}
          onResearch={onResearch}
        />
      )}
      {showOfficeSpeaker && (
        <div className="throne-office-speaker" aria-hidden="true">
          <MinisterSpriteIcon kind={chosen.bow} />
        </div>
      )}
    </main>
  );
}

function Scroll({
  seat,
  cabinet,
  director,
  fiscal,
  taxPolicy,
  onTaxPolicyChange,
  receipt,
  setReceipt,
  close,
  openCabinet,
  openFocus,
  reform,
}: {
  seat: Seat;
  cabinet: Record<OfficeId, ImperialOfficer>;
  director: StormDirector;
  fiscal: FiscalState;
  taxPolicy: TaxRatePolicy;
  onTaxPolicyChange?: (next: TaxRatePolicy) => void;
  receipt: string;
  setReceipt: (msg: string) => void;
  close: () => void;
  openCabinet?: () => void;
  openFocus?: () => void;
  reform: (id: ReformId) => void;
}) {
  const officer = cabinet[seat.office];
  const baseName = officerDisplayName(officer);
  const ministerName =
    seat.seatId === 'personnel' && baseName === '曹于汴'
      ? '王永光'
      : seat.seatId === 'personnel' && baseName === '刘宗周'
        ? '闵洪学'
        : baseName;
  const st = officerStats(officer);
  const mods = cabinetModifiers(cabinet);
  const metrics = director.courtMetrics();

  let title = `${seat.name} · ${ministerName}（政${st.politics} · 智${st.wisdom} · 廉${st.integrityKnown ? st.integrity : '？'}）`;
  let report = '';
  let actions: Array<{ label: string; primary?: boolean; run: () => void }> = [];

  if (seat.seatId === 'grand_secretary') {
    report = `臣${ministerName}谨奏：当朝变法推进速率 ×${mods.reformSpeed.toFixed(2)}，全局政令执行力 ${metrics.executionEfficiency}%。请皇上钦定六十日拓扑国策，以立中兴纲纪！`;
    actions = [
      ...(openFocus ? [{ label: '展阅《大明中兴拓扑国策树》', primary: true, run: openFocus }] : []),
      ...(openCabinet ? [{ label: '召对六部九卿 · 四维任免', run: openCabinet }] : []),
      { label: '会审中枢文武权责案', run: () => reform('court_clash') },
    ];
  } else if (seat.seatId === 'revenue') {
    report = `臣${ministerName}谨奏：现行赋制为【${TAX_POLICY_INFO[taxPolicy].label}】，太仓现存 ${fiscal.taicangSilver.toFixed(1)} 万两，京运漕损 ${(mods.transportLoss * 100).toFixed(1)}%。请圣裁天下赋率或清查江南隐田！`;
    actions = [
      { label: '督办江南隐田清丈专案', primary: true, run: () => reform('land_hidden') },
      {
        label: taxPolicy === 'light' ? '改行万历常制正供' : '改行轻徭薄赋养民',
        run: () => {
          const next: TaxRatePolicy = taxPolicy === 'light' ? 'standard' : 'light';
          onTaxPolicyChange?.(next);
          setReceipt(`已奉旨改行【${TAX_POLICY_INFO[next].label}】：${TAX_POLICY_INFO[next].desc}`);
        },
      },
      {
        label: '暂行辽饷九厘加派救急',
        run: () => {
          onTaxPolicyChange?.('surtax');
          setReceipt(`已颁行【辽饷加派】：${TAX_POLICY_INFO.surtax.desc}`);
        },
      },
    ];
  } else if (seat.seatId === 'personnel') {
    report = `臣${ministerName}谨奏：东林权重 ${director.court.factions.donglin}%、内廷 ${director.court.factions.eunuch}%、勋武 ${director.court.factions.military}%。治天下首在择人，请开吏部铨选名录！`;
    actions = [
      ...(openCabinet ? [{ label: '开启六部四维铨选与抚臣外放', primary: true, run: openCabinet }] : []),
      {
        label: '京察纠劾贪墨（耗 1 万两 · 追赃 +3.2 万）',
        run: () => {
          const res = director.auditGraft('jingshi');
          setReceipt(res.ok ? '京察雷厉风行：追缴赃款 3.2 万两充入太仓！' : res.error === 'COOLDOWN' ? '京察十四日冷却未满。' : '太仓现银不足 1 万两。');
        },
      },
    ];
  } else if (seat.seatId === 'eunuch_seal') {
    report = `奴婢${ministerName}叩奏：内帑现存体己银 ${fiscal.neitangSilver.toFixed(1)} 万两。外朝诸臣每遇边急便请发内帑，请皇爷慎握批红与内库命脉。`;
    actions = [
      {
        label: '发内帑 5.0 万两入太仓济边',
        primary: true,
        run: () => {
          const res = director.releaseNeitang(50000);
          setReceipt(res.ok ? '司礼监已押解内帑银 5.0 万两交割户部太仓！' : '内帑不足，请先向宗藩勋戚劝捐。');
        },
      },
      ...(openCabinet ? [{ label: '查看内廷与外朝四派权衡', run: openCabinet }] : []),
    ];
  } else {
    report = `臣${ministerName}谨奏：当前岁入贪腐漏卮率约 ${metrics.graftLeakRate}%。凡赈银、边饷下发各省，必以抚臣奏销、巡按踏勘、驿递解册「三证对勘」防欺君！`;
    actions = [
      { label: '督办京营与九边核饷三证案', primary: true, run: () => reform('camp_audit') },
      {
        label: '派遣巡按御史清查贪腐（净增 +2.2 万两）',
        run: () => {
          const res = director.auditGraft('suzhou');
          setReceipt(res.ok ? '巡按御史纠参贪墨有司，追回赃银净增 2.2 万两！' : res.error === 'COOLDOWN' ? '御史巡按仍在途中。' : '太仓现银不足 1 万两。');
        },
      },
    ];
  }

  return (
    <aside className="throne-scroll" onClick={e => e.stopPropagation()}>
      <header className="throne-scroll-head">
        <div>
          <small>奉天殿六部专职奏对 · 随旨立办</small>
          <h2>{title}</h2>
        </div>
        <button type="button" className="scroll-close" onClick={close}>
          收卷归班 (ESC)
        </button>
      </header>
      <p className="throne-scroll-body">{report}</p>
      <div className="edict">
        {actions.map(action => (
          <button
            key={action.label}
            type="button"
            className={action.primary ? 'is-primary' : ''}
            onClick={action.run}
          >
            {action.label}
          </button>
        ))}
      </div>
      {receipt && <p className="throne-scroll-receipt">{receipt}</p>}
    </aside>
  );
}
