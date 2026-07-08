// 中国象棋中文记谱法 - 解析与格式化
import type { Board, Coord, Move, Piece, PieceType, Side } from './types';
import { PIECE_CHAR, generateAllLegalMoves, generatePieceMoves, inBoard } from './engine';

const CN_NUM: Record<string, number> = {
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5,
  '六': 6, '七': 7, '八': 8, '九': 9,
};
const NUM_TO_CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

const CHAR_TO_TYPE: Record<string, PieceType> = {
  '帅': 'king', '将': 'king',
  '仕': 'advisor', '士': 'advisor',
  '相': 'elephant', '象': 'elephant',
  '马': 'horse', '馬': 'horse',
  '车': 'chariot', '車': 'chariot',
  '炮': 'cannon', '砲': 'cannon',
  '兵': 'pawn', '卒': 'pawn',
};

function colNumToOurCol(num: number, side: Side): number {
  return side === 'red' ? 9 - num : num - 1;
}
function ourColToColNum(ourCol: number, side: Side): number {
  return side === 'red' ? 9 - ourCol : ourCol + 1;
}

function parseNum(ch: string): number | null {
  if (CN_NUM[ch] !== undefined) return CN_NUM[ch];
  const n = parseInt(ch, 10);
  if (!isNaN(n) && n >= 1 && n <= 9) return n;
  return null;
}

function colNumToToken(num: number, side: Side): string {
  return side === 'red' ? NUM_TO_CN[num - 1] : String(num);
}

export interface ParseResult {
  ok: boolean;
  move?: Move;
  error?: string;
}

export function parseNotation(text: string, board: Board, side: Side): ParseResult {
  const t = text.trim().replace(/\s+/g, '');
  if (t.length < 4 || t.length > 5) {
    return { ok: false, error: '记谱长度应为4位（如"炮二平五"）或5位（如"前车进一"）' };
  }

  let pieceChar: string;
  let actionChar: string;
  let targetStr: string;
  let useFrontBack = false;
  let isFront = false;

  if (t[0] === '前' || t[0] === '后') {
    useFrontBack = true;
    isFront = t[0] === '前';
    pieceChar = t[1];
    actionChar = t[2];
    targetStr = t.slice(3);
  } else {
    pieceChar = t[0];
    actionChar = t[2];
    targetStr = t.slice(3);
  }

  const pieceType = CHAR_TO_TYPE[pieceChar];
  if (!pieceType) {
    return { ok: false, error: `无法识别棋子："${pieceChar}"` };
  }

  let sourceColNum: number | null = null;
  if (!useFrontBack) {
    sourceColNum = parseNum(t[1]);
    if (sourceColNum === null) {
      return { ok: false, error: `无法识别列号："${t[1]}"` };
    }
  }

  if (actionChar !== '平' && actionChar !== '进' && actionChar !== '退') {
    return { ok: false, error: `动作必须为"平"/"进"/"退"，得到"${actionChar}"` };
  }

  const targetNum = parseNum(targetStr);
  if (targetNum === null) {
    return { ok: false, error: `无法识别目标数："${targetStr}"` };
  }

  const candidates: Coord[] = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.side !== side || p.type !== pieceType) continue;
      if (useFrontBack) { candidates.push({ row: r, col: c }); }
      else {
        const expectedCol = colNumToOurCol(sourceColNum!, side);
        if (c === expectedCol) candidates.push({ row: r, col: c });
      }
    }
  }

  if (candidates.length === 0) {
    return { ok: false, error: `未找到${side === 'red' ? '红方' : '黑方'}${pieceChar}` };
  }

  let fromCoord: Coord;
  if (useFrontBack) {
    if (candidates.length < 2) {
      return { ok: false, error: '前/后记谱需同列有两枚同种棋子' };
    }
    candidates.sort((a, b) => (side === 'red' ? a.row - b.row : b.row - a.row));
    fromCoord = isFront ? candidates[0] : candidates[candidates.length - 1];
  } else {
    if (candidates.length === 1) { fromCoord = candidates[0]; }
    else {
      const matched = candidates.filter((co) => {
        const m = buildMove(board, co, pieceType, side, actionChar, targetNum);
        return m !== null;
      });
      if (matched.length === 1) { fromCoord = matched[0]; }
      else if (matched.length > 1) {
        return { ok: false, error: '同列有多枚该棋子，请使用"前/后"区分' };
      } else { return { ok: false, error: '该棋子无法完成此走法' }; }
    }
  }

  const move = buildMove(board, fromCoord, pieceType, side, actionChar, targetNum);
  if (!move) { return { ok: false, error: '该走法不合法（不符合棋子行棋规则）' }; }

  const legalMoves = generateAllLegalMoves(board, side);
  const isLegal = legalMoves.some(
    (m) => m.from.row === move.from.row && m.from.col === move.from.col &&
           m.to.row === move.to.row && m.to.col === move.to.col
  );
  if (!isLegal) { return { ok: false, error: '此走法会暴露己方将帅，不允许' }; }

  return { ok: true, move };
}

