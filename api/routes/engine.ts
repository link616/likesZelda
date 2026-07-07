// 引擎思考路由 - SSE 流式返回
import { Router } from 'express';
import type { Request, Response } from 'express';
import type { ThinkEvent, ThinkRequest } from '../../shared/types';
import { dispatchThink } from '../engines/manager';
import { applyMoveToState, getState } from '../store/gameStore';
import { ENGINES } from '../../shared/engineList';
import { isPikafishAvailableSync } from '../engines/pikafish';

const router = Router();

// 列出所有可用引擎
router.get('/list', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    engines: ENGINES.map((e) => ({
      ...e,
      available: e.id === 'pikafish' ? isPikafishAvailableSync() : true,
    })),
  });
});

// 引擎思考 - SSE 流式
router.post('/think', async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const { engineId, side, apiKey, model, depth, temperature, maxTokens, state: clientState } = body;

  if (!engineId) {
    res.status(400).json({ ok: false, error: '缺少 engineId' });
    return;
  }

  // SSE 头
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const send = (event: ThinkEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  // 使用服务端当前状态（或客户端传来的状态）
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
      if (ev.type === 'error') {
        // 错误事件已发送，继续
      }
    }

    // 若产生最终走法且与服务端状态对齐，自动应用到服务端
    if (finalMove) {
      const currentState = getState();
      // 仅当传入状态等于服务端状态时才应用（避免并发覆盖）
      if (
        currentState.sideToMove === thinkReq.side &&
        currentState.history.length === (clientState?.history?.length ?? currentState.history.length)
      ) {
        applyMoveToState(finalMove, {
          notation: finalNotation,
          thinking: finalThinking,
          engineId,
          durationMs: Date.now() - startTime,
        });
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
