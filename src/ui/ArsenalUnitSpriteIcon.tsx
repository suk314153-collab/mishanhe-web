import { resolveAsset } from "../resolveAsset";
export type ArsenalSprite = 'polearmsArmor' | 'musketsPowder' | 'heavyCavalryHorses' | 'heavyCannonsCarts' | 'weisuo' | 'pikemen' | 'musketeers' | 'elite_cavalry';
const spriteFile: Record<ArsenalSprite, string> = {
  polearmsArmor: 'equip_polearms.png', musketsPowder: 'equip_muskets.png',
  heavyCavalryHorses: 'equip_cavalry.png', heavyCannonsCarts: 'equip_cannons.png',
  weisuo: 'unit_weisuo.png', pikemen: 'unit_pikemen.png', musketeers: 'unit_musketeers.png', elite_cavalry: 'unit_cavalry.png',
};

export function ArsenalUnitSpriteIcon({ kind, alt = '', className = '' }: { kind: ArsenalSprite; alt?: string; className?: string }) {
  return <img className={className} src={resolveAsset(`/assets/cutouts/${spriteFile[kind]}`)} alt={alt} draggable={false} />;
}
