import { resolveAsset } from "../resolveAsset";
import { useState } from 'react';
import { PureDialogueOverlay } from './PureDialogueOverlay';
import './openingPrologue.css';
const SCENES=['天启七年八月，乾清宫托孤，信王握住一卷未竟的山河。','十七岁的少年推却御膳，只取冷麦饼果腹。','宫门外风过丹墀，他秉烛至五更。','甲申亡国的残影，在烛焰里裂作淡墨。','若能回到开局，银粮与人心仍可重绘。','立春将至，百官、边报与四城遗憾一同候旨。','崇祯元年正月初一，鸣鞭升殿。'] as const;
export const PROLOGUE_SKIP_KEY='mishanhe_prologue_done_v1';
export function hasSeenPrologue(){try{return localStorage.getItem(PROLOGUE_SKIP_KEY)==='1';}catch{return false;}}
export function OpeningPrologue({onDone}:{onDone:(skipped:boolean)=>void}){const [scene,setScene]=useState(0);const finish=(skipped:boolean)=>{try{localStorage.setItem(PROLOGUE_SKIP_KEY,'1');}catch{}onDone(skipped);};return <main className="opening-prologue" aria-label="甲申惊梦序章"><img className="prologue-image" src={resolveAsset("/assets/prologue_qianqing.jpg")} alt=""/><div className="prologue-dialogue-shade"/><PureDialogueOverlay line={SCENES[scene]} index={scene} total={SCENES.length} onSkip={()=>finish(true)} onNext={()=>scene===SCENES.length-1?finish(false):setScene(scene+1)}/></main>}
