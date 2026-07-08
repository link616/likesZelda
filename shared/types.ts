// 多AI象棋对战平台 - 共享类型定义

export type PieceType =
  | 'king'
  | 'advisor'
  | 'elephant'
  | 'horse'
  | 'chariot'
  | 'cannon'
  | 'pawn';

export type Side = 'red' | 'black';

export interface Piece {
  id: string;
  type: PieceType;
  side: Side;
}

export type Board = (Piece | null)[][];

export interface Coord {
  row: number;
  col: number;
}

export interface Move {
  from: Coord;
  to: Coord;
  piece: Piece;
  captured?: Piece;
}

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

export interface MoveEntry {
  move: Move;
  notation: string;
  thinking?: string;
  engineId?: EngineId;
  durationMs?: number;
}

export interface MoveRecord {
  round: number;
  red?: MoveEntry;
  black?: MoveEntry;
}

export interface GameState {
  board: Board;
  sideToMove: Side;
  history: MoveRecord[];
  status: 'playing' | 'red_win' | 'black_win' | 'draw';
  lastMove?: Move;
}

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
