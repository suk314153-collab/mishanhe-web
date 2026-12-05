import { resolveAsset } from "../resolveAsset";
import { useEffect, useState } from 'react';
import { keyOutWhite } from '../scenes/spriteAtlas';

const SHEET = resolveAsset("/assets/faction_spy_sprites.jpg");
export const FACTION_SPRITES = {
  court: [28, 77, 292, 240], balance: [383, 55, 272, 268], spy: [720, 69, 287, 252], dossier: [1059, 74, 273, 252],
  eunuch: [37, 434, 287, 247], donglin: [379, 422, 285, 262], military: [735, 399, 239, 293], pragmatist: [1065, 420, 287, 280],
} as const;
export type FactionSprite = keyof typeof FACTION_SPRITES;
const cache = new Map<FactionSprite, Promise<string | undefined>>();
function sprite(kind: FactionSprite) {
  let hit = cache.get(kind); if (hit) return hit;
  hit = new Promise(resolve => { const image = new Image(); image.onload = () => { const [x, y, w, h] = FACTION_SPRITES[kind], canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const ctx = canvas.getContext('2d', { willReadFrequently: true }); if (!ctx) return resolve(undefined); ctx.drawImage(image, x, y, w, h, 0, 0, w, h); const pixels = ctx.getImageData(0, 0, w, h); keyOutWhite(pixels.data); ctx.putImageData(pixels, 0, 0); resolve(canvas.toDataURL('image/png')); }; image.onerror = () => resolve(undefined); image.src = SHEET; });
  cache.set(kind, hit); return hit;
}
export function FactionSpriteIcon({ kind, alt = '', className }: { kind: FactionSprite; alt?: string; className?: string }) { const [src, setSrc] = useState<string>(); useEffect(() => { let live = true; sprite(kind).then(value => { if (live) setSrc(value); }); return () => { live = false; }; }, [kind]); return src ? <img className={className} src={src} alt={alt} draggable={false}/> : <span className={className} aria-hidden="true" />; }