function buildMove(
  board: Board, from: Coord, pieceType: PieceType, side: Side,
  action: string, targetNum: number
): Move | null {
  const piece = board[from.row][from.col];
  if (!piece) return null;
  const forward = side === 'red' ? -1 : 1;

  const straightTypes: PieceType[] = ['chariot', 'cannon', 'pawn'];
  const diagonalTypes: PieceType[] = ['horse', 'elephant', 'advisor', 'king'];

  let to: Coord | null = null;

  if (action === '平') {
    to = { row: from.row, col: colNumToOurCol(targetNum, side) };
  } else if (straightTypes.includes(pieceType)) {
    const step = targetNum;
    const dr = action === '进' ? forward : -forward;
    to = { row: from.row + dr * step, col: from.col };
  } else if (diagonalTypes.includes(pieceType)) {
    const toCol = colNumToOurCol(targetNum, side);
    const dr = action === '进' ? forward : -forward;
    const stepCount = pieceType === 'horse' || pieceType === 'elephant' ? 2 : 1;
    to = { row: from.row + dr * stepCount, col: toCol };
  }

  if (!to || !inBoard(to.row, to.col)) return null;

  const moves = generatePieceMoves(board, from);
  const found = moves.find((m) => m.to.row === to!.row && m.to.col === to!.col);
  if (!found) return null;
  return found;
}

export function formatNotation(move: Move, board: Board): string {
  const piece = move.piece;
  const side = piece.side;
  const pieceChar = PIECE_CHAR[piece.type][side];

  const fromColNum = ourColToColNum(move.from.col, side);
  const toColNum = ourColToColNum(move.to.col, side);
  const forward = side === 'red' ? -1 : 1;

  const sameTypeSameCol: Coord[] = [];
  for (let r = 0; r < 10; r++) {
    const p = board[r][move.from.col];
    if (p && p.side === side && p.type === piece.type) {
      sameTypeSameCol.push({ row: r, col: move.from.col });
    }
  }

  let action: string;
  let target: string;

  if (move.from.row === move.to.row) {
    action = '平';
    target = colNumToToken(toColNum, side);
  } else {
    const isAdvance = (move.to.row - move.from.row) * forward > 0;
    action = isAdvance ? '进' : '退';
    const diagonalTypes: PieceType[] = ['horse', 'elephant', 'advisor', 'king'];
    if (diagonalTypes.includes(piece.type)) {
      target = colNumToToken(toColNum, side);
    } else {
      const steps = Math.abs(move.to.row - move.from.row);
      target = colNumToToken(steps, side);
    }
  }

  if (sameTypeSameCol.length >= 2) {
    const sorted = [...sameTypeSameCol].sort((a, b) =>
      side === 'red' ? a.row - b.row : b.row - a.row
    );
    const idx = sorted.findIndex((co) => co.row === move.from.row && co.col === move.from.col);
    if (idx === 0) { return `前${pieceChar}${action}${target}`; }
    else if (idx === sorted.length - 1) { return `后${pieceChar}${action}${target}`; }
  }

  const sourceColToken = colNumToToken(fromColNum, side);
  return `${pieceChar}${sourceColToken}${action}${target}`;
}
