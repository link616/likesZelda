// 象棋核心引擎 - 棋盘、走法生成、规则校验、胜负判定
import type { Board, Coord, Move, Piece, PieceType, Side } from './types';

export const ROWS = 10;
export const COLS = 9;

let pieceIdCounter = 0;
const nextPieceId = (prefix: string) => `${prefix}_${pieceIdCounter++}`;

const mkPiece = (type: PieceType, side: Side, prefix: string): Piece => ({
  id: nextPieceId(prefix),
  type,
  side,
});

// 棋子中文字符
export const PIECE_CHAR: Record<PieceType, { red: string; black: string }> = {
  king: { red: '帅', black: '将' },
  advisor: { red: '仕', black: '士' },
  elephant: { red: '相', black: '象' },
  horse: { red: '马', black: '馬' },
  chariot: { red: '车', black: '車' },
  cannon: { red: '炮', black: '砲' },
  pawn: { red: '兵', black: '卒' },
};

// 创建空棋盘
export const createEmptyBoard = (): Board =>
  Array.from({ length: ROWS }, () => Array<Piece | null>(COLS).fill(null));

// 初始棋盘布局
export function createInitialBoard(): Board {
  const board = createEmptyBoard();
  // 黑方（row 0-4）
  const blackBack: PieceType[] = [
    'chariot', 'horse', 'elephant', 'advisor', 'king',
    'advisor', 'elephant', 'horse', 'chariot',
  ];
  blackBack.forEach((t, c) => {
    board[0][c] = mkPiece(t, 'black', `b_${t}_${c}`);
  });
  board[2][1] = mkPiece('cannon', 'black', 'b_can_1');
  board[2][7] = mkPiece('cannon', 'black', 'b_can_7');
  [0, 2, 4, 6, 8].forEach((c) => {
    board[3][c] = mkPiece('pawn', 'black', `b_pwn_${c}`);
  });
  // 红方（row 5-9）
  const redBack: PieceType[] = [
    'chariot', 'horse', 'elephant', 'advisor', 'king',
    'advisor', 'elephant', 'horse', 'chariot',
  ];
  redBack.forEach((t, c) => {
    board[9][c] = mkPiece(t, 'red', `r_${t}_${c}`);
  });
  board[7][1] = mkPiece('cannon', 'red', 'r_can_1');
  board[7][7] = mkPiece('cannon', 'red', 'r_can_7');
  [0, 2, 4, 6, 8].forEach((c) => {
    board[6][c] = mkPiece('pawn', 'red', `r_pwn_${c}`);
  });
  return board;
}

export const cloneBoard = (board: Board): Board =>
  board.map((row) => row.map((p) => (p ? { ...p } : null)));

export const inBoard = (r: number, c: number): boolean =>
  r >= 0 && r < ROWS && c >= 0 && c < COLS;

// 九宫格
export const inPalace = (r: number, c: number, side: Side): boolean => {
  if (c < 3 || c > 5) return false;
  return side === 'red' ? r >= 7 && r <= 9 : r >= 0 && r <= 2;
};

// 是否过河（己方推进到对方半场）
export const crossedRiver = (r: number, side: Side): boolean =>
  side === 'red' ? r <= 4 : r >= 5;

const sameSide = (a: Piece | null, b: Side): boolean => !!a && a.side === b;

