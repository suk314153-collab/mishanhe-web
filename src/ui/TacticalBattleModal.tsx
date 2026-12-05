import { useEffect, useState } from 'react';
import type { Arsenal, UnitTierId } from '../engine/militaryTraining';

import {
  ENEMY_ARCHETYPES,
  ENEMY_TACTIC_LABELS,
  executeCutSupplyManeuver,
  FAMOUS_GENERALS_TACTICS,
  getTacticCounterMatch,
  getUnitCounterInfo,
  stepTacticalBattleRound,
  supplyCombatModifier,
  UNIT_TIER_NAMES,
  type BattleTheaterState,
  type EnemyArchetypeId,
} from '../engine/tacticalWarfare';
import type { FiscalState } from '../engine/mingFiscalModel';
import { resolveAsset } from '../resolveAsset';
import './tacticalBattle.css';

const MING_UNIT_ICONS: Record<UnitTierId, string> = {
  weisuo: '/assets/cutouts/unit_weisuo.png',
  pikemen: '/assets/cutouts/unit_pikemen.png',
  musketeers: '/assets/cutouts/unit_musketeers.png',
  artillery: '/assets/cutouts/equip_cannons.png',
  elite_cavalry: '/assets/cutouts/unit_cavalry.png',
};

const ENEMY_ICONS: Record<EnemyArchetypeId, string> = {
  eight_banners_heavy: '/assets/cutouts/token_jin.png',
  ujenchoha_artillery: '/assets/cutouts/token_jin.png',
  mongol_raiders: '/assets/cutouts/token_mongol.png',
  roving_rebels: '/assets/cutouts/token_rebel.png',
};

const TIER_IDS: UnitTierId[] = ['weisuo', 'pikemen', 'musketeers', 'artillery', 'elite_cavalry'];

