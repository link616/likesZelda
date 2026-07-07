// 棋谱记录面板
import { useEffect, useRef } from 'react';
import { ScrollText } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { ENGINES } from '@shared/engineList';

export default function MoveHistory() {
  const { state, redEngine, blackEngine } = useGameStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.history.length]);

  const redEngineName = ENGINES.find((e) => e.id === redEngine)?.name ?? '红方';
  const blackEngineName = ENGINES.find((e) => e.id === blackEngine)?.name ?? '黑方';

  return (
    <div className="panel-ink flex flex-col h-full overflow-hidden">
      <div className="px-4 py-2.5 border-b border-gold/15 flex items-center gap-2">
        <ScrollText size={14} className="text-gold/70" />
        <h3 className="text-sm font-title text-gold-light tracking-wider">棋谱</h3>
        <span className="text-[10px] text-gold/40 ml-auto">
          共 {state.history.length} 回合
        </span>
      </div>

      {/* 表头 */}
      <div className="grid grid-cols-[40px_1fr_1fr] gap-2 px-4 py-1.5 text-[10px] text-gold/50 border-b border-gold/10 bg-ink-900/60">
        <span>回合</span>
        <span className="text-vermilion-light/80">红 · {redEngineName}</span>
        <span className="text-paper/70">黑 · {blackEngineName}</span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-2 font-mono text-sm min-h-0">
        {state.history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gold/30 text-xs py-8">
            <div className="font-brush text-3xl mb-2 text-gold/20">起手</div>
            <div>等待第一手棋</div>
          </div>
        ) : (
          <table className="w-full">
            <tbody>
              {state.history.map((rec) => (
                <tr
                  key={rec.round}
                  className="border-b border-gold/5 last:border-0 hover:bg-ink-800/40 transition-colors"
                >
                  <td className="py-1.5 px-2 text-gold/50 text-xs text-center align-top w-10">
                    {rec.round}.
                  </td>
                  <td className="py-1.5 px-2 text-vermilion-light">
                    {rec.red?.notation ?? ''}
                  </td>
                  <td className="py-1.5 px-2 text-paper/85">
                    {rec.black?.notation ?? ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
