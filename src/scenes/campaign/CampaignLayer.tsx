import { resolveAsset } from "../../resolveAsset";
import { useEffect, useState } from 'react';
import type { SpriteUrls } from '../spriteAtlas';
import { MAP_H, MAP_W, ZONE_NODES, arcPoint, nodeById, pathArcs, toWorld } from '../warZoneData';
import { dominant, total } from './armySystem';
import { INDUSTRY, arrivalDay, pathPosition, type StormDirector } from './stormDirector';

/**
 * 地图里的动态层（放在镜头变换层内部）：前兆枯荣、行军棋子、银粮车、两军交锋。
 * 自带 rAF 刷新，按 director.t（连续时间）插值位置，不影响其他界面。
 */
export function CampaignLayer({ director, sprites, part = 'units', showDetail = true }: { director: StormDirector; sprites: SpriteUrls; part?: 'ground' | 'units'; showDetail?: boolean }) {
  const [, setFrame] = useState(0);
  useEffect(() => {
    let raf = 0;
    const loop = () => { setFrame(f => (f + 1) % 1e6); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const t = director.t;
  const w = director.world;

  if (part === 'ground') return (
    <>
      {director.threatCells().map(threat => {
        const p = toWorld(nodeById(threat.cell)!);
        const from = threat.from ? toWorld(nodeById(threat.from)!) : undefined;
        return <span key={'threat' + threat.cell} className={'cp-threat ' + threat.level} style={{ left: p.x, top: p.y }} title={threat.label} aria-label={threat.label}>
          {from && <svg className="cp-threat-arrow" style={{ left: -p.x, top: -p.y }} viewBox={`0 0 ${MAP_W} ${MAP_H}`} width={MAP_W} height={MAP_H}><path d={`M ${from.x} ${from.y} Q ${(from.x + p.x) / 2} ${Math.min(from.y, p.y) - 22} ${p.x} ${p.y}`} /></svg>}
        </span>;
      })}
      {/* 扩产后的城：旁边长出微缩水车 / 高炉 / 福船 / 红夷炮 */}
      {showDetail && Object.entries(INDUSTRY).map(([rec, info]) => {
        const level = director.engine.getIndustryLevel(rec);
        const node = level > 0 ? director.nodeByRecord(rec) : undefined;
        const src = node ? sprites[info.sprite] : undefined;
        if (!node || !src) return null;
        const p = toWorld(node);
        return <div key={'ind' + rec} className={'cp-industry lv-' + level} style={{ left: p.x, top: p.y }} data-industry={rec}><span className="cp-inv"><img src={src} alt="" draggable={false} /></span></div>;
      })}
      {/* 商帮气象随景箱落在城头：调遣选点时由 showDetail 一并收起，避免干扰路线判读。 */}
      {showDetail && ZONE_NODES.map(node => {
        const economy = director.economyOf(node.recordId ?? node.id);
        if (!economy || economy.tier === 'watching') return null;
        const p = toWorld(node);
        const loyal = economy.tier === 'loyal';
        return <span key={'guild-omen' + node.id} className={'cp-guild-omen tier-' + economy.tier} style={{ left: p.x, top: p.y }} aria-label={loyal ? '商贾输诚' : '罢市走私警兆'}>
          {loyal ? '输诚' : '罢市'}
        </span>;
      })}
      {/* 前兆与枯荣：旱纹风沙 / 集结阴霾 / 营伍躁动 / 流寇裂纹 / 救活微光 */}
      {w.effects.map((fx, i) => {
        const node = nodeById(fx.cell);
        if (!node) return null;
        const p = toWorld(node);
        return <div key={fx.cell + fx.kind + i} className={`cp-fx fx-${fx.kind}`} style={{ left: p.x, top: p.y, opacity: fx.strength }} aria-hidden="true" />;
      })}
      {w.lost.size > 0 && [...w.lost].map(cell => {
        const p = toWorld(nodeById(cell)!);
        return <div key={'lost' + cell} className="cp-fx fx-occupied" style={{ left: p.x, top: p.y }} aria-hidden="true" />;
      })}
    </>
  );

  return (
    <>

      {/* 行军前方路线：敌军赭红、我军金色，流光虚线 */}
      <svg className="cp-paths" viewBox={`0 0 ${MAP_W} ${MAP_H}`} width={MAP_W} height={MAP_H} aria-hidden="true">
        {w.armies.filter(a => t < arrivalDay(a.path, a.departDay, a.perEdge)).map(a => {
          const pos = pathPosition(a.path, a.departDay, t, a.perEdge);
          const idx = Math.max(0, a.path.indexOf(pos.from));
          return <path key={a.id} className={`cp-route side-${a.side}`} d={pathArcs(a.path, idx)} />;
        })}
        {w.carts.filter(c => t >= c.startDay && t < c.endDay).map(c => <path key={c.id} className="cp-route side-cart" d={pathArcs(c.path)} />)}
      </svg>

      {/* 军队棋子 */}
      {w.armies.map(a => {
        const pos = pathPosition(a.path, a.departDay, t, a.perEdge);
        if (pos.done && a.side === 'ming') return null; // 援军入城即并入驻军
        if (pos.done && w.clashes.some(c => c.cell === a.path[a.path.length - 1])) return null; // 交锋中由交锋棋子表现
        const p = arcPoint(pos.from, pos.to, pos.k);
        // 明军按主力兵种挂徽章：骑兵 / 守备步卒 / 水师；后金用玄铁兵牌
        const kind = dominant(a.troops);
        const token = a.side === 'jin' ? sprites.tokenJin : (kind === 'horse' ? sprites.badgeCavalry : kind === 'navy' ? sprites.badgeNavy : sprites.badgeShield) ?? sprites.tokenMing;
        return (
          <div key={a.id} className={`cp-unit side-${a.side}${pos.done ? ' is-arrived' : ''}`} style={{ left: p.x, top: p.y }} data-army={a.id}>
            <span className="cp-inv">
              {token && <img src={token} alt="" draggable={false} />}
              <b>{a.kind === 'reinforcement' ? `补丁 500 · 剩 ${Math.max(0, Math.ceil(arrivalDay(a.path, a.departDay, a.perEdge) - t))} 日` : (total(a.troops) / 10000).toFixed(1) + '万'}</b>
            </span>
          </div>
        );
      })}

      {/* 银车 / 粮车：按内核解银天数在驿道上走 */}
      {w.carts.filter(c => t >= c.startDay && t < c.endDay).map(c => {
        const k = (t - c.startDay) / (c.endDay - c.startDay);
        const edges = c.path.length - 1;
        const seg = Math.min(edges - 1, Math.floor(k * edges));
        const p = arcPoint(c.path[seg], c.path[seg + 1], k * edges - seg);
        return (
          <div key={c.id} className={`cp-cart kind-${c.kind}`} style={{ left: p.x, top: p.y }} data-cart={c.id}>
            <span className="cp-inv">
              <img src={(c.kind === 'silver' ? sprites.silverCart : sprites.grainCart) ?? (c.kind === 'silver' ? resolveAsset("/assets/ui_tokens/token_gold_ingot.png") : resolveAsset("/assets/ui_tokens/token_grain_hu.png"))} alt="" draggable={false} />
            </span>
          </div>
        );
      })}

      {/* 流寇占格：挂火把徽章 */}
      {sprites.badgeBandit && w.effects.filter(fx => fx.kind === 'bandit' && !w.lost.has(fx.cell)).map(fx => {
        const p = toWorld(nodeById(fx.cell)!);
        return (
          <div key={'bandit' + fx.cell} className="cp-badge" style={{ left: p.x, top: p.y }} data-bandit={fx.cell} title="流寇">
            <span className="cp-inv"><img src={sprites.badgeBandit} alt="流寇" draggable={false} /></span>
          </div>
        );
      })}

      {/* 两军交锋 */}
      {w.clashes.map((c, idx) => {
        const p = toWorld(nodeById(c.cell)!);
        const k = Math.min(1, Math.max(0, (t - c.startDay) / Math.max(0.01, c.endDay - c.startDay)));
        const ming = Math.round(c.ming[0] + (c.ming[1] - c.ming[0]) * k);
        const enemy = Math.round(c.enemy[0] + (c.enemy[1] - c.enemy[0]) * k);
        const plunder = c.ming[0] === 0;
        return (
          <div key={'clash-' + c.cell + '-' + idx} className={'cp-clash' + (plunder ? ' is-plunder' : '')} style={{ left: p.x, top: p.y }}>
            <span className="cp-inv">
              <i className="cp-clash-glow" />
              {!plunder && sprites.tokenMing && <img className="cp-clash-ming" src={sprites.tokenMing} alt="" draggable={false} />}
              {sprites.tokenJin && <img className="cp-clash-jin" src={sprites.tokenJin} alt="" draggable={false} />}
              <b>{plunder ? `虏焚掠 ${(enemy / 10000).toFixed(1)}万` : `明 ${(ming / 10000).toFixed(1)}万　敌 ${(enemy / 10000).toFixed(1)}万`}</b>
            </span>
          </div>
        );
      })}
    </>
  );
}
