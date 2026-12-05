import { useEffect } from 'react';
import type { Courier } from '../engine/storyDirector';

export function PigeonTickerBar({ courier, onArchive, onFocus }: { courier?: Courier; onArchive: () => void; onFocus: (nodeId: string) => void }) {
  useEffect(() => { if (!courier) return; const timer = window.setTimeout(onArchive, 6000); return () => window.clearTimeout(timer); }, [courier, onArchive]);
  if (!courier) return null;
  return <button className="story-pigeon" type="button" onClick={() => courier.targetNodeId && onFocus(courier.targetNodeId)} aria-label="飞鸽驿报，点击巡视关联城池"><span>飞鸽驿报</span>{courier.text}</button>;
}
