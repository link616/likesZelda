// 对战主页
import { useEffect } from 'react';
import { useGameStore } from '@/store/gameStore';
import ChessBoard from '@/components/Board';
import EngineSelector from '@/components/EngineSelector';
import MoveInput from '@/components/MoveInput';
import MoveHistory from '@/components/MoveHistory';
import ThinkingPanel from '@/components/ThinkingPanel';
import ControlBar from '@/components/ControlBar';
import GameResultModal from '@/components/GameResultModal';

export default function Home() {
  const {
    state, selected, legalMoves, flipped, isAiThinking,
    thinkingRed, thinkingBlack,
    mode, init, userClickCell, triggerAiMove,
  } = useGameStore();

  useEffect(() => {
    init();
  }, [init]);

  // 人机对战：用户走完红方后，自动触发黑方AI
  useEffect(() => {
    if (
      mode === 'pvc' &&
      state.status === 'playing' &&
      state.sideToMove === 'black' &&
      !isAiThinking
    ) {
      const t = setTimeout(() => triggerAiMove('black'), 400);
      return () => clearTimeout(t);
    }
  }, [mode, state.sideToMove, state.status, isAiThinking, triggerAiMove]);

  const thinkingSide =
    isAiThinking ? state.sideToMove : null;

  return (
    <div className="min-h-[calc(100vh-56px)] max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-6">
        {/* 左：棋盘 */}
        <div className="flex flex-col items-center gap-4">
          {/* 引擎选择栏（顶部） */}
          <div className="w-full max-w-[600px] grid grid-cols-2 gap-3 panel-ink p-3">
            <EngineSelector side="red" />
            <EngineSelector side="black" />
          </div>

          {/* 棋盘 */}
          <div className="overflow-x-auto">
            <ChessBoard
              board={state.board}
              selected={selected}
              legalMoves={legalMoves}
              lastMove={state.lastMove}
              flipped={flipped}
              onCellClick={(r, c) => userClickCell(r, c)}
              sideToMove={state.sideToMove}
              thinkingSide={thinkingSide}
            />
          </div>

          {/* 走法输入 + 控制栏 */}
          <div className="w-full max-w-[600px] space-y-3">
            <MoveInput />
            <ControlBar />
          </div>
        </div>

        {/* 右：棋谱 + 思考 */}
        <div className="flex flex-col gap-4 lg:h-[calc(100vh-100px)]">
          {/* 棋谱记录 */}
          <div className="flex-1 min-h-[260px] lg:min-h-0">
            <MoveHistory />
          </div>

          {/* 思考过程 - 双栏 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-[280px] sm:h-[320px] lg:h-[40%] lg:min-h-[280px]">
            <ThinkingPanel side="red" thinking={thinkingRed} />
            <ThinkingPanel side="black" thinking={thinkingBlack} />
          </div>
        </div>
      </div>

      <GameResultModal />
    </div>
  );
}
