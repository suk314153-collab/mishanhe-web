import type { CityVignette } from '../engine/storyDirector';

export function CityVignetteOverlay({ vignette, onAction }: { vignette?: CityVignette; onAction: (id: string) => void }) {
  if (!vignette) return null;
  return <section className="story-vignette"><p>{vignette.text}</p><div>{vignette.actions.map(action => <button type="button" key={action.id} onClick={() => onAction(action.id)}>{action.label}</button>)}</div></section>;
}