// 生成单个棋子的伪合法走法（不考虑将军暴露）
export function generatePieceMoves(board: Board, from: Coord): Move[] {
  const piece = board[from.row][from.col];
  if (!piece) return [];
  const moves: Move[] = [];
  const { row: r, col: c } = from;
  const side = piece.side;
  const enemy: Side = side === 'red' ? 'black' : 'red';

  const tryAdd = (nr: number, nc: number) => {
    if (!inBoard(nr, nc)) return;
    const target = board[nr][nc];
    if (sameSide(target, side)) return;
    moves.push({
      from,
      to: { row: nr, col: nc },
      piece,
      captured: target ?? undefined,
    });
  };

  switch (piece.type) {
    case 'king': {
      // 上下左右各一步，且不出九宫
      const deltas = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of deltas) {
        const nr = r + dr, nc = c + dc;
        if (inPalace(nr, nc, side)) tryAdd(nr, nc);
      }
      break;
    }
    case 'advisor': {
      // 九宫内斜走一步
      const deltas = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (const [dr, dc] of deltas) {
        const nr = r + dr, nc = c + dc;
        if (inPalace(nr, nc, side)) tryAdd(nr, nc);
      }
      break;
    }
    case 'elephant': {
      // 斜走两步，不过河，象眼不能有子
      const deltas = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
      for (const [dr, dc] of deltas) {
        const nr = r + dr, nc = c + dc;
        if (!inBoard(nr, nc)) continue;
        if (side === 'red' && nr <= 4) continue;
        if (side === 'black' && nr >= 5) continue;
        const eyeR = r + dr / 2, eyeC = c + dc / 2;
        if (board[eyeR][eyeC]) continue;
        tryAdd(nr, nc);
      }
      break;
    }
    case 'horse': {
      // 马走日，蹩马腿
      const horseMoves = [
        { leg: [-1, 0], to: [-2, -1] }, { leg: [-1, 0], to: [-2, 1] },
        { leg: [1, 0], to: [2, -1] }, { leg: [1, 0], to: [2, 1] },
        { leg: [0, -1], to: [-1, -2] }, { leg: [0, -1], to: [1, -2] },
        { leg: [0, 1], to: [-1, 2] }, { leg: [0, 1], to: [1, 2] },
      ];
      for (const m of horseMoves) {
        const legR = r + m.leg[0], legC = c + m.leg[1];
        if (!inBoard(legR, legC) || board[legR][legC]) continue;
        tryAdd(r + m.to[0], c + m.to[1]);
      }
      break;
    }
    case 'chariot': {
      // 直走任意步
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBoard(nr, nc)) {
          const target = board[nr][nc];
          if (target) {
            if (target.side === enemy) {
              moves.push({ from, to: { row: nr, col: nc }, piece, captured: target });
            }
            break;
          }
          moves.push({ from, to: { row: nr, col: nc }, piece });
          nr += dr; nc += dc;
        }
      }
      break;
    }
    case 'cannon': {
      // 不吃子时直走；吃子需跳一个炮架
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        // 阶段1：直走空格
        while (inBoard(nr, nc) && !board[nr][nc]) {
          moves.push({ from, to: { row: nr, col: nc }, piece });
          nr += dr; nc += dc;
        }
        // 阶段2：找到炮架后，跳到第一个对方子
        if (inBoard(nr, nc)) {
          nr += dr; nc += dc;
          while (inBoard(nr, nc)) {
            const target = board[nr][nc];
            if (target) {
              if (target.side === enemy) {
                moves.push({ from, to: { row: nr, col: nc }, piece, captured: target });
              }
              break;
            }
            nr += dr; nc += dc;
          }
        }
      }
      break;
    }
    case 'pawn': {
      // 兵卒：未过河只能前进，过河后可左右
      const forward = side === 'red' ? -1 : 1;
      tryAdd(r + forward, c);
      if (crossedRiver(r, side)) {
        tryAdd(r, c - 1);
        tryAdd(r, c + 1);
      }
      break;
    }
  }
  return moves;
}

// 查找指定方的将/帅位置
export function findKing(board: Board, side: Side): Coord | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (p && p.type === 'king' && p.side === side) return { row: r, col: c };
    }
  }
  return null;
}

// 判断两王是否照面（中间无子）
export function kingsFacing(board: Board): boolean {
  const rK = findKing(board, 'red');
  const bK = findKing(board, 'black');
  if (!rK || !bK || rK.col !== bK.col) return false;
  const col = rK.col;
  const lo = Math.min(rK.row, bK.row);
  const hi = Math.max(rK.row, bK.row);
  for (let r = lo + 1; r < hi; r++) {
    if (board[r][col]) return false;
  }
  return true;
}

