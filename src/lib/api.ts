// 前端 API 客户端 - 含 SSE 流式接收
import type {
  EngineId, EngineInfo, GameState, Move, Side, ThinkEvent,
} from '@shared/types';

const BASE = '/api';

// 简易 fetch 封装
async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data.ok === false) {
    throw new Error(data?.error ?? `请求失败 ${resp.status}`);
  }
  return data as T;
}

// ===== 游戏状态 API =====
export const apiGetState = () => http<{ ok: true; state: GameState }>('/game/state');
export const apiReset = () => http<{ ok: true; state: GameState }>('/game/reset', { method: 'POST' });
export const apiUndo = () => http<{ ok: true; state: GameState }>('/game/undo', { method: 'POST' });

export interface MoveSubmitBody {
  move: { from: { row: number; col: number }; to: { row: number; col: number } };
  side: Side;
  notation?: string;
  thinking?: string;
  engineId?: EngineId;
  durationMs?: number;
}
export const apiSubmitMove = (body: MoveSubmitBody) =>
  http<{ ok: true; state: GameState; notation: string }>('/game/move', {
    method: 'POST',
    body: JSON.stringify(body),
  });

// ===== 引擎 API =====
export const apiListEngines = () =>
  http<{ ok: true; engines: (EngineInfo & { available: boolean })[] }>('/engine/list');

export interface ThinkBody {
  engineId: EngineId;
  side: Side;
  state?: GameState;
  apiKey?: string;
  model?: string;
  depth?: number;
  temperature?: number;
  maxTokens?: number;
}

// SSE 流式调用引擎思考
export async function* apiThinkStream(body: ThinkBody): AsyncGenerator<ThinkEvent> {
  const resp = await fetch(`${BASE}/engine/think`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok || !resp.body) {
    const txt = await resp.text().catch(() => '');
    throw new Error(txt || `思考请求失败 ${resp.status}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // SSE 事件以 \n\n 分隔
    let idx: number;
    while ((idx = buffer.indexOf('\n\n')) >= 0) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      // 解析 data: line(s)
      const lines = chunk.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr) continue;
        try {
          const event = JSON.parse(jsonStr) as ThinkEvent;
          yield event;
        } catch {
          // 忽略非JSON
        }
      }
    }
  }
}

// ===== 记谱 API =====
export const apiParseNotation = (text: string, side: Side, state?: GameState) =>
  http<{ ok: boolean; move?: Move; error?: string }>('/notation/parse', {
    method: 'POST',
    body: JSON.stringify({ text, side, board: state?.board }),
  });

export const apiFormatNotation = (move: Move, state?: GameState) =>
  http<{ ok: true; notation: string }>('/notation/format', {
    method: 'POST',
    body: JSON.stringify({ move, board: state?.board }),
  });
