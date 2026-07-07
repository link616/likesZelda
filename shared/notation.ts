// 中国象棋中文记谱法 - 解析与格式化
import type { Board, Coord, Move, Piece, PieceType, Side } from './types';
import {
  PIECE_CHAR, generateAllLegalMoves, generatePieceMoves, inBoard,
} from './engine';

// 中文数字
const CN_NUM: Record<string, number> = {
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5,
  '六': 6, '七': 7, '八': 8, '九': 9,
};
const NUM_TO_CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

// 棋子字符 -> PieceType
const CHAR_TO_TYPE: Record<string, PieceType> = {
  '帅': 'king', '将': 'king',
  '仕': 'advisor', '士': 'advisor',
  '相': 'elephant', '象': 'elephant',
  '马': 'horse', '馬': 'horse',
  '车': 'chariot', '車': 'chariot',
  '炮': 'cannon', '砲': 'cannon',
  '兵': 'pawn', '卒': 'pawn',
};

// 红方专用字符（用于判断记谱方）
const RED_PIECE_CHARS = new Set(['帅', '仕', '相', '马', '车', '炮', '兵']);
const BLACK_PIECE_CHARS = new Set(['将', '士', '象', '馬', '車', '砲', '卒']);

// 列号 -> our_col
function colNumToOurCol(num: number, side: Side): number {
  return side === 'red' ? 9 - num : num - 1;
}
function ourColToColNum(ourCol: number, side: Side): number {
  return side === 'red' ? 9 - ourCol : ourCol + 1;
}

// 解析数字（支持中文一二三与阿拉伯123）
function parseNum(ch: string): number | null {
  if (CN_NUM[ch] !== undefined) return CN_NUM[ch];
  const n = parseInt(ch, 10);
  if (!isNaN(n) && n >= 1 && n <= 9) return n;
  return null;
}

function colNumToToken(num: number, side: Side): string {
  if (side === 'red') return NUM_TO_CN[num - 1];
  return String(num);
}

// 将中文记谱文本解析为坐标走法
export interface ParseResult {
  ok: boolean;
  move?: Move;
  error?: string;
}

export function parseNotation(
  text: string,
  board: Board,
  side: Side,
): ParseResult {
  const t = text.trim().replace(/\s+/g, '');
  if (t.length < 4 || t.length > 5) {
    return { ok: false, error: '记谱长度应为4位（如"炮二平五"）或5位（如"前车进一"）' };
  }

  let pieceChar: string;
  let sourceSpec: string;     // 列号或前/后
  let actionChar: string;     // 平/进/退
  let targetStr: string;      // 目标（列号或步数，可能2位如"进10"）
  let useFrontBack = false;
  let isFront = false;

  // 处理"前/后"前缀
  if (t[0] === '前' || t[0] === '后') {
    useFrontBack = true;
    isFront = t[0] === '前';
    pieceChar = t[1];
    actionChar = t[2];
    targetStr = t.slice(3);
  } else {
    pieceChar = t[0];
    sourceSpec = t[1];
    actionChar = t[2];
    targetStr = t.slice(3);
  }

  const pieceType = CHAR_TO_TYPE[pieceChar];
  if (!pieceType) {
    return { ok: false, error: `无法识别棋子："${pieceChar}"` };
  }

  // 列号解析（非前/后情况）
  let sourceColNum: number | null = null;
  if (!useFrontBack) {
    sourceColNum = parseNum(sourceSpec!);
    if (sourceColNum === null) {
      return { ok: false, error: `无法识别列号："${sourceSpec}"` };
    }
  }

  if (actionChar !== '平' && actionChar !== '进' && actionChar !== '退') {
    return { ok: false, error: `动作必须为"平"/"进"/"退"，得到"${actionChar}"` };
  }

  const targetNum = parseNum(targetStr);
  if (targetNum === null) {
    return { ok: false, error: `无法识别目标数："${targetStr}"` };
  }

  // 查找候选棋子位置
  const candidates: Coord[] = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.side !== side || p.type !== pieceType) continue;
      if (useFrontBack) {
        candidates.push({ row: r, col: c });
      } else {
        const expectedCol = colNumToOurCol(sourceColNum!, side);
        if (c === expectedCol) candidates.push({ row: r, col: c });
      }
    }
  }

  if (candidates.length === 0) {
    return { ok: false, error: `未找到${side === 'red' ? '红方' : '黑方'}${pieceChar}` };
  }

  // 前/后去重：按前进方向排序
  let fromCoord: Coord;
  if (useFrontBack) {
    if (candidates.length < 2) {
      return { ok: false, error: '前/后记谱需同列有两枚同种棋子' };
    }
    // 进方向：红 row 减小为前，黑 row 增大为前
    candidates.sort((a, b) => (side === 'red' ? a.row - b.row : b.row - a.row));
    fromCoord = isFront ? candidates[0] : candidates[candidates.length - 1];
  } else {
    if (candidates.length === 1) {
      fromCoord = candidates[0];
    } else {
      // 同列多枚，需要根据走法确定唯一 - 标准记法会使用 前/后
      // 兼容：尝试逐一匹配，找到唯一能完成该走法的
      const matched = candidates.filter((co) => {
        const m = buildMove(board, co, pieceType, side, actionChar, targetNum);
        return m !== null;
      });
      if (matched.length === 1) {
        fromCoord = matched[0];
      } else if (matched.length > 1) {
        return { ok: false, error: '同列有多枚该棋子，请使用"前/后"区分' };
      } else {
        return { ok: false, error: '该棋子无法完成此走法' };
      }
    }
  }

  const move = buildMove(board, fromCoord, pieceType, side, actionChar, targetNum);
  if (!move) {
    return { ok: false, error: '该走法不合法（不符合棋子行棋规则）' };
  }

  // 校验全局合法性（不被将军等）
  const legalMoves = generateAllLegalMoves(board, side);
  const isLegal = legalMoves.some(
    (m) =>
      m.from.row === move.from.row &&
      m.from.col === move.from.col &&
      m.to.row === move.to.row &&
      m.to.col === move.to.col,
  );
  if (!isLegal) {
    return { ok: false, error: '此走法会暴露己方将帅，不允许' };
  }

  return { ok: true, move };
}

