import { resolveAsset } from "../resolveAsset";
import { useEffect, useMemo, useRef, useState } from 'react';
import './titleScreen.css';

/**
 * 开局标题页：用户提供的 10 秒山河画卷视频（1280×720）循环铺满全屏，
 * 右侧三块宣纸牌匾就是开局选项：启卷治世 / 续阅旧档 / 退出游戏。
 * 视频里第三块牌匾原字为重复的「续阅旧档」，这里取视频原样纸面、抹去原字，
 * 用同样墨色、字号写上「退出游戏」，生成贴片精确盖在第三块上。
 */

export const TITLE_VIDEO = resolveAsset("/assets/title/title_scroll.mp4");
const VW = 1280;
const VH = 720;
/** 三块牌匾在视频画面里的像素框（实测） */
export const PLAQUES = [
  { id: 'start', label: '启卷治世', x: 1044, y: 395, w: 162, h: 54 },
  { id: 'continue', label: '续阅旧档', x: 1044, y: 457, w: 162, h: 54 },
  { id: 'exit', label: '退出游戏', x: 1044, y: 523, w: 162, h: 54 },
] as const;
/** 第三块牌匾原字的范围（用于抹字、写字） */
const EXIT_TEXT = { x0: 1082, x1: 1190, y0: 539, y1: 564 };
const PATCH = { x: 1036, y: 518, w: 178, h: 64 };

type Action = (typeof PLAQUES)[number]['id'];

/** 从视频取一帧，生成「退出游戏」牌匾贴片 */
async function makeExitPlaque(): Promise<string | null> {
  try {
    await document.fonts.load('600 27px "Imperial Song"');
    const v = document.createElement('video');
    v.src = TITLE_VIDEO;
    v.muted = true;
    v.preload = 'auto';
    v.playsInline = true;
    await new Promise<void>((resolve, reject) => { v.addEventListener('loadeddata', () => resolve(), { once: true }); v.addEventListener('error', () => reject(), { once: true }); });
    v.currentTime = 2;
    await new Promise<void>(resolve => v.addEventListener('seeked', () => resolve(), { once: true }));
    const c = document.createElement('canvas');
    c.width = PATCH.w; c.height = PATCH.h;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(v, PATCH.x, PATCH.y, PATCH.w, PATCH.h, 0, 0, PATCH.w, PATCH.h);
    // 抹字：在文字框上下两条干净行之间逐列插值
    const img = g.getImageData(0, 0, PATCH.w, PATCH.h);
    const d = img.data;
    const at = (x: number, y: number) => (y * PATCH.w + x) * 4;
    const tx0 = EXIT_TEXT.x0 - 4 - PATCH.x, tx1 = EXIT_TEXT.x1 + 4 - PATCH.x;
    const ty0 = EXIT_TEXT.y0 - 3 - PATCH.y, ty1 = EXIT_TEXT.y1 + 3 - PATCH.y;
    for (let x = tx0; x <= tx1; x++) {
      const a = at(x, ty0 - 1), b = at(x, ty1 + 1);
      for (let y = ty0; y <= ty1; y++) {
        const k = (y - ty0) / (ty1 - ty0), i = at(x, y);
        for (let ch = 0; ch < 3; ch++) d[i + ch] = Math.round(d[a + ch] * (1 - k) + d[b + ch] * k);
      }
    }
    for (const [edge, dir] of [[tx0, -1], [tx1, 1]] as const) {
      for (let s = 1; s <= 3; s++) {
        const x = edge + dir * s;
        for (let y = ty0; y <= ty1; y++) {
          const i = at(x, y), j = at(edge, y), k = s / 4;
          for (let ch = 0; ch < 3; ch++) d[i + ch] = Math.round(d[j + ch] * (1 - k) + d[i + ch] * k);
        }
      }
    }
    g.putImageData(img, 0, 0);
    g.filter = 'blur(0.35px)';
    g.fillStyle = 'rgb(60,52,42)';
    g.font = '600 27px "Imperial Song"';
    const chars = ['退', '出', '游', '戏'];
    const step = (EXIT_TEXT.x1 - EXIT_TEXT.x0 + 1) / 4;
    chars.forEach((ch, i) => {
      const w = g.measureText(ch).width;
      g.fillText(ch, EXIT_TEXT.x0 - PATCH.x + i * step + (step - w) / 2, EXIT_TEXT.y1 - PATCH.y - 1);
    });
    return c.toDataURL('image/png');
  } catch {
    return null;
  }
}

