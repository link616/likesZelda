// 全局对局状态 - Zustand
import { create } from 'zustand';
import type {
  EngineId, EngineInfo, GameState, Move, Side, ThinkEvent,
} from '@shared/types';
import { createInitialBoard, generateAllLegalMoves } from '@shared/engine';
import { formatNotation, parseNotation } from '@shared/notation';
import {
  apiGetState, apiReset, apiSubmitMove, apiThinkStream, apiUndo,
} from '@/lib/api';
import {
  defaultSettings, loadSettings, saveSettings,
} from '@/lib/settings';
import type { EngineSettingsMap } from '@shared/types';

export type GameMode = 'pvc' | 'cvc'; // 人机 / AI vs AI

export interface ThinkingState {
  engineId: EngineId;
  side: Side;
  text: string;
  candidates: { notation: string; score: number; reason?: string }[];
  evaluation: number | null;
  isThinking: boolean;
  error?: string;
}

interface GameStore {
  // 对局
  state: GameState;
  // 模式
  mode: GameMode;
  redEngine: EngineId;
  blackEngine: EngineId;
  // 设置
  settings: EngineSettingsMap;
  // UI
  selected: { row: number; col: number } | null;
  legalMoves: Move[];
  flipped: boolean;
  isAiThinking: boolean;
  isAutoPlaying: boolean;
  error: string | null;
  // 思考面板
  thinkingRed: ThinkingState | null;
  thinkingBlack: ThinkingState | null;
  // 引擎列表
  engines: (EngineInfo & { available: boolean })[];

  // actions
  init: () => Promise<void>;
  setMode: (mode: GameMode) => void;
  setRedEngine: (id: EngineId) => void;
  setBlackEngine: (id: EngineId) => void;
  setSettings: (s: EngineSettingsMap) => void;
  setSelected: (c: { row: number; col: number } | null) => void;
  setFlipped: (f: boolean) => void;
  setError: (e: string | null) => void;

  refreshState: () => Promise<void>;
  reset: () => Promise<void>;
  undo: () => Promise<void>;

  // 用户走子（点击棋盘）
  userClickCell: (row: number, col: number) => Promise<void>;
  // 用户走子（中文记谱输入）
  userSubmitNotation: (text: string) => Promise<string | null>;
  // 触发AI走子
  triggerAiMove: (side: Side) => Promise<void>;
  // 自动对战循环
  startAutoPlay: () => Promise<void>;
  stopAutoPlay: () => void;

  // 内部
  applyMove: (move: Move, opts?: { thinking?: string; engineId?: EngineId; durationMs?: number; notation?: string }) => Promise<void>;
}

const initialState: GameState = {
  board: createInitialBoard(),
  sideToMove: 'red',
  history: [],
  status: 'playing',
};

