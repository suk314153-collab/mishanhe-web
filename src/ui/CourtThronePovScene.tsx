import { useEffect, useState } from 'react';
import { formatMingDate } from '../core/mingCalendar';
import type { FiscalState } from '../engine/mingFiscalModel';
import {
  cabinetModifiers,
  officerDisplayName,
  type ImperialOfficer,
  type OfficeId,
  type ReformId,
  type ReformState,
} from '../engine/imperialCabinet';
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
  onClose,
  onOpenCabinetPanel,
  onOpenFocus,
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
  onClose: () => void;
  onOpenCabinetPanel?: () => void;
  onOpenFocus?: () => void;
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
          const ministerName = seat.seatId === 'personnel' && rawName === '曹于汴' ? '王永光' : seat.seatId === 'personnel' && rawName === '刘宗周' ? '闵洪学' : rawName;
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
          queue={queue}
          receipt={receipt}
          setReceipt={setReceipt}
          close={() => {
            setChosen(undefined);
            setReceipt('');
          }}
          openCabinet={onOpenCabinetPanel}
          openFocus={onOpenFocus}
          reform={onReform}
          open={setPanel}
        />
      )}

      {!panel && (
        <p className="throne-ledger">
          {formatMingDate(director.kernelDay, false)}　太仓 <b>{fiscal.taicangSilver.toFixed(1)}</b> 万两　内帑 <b>{fiscal.neitangSilver.toFixed(1)}</b> 万两　政令执行 <b>{director.courtMetrics().executionEfficiency}%</b>
        </p>
      )}
      {!panel && (
        <nav className="throne-nav" aria-label="早朝快捷入口">
          {onOpenCabinetPanel && (
            <button type="button" onClick={onOpenCabinetPanel}>
              百官廷推
            </button>
          )}
          {onOpenFocus && (
            <button type="button" onClick={onOpenFocus}>
              帝国国策
            </button>
          )}
          <button type="button" className="is-primary" onClick={onClose}>
            退朝观图 (ESC)
          </button>
        </nav>
      )}

      {panel === 'war' && (
        <WarCampSpatialPanel
          training={training}
          arsenal={arsenal}
          director={director}
          onClose={() => setPanel(undefined)}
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
          onClose={() => setPanel(undefined)}
          onScout={cell => director.spyEnemy(cell)}
        />
      )}
      {panel === 'forge' && (
        <TiangongForgeSpatialPanel
          arsenal={arsenal}
          queue={queue}
          production={production}
          onProductionChange={onProductionChange}
          onClose={() => setPanel(undefined)}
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
  queue,
  receipt,
  setReceipt,
  close,
  openCabinet,
  openFocus,
  reform,
  open,
}: {
  seat: Seat;
  cabinet: Record<OfficeId, ImperialOfficer>;
  director: StormDirector;
  fiscal: FiscalState;
  queue: WorkshopOrder[];
  receipt: string;
  setReceipt: (msg: string) => void;
  close: () => void;
  openCabinet?: () => void;
  openFocus?: () => void;
  reform: (id: ReformId) => void;
  open: (p: 'war' | 'spy' | 'forge') => void;
}) {
  const officer = cabinet[seat.office];
  const baseName = officerDisplayName(officer);
  const ministerName = seat.seatId === 'personnel' && baseName === '曹于汴' ? '王永光' : seat.seatId === 'personnel' && baseName === '刘宗周' ? '闵洪学' : baseName;
  const mods = cabinetModifiers(cabinet);
  const metrics = director.courtMetrics();

  let title = `${seat.name} · ${ministerName}`;
  let report = '';
  let actions: Array<{ label: string; primary?: boolean; run: () => void }> = [];

  if (seat.seatId === 'grand_secretary') {
    title = `内阁首辅 · ${ministerName}（能力 ${officer.ability}）`;
    report = `臣${ministerName}谨奏：当朝变法推进速率 ×${mods.reformSpeed.toFixed(2)}，全局政令执行力 ${metrics.executionEfficiency}%。六部章奏与六十日国策票拟俱在阁中候旨。`;
    actions = [
      ...(openCabinet ? [{ label: '召见百官廷推 · 调整八席臣工', primary: true, run: openCabinet }] : []),
      ...(openFocus ? [{ label: '披阅帝国国策树（60 日大政）', run: openFocus }] : []),
      { label: '会审朝局文武制衡案', run: () => reform('court_clash') },
    ];
  } else if (seat.seatId === 'revenue') {
    title = `户部尚书 · ${ministerName}（能力 ${officer.ability}）`;
    report = `臣${ministerName}谨奏：太仓现存 ${fiscal.taicangSilver.toFixed(1)} 万两，宁远积欠 ${fiscal.ningyuanArrearsWan.toFixed(1)} 万两，京运折耗已压至 ${(mods.transportLoss * 100).toFixed(1)}%。请速清江南诡寄隐田，或暂借内帑济边！`;
    actions = [
      { label: '督办江南隐田清丈专案', primary: true, run: () => reform('land_hidden') },
      {
        label: '请旨拨内帑 5 万两入太仓济急',
        run: () => {
          const res = director.releaseNeitang(50000);
          setReceipt(res.ok ? '已奉旨自内帑拨发 5.0 万两充入太仓老库！' : '内帑余银不足，暂难拨补。');
        },
      },
    ];
  } else if (seat.seatId === 'personnel') {
    title = `吏部尚书 · ${ministerName}（能力 ${officer.ability}）`;
    report = `臣${ministerName}谨奏：东林权重 ${director.court.factions.donglin}%、内廷 ${director.court.factions.eunuch}%、勋武 ${director.court.factions.military}%。若一党独大逾五成，政令必遭掣肘。`;
    actions = [
      ...(openCabinet ? [{ label: '开启廷推铨选 · 轮换六部堂官', primary: true, run: openCabinet }] : []),
      {
        label: '京察纠劾贪墨（耗 1 万两 · 追赃 +3.2 万）',
        run: () => {
          const res = director.auditGraft('jingshi');
          setReceipt(res.ok ? '京察风闻奏效：追缴赃银 3.2 万两入库，朝堂肃然！' : res.error === 'COOLDOWN' ? '京察十四日冷却尚未届满。' : '太仓现银不足 1 万两。');
        },
      },
    ];
  } else if (seat.seatId === 'works') {
    title = `工部尚书 · ${ministerName}（能力 ${officer.ability}）`;
    report = `臣${ministerName}谨奏：营造工期效率 ×${mods.constructionSpeed.toFixed(2)}，火炮产出 ×${mods.artilleryOutput.toFixed(2)}${queue.length ? `，当前在造军械 ${queue.length} 批` : '，四库炉火齐备待派'}。`;
    actions = [
      { label: '驾临钦天工部 · 格物与四库督造', primary: true, run: () => open('forge') },
      { label: '查办月港私引与海贸船课案', run: () => reform('smuggle_pass') },
    ];
  } else if (seat.seatId === 'eunuch_seal') {
    title = `司礼监掌印 · ${ministerName}（能力 ${officer.ability}）`;
    report = `奴婢${ministerName}叩奏：内帑现存体己银 ${fiscal.neitangSilver.toFixed(1)} 万两。外朝诸臣每逢缺饷便请开内库，请皇爷慎握朱批与内帑命脉。`;
    actions = [
      {
        label: '开启内库拨 5 万两救急九边',
        primary: true,
        run: () => {
          const res = director.releaseNeitang(50000);
          setReceipt(res.ok ? '司礼监已押解内帑银 5.0 万两交割户部太仓。' : '内帑已空，请先向江南或宗藩筹饷。');
        },
      },
      ...(openCabinet ? [{ label: '查看内廷与外朝派系权衡', run: openCabinet }] : []),
    ];
  } else if (seat.seatId === 'war') {
    const pool = director.world.reinforcementPool ?? 0;
    const doctor = officerDisplayName(cabinet.field_commander);
    title = `兵部尚书 · ${ministerName}（前敌督师：${doctor}）`;
    report = `臣${ministerName}谨奏：兵部候补新丁在册 ${pool.toLocaleString()} 人，边镇实练加成 ×${mods.drillEfficiency.toFixed(2)}。天下抽丁、操练与前线五百人拨补皆由兵部统辖。`;
    actions = [
      { label: '驾临兵部总校场（抽丁 · 操练 · 拨丁补额）', primary: true, run: () => open('war') },
      { label: '督办京营点验清退空饷专案', run: () => reform('camp_audit') },
    ];
  } else if (seat.seatId === 'censorate') {
    title = `都察院左都御史 · ${ministerName}（能力 ${officer.ability}）`;
    report = `臣${ministerName}谨奏：当前岁入贪腐漏卮率约 ${metrics.graftLeakRate}%。凡赈银、边饷下发各省，必以抚臣奏销、巡按踏勘、驿递解册「三证对勘」防欺君！`;
    actions = [
      { label: '督办京营核饷三证专案', primary: true, run: () => reform('camp_audit') },
      {
        label: '派遣巡按御史清查贪腐（净得 +2.2 万两）',
        run: () => {
          const res = director.auditGraft('suzhou');
          setReceipt(res.ok ? '巡按御史纠参贪墨有司，追回羡余赃款净增 2.2 万两！' : res.error === 'COOLDOWN' ? '御史巡按仍在途中，十四日内勿重派。' : '太仓不足 1 万两差遣费。');
        },
      },
    ];
  } else {
    const scoutedShengjing = (director.court.scoutedEnemyCells.shengjing ?? 0) > director.day;
    title = `锦衣卫指挥使 · ${ministerName}（能力 ${officer.ability}）`;
    report = `臣${ministerName}密奏：北镇抚司缇骑候命${scoutedShengjing ? '，盛京八旗兵马虚实已探明归档' : '，关外盛京与辽阳尚笼迷雾'}。可潜伏六部税关搜集把柄，或出塞侦敌！`;
    actions = [
      { label: '开启锦衣卫北镇抚司 · 密匣诏狱', primary: true, run: () => open('spy') },
      {
        label: scoutedShengjing ? '盛京军情已侦破（30日有效）' : '遣夜不收侦缉盛京虚实（耗 1.2 万两）',
        run: () => {
          if (scoutedShengjing) {
            setReceipt('盛京敌情已在锦衣卫掌握之中，可退朝于大地图点击盛京查看。');
            return;
          }
          const res = director.spyEnemy('shengjing');
          setReceipt(res.ok ? '夜不收快马出关！未来 30 日内盛京八旗真实兵力已全面破雾显形。' : '太仓银不足 1.2 万两或缇骑冷却未满。');
        },
      },
    ];
  }

  return (
    <aside className="throne-scroll" onClick={e => e.stopPropagation()}>
      <header className="throne-scroll-head">
        <div>
          <small>奉天殿面奏 · 随旨立办</small>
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