function useCover() {
  const [box, setBox] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setBox({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return useMemo(() => {
    const s = Math.max(box.w / VW, box.h / VH);
    return { s, ox: (box.w - VW * s) / 2, oy: (box.h - VH * s) / 2 };
  }, [box]);
}

export default function TitleScreen({ onStart, onContinue, hasSave = false }: { onStart: () => void; onContinue?: () => void; hasSave?: boolean }) {
  const cover = useCover();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [exitPatch, setExitPatch] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [closed, setClosed] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    makeExitPlaque().then(setExitPatch);
    for (const url of ['/assets/prologue_qianqing.jpg', '/assets/court_throne_bright.jpg']) {
      const img = new Image();
      img.src = resolveAsset(url);
    }
  }, []);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(''), 2600);
    return () => window.clearTimeout(t);
  }, [note]);

  const act = (id: Action) => {
    if (leaving) return;
    if (id === 'start') {
      setLeaving(true);
      window.setTimeout(onStart, 650);
    } else if (id === 'continue') {
      if (hasSave && onContinue) { setLeaving(true); window.setTimeout(onContinue, 650); }
      else setNote('尚无旧档。启卷治世之后，存档会写在这里。');
    } else {
      window.close();
      // 浏览器通常不许脚本关闭用户自己打开的页，退一步：掩卷黑屏
      window.setTimeout(() => setClosed(true), 200);
    }
  };

  // 视频像素 → 屏幕像素
  const place = (p: { x: number; y: number; w: number; h: number }) => ({
    left: cover.ox + p.x * cover.s,
    top: cover.oy + p.y * cover.s,
    width: p.w * cover.s,
    height: p.h * cover.s,
  });
  // 热区：比牌匾左右放宽，上下撑满两块之间的空隙（互不重叠）
  const hot = (p: { x: number; y: number; w: number; h: number }) => {
    const gap = (62 - p.h) / 2;
    return place({ x: p.x - 24, y: p.y - gap, w: p.w + 48, h: p.h + gap * 2 });
  };

  return (
    <main className={'ts-root' + (leaving ? ' is-leaving' : '')} aria-label="觅山河 · 崇祯十七年">
      <video ref={videoRef} className="ts-video" src={TITLE_VIDEO} autoPlay loop muted={muted} playsInline preload="auto" />
      {exitPatch && <img className="ts-patch" src={exitPatch} alt="" style={place(PATCH)} draggable={false} />}
      <nav className="ts-menu" aria-label="开局选项">
        {PLAQUES.map(p => (
          <button key={p.id} type="button" className={'ts-hot is-' + p.id} style={hot(p)} data-title-action={p.id} aria-label={p.label} onClick={() => act(p.id)}>
            <i className="ts-glow" style={{ left: 24 * cover.s, right: 24 * cover.s, top: ((62 - p.h) / 2) * cover.s, bottom: ((62 - p.h) / 2) * cover.s }} />
          </button>
        ))}
      </nav>
      {note && <p className="ts-note" style={{ right: Math.max(8, window.innerWidth - (cover.ox + 1206 * cover.s)), top: cover.oy + 584 * cover.s }}>{note}</p>}
      <button type="button" className="ts-sound" onClick={() => { setMuted(m => !m); videoRef.current?.play().catch(() => undefined); }} aria-pressed={!muted}>
        {muted ? '声 · 关' : '声 · 开'}
      </button>
      {closed && (
        <div className="ts-closed" role="dialog" aria-label="已掩卷">
          <p>已掩卷。</p>
          <small>浏览器不允许网页自行关闭，可直接关闭此页。</small>
          <button type="button" onClick={() => setClosed(false)}>重新展卷</button>
        </div>
      )}
    </main>
  );
}