// 判断 side 的王是否被将军
export function isKingInCheck(board: Board, side: Side): boolean {
  const kingPos = findKing(board, side);
  if (!kingPos) return true;
  const enemy: Side = side === 'red' ? 'black' : 'red';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.side !== enemy) continue;
      const ms = generatePieceMoves(board, { row: r, col: c });
      for (const m of ms) {
        if (m.to.row === kingPos.row && m.to.col === kingPos.col) return true;
      }
    }
  }
  return false;
}

// 应用走法（返回新棋盘，不修改原棋盘）
export function applyMove(board: Board, move: Move): Board {
  const nb = cloneBoard(board);
  nb[move.to.row][move.to.col] = nb[move.from.row][move.from.col];
  nb[move.from.row][move.from.col] = null;
  return nb;
}

// 生成 side 方的所有合法走法（过滤将军暴露与双王照面）
export function generateAllLegalMoves(board: Board, side: Side): Move[] {
  const moves: Move[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      const ms = generatePieceMoves(board, { row: r, col: c });
      for (const m of ms) {
        const nb = applyMove(board, m);
        // 走完不能让己方王被将军，不能让两王照面
        if (kingsFacing(nb)) continue;
        if (isKingInCheck(nb, side)) continue;
        moves.push(m);
      }
    }
  }
  return moves;
}

// 检查走法是否合法
export function isLegalMove(board: Board, move: Move): boolean {
  const legal = generateAllLegalMoves(board, move.piece.side);
  return legal.some(
    (m) =>
      m.from.row === move.from.row &&
      m.from.col === move.from.col &&
      m.to.row === move.to.row &&
      m.to.col === move.to.col
  );
}

// 判断对局是否结束（吃将 / 困毙）
export function checkGameStatus(board: Board, sideToMove: Side): GameState['status'] {
  const redKing = findKing(board, 'red');
  const blackKing = findKing(board, 'black');
  if (!redKing) return 'black_win';
  if (!blackKing) return 'red_win';
  const legal = generateAllLegalMoves(board, sideToMove);
  if (legal.length === 0) {
    // 困毙：无棋可走则输
    return sideToMove === 'red' ? 'black_win' : 'red_win';
  }
  return 'playing';
}

import type { GameState } from './types';

// 棋子估值（用于Mock AI评估）
const PIECE_VALUE: Record<PieceType, number> = {
  king: 10000,
  chariot: 900,
  cannon: 450,
  horse: 400,
  advisor: 200,
  elephant: 200,
  pawn: 100,
};

// 简单局面评估（站在 red 视角，正分对红方有利）
export function evaluateBoard(board: Board): number {
  let score = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      const v = PIECE_VALUE[p.type];
      // 兵卒过河加分
      let bonus = 0;
      if (p.type === 'pawn') {
        if (p.side === 'red' && r <= 4) bonus = 50;
        if (p.side === 'black' && r >= 5) bonus = 50;
      }
      score += (p.side === 'red' ? 1 : -1) * (v + bonus);
    }
  }
  return score;
}

// 棋盘转FEN字符串（用于LLM输入，简化版）
export function boardToFen(board: Board, sideToMove: Side): string {
  const rows: string[] = [];
  for (let r = 0; r < ROWS; r++) {
    let rowStr = '';
    let empty = 0;
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) { rowStr += empty; empty = 0; }
        const ch = PIECE_CHAR[p.type][p.side];
        rowStr += ch;
      }
    }
    if (empty > 0) rowStr += empty;
    rows.push(rowStr);
  }
  return rows.join('/') + ' ' + (sideToMove === 'red' ? 'w' : 'b');
}

// 用文字描述棋盘（更易让LLM理解）
export function boardToText(board: Board): string {
  const lines: string[] = [];
  const colLabels = ['九', '八', '七', '六', '五', '四', '三', '二', '一'];
  lines.push('    ' + colLabels.join(' '));
  for (let r = 0; r < ROWS; r++) {
    const row = r === 4 ? '┃河' : r === 5 ? '┃界' : '┃  ';
    let line = `${r.toString().padStart(2)}${row}`;
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      line += (p ? PIECE_CHAR[p.type][p.side] : '·') + ' ';
    }
    lines.push(line);
  }
  return lines.join('\n');
}
