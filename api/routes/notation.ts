// 中文记谱路由 - 解析与格式化
import { Router } from 'express';
import type { Request, Response } from 'express';
import type { Board, Side } from '../../shared/types';
import { parseNotation, formatNotation } from '../../shared/notation';
import { getState } from '../store/gameStore';

const router = Router();

// 解析中文记谱 -> 坐标走法
router.post('/parse', (req: Request, res: Response) => {
  const { text, side, board } = req.body ?? {};
  const useBoard: Board | null = board ?? getState().board;
  const useSide: Side = side ?? getState().sideToMove;

  const result = parseNotation(text ?? '', useBoard, useSide);
  res.json(result);
});

// 坐标走法 -> 中文记谱
router.post('/format', (req: Request, res: Response) => {
  const { move, board } = req.body ?? {};
  if (!move || !move.from || !move.to || !move.piece) {
    res.status(400).json({ ok: false, error: '缺少 move' });
    return;
  }
  const useBoard: Board = board ?? getState().board;
  try {
    const notation = formatNotation(move, useBoard);
    res.json({ ok: true, notation });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

export default router;
