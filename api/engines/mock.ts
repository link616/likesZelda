import type { Board, Side, ThinkEvent } from '@shared/types';
import { applyMove, checkGameStatus, evaluateBoard, generateAllLegalMoves } from '@shared/engine';
import { formatNotation } from '@shared/notation';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function scoreMove(board: Board, move: any, side: Side): number {
  const nb = applyMove(board, move);
  const base = evaluateBoard(nb) * (side === 'red' ? 1 : -1);
  let bonus = 0;
  if (move.captured) {
    const valMap: Record<string, number> = {
      king: 10000, chariot: 900, cannon: 450, horse: 400,
      advisor: 200, elephant: 200, pawn: 100,
    };
    bonus += valMap[move.captured.type] ?? 0;
  }
  const enemy: Side = side === 'red' ? 'black' : 'red';
  const enemyStatus = checkGameStatus(nb, enemy);
  if (enemyStatus === (side === 'red' ? 'red_win' : 'black_win')) {
    bonus += 5000;
  }
  return base + bonus + Math.random() * 5;
}

function genThinkingText(
  side: Side, move: any, topMoves: { notation: string; score: number }[]
): string {
  const sideLabel = side === 'red' ? '红方' : '黑方';
  const pieceNames: Record<string, string> = {
    king: '将帅', advisor: '士仕', elephant: '象相',
    horse: '马', chariot: '车', cannon: '炮', pawn: '兵卒',
  };
  const lines: string[] = [];
  lines.push(`【${sideLabel}思考】分析当前局面，我方需要权衡进攻与防守。`);
  if (move.captured) {
    lines.push(`观察到对方${pieceNames[move.captured.type] ?? '棋子'}存在弱点，可考虑用${pieceNames[move.piece.type] ?? '棋子'}吃掉以获取子力优势。`);
  } else {
    lines.push(`考虑调动${pieceNames[move.piece.type] ?? '棋子'}改善阵型，增强对中线和两翼的控制。`);
  }
  if (topMoves.length > 1) {
    lines.push(`候选走法包括 ${topMoves.slice(0, 3).map((m) => m.notation).join('、')}，权衡后选择最优解。`);
  }
  lines.push('最终决策已下，准备行棋。');
  return lines.join('');
}

export async function* mockThink(ctx: { side: Side; board: Board }): AsyncGenerator<ThinkEvent> {
  const { side, board } = ctx;

  yield { type: 'thinking', text: '正在评估候选走法……\n' };
  await sleep(200);

  const legal = generateAllLegalMoves(board, side);
  if (legal.length === 0) {
    yield { type: 'error', message: '无合法走法，对局已结束' };
    yield { type: 'done' };
    return;
  }

  const scored = legal
    .map((m) => ({
      move: m,
      score: scoreMove(board, m, side),
      notation: formatNotation(m, board),
    }))
    .sort((a, b) => b.score - a.score);

  const candidates = scored.slice(0, Math.min(5, scored.length)).map((s) => ({
    notation: s.notation,
    score: Math.round(s.score),
  }));
  yield { type: 'candidates', moves: candidates };
  await sleep(150);

  yield { type: 'evaluation', score: Math.round(scored[0].score) };

  const topN = scored.slice(0, Math.min(3, scored.length));
  const pick = topN[Math.floor(Math.random() * Math.min(2, topN.length))];
  const chosen = pick ?? scored[0];

  const thinking = genThinkingText(side, chosen.move, scored);
  const chunks = thinking.match(/.{1,8}/g) ?? [thinking];
  for (const chunk of chunks) {
    yield { type: 'thinking', text: chunk };
    await sleep(40);
  }

  yield { type: 'move', move: chosen.move, notation: chosen.notation, thinking };
  yield { type: 'done' };
}
