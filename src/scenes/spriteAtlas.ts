import { resolveAsset } from "../resolveAsset";
/**
 * 从白底图集抠白底、切出地图与界面用的贴图。
 * 三通道都高于 242 的像素全透明；222–242 之间羽化，并去掉边缘的白色混色。
 * - sprites_sheet.webp（1376×768）：边堡、城门楼、石拱桥、明 / 后金兵牌（框由用户实测给出）
 * - sprites_sheet2.webp（1376×768）：皇帝行寶印、银箱、银车、粮车、四条天工格物（框按非白像素自动量出）
 */
import { SPRITE_SHEET } from './warZoneData';

export const SPRITE_SHEET2 = resolveAsset("/assets/map/sprites_sheet2.webp");

type Rect = readonly [number, number, number, number];

export const SPRITE_RECTS = {
  fort: [70, 291, 276, 200], // 长城红衣炮边堡
  city: [434, 271, 256, 230], // 州府城门楼
  bridge: [757, 308, 250, 173], // 江南石拱桥帆船
  tokenMing: [93, 544, 197, 203], // 大明“明”字兵牌
  tokenJin: [436, 545, 197, 202], // 后金玄铁骑射兵牌
} as const satisfies Record<string, Rect>;

export const SPRITE_RECTS2 = {
  seal: [47, 56, 254, 264], // 皇帝行寶
  chest: [396, 52, 245, 273], // 银箱
  silverCart: [705, 32, 307, 284], // 银车
  grainCart: [1047, 73, 292, 235], // 粮车
  techAgri: [22, 440, 316, 265], // 龙尾水车·番薯
  techCraft: [368, 441, 304, 261], // 晋铁高炉
  techNavy: [720, 386, 285, 335], // 远洋大福船
  techArtillery: [1050, 476, 306, 218], // 西洋红夷重炮
} as const satisfies Record<string, Rect>;

export const SPRITE_SHEET3 = resolveAsset("/assets/map/badges_sheet.webp");

/** 兵种徽章（第三步军队系统用；流寇占格已先用上火把徽章） */
export const SPRITE_RECTS3 = {
  badgeCavalry: [22, 213, 318, 338], // 弯刀马首：骑兵
  badgeShield: [350, 213, 336, 339], // 盾与双箭：守备 / 步卒
  badgeBandit: [692, 211, 335, 341], // 裂纹火把：流寇
  badgeNavy: [1029, 213, 333, 339], // 福船：水师
} as const satisfies Record<string, Rect>;

export type SpriteKey = keyof typeof SPRITE_RECTS | keyof typeof SPRITE_RECTS2 | keyof typeof SPRITE_RECTS3;
export type SpriteUrls = Partial<Record<SpriteKey, string>>;

const HARD = 242;
const SOFT = 222;

export function keyOutWhite(data: Uint8ClampedArray) {
  for (let i = 0; i < data.length; i += 4) {
    const m = Math.min(data[i], data[i + 1], data[i + 2]);
    if (m >= HARD) { data[i + 3] = 0; continue; }
    if (m > SOFT) {
      const a = (HARD - m) / (HARD - SOFT);
      for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, (data[i + c] - (1 - a) * 255) / a));
      data[i + 3] = Math.round(a * 255);
    }
  }
}

function cut(src: string, rects: Record<string, Rect>): Promise<SpriteUrls> {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const out: Record<string, string> = {};
      for (const [key, [x, y, w, h]] of Object.entries(rects)) {
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) continue;
        ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
        const pixels = ctx.getImageData(0, 0, w, h);
        keyOutWhite(pixels.data);
        ctx.putImageData(pixels, 0, 0);
        out[key] = canvas.toDataURL('image/png');
      }
      resolve(out as SpriteUrls);
    };
    img.onerror = () => resolve({});
    img.src = src;
  });
}

let cache: Promise<SpriteUrls> | undefined;

export function loadSprites(): Promise<SpriteUrls> {
  cache ??= Promise.all([cut(SPRITE_SHEET, SPRITE_RECTS), cut(SPRITE_SHEET2, SPRITE_RECTS2), cut(SPRITE_SHEET3, SPRITE_RECTS3)])
    .then(([a, b, c]) => ({ ...a, ...b, ...c }));
  return cache;
}
