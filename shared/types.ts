// 多AI象棋对战平台 - 共享类型定义

// 棋子类型
export type PieceType =
  | 'king'
  | 'advisor'
  | 'elephant'
  | 'horse'
  | 'chariot'
  | 'cannon'
  | 'pawn';

// 阵营
export type Side = 'red' | 'black';

export interface Piece {
  id: string;
  type: PieceType;
  side: Side;
}

// 棋盘：10行×9列，board[row][col]
// row 0 = 黑方底线（顶部），row 9 = 红方底线（底部）
// col 0 = 左边（红方视角），col 8 = 右边（红方视角）
export type Board = (Piece | null)[][];

export interface Coord {
  row: number;
  col: number;
}

// 坐标走法
export interface Move {
  from: Coord;
  to: Coord;
  piece: Piece;
  captured?: Piece;
}

// 引擎标识
export type EngineId =
  | 'pikafish'
  | 'gpt4o'
  | 'claude'
  | 'grok'
  | 'doubao'
  | 'qwen';

export interface EngineInfo {
  id: EngineId;
  name: string;
  type: 'engine' | 'llm';
  description: string;
  brandColor: string;
  initial: string;
}

// 思考过程事件（SSE）
export type ThinkEvent =
  | { type: 'thinking'; text: string }
  | { type: 'candidates'; moves: ScoredMove[] }
  | { type: 'evaluation'; score: number }
  | { type: 'move'; move: Move; notation: string; thinking: string }
  | { type: 'error'; message: string }
  | { type: 'done' };

export interface ScoredMove {
  notation: string;
  score: number;
  reason?: string;
}

// 单步走法记录
export interface MoveEntry {
  move: Move;
  notation: string;
  thinking?: string;
  engineId?: EngineId;
  durationMs?: number;
}

// 一回合记录
export interface MoveRecord {
  round: number;
  red?: MoveEntry;
  black?: MoveEntry;
}

// 对局状态
export interface GameState {
  board: Board;
  sideToMove: Side;
  history: MoveRecord[];
  status: 'playing' | 'red_win' | 'black_win' | 'draw';
  lastMove?: Move;
}

// 引擎思考请求
export interface ThinkRequest {
  engineId: EngineId;
  state: GameState;
  side: Side;
  apiKey?: string;
  model?: string;
  depth?: number;
  temperature?: number;
  maxTokens?: number;
}

export interface EngineSettings {
  apiKey: string;
  model: string;
  depth?: number;
  temperature?: number;
  maxTokens?: number;
}

export type EngineSettingsMap = Record<EngineId, EngineSettings>;
