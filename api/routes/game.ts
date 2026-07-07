// 游戏路由 - 状态/重置/悔棋/走法提交
import { Router } from 'express';
import type { Request, Response } from 'express';
import type { Move, Side } from '../../shared/types';
import { isLegalMove, generateAllLegalMoves } from '../../shared/engine';
import { parseNotation, formatNotation } from '../../shared/notation';
import {
  applyMoveToState, getState, resetState, undoMove,
} from '../store/gameStore';

const router = Router();

// 获取当前对局状态
router.get('/state', (_req: Request, res: Response) => {
  res.json({ ok: true, state: getState() });
});

// 重置对局
router.post('/reset', (_req: Request, res: Response) => {
  res.json({ ok: true, state: resetState() });
});

// 悔棋
router.post('/undo', (_req: Request, res: Response) => {
  res.json({ ok: true, state: undoMove() });
});

// 提交走法（用于用户走子或外部AI走法提交）
router.post('/move', (req: Request, res: Response) => {
  const { move, notation, side, thinking, engineId, durationMs } = req.body ?? {};

  if (!move || !side) {
    res.status(400).json({ ok: false, error: '缺少 move 或 side' });
    return;
  }

  const state = getState();
  if (state.sideToMove !== side) {
    res.status(400).json({ ok: false, error: `当前轮到${state.sideToMove === 'red' ? '红方' : '黑方'}` });
    return;
  }

  // 构造 move 对象
  const fullMove: Move = {
    from: move.from,
    to: move.to,
    piece: state.board[move.from.row][move.from.col],
    captured: state.board[move.to.row][move.to.col] ?? undefined,
  };

  if (!fullMove.piece || fullMove.piece.side !== side) {
    res.status(400).json({ ok: false, error: '走法起点棋子不合法' });
    return;
  }

  if (!isLegalMove(state.board, fullMove)) {
    res.status(400).json({ ok: false, error: '走法不合法' });
    return;
  }

  const moveNotation = notation || formatNotation(fullMove, state.board);
  const newState = applyMoveToState(fullMove, {
    notation: moveNotation,
    thinking,
    engineId,
    durationMs,
  });

  res.json({ ok: true, state: newState, notation: moveNotation });
});

// 列出当前方所有合法走法（用于点击操作）
router.get('/legal', (req: Request, res: Response) => {
  const side = (req.query.side as Side) ?? getState().sideToMove;
  const moves = generateAllLegalMoves(getState().board, side);
  res.json({ ok: true, moves });
});

export default router;
