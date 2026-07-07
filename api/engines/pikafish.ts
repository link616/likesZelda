// Pikafish 适配器 - 通过 UCI 协议调用本地引擎，不可用则降级 Mock
import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import * as fs from 'fs';
import type { Board, Side, ThinkEvent, ThinkRequest } from '../../shared/types';
import { boardToFen } from '../../shared/engine';
import { formatNotation, parseNotation } from '../../shared/notation';
import { mockThink } from './mock';
import { ENGINE_DEFAULTS } from '../../shared/engineList';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// 检测 pikafish 二进制是否可用
function findPikafishBinary(): string | null {
  // 常见路径与命令名
  const candidates = [
    process.env.PIKAFISH_PATH,
    'pikafish',
    '/usr/local/bin/pikafish',
    '/usr/bin/pikafish',
    './pikafish',
    './engines/pikafish',
  ].filter(Boolean) as string[];

  for (const c of candidates) {
    try {
      if (c.includes('/')) {
        if (fs.existsSync(c) && fs.accessSync(c, fs.constants.X_OK) === undefined) {
          return c;
        }
      } else {
        // which 命令查找
        const { spawnSync } = require('child_process');
        const r = spawnSync('which', [c], { encoding: 'utf-8' });
        if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
      }
    } catch {
      // ignore
    }
  }
  return null;
}

// 简易 UCI 客户端
class UciClient {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private buffer = '';
  private waiters: Array<(line: string) => void> = [];

  constructor(private binary: string) {}

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.proc = spawn(this.binary, [], { stdio: ['pipe', 'pipe', 'pipe'] });
        this.proc.stdout.on('data', (data: Buffer) => {
          this.buffer += data.toString();
          let idx: number;
          while ((idx = this.buffer.indexOf('\n')) >= 0) {
            const line = this.buffer.slice(0, idx).trim();
            this.buffer = this.buffer.slice(idx + 1);
            const w = this.waiters.shift();
            if (w) w(line);
          }
        });
        this.proc.stderr.on('data', () => { /* 忽略 */ });
        this.proc.on('error', (err) => reject(err));
        this.proc.on('exit', () => {
          this.proc = null;
        });
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  send(cmd: string): void {
    this.proc?.stdin.write(cmd + '\n');
  }

  async waitFor(matcher: (line: string) => boolean, timeoutMs = 10000): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('UCI 超时')), timeoutMs);
      const tryMatch = (line: string) => {
        if (matcher(line)) {
          clearTimeout(timer);
          resolve(line);
          return true;
        }
        return false;
      };
      const handler = (line: string) => {
        if (!tryMatch(line)) {
          this.waiters.push(handler);
        }
      };
      this.waiters.push(handler);
    });
  }

  async quit(): Promise<void> {
    if (!this.proc) return;
    try {
      this.send('quit');
      this.proc.kill();
    } catch {
      // ignore
    }
    this.proc = null;
  }
}

// UCIUSI 协议中的棋盘表示转换
// 我们的 board[row][col]: row 0 黑方底线（顶部），col 0 左
// UCI/pikafish 使用 "a-i" 列 + "0-9" 行，从红方左下角开始
function boardToUciFen(board: Board, sideToMove: Side): string {
  // 标准象棋FEN格式: rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1
  const charMap: Record<string, string> = {
    'king_red': 'K', 'king_black': 'k',
    'advisor_red': 'A', 'advisor_black': 'a',
    'elephant_red': 'B', 'elephant_black': 'b',
    'horse_red': 'N', 'horse_black': 'n',
    'chariot_red': 'R', 'chariot_black': 'r',
    'cannon_red': 'C', 'cannon_black': 'c',
    'pawn_red': 'P', 'pawn_black': 'p',
  };
  const rows: string[] = [];
  for (let r = 0; r < 10; r++) {
    let row = '';
    let empty = 0;
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) { row += empty; empty = 0; }
        row += charMap[`${p.type}_${p.side}`];
      }
    }
    if (empty > 0) row += empty;
    rows.push(row);
  }
  return rows.join('/') + ' ' + (sideToMove === 'red' ? 'w' : 'b') + ' - - 0 1';
}

// UCI 坐标转换：col -> 字母 a-i, row -> 数字 0-9（红方底线=0）
// 我们的 row 9 = 红方底线 = UCI row 0；row 0 = 黑方底线 = UCI row 9
// col 相同（0-8 -> a-i）
function coordToUci(row: number, col: number): string {
  const file = String.fromCharCode('a'.charCodeAt(0) + col);
  const rank = 9 - row;
  return `${file}${rank}`;
}

function uciToCoord(uci: string): { from: { row: number; col: number }; to: { row: number; col: number } } {
  const fromCol = uci.charCodeAt(0) - 'a'.charCodeAt(0);
  const fromRow = 9 - parseInt(uci[1], 10);
  const toCol = uci.charCodeAt(2) - 'a'.charCodeAt(0);
  const toRow = 9 - parseInt(uci[3], 10);
  return {
    from: { row: fromRow, col: fromCol },
    to: { row: toRow, col: toCol },
  };
}

// 全局缓存 UCI 客户端
let uciClient: UciClient | null = null;
let uciReady = false;
let pikafishBinary: string | null | undefined = undefined; // undefined=未检测

