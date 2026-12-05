import { resolveAsset } from "../resolveAsset";
export type MinisterSprite = 'cabinet_stand' | 'civil_stand' | 'war_stand' | 'spy_stand' | 'cabinet_bow' | 'civil_bow' | 'war_bow' | 'spy_bow';

/** Pre-cut transparent portraits: no atlas extraction and deliberately no geometric fallback. */
export function MinisterSpriteIcon({ kind, className = '' }: { kind: MinisterSprite; className?: string }) {
  return <img className={'minister-sprite ' + className} src={resolveAsset(`/assets/cutouts/minister_${kind}.png`)} alt="" draggable={false} />;
}
