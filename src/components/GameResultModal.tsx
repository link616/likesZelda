// 对局结果弹窗
import { useEffect } from 'react';
import { Crown, RotateCcw } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { ENGINES } from '@shared/engineList';

export default function GameResultModal() {
  const { state, mode, redEngine, blackEngine, reset } = useGameStore();

  const gameOver = state.status !== 'playing';

  useEffect(() => {
    if (gameOver) {
      // 自动停止对战循环
      useGameStore.getState().stopAutoPlay();
    }
  }, [gameOver]);

  if (!gameOver) return null;

  const winnerSide =
    state.status === 'red_win' ? '红方' :
    state.status === 'black_win' ? '黑方' : '和棋';

  const winnerEngineId =
    state.status === 'red_win' ? redEngine :
    state.status === 'black_win' ? blackEngine : null;

  const winnerEngine = winnerEngineId
    ? ENGINES.find((e) => e.id === winnerEngineId)
    : null;

  const isRedWin = state.status === 'red_win';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      {/* 遮罩 */}
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" />

      {/* 内容 */}
      <div className="relative panel-ink p-8 max-w-md w-full text-center animate-slide-up">
        {/* 顶部装饰 */}
        <div className="absolute -top-6 left-1/2 -translate-x-1/2">
          <div
            className={[
              'w-14 h-14 rounded-full flex items-center justify-center border-2',
              isRedWin
                ? 'bg-gradient-to-b from-vermilion-light to-vermilion-dark border-gold-light/60 shadow-piece-red'
                : state.status === 'draw'
                ? 'bg-gradient-to-b from-gold to-gold-dark border-gold-light/60'
                : 'bg-gradient-to-b from-ink-700 to-ink-950 border-gold/50 shadow-piece-black',
            ].join(' ')}
          >
            <Crown size={24} className="text-gold-light" />
          </div>
        </div>

        <div className="mt-8 mb-2">
          <div className="text-[11px] text-gold/50 tracking-[0.3em] mb-2">
            {mode === 'pvc' ? '人机对战' : 'AI 对战'} · 结束
          </div>
          <h2
            className={[
              'font-title text-4xl mb-1',
              isRedWin ? 'text-vermilion-light' : state.status === 'draw' ? 'text-gold-light' : 'text-paper',
            ].join(' ')}
          >
            {winnerSide}
          </h2>
          {winnerEngine && (
            <div className="text-sm text-gold/70 font-body">
              {winnerEngine.name} 获胜
            </div>
          )}
        </div>

        {/* 战绩统计 */}
        <div className="grid grid-cols-3 gap-2 my-5 text-xs">
          <div className="p-2 rounded bg-ink-800/60 border border-gold/10">
            <div className="text-gold/50 mb-0.5">总回合</div>
            <div className="font-mono text-paper text-base">{state.history.length}</div>
          </div>
          <div className="p-2 rounded bg-ink-800/60 border border-gold/10">
            <div className="text-gold/50 mb-0.5">红方走法</div>
            <div className="font-mono text-vermilion-light text-base">
              {state.history.filter((r) => r.red).length}
            </div>
          </div>
          <div className="p-2 rounded bg-ink-800/60 border border-gold/10">
            <div className="text-gold/50 mb-0.5">黑方走法</div>
            <div className="font-mono text-paper text-base">
              {state.history.filter((r) => r.black).length}
            </div>
          </div>
        </div>

        {/* 操作 */}
        <div className="flex gap-2 justify-center">
          <button className="btn-ink btn-ink-primary" onClick={reset}>
            <RotateCcw size={14} /> 再来一局
          </button>
        </div>
      </div>
    </div>
  );
}
