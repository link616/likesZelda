// 思考过程面板 - 显示AI的思考文本、候选走法、评估分数
import { Brain, Gauge, ListTree, Loader2 } from 'lucide-react';
import type { ThinkingState } from '@/store/gameStore';
import { ENGINES } from '@shared/engineList';

interface Props {
  side: 'red' | 'black';
  thinking: ThinkingState | null;
}

export default function ThinkingPanel({ side, thinking }: Props) {
  const sideLabel = side === 'red' ? '红方' : '黑方';
  const sideColor = side === 'red' ? 'text-vermilion-light' : 'text-paper/80';
  const sideBorder = side === 'red' ? 'border-vermilion/30' : 'border-ink-600';

  const engine = thinking?.engineId
    ? ENGINES.find((e) => e.id === thinking.engineId)
    : null;

  return (
    <div className={`panel-ink flex flex-col h-full overflow-hidden border-l-2 ${sideBorder}`}>
      <div className="px-4 py-2.5 border-b border-gold/15 flex items-center gap-2">
        <Brain size={14} className={sideColor} />
        <h3 className={`text-sm font-title tracking-wider ${sideColor}`}>
          {sideLabel} · 思考
        </h3>
        {engine && (
          <span
            className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full border"
            style={{
              color: engine.brandColor,
              borderColor: `${engine.brandColor}55`,
              backgroundColor: `${engine.brandColor}15`,
            }}
          >
            {engine.name}
          </span>
        )}
        {thinking?.isThinking && (
          <Loader2 size={12} className="animate-spin text-gold/60" />
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs min-h-0">
        {!thinking ? (
          <div className="flex flex-col items-center justify-center h-full text-gold/30 py-8">
            <div className="font-brush text-3xl mb-2 text-gold/15">静</div>
            <div>等待 {sideLabel} 行棋</div>
          </div>
        ) : (
          <>
            {/* 思考文本 */}
            {thinking.text && (
              <div className="font-body text-paper/90 whitespace-pre-wrap leading-relaxed">
                {thinking.text}
                {thinking.isThinking && <span className="cursor-blink" />}
              </div>
            )}

            {/* 评估分数 */}
            {thinking.evaluation !== null && (
              <div className="flex items-center gap-2 text-[11px]">
                <Gauge size={12} className="text-gold/60" />
                <span className="text-gold/70">评估</span>
                <div className="flex-1 h-1.5 rounded-full bg-ink-700 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, 50 + thinking.evaluation / 40))}%`,
                      background:
                        thinking.evaluation >= 0
                          ? 'linear-gradient(90deg, #c9a86a, #5fa889)'
                          : 'linear-gradient(90deg, #c8362b, #c9a86a)',
                    }}
                  />
                </div>
                <span
                  className={`font-mono ${
                    thinking.evaluation >= 0 ? 'text-jade-light' : 'text-vermilion-light'
                  }`}
                >
                  {thinking.evaluation > 0 ? '+' : ''}
                  {thinking.evaluation}
                </span>
              </div>
            )}

            {/* 候选走法 */}
            {thinking.candidates.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-gold/60 mb-1.5">
                  <ListTree size={12} />
                  <span>候选走法</span>
                </div>
                <div className="space-y-1">
                  {thinking.candidates.map((c, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 p-1.5 rounded bg-ink-800/60 border border-gold/10"
                    >
                      <span className="text-[10px] text-gold/40 w-4">{i + 1}.</span>
                      <span className="font-mono text-paper/90 flex-1">{c.notation}</span>
                      {c.score !== 0 && (
                        <span className="text-[10px] font-mono text-gold/60">
                          {c.score > 0 ? '+' : ''}
                          {c.score}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 错误 */}
            {thinking.error && (
              <div className="text-xs text-vermilion-light bg-vermilion/10 border border-vermilion/30 rounded p-2">
                {thinking.error}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
