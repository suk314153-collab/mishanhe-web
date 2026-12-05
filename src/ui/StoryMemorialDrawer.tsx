import { useState } from 'react';
import type { StoryMemorial } from '../engine/storyDirector';

export function StoryMemorialDrawer({ memorial, onChoose, onClose }: { memorial?: StoryMemorial; onChoose: (optionId: string) => void; onClose: () => void }) {
  const [sealed, setSealed] = useState<string>();
  if (!memorial) return null;
  const choose = (id: string) => { if (sealed) return; setSealed(id); window.setTimeout(() => { onChoose(id); setSealed(undefined); }, 620); };
  return <aside className="story-memorial" onPointerDown={e => e.stopPropagation()}><div className="story-memorial-paper"><button className="story-close" type="button" onClick={onClose}>暂收入匣</button><small>内阁票拟 · 急奏</small><h2>{memorial.title}</h2><p>{memorial.body}</p><div className="story-options">{memorial.options.slice(0,6).map(option => <button type="button" key={option.id} disabled={!!sealed} onClick={() => choose(option.id)}><b>{option.label}</b><small>{option.consequence}</small>{option.ministerWhisper&&<em>臣工复奏：{option.ministerWhisper}</em>}{sealed === option.id && <i>皇帝<br/>行寶</i>}</button>)}</div></div></aside>;
}