async function ensureUci(): Promise<boolean> {
  if (pikafishBinary === undefined) {
    pikafishBinary = findPikafishBinary();
  }
  if (!pikafishBinary) return false;

  if (!uciClient) {
    uciClient = new UciClient(pikafishBinary);
    try {
      await uciClient.start();
      uciClient.send('uci');
      await uciClient.waitFor((l) => l === 'uciok', 5000);
      uciClient.send('isready');
      await uciClient.waitFor((l) => l === 'readyok', 5000);
      uciReady = true;
    } catch {
      uciClient = null;
      uciReady = false;
      return false;
    }
  }
  return uciReady;
}

// 导出可用性检测（供引擎列表用）
export function isPikafishAvailableSync(): boolean {
  if (pikafishBinary === undefined) {
    pikafishBinary = findPikafishBinary();
  }
  return !!pikafishBinary;
}

export async function* pikafishThink(req: ThinkRequest): AsyncGenerator<ThinkEvent> {
  const { state, side, engineId } = req;
  const defaults = ENGINE_DEFAULTS[engineId];
  const depth = req.depth ?? 12;

  yield { type: 'thinking', text: `调用 ${defaults.brandLabel} (深度 ${depth}) …\n` };
  await sleep(100);

  const ok = await ensureUci();
  if (!ok || !uciClient) {
    yield { type: 'thinking', text: '⚠ 未检测到本地 Pikafish 二进制，降级到 Mock 模式。\n\n' };
    yield* mockThink({ side, board: state.board });
    return;
  }

  // 设置局面
  const fen = boardToUciFen(state.board, side);
  uciClient.send('ucinewgame');
  uciClient.send(`position fen ${fen}`);

  // 开始思考，捕获 bestmove 与 info 行
  const searchCmd = `go depth ${depth}`;
  uciClient.send(searchCmd);

  // 收集 info 输出
  let lastInfo = '';
  let bestMove: string | null = null;
  const startTime = Date.now();

  // 监听 info 行（带深度/分数/PV）
  try {
    while (bestMove === null) {
      const line = await uciClient.waitFor(
        (l) => l.startsWith('info ') || l.startsWith('bestmove '),
        30000,
      );
      if (line.startsWith('info ')) {
        lastInfo = line;
        // 解析 PV
        const pvMatch = line.match(/\bpv\s+(.+)/);
        if (pvMatch) {
          const pvMoves = pvMatch[1].trim().split(/\s+/).slice(0, 5);
          // 解析 score
          const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
          let scoreNum = 0;
          if (scoreMatch) {
            if (scoreMatch[1] === 'cp') {
              scoreNum = parseInt(scoreMatch[2], 10);
            } else {
              scoreNum = scoreMatch[2] === '0' ? 100000 : 100000 - parseInt(scoreMatch[2], 10) * 1000;
            }
          }
          // 把 PV 走法转为中文记谱（粗略，只展示前几个）
          const candidateTexts: string[] = [];
          for (const u of pvMoves.slice(0, 3)) {
            const coords = uciToCoord(u);
            const piece = state.board[coords.from.row][coords.from.col];
            if (piece) {
              try {
                const move = { from: coords.from, to: coords.to, piece };
                candidateTexts.push(formatNotation(move as any, state.board));
              } catch {
                candidateTexts.push(u);
              }
            }
          }
          if (candidateTexts.length > 0) {
            yield {
              type: 'candidates',
              moves: candidateTexts.map((n, i) => ({ notation: n, score: Math.round(scoreNum - i * 10) })),
            };
          }
          yield { type: 'evaluation', score: Math.round(scoreNum * (side === 'red' ? 1 : -1)) };
        }
      } else if (line.startsWith('bestmove')) {
        const m = line.match(/bestmove\s+(\S+)/);
        if (m) bestMove = m[1];
        else bestMove = '0000';
      }
    }
  } catch (err: any) {
    yield { type: 'thinking', text: `❌ 搜索失败：${err.message}\n降级到Mock。\n\n` };
    yield* mockThink({ side, board: state.board });
    return;
  }

  const durationMs = Date.now() - startTime;

  if (!bestMove || bestMove === '(none)' || bestMove === '0000') {
    yield { type: 'error', message: 'Pikafish 无可用走法' };
    yield { type: 'done' };
    return;
  }

  // 转换 bestmove 为坐标走法
  const coords = uciToCoord(bestMove);
  const piece = state.board[coords.from.row][coords.from.col];
  const captured = state.board[coords.to.row][coords.to.col] ?? undefined;
  if (!piece) {
    yield { type: 'error', message: `无法解析 bestmove: ${bestMove}` };
    yield* mockThink({ side, board: state.board });
    return;
  }
  const move = {
    from: coords.from,
    to: coords.to,
    piece,
    captured,
  };
  const notation = formatNotation(move as any, state.board);

  // 输出最终思考文本
  const thinking = [
    `搜索深度：${depth}`,
    `用时：${(durationMs / 1000).toFixed(2)}秒`,
    `主变(PV)：${bestMove} → ${notation}`,
    lastInfo ? `引擎输出：${lastInfo.slice(0, 200)}` : '',
  ].filter(Boolean).join('\n');

  // 流式输出
  const chunks = thinking.match(/.{1,16}/g) ?? [thinking];
  for (const chunk of chunks) {
    yield { type: 'thinking', text: chunk };
    await sleep(20);
  }

  yield { type: 'move', move: move as any, notation, thinking };
  yield { type: 'done' };
}