export function TacticalBattleModal({
  theaters,
  initialTheaterCityId,
  fiscal,
  arsenal,
  onUpdateTheaters,
  onCutSupplyCost,
  onBattleVictory,
  onClose,
}: {
  theaters: BattleTheaterState[];
  initialTheaterCityId?: string;
  fiscal: FiscalState;
  arsenal: Arsenal;
  onUpdateTheaters: (next: BattleTheaterState[]) => void;
  onCutSupplyCost: (costWan: number) => boolean;
  onBattleVictory: (capturedCityId: string, loot: Partial<Arsenal>, isWipeout: boolean) => void;
  onClose: () => void;
}) {
  const [activeId, setActiveId] = useState<string>(() => {
    if (initialTheaterCityId) {
      const matched = theaters.find(
        t => t.targetCityId === initialTheaterCityId || t.originCityId === initialTheaterCityId,
      );
      if (matched) return matched.id;
    }
    return theaters[0]?.id ?? 'theater_ningjin';
  });
  const [mobileTab, setMobileTab] = useState<'formation' | 'tactics'>('formation');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const theater = theaters.find(t => t.id === activeId) ?? theaters[0];
  const enemyDef = ENEMY_ARCHETYPES[theater.enemyArchetype];
  const counterInfo = getUnitCounterInfo(theater.mingTier, theater.enemyArchetype);
  const supplyMod = supplyCombatModifier(theater.enemySupply);

  const patchTheater = (updated: BattleTheaterState) => {
    onUpdateTheaters(theaters.map(t => (t.id === updated.id ? updated : t)));
  };

  const handleCutSupply = () => {
    if (theater.enemySupply === 'encircled' || theater.resolvedOutcome) return;
    if (!onCutSupplyCost(1.2)) return;
    patchTheater(executeCutSupplyManeuver(theater));
  };

  const handleFightRound = () => {
    if (theater.resolvedOutcome) return;
    const res = stepTacticalBattleRound(theater);
    patchTheater(res.nextTheater);
    if (res.capturedCityId && res.loot) {
      onBattleVictory(
        res.capturedCityId,
        res.loot,
        res.nextTheater.resolvedOutcome === 'ming_encircled_wipeout',
      );
    }
  };

  return (
    <section
      className="tactical-modal"
      role="dialog"
      aria-modal="true"
      aria-label="大明军机演武堂·野战攻城与断粮合围沙盘"
      onPointerDown={e => e.stopPropagation()}
      onWheel={e => e.stopPropagation()}
    >
      <div
        className="tactical-stage"
        style={{ backgroundImage: `url('${resolveAsset('/assets/panel_war_forge_bright.jpg')}')` }}
      >
        <div className="tactical-paper">
          <header className="tb-header">
            <div className="tb-theater-tabs" role="tablist" aria-label="五大战略战区选择">
              {theaters.map(t => {
                const won =
                  t.resolvedOutcome === 'ming_encircled_wipeout' ||
                  t.resolvedOutcome === 'ming_victory_retreat';
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={
                      'tb-theater-tab' +
                      (t.id === theater.id ? ' is-active' : '') +
                      (won ? ' is-won' : '')
                    }
                    onClick={() => setActiveId(t.id)}
                  >
                    <small>{won ? '✓ 已奏凯' : t.terrain}</small>
                    <b>{t.name.split(' · ')[0]}</b>
                  </button>
                );
              })}
            </div>

            <div className="tb-arsenal-strip">
              <span>太仓 <b>{fiscal.taicangSilver.toFixed(1)}</b> 万</span>
              <span>鸟铳 <b>{(arsenal.musketsPowder / 1000).toFixed(1)}k</b></span>
              <span>红夷炮 <b>{(arsenal.heavyCannonsCarts / 1000).toFixed(1)}k</b></span>
              <span>战马 <b>{(arsenal.heavyCavalryHorses / 1000).toFixed(1)}k</b></span>
            </div>

            <button type="button" className="tb-close-btn" onClick={onClose}>
              收帐归图 (ESC)
            </button>
          </header>

          <div className="tb-mobile-switch">
            <button
              type="button"
              className={mobileTab === 'formation' ? 'is-active' : ''}
              onClick={() => setMobileTab('formation')}
            >
              兵种克制与断粮包围网
            </button>
            <button
              type="button"
              className={mobileTab === 'tactics' ? 'is-active' : ''}
              onClick={() => setMobileTab('tactics')}
            >
              名将战法与擂鼓决战
            </button>
          </div>

          <div className={'tb-body-grid mode-' + mobileTab}>
            {/* LEFT PANE: Unit Counter Matrix + Supply/Encirclement Ring */}
            <section className="tb-col" aria-label="敌我兵种克制与断粮包围网">
              <div className="tb-col-title">
                <b>{theater.name}</b>
                <span>第 {theater.round} 合 · 地形：{theater.terrain}</span>
              </div>

              <div className="tb-vs-arena">
                <div className="tb-army-card is-ming">
                  <div className="tb-army-top">
                    <img src={resolveAsset(MING_UNIT_ICONS[theater.mingTier])} alt="明军" />
                    <div>
                      <small>大明先锋营制</small>
                      <b>{UNIT_TIER_NAMES[theater.mingTier]}</b>
                      <span>兵力 {theater.mingTroops.toLocaleString()} 人</span>
                    </div>
                  </div>
                  <label className="tb-org-bar">
                    <span>军心组织度 {theater.mingOrg}/100</span>
                    <progress value={theater.mingOrg} max="100" />
                  </label>
                </div>

                <div
                  className={
                    'tb-counter-seal ' +
                    (counterInfo.mult >= 1.2 ? 'is-advantage' : counterInfo.mult < 0.85 ? 'is-disadvantage' : 'is-even')
                  }
                >
                  <b>×{counterInfo.mult.toFixed(2)}</b>
                  <small>
                    {counterInfo.mult >= 1.2 ? '兵种大克' : counterInfo.mult < 0.85 ? '兵种被克' : '正面相持'}
                  </small>
                </div>

                <div className="tb-army-card is-enemy">
                  <div className="tb-army-top">
                    <img src={resolveAsset(ENEMY_ICONS[theater.enemyArchetype])} alt="敌军" />
                    <div>
                      <small>敌方当面主力 · {ENEMY_TACTIC_LABELS[theater.enemyTactic]}</small>
                      <b>{enemyDef.name}</b>
                      <span>兵力 {theater.enemyTroops.toLocaleString()} 人</span>
                    </div>
                  </div>
                  <label className="tb-org-bar is-enemy-bar">
                    <span>敌军组织度 {theater.enemyOrg}/100</span>
                    <progress value={theater.enemyOrg} max="100" />
                  </label>
                </div>
              </div>

              <p className="tb-counter-reason">
                <b>克制推演：</b>{counterInfo.reason}（{enemyDef.weaknessHint}）
              </p>

              <div className="tb-tier-selector">
                <small>切换大明出战先锋兵种（体验五阶兵种克制差异）：</small>
                <div className="tb-tier-pills">
                  {TIER_IDS.map(tid => {
                    const c = getUnitCounterInfo(tid, theater.enemyArchetype);
                    return (
                      <button
                        key={tid}
                        type="button"
                        disabled={Boolean(theater.resolvedOutcome)}
                        className={theater.mingTier === tid ? 'is-active' : ''}
                        onClick={() => patchTheater({ ...theater, mingTier: tid })}
                      >
                        <b>{UNIT_TIER_NAMES[tid]}</b>
                        <em>×{c.mult.toFixed(2)}</em>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={'tb-encircle-box status-' + theater.enemySupply}>
                <div className="tb-encircle-head">
                  <b>断粮包围网态势</b>
                  <div className="tb-supply-steps">
                    <span className={theater.enemySupply === 'supplied' ? 'is-on' : ''}>① 粮道畅通</span>
                    <i>→</i>
                    <span className={theater.enemySupply === 'flanked' ? 'is-on' : ''}>② 侧翼受胁</span>
                    <i>→</i>
                    <span className={theater.enemySupply === 'encircled' ? 'is-on is-kill' : ''}>
                      ③ 四面合围全歼
                    </span>
                  </div>
                </div>
                <p>{supplyMod.label}</p>
                <button
                  type="button"
                  className="tb-cut-supply-btn"
                  disabled={
                    theater.enemySupply === 'encircled' ||
                    Boolean(theater.resolvedOutcome) ||
                    fiscal.taicangSilver < 1.2
                  }
                  onClick={handleCutSupply}
                >
                  {theater.enemySupply === 'encircled'
                    ? '✓ 已完成四面断粮铁桶合围（击溃必全歼缴械）'
                    : '遣奇兵水师截断敌后粮道（耗行粮银 1.2 万两）'}
                </button>
              </div>
            </section>

            {/* RIGHT PANE: Famous Generals Tactics + Live Combat Execution */}
            <section className="tb-col" aria-label="名将督师战法与三合决战">
              <div className="tb-col-title">
                <b>钦点名将督师战法</b>
                <span>当面敌阵：{ENEMY_TACTIC_LABELS[theater.enemyTactic]}</span>
              </div>

              <div className="tb-tactics-list">
                {FAMOUS_GENERALS_TACTICS.map(tac => {
                  const counters = getTacticCounterMatch(tac.id, theater.enemyTactic);
                  const active = theater.selectedTactic === tac.id;
                  return (
                    <button
                      type="button"
                      key={tac.id}
                      disabled={Boolean(theater.resolvedOutcome)}
                      className={'tb-tactic-card' + (active ? ' is-selected' : '')}
                      onClick={() => patchTheater({ ...theater, selectedTactic: tac.id })}
                    >
                      <img src={resolveAsset(tac.portrait)} alt={tac.commander} />
                      <div className="tb-tactic-copy">
                        <div className="tb-tactic-head">
                          <b>{tac.title}</b>
                          <span>{tac.commander}</span>
                          {counters && <em className="is-counter">★ 破敌阵克制</em>}
                        </div>
                        <small>{tac.desc}</small>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="tb-command-bar">
                {!theater.resolvedOutcome ? (
                  <button type="button" className="tb-drum-btn" onClick={handleFightRound}>
                    擂鼓进战 · 指挥第 {theater.round + 1} 合交锋
                  </button>
                ) : (
                  <div className="tb-victory-banner">
                    <b>
                      {theater.resolvedOutcome === 'ming_encircled_wipeout'
                        ? '露布献捷：四面断粮合围全歼敌主力！'
                        : theater.resolvedOutcome === 'ming_victory_retreat'
                          ? '阵前奏凯：击溃当面敌军收复防线！'
                          : '车营敛阵：前锋暂退重整'}
                    </b>
                    <button type="button" onClick={onClose}>
                      凯旋归图
                    </button>
                  </div>
                )}
              </div>

              <div className="tb-logs-box" aria-label="军前塘报实录">
                {theater.battleLogs.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