export const useGameStore = create<GameStore>((set, get) => ({
  state: initialState,
  mode: 'pvc',
  redEngine: 'pikafish',
  blackEngine: 'gpt4o',
  settings: loadSettings(),
  selected: null,
  legalMoves: [],
  flipped: false,
  isAiThinking: false,
  isAutoPlaying: false,
  error: null,
  thinkingRed: null,
  thinkingBlack: null,
  engines: [],

  init: async () => {
    try {
      const [stateResp] = await Promise.all([apiGetState()]);
      set({ state: stateResp.state });
    } catch {
      // 服务端未启动，使用本地状态
      set({ state: initialState });
    }
  },

  setMode: (mode) => {
    set({ mode, selected: null, legalMoves: [], isAutoPlaying: false });
  },
  setRedEngine: (id) => set({ redEngine: id }),
  setBlackEngine: (id) => set({ blackEngine: id }),
  setSettings: (s) => {
    set({ settings: s });
    saveSettings(s);
  },
  setSelected: (c) => {
    const { state } = get();
    if (!c) {
      set({ selected: null, legalMoves: [] });
      return;
    }
    const piece = state.board[c.row][c.col];
    // 仅人机模式 + 红方轮 + 红方棋子可选
    if (
      get().mode === 'pvc' &&
      state.sideToMove === 'red' &&
      piece && piece.side === 'red'
    ) {
      const legal = generateAllLegalMoves(state.board, 'red').filter(
        (m) => m.from.row === c.row && m.from.col === c.col,
      );
      set({ selected: c, legalMoves: legal });
    } else {
      set({ selected: c, legalMoves: [] });
    }
  },
  setFlipped: (f) => set({ flipped: f }),
  setError: (e) => set({ error: e }),

  refreshState: async () => {
    try {
      const r = await apiGetState();
      set({ state: r.state });
    } catch {
      // ignore
    }
  },

  reset: async () => {
    set({
      selected: null,
      legalMoves: [],
      thinkingRed: null,
      thinkingBlack: null,
      isAutoPlaying: false,
      error: null,
    });
    try {
      const r = await apiReset();
      set({ state: r.state });
    } catch {
      set({ state: { ...initialState } });
    }
  },

  undo: async () => {
    set({ selected: null, legalMoves: [], isAutoPlaying: false });
    try {
      const r = await apiUndo();
      set({ state: r.state });
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  applyMove: async (move, opts) => {
    const side = move.piece.side;
    const notation = opts?.notation ?? formatNotation(move, get().state.board);
    try {
      const r = await apiSubmitMove({
        move: { from: move.from, to: move.to },
        side,
        notation,
        thinking: opts?.thinking,
        engineId: opts?.engineId,
        durationMs: opts?.durationMs,
      });
      set({
        state: r.state,
        selected: null,
        legalMoves: [],
      });
    } catch (e: any) {
      // 服务端不可用时本地回退
      set({ error: e.message });
    }
  },

  userClickCell: async (row, col) => {
    const { state, selected, legalMoves, mode, isAiThinking } = get();
    if (isAiThinking) return;
    if (mode !== 'pvc') return;
    if (state.sideToMove !== 'red') return;
    if (state.status !== 'playing') return;

    // 如果已选中且点击的是合法目标，则走子
    if (selected && legalMoves.length > 0) {
      const target = legalMoves.find((m) => m.to.row === row && m.to.col === col);
      if (target) {
        await get().applyMove(target);
        return;
      }
    }
    // 否则尝试选中
    get().setSelected({ row, col });
  },

  userSubmitNotation: async (text) => {
    const { state, mode, isAiThinking } = get();
    if (isAiThinking) return 'AI思考中，请稍候';
    if (mode !== 'pvc') return '当前为AI对战模式';
    if (state.sideToMove !== 'red') return '当前轮到黑方';

    const result = parseNotation(text, state.board, 'red');
    if (!result.ok || !result.move) {
      return result.error ?? '记谱解析失败';
    }
    await get().applyMove(result.move);
    return null;
  },

  triggerAiMove: async (side) => {
    const { state, settings, mode, redEngine, blackEngine, isAiThinking } = get();
    if (isAiThinking) return;
    if (state.status !== 'playing') return;
    if (state.sideToMove !== side) return;

    const engineId = side === 'red' ? redEngine : blackEngine;
    const s = settings[engineId];

    set({
      isAiThinking: true,
      selected: null,
      legalMoves: [],
      error: null,
      [side === 'red' ? 'thinkingRed' : 'thinkingBlack']: {
        engineId,
        side,
        text: '',
        candidates: [],
        evaluation: null,
        isThinking: true,
      } as ThinkingState,
    });

    const startTime = Date.now();
    let finalMove: Move | null = null;
    let finalNotation = '';
    let finalThinking = '';

    try {
      const stream = apiThinkStream({
        engineId,
        side,
        state,
        apiKey: s?.apiKey || undefined,
        model: s?.model,
        depth: s?.depth,
        temperature: s?.temperature,
        maxTokens: s?.maxTokens,
      });

      for await (const ev of stream) {
        const key = side === 'red' ? 'thinkingRed' : 'thinkingBlack';
        const cur = get()[key];
        if (!cur) continue;

        switch (ev.type) {
          case 'thinking':
            set({
              [key]: { ...cur, text: cur.text + ev.text },
            } as any);
            break;
          case 'candidates':
            set({
              [key]: { ...cur, candidates: ev.moves },
            } as any);
            break;
          case 'evaluation':
            set({
              [key]: { ...cur, evaluation: ev.score },
            } as any);
            break;
          case 'move':
            finalMove = ev.move;
            finalNotation = ev.notation;
            finalThinking = ev.thinking;
            set({
              [key]: { ...cur, isThinking: false },
            } as any);
            break;
          case 'error':
            set({
              [key]: { ...cur, error: ev.message, isThinking: false },
              error: ev.message,
            } as any);
            break;
          case 'done':
            break;
        }
      }

      if (finalMove) {
        await get().applyMove(finalMove, {
          thinking: finalThinking,
          engineId,
          durationMs: Date.now() - startTime,
          notation: finalNotation,
        });
      }
    } catch (e: any) {
      const key = side === 'red' ? 'thinkingRed' : 'thinkingBlack';
      const cur = get()[key];
      if (cur) {
        set({ [key]: { ...cur, error: e.message, isThinking: false } } as any);
      }
      set({ error: e.message });
    } finally {
      set({ isAiThinking: false });
    }
  },

  startAutoPlay: async () => {
    if (get().isAutoPlaying) return;
    set({ isAutoPlaying: true, error: null });

    while (get().isAutoPlaying) {
      const { state, mode } = get();
      if (state.status !== 'playing') {
        set({ isAutoPlaying: false });
        break;
      }
      if (mode !== 'cvc') {
        set({ isAutoPlaying: false });
        break;
      }
      await get().triggerAiMove(state.sideToMove);
      // 走完后稍等
      await new Promise((r) => setTimeout(r, 300));
      if (get().state.status !== 'playing') {
        set({ isAutoPlaying: false });
        break;
      }
    }
  },

  stopAutoPlay: () => set({ isAutoPlaying: false }),
}));