// 根据动作和目标数构造走法（不做合法性校验，只按规则推导）
function buildMove(
  board: Board,
  from: Coord,
  pieceType: PieceType,
  side: Side,
  action: string,
  targetNum: number,
): Move | null {
  const piece = board[from.row][from.col];
  if (!piece) return null;
  const forward = side === 'red' ? -1 : 1;

  // 直行棋子：车/炮/兵卒（仅平移或前进/后退N步）
  const straightTypes: PieceType[] = ['chariot', 'cannon', 'pawn'];
  // 斜走棋子：马/象/士/帅
  const diagonalTypes: PieceType[] = ['horse', 'elephant', 'advisor', 'king'];

  let to: Coord | null = null;

  if (action === '平') {
    // 平：同 row，目标列 = targetNum
    const toCol = colNumToOurCol(targetNum, side);
    to = { row: from.row, col: toCol };
  } else if (straightTypes.includes(pieceType)) {
    // 进/退 + 步数
    const step = targetNum;
    const dr = action === '进' ? forward : -forward;
    to = { row: from.row + dr * step, col: from.col };
  } else if (diagonalTypes.includes(pieceType)) {
    // 进/退 + 目标列号
    const toCol = colNumToOurCol(targetNum, side);
    const dr = action === '进' ? forward : -forward;
    // 马/象 2步，士/帅 1步
    const stepCount = pieceType === 'horse' || pieceType === 'elephant' ? 2 : 1;
    to = { row: from.row + dr * stepCount, col: toCol };
  }

  if (!to || !inBoard(to.row, to.col)) return null;

  // 用 generatePieceMoves 校验该棋子能否到达此目标
  const moves = generatePieceMoves(board, from);
  const found = moves.find(
    (m: Move) => m.to.row === to!.row && m.to.col === to!.col,
  );
  if (!found) return null;
  return found;
}

// 将坐标走法格式化为中文记谱
export function formatNotation(move: Move, board: Board): string {
  const piece = move.piece;
  const side = piece.side;
  const pieceChar = PIECE_CHAR[piece.type][side];

  const fromColNum = ourColToColNum(move.from.col, side);
  const toColNum = ourColToColNum(move.to.col, side);
  const forward = side === 'red' ? -1 : 1;

  // 同列同种棋子判断（前/后）
  const sameTypeSameCol: Coord[] = [];
  for (let r = 0; r < 10; r++) {
    const p = board[r][move.from.col];
    if (p && p.side === side && p.type === piece.type) {
      sameTypeSameCol.push({ row: r, col: move.from.col });
    }
  }

  // 是否为斜走棋子
  const diagonalTypes: PieceType[] = ['horse', 'elephant', 'advisor', 'king'];

  let action: string;
  let target: string;

  if (move.from.row === move.to.row) {
    // 平移
    action = '平';
    target = colNumToToken(toColNum, side);
  } else {
    const isAdvance = (move.to.row - move.from.row) * forward > 0;
    action = isAdvance ? '进' : '退';
    if (diagonalTypes.includes(piece.type)) {
      // 斜走：用目标列号
      target = colNumToToken(toColNum, side);
    } else {
      // 直走：用步数
      const steps = Math.abs(move.to.row - move.from.row);
      target = colNumToToken(steps, side);
    }
  }

  // 前/后处理
  if (sameTypeSameCol.length >= 2) {
    const sorted = [...sameTypeSameCol].sort((a, b) =>
      side === 'red' ? a.row - b.row : b.row - a.row,
    );
    const idx = sorted.findIndex(
      (co) => co.row === move.from.row && co.col === move.from.col,
    );
    if (idx === 0) {
      return `前${pieceChar}${action}${target}`;
    } else if (idx === sorted.length - 1) {
      return `后${pieceChar}${action}${target}`;
    }
  }

  const sourceColToken = colNumToToken(fromColNum, side);
  return `${pieceChar}${sourceColToken}${action}${target}`;
}

// 校验记谱文本格式（不查棋盘，只看字符）
export function isValidNotationFormat(text: string): boolean {
  const t = text.trim().replace(/\s+/g, '');
  if (t.length < 4 || t.length > 5) return false;
  const chars = t.split('');
  if (chars[0] === '前' || chars[0] === '后') {
    if (t.length !== 4) return false;
    if (!CHAR_TO_TYPE[chars[1]]) return false;
    if (!['平', '进', '退'].includes(chars[2])) return false;
    if (parseNum(chars[3]) === null) return false;
    return true;
  }
  if (t.length !== 4) return false;
  if (!CHAR_TO_TYPE[chars[0]]) return false;
  if (parseNum(chars[1]) === null) return false;
  if (!['平', '进', '退'].includes(chars[2])) return false;
  if (parseNum(chars[3]) === null) return false;
  return true;
}
