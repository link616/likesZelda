// 引擎选择器 - 红方/黑方各一个下拉
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { ENGINES } from '@shared/engineList';
import type { EngineId } from '@shared/types';
import { useGameStore } from '@/store/gameStore';

interface Props {
  side: 'red' | 'black';
}

export default function EngineSelector({ side }: Props) {
  const { redEngine, blackEngine, setRedEngine, setBlackEngine, isAiThinking, isAutoPlaying } = useGameStore();
  const selectedId: EngineId = side === 'red' ? redEngine : blackEngine;
  const setSelected = side === 'red' ? setRedEngine : setBlackEngine;
  const selected = ENGINES.find((e) => e.id === selectedId) ?? ENGINES[0];

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const disabled = isAiThinking || isAutoPlaying;

  return (
    <div className="flex items-center gap-3" ref={ref}>
      <div
        className={[
          'w-11 h-11 rounded-full flex items-center justify-center font-brush text-xl border-2',
          side === 'red'
            ? 'bg-gradient-to-b from-vermilion-light to-vermilion-dark text-paper border-gold-light/60 shadow-piece-red'
            : 'bg-gradient-to-b from-ink-700 to-ink-950 text-paper border-gold/50 shadow-piece-black',
        ].join(' ')}
      >
        {side === 'red' ? '红' : '黑'}
      </div>

      <div className="relative flex-1 min-w-0">
        <button
          className="w-full flex items-center gap-2 p-2 rounded-md bg-ink-850/80 border border-gold/20 hover:border-gold/40 transition-colors disabled:opacity-60"
          onClick={() => !disabled && setOpen(!open)}
          disabled={disabled}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border"
            style={{
              backgroundColor: `${selected.brandColor}22`,
              color: selected.brandColor,
              borderColor: `${selected.brandColor}55`,
            }}
          >
            {selected.initial}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="text-sm font-body text-paper truncate">{selected.name}</div>
            <div className="text-[10px] text-gold/50 truncate">{selected.description}</div>
          </div>
          <ChevronDown size={14} className={`text-gold/60 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="absolute z-50 mt-1 w-full bg-ink-900 border border-gold/30 rounded-md shadow-[0_8px_24px_rgba(0,0,0,0.6)] py-1 animate-slide-up max-h-80 overflow-y-auto">
            {ENGINES.map((e) => (
              <button
                key={e.id}
                className={[
                  'w-full flex items-center gap-2 px-2 py-2 hover:bg-ink-800 transition-colors text-left',
                  e.id === selectedId ? 'bg-ink-800/60' : '',
                ].join(' ')}
                onClick={() => {
                  setSelected(e.id);
                  setOpen(false);
                }}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border shrink-0"
                  style={{
                    backgroundColor: `${e.brandColor}22`,
                    color: e.brandColor,
                    borderColor: `${e.brandColor}55`,
                  }}
                >
                  {e.initial}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-body text-paper truncate flex items-center gap-1.5">
                    {e.name}
                    {e.type === 'engine' && (
                      <span className="text-[9px] px-1 py-px rounded bg-jade/30 text-jade-light">引擎</span>
                    )}
                  </div>
                  <div className="text-[10px] text-gold/50 truncate">{e.description}</div>
                </div>
                {e.id === selectedId && <Check size={14} className="text-gold shrink-0" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
