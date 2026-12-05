import { useEffect } from 'react';
export function PureDialogueOverlay({line,index,total,onNext,onSkip}:{line:string;index:number;total:number;onNext:()=>void;onSkip:()=>void}){
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onSkip();if(e.key==='Enter'||e.key===' ')onNext();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[onNext,onSkip]);
 return <div className="pure-dialogue" onClick={onNext} role="presentation"><button className="pure-dialogue-skip" onClick={e=>{e.stopPropagation();onSkip();}}>径入大殿 / 跳过</button><div className="pure-dialogue-line"><small>{index+1} / {total}</small><p>{line}</p><i>点击画面继续</i></div></div>;
}
