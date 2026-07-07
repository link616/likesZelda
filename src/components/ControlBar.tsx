// 控制栏 - 开始/暂停(AI对战)/悔棋 + 状态显示
import { Play, Pause, Undo2, RotateCcw, Crown } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';

export default function ControlBar() {
  const {
    mode, state, isAiThinking, isAutoPlaying,
    startAutoPlay, stopAutoPlay, undo, reset,
    triggerAiMove,
  } = useGameStore();

  const gameOver = state.status !== 'playing';
  const winnerLabel =
    state.status === 'red_win' ? '红方胜' :
    state.status === 'black_win' ? '黑方胜' :
    state.status === 'draw' ? '和棋' : null;

  return (
    <div className="space-y-3">
      {/* 状态条 */}
      <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-ink-900/60 border border-gold/15">
        <div className="flex items-center gap-2">
          {gameOver ? (
            <>
              <Crown size={14} className="text-gold-light" />
              <span className="text-sm font-title text-gold-light">{winnerLabel}</span>
            </>
          ) : (
            <>
              <div
                className={[
                  'w-2.5 h-2.5 rounded-full',
                  state.sideToMove === 'red'
                    ? 'bg-vermilion-light animate-pulse-gold'
                    : 'bg-ink-500 animate-pulse-gold',
                  'border',
                  state.sideToMove === 'red' ? 'border-vermilion-light/60' : 'border-gold/30',
                ].join(' ')}
              />
              <span className="text-sm font-body text-paper/90">
                {state.sideToMove === 'red' ? '红方' : '黑方'}行棋
              </span>
              {isAiThinking && (
                <span className="text-[10px] text-gold/60 ml-1">AI 思考中…</span>
              )}
            </>
          )}
        </div>
        <div className="text-[10px] text-gold/50 font-mono">
          第 {state.history.length} 回合
        </div>
      </div>

      {/* 按钮 */}
      <div className="grid grid-cols-2 gap-2">
        {mode === 'cvc' ? (
          <>
            {isAutoPlaying ? (
              <button
                className="btn-ink"
                onClick={stopAutoPlay}
                disabled={isAiThinking && false}
              >
                <Pause size={14} /> 暂停
              </button>
            ) : (
              <button
                className="btn-ink btn-ink-primary"
                onClick={startAutoPlay}
                disabled={isAiThinking || gameOver}
              >
                <Play size={14} /> 开始对战
              </button>
            )}
            <button
              className="btn-ink"
              onClick={() => triggerAiMove(state.sideToMove)}
              disabled={isAiThinking || isAutoPlaying || gameOver}
            >
              单步推进
            </button>
          </>
        ) : (
          <>
            <button
              className="btn-ink"
              onClick={undo}
              disabled={isAiThinking || state.history.length === 0}
            >
              <Undo2 size={14} /> 悔棋
            </button>
            <button
              className="btn-ink"
              onClick={reset}
              disabled={isAiThinking}
            >
              <RotateCcw size={14} /> 重开
            </button>
          </>
        )}
      </div>

      {/* 提示 */}
      {mode === 'pvc' && !gameOver && state.sideToMove === 'red' && !isAiThinking && (
        <div className="text-[11px] text-gold/50 text-center px-2">
          你执红方先手，可点击棋子选择走法，或在下方输入中文记谱
        </div>
      )}
      {mode === 'pvc' && !gameOver && state.sideToMove === 'black' && !isAiThinking && (
        <button
          className="btn-ink btn-ink-primary w-full"
          onClick={() => triggerAiMove('black')}
        >
          <Play size={14} /> 让AI走一步
        </button>
      )}
    </div>
  );
}
