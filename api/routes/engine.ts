import { Router } from 'express';
import type { Request, Response } from 'express';
import type { ThinkEvent, ThinkRequest } from '@shared/types';
import { dispatchThink } from '../engines/manager';
import { applyMoveToState, getState } from '../store/gameStore';
import { ENGINES } from '@shared/engineList';
import { isPikafishAvailableSync } from '../engines/pikafish';

const router = Router();

router.get('/list', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    engines: ENGINES.map((e) => ({ ...e, available: e.id === 'pikafish' ? isPikafishAvailableSync() : true })),
  });
});

router.post('/think', async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const { engineId, side, apiKey, model, depth, temperature, maxTokens, state: clientState } = body;

  if (!engineId) {
    res.status(400).json({ ok: false, error: '缺少 engineId' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const send = (event: ThinkEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  const state = clientState ?? getState();

  const thinkReq: ThinkRequest = {
    engineId,
    state,
    side: side ?? state.sideToMove,
    apiKey,
    model,
    depth,
    temperature,
    maxTokens,
  };

  const startTime = Date.now();
  try {
    let finalMove: any = null;
    let finalNotation = '';
    let finalThinking = '';

    for await (const ev of dispatchThink(thinkReq)) {
      send(ev);
      if (ev.type === 'move') {
        finalMove = ev.move;
        finalNotation = ev.notation;
        finalThinking = ev.thinking;
      }
    }

    if (finalMove) {
      const currentState = getState();
      if (
        currentState.sideToMove === thinkReq.side &&
        currentState.history.length === (clientState?.history?.length ?? currentState.history.length)
      ) {
        applyMoveToState(finalMove, { notation: finalNotation, thinking: finalThinking, engineId, durationMs: Date.now() - startTime });
      }
    }
  } catch (err: any) {
    send({ type: 'error', message: err.message ?? '内部错误' });
  } finally {
    send({ type: 'done' });
    res.end();
  }
});

export default router;
