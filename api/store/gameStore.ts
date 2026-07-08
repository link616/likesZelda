import type { GameState, Move, MoveEntry, MoveRecord, Side } from '@shared/types';
import { applyMove, checkGameStatus, createInitialBoard } from '@shared/engine';

let state: GameState = {
  board: createInitialBoard(),
  sideToMove: 'red',
  history: [],
  status: 'playing',
};

export function getState(): GameState {
  return {
    ...state,
    board: state.board.map((row) => row.map((p) => (p ? { ...p } : null))),
    history: state.history.map((r) => ({ ...r })),
    lastMove: state.lastMove ? { ...state.lastMove } : undefined,
  };
}

export function resetState(): GameState {
  state = { board: createInitialBoard(), sideToMove: 'red', history: [], status: 'playing' };
  return getState();
}

export function applyMoveToState(move: Move, entry: Partial<MoveEntry> = {}): GameState {
  const side = move.piece.side;
  const newBoard = applyMove(state.board, move);
  const round = side === 'red' ? state.history.length + 1 :
                (state.history.length > 0 ? state.history[state.history.length - 1].round : 1);

  if (side === 'red') {
    const record: MoveRecord = { round, red: { move, notation: entry.notation ?? '', thinking: entry.thinking, engineId: entry.engineId, durationMs: entry.durationMs } };
    state.history.push(record);
  } else {
    let record = state.history[state.history.length - 1];
    if (!record || record.black) { record = { round }; state.history.push(record); }
    record.black = { move, notation: entry.notation ?? '', thinking: entry.thinking, engineId: entry.engineId, durationMs: entry.durationMs };
  }

  state.board = newBoard;
  state.lastMove = move;
  state.sideToMove = side === 'red' ? 'black' : 'red';
  state.status = checkGameStatus(state.board, state.sideToMove);
  return getState();
}

export function undoMove(): GameState {
  if (state.history.length === 0) return getState();
  const last = state.history[state.history.length - 1];

  if (last.black) {
    let board = createInitialBoard();
    const newHistory: MoveRecord[] = [];
    for (const r of state.history) {
      if (r === last) {
        const partial: MoveRecord = { round: r.round, red: r.red };
        if (r.red) { board = applyMove(board, r.red.move); newHistory.push(partial); }
        break;
      }
      if (r.red) board = applyMove(board, r.red.move);
      if (r.black) board = applyMove(board, r.black.move);
      newHistory.push(r);
    }
    state.history = newHistory;
    state.board = board;
    state.sideToMove = 'black';
    state.lastMove = last.red?.move;
  } else {
    state.history.pop();
    let b = createInitialBoard();
    for (const r of state.history) {
      if (r.red) b = applyMove(b, r.red.move);
      if (r.black) b = applyMove(b, r.black.move);
    }
    state.board = b;
    state.sideToMove = 'red';
    state.lastMove = state.history.length > 0
      ? (state.history[state.history.length - 1].black?.move ?? state.history[state.history.length - 1].red?.move)
      : undefined;
  }

  state.status = checkGameStatus(state.board, state.sideToMove);
  return getState();
}
