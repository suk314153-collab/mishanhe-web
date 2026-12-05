import { useEffect } from 'react';

export function PureDialogueOverlay({
  line,
  speaker,
  index,
  total,
  onNext,
  onSkip,
}: {
  line: string;
  speaker?: string;
  index: number;
  total: number;
  onNext: () => void;
  onSkip: () => void;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
      if (e.key === 'Enter' || e.key === ' ') onNext();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onNext, onSkip]);

  return (
    <div className="pure-dialogue" onClick={onNext} role="presentation">
      <button
        type="button"
        className="pure-dialogue-skip"
        onClick={e => {
          e.stopPropagation();
          onSkip();
        }}
      >
        径入大殿 · 跳过序章
      </button>
      <div className="pure-dialogue-line">
        <small>
          {speaker ? `${speaker}　·　` : ''}第 {index + 1} / {total} 幕
        </small>
        <p>{line}</p>
        <i>轻触画面或按空格续阅 · ESC 径入奉天殿</i>
      </div>
    </div>
  );
}
