import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import * as fs from 'fs';
import type { Board, Side, ThinkEvent, ThinkRequest } from '@shared/types';
import { boardToFen } from '@shared/engine';
import { formatNotation } from '@shared/notation';
import { mockThink } from './mock';
import { ENGINE_DEFAULTS } from '@shared/engineList';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function findPikafishBinary(): string | null {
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
        if (fs.existsSync(c)) return c;
      } else {
        const { spawnSync } = require('child_process');
        const r = spawnSync('which', [c], { encoding: 'utf-8' });
        if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
      }
    } catch { /* ignore */ }
  }
  return null;
}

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
        this.proc.stderr.on('data', () => {});
        this.proc.on('error', (err) => reject(err));
        this.proc.on('exit', () => { this.proc = null; });
        resolve();
      } catch (err) { reject(err); }
    });
  }

  send(cmd: string): void { this.proc?.stdin.write(cmd + '\n'); }

  async waitFor(matcher: (line: string) => boolean, timeoutMs = 10000): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('UCI 超时')), timeoutMs);
      const handler = (line: string) => {
        if (matcher(line)) { clearTimeout(timer); resolve(line); }
        else { this.waiters.push(handler); }
      };
      this.waiters.push(handler);
    });
  }

  async quit(): Promise<void> {
    try { if (this.proc) { this.send('quit'); this.proc.kill(); } } catch {}
    this.proc = null;
  }
}

let uciClient: UciClient | null = null;
let uciReady = false;
let pikafishBinary: string | null | undefined = undefined;

async function ensureUci(): Promise<boolean> {
  if (pikafishBinary === undefined) { pikafishBinary = findPikafishBinary(); }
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

export function isPikafishAvailableSync(): boolean {
  if (pikafishBinary === undefined) { pikafishBinary = findPikafishBinary(); }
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

  const fen = boardToFen(state.board, side);
  uciClient.send('ucinewgame');
  uciClient.send(`position fen ${fen}`);
  uciClient.send(`go depth ${depth}`);

  let lastInfo = '';
  let bestMove: string | null = null;
  const startTime = Date.now();

  try {
    while (bestMove === null) {
      const line = await uciClient.waitFor(
        (l) => l.startsWith('info ') || l.startsWith('bestmove '),
        30000,
      );
      if (line.startsWith('info ')) {
        lastInfo = line;
        const pvMatch = line.match(/\bpv\s+(.+)/);
        if (pvMatch) {
          const pvMoves = pvMatch[1].trim().split(/\s+/).slice(0, 5);
          const scoreMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
          let scoreNum = 0;
          if (scoreMatch) {
            if (scoreMatch[1] === 'cp') { scoreNum = parseInt(scoreMatch[2], 10); }
            else { scoreNum = scoreMatch[2] === '0' ? 100000 : 100000 - parseInt(scoreMatch[2], 10) * 1000; }
          }
          const candidateTexts: string[] = [];
          for (const u of pvMoves.slice(0, 3)) {
            const fromCol = u.charCodeAt(0) - 'a'.charCodeAt(0);
            const fromRow = 9 - parseInt(u[1], 10);
            const toCol = u.charCodeAt(2) - 'a'.charCodeAt(0);
            const toRow = 9 - parseInt(u[3], 10);
            const piece = state.board[fromRow][fromCol];
            if (piece) {
              try {
                const move = { from: { row: fromRow, col: fromCol }, to: { row: toRow, col: toCol }, piece };
                candidateTexts.push(formatNotation(move as any, state.board));
              } catch { candidateTexts.push(u); }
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
        bestMove = m ? m[1] : '0000';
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

  const fromCol = bestMove.charCodeAt(0) - 'a'.charCodeAt(0);
  const fromRow = 9 - parseInt(bestMove[1], 10);
  const toCol = bestMove.charCodeAt(2) - 'a'.charCodeAt(0);
  const toRow = 9 - parseInt(bestMove[3], 10);

  const piece = state.board[fromRow][fromCol];
  const captured = state.board[toRow][toCol] ?? undefined;

  if (!piece) {
    yield { type: 'error', message: `无法解析 bestmove: ${bestMove}` };
    yield* mockThink({ side, board: state.board });
    return;
  }

  const move = { from: { row: fromRow, col: fromCol }, to: { row: toRow, col: toCol }, piece, captured };
  const notation = formatNotation(move as any, state.board);

  const thinking = [
    `搜索深度：${depth}`,
    `用时：${(durationMs / 1000).toFixed(2)}秒`,
    `主变(PV)：${bestMove} → ${notation}`,
    lastInfo ? `引擎输出：${lastInfo.slice(0, 200)}` : '',
  ].filter(Boolean).join('\n');

  const chunks = thinking.match(/.{1,16}/g) ?? [thinking];
  for (const chunk of chunks) {
    yield { type: 'thinking', text: chunk };
    await sleep(20);
  }

  yield { type: 'move', move: move as any, notation, thinking };
  yield { type: 'done' };
}
