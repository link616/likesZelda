import { Router } from 'express';
import type { Request, Response } from 'express';
import type { Board, Side } from '@shared/types';
import { parseNotation, formatNotation } from '@shared/notation';
import { getState } from '../store/gameStore';

const router = Router();

router.post('/parse', (req: Request, res: Response) => {
  const { text, side, board } = req.body ?? {};
  const useBoard: Board = board ?? getState().board;
  const useSide: Side = side ?? getState().sideToMove;
  const result = parseNotation(text ?? '', useBoard, useSide);
  res.json(result);
});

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
