// Mock AI引擎 - 基于规则的启发式评估，无API Key时使用
import type { Board, Move, Side, ThinkEvent } from '../../shared/types';
import {
  applyMove, checkGameStatus, evaluateBoard, generateAllLegalMoves,
} from '../../shared/engine';
import { formatNotation } from '../../shared/notation';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

interface MockContext {
  side: Side;
  board: Board;
}

// 评估单个走法（走完后的局面，站在己方视角分数越高越好）
function scoreMove(board: Board, move: Move, side: Side): number {
  const nb = applyMove(board, move);
  const base = evaluateBoard(nb) * (side === 'red' ? 1 : -1);
  let bonus = 0;
  if (move.captured) {
    // 吃子加分（吃子价值）
    const valMap: Record<string, number> = {
      king: 10000, chariot: 900, cannon: 450, horse: 400,
      advisor: 200, elephant: 200, pawn: 100,
    };
    bonus += valMap[move.captured.type] ?? 0;
  }
  // 检查走完后对方是否将死/被吃将
  const enemy: Side = side === 'red' ? 'black' : 'red';
  const enemyStatus = checkGameStatus(nb, enemy);
  if (enemyStatus === (side === 'red' ? 'red_win' : 'black_win')) {
    bonus += 5000;
  }
  // 对方下一步能否吃我（简单惩罚）
  const enemyMoves = generateAllLegalMoves(nb, enemy);
  const myKingPos = nb.flat().find((p) => p && p.type === 'king' && p.side === side);
  if (myKingPos) {
    // 检查我方走完后是否被将军
    for (const em of enemyMoves) {
      if (em.captured && em.captured.type === 'king' && em.captured.side === side) {
        bonus -= 8000; // 暴露己方将
        break;
      }
    }
  }
  // 加点随机性避免重复
  return base + bonus + Math.random() * 5;
}

// 模拟思考文本
function genThinkingText(
  side: Side,
  move: Move,
  topMoves: { notation: string; score: number }[],
): string {
  const sideLabel = side === 'red' ? '红方' : '黑方';
  const pieceChar = move.piece.type;
  const pieceNames: Record<string, string> = {
    king: '将帅', advisor: '士仕', elephant: '象相',
    horse: '马', chariot: '车', cannon: '炮', pawn: '兵卒',
  };
  const lines: string[] = [];
  lines.push(`【${sideLabel}思考】分析当前局面，我方需要权衡进攻与防守。`);
  if (move.captured) {
    lines.push(
      `观察到对方${pieceNames[move.captured.type] ?? '棋子'}存在弱点，可考虑用${pieceNames[pieceChar] ?? '棋子'}吃掉以获取子力优势。`,
    );
  } else {
    lines.push(
      `考虑调动${pieceNames[pieceChar] ?? '棋子'}改善阵型，增强对中线和两翼的控制。`,
    );
  }
  if (topMoves.length > 1) {
    lines.push(`候选走法包括 ${topMoves.slice(0, 3).map((m) => m.notation).join('、')}，权衡后选择最优解。`);
  }
  lines.push('最终决策已下，准备行棋。');
  return lines.join('');
}

export async function* mockThink(ctx: MockContext): AsyncGenerator<ThinkEvent> {
  const { side, board } = ctx;

  // 阶段1：流式输出"正在思考"提示
  yield { type: 'thinking', text: '正在评估候选走法……\n' };
  await sleep(200);

  // 阶段2：生成所有合法走法并评分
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

  // 流式输出候选
  const candidates = scored.slice(0, Math.min(5, scored.length)).map((s) => ({
    notation: s.notation,
    score: Math.round(s.score),
  }));
  yield { type: 'candidates', moves: candidates };
  await sleep(150);

  // 流式输出评估分数
  yield { type: 'evaluation', score: Math.round(scored[0].score) };

  // 选最优（带轻微随机以模拟"思考"）
  const topN = scored.slice(0, Math.min(3, scored.length));
  const pick = topN[Math.floor(Math.random() * Math.min(2, topN.length))];
  const chosen = pick ?? scored[0];

  // 流式输出思考文本（分段）
  const thinking = genThinkingText(side, chosen.move, scored);
  const chunks = thinking.match(/.{1,8}/g) ?? [thinking];
  for (const chunk of chunks) {
    yield { type: 'thinking', text: chunk };
    await sleep(40);
  }

  // 最终走法
  yield {
    type: 'move',
    move: chosen.move,
    notation: chosen.notation,
    thinking,
  };
  yield { type: 'done' };
}
