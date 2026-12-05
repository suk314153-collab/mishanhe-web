import { useState } from 'react';
import type { Chronicle } from '../engine/storyDirector';

export function ChronicleDrawer({ chronicles, flags }: { chronicles: Chronicle[]; flags: Iterable<string> }) {
  const [open, setOpen] = useState(false);
  return <div className="story-chronicle"><button type="button" onClick={() => setOpen(v => !v)}>起居注</button>{open && <aside className="story-chronicle-paper" onPointerDown={e => e.stopPropagation()}><header><span>起居注</span><button type="button" onClick={() => setOpen(false)}>合卷</button></header><ol>{chronicles.length ? chronicles.slice().reverse().map((item, i) => <li key={item.day + item.title + i}><small>第 {item.day} 日 · {item.title}</small><p>{item.text}</p></li>) : <li>尚无驿报入档。</li>}</ol><p className="story-flags">脉络：{[...flags].map(x => x.replace(/^choice:/, '')).join(' · ') || '待书'}</p></aside>}</div>;
}
