import type { ThinkEvent, ThinkRequest } from '@shared/types';
import { boardToFen, boardToText } from '@shared/engine';
import { formatNotation, parseNotation } from '@shared/notation';
import { ENGINE_DEFAULTS } from '@shared/engineList';
import { mockThink } from './mock';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function buildPrompt(board: any, side: Side) {
  const sideLabel = side === 'red' ? '红方' : '黑方';
  const system = [
    '你是一位中国象棋（Xiangqi）特级大师。你需要为当前执棋方选择一步最佳走法。',
    '棋盘为9列×10行，列从左到右编号1-9（红方视角），行从上到下编号1-10。',
    '红方棋子：帅/仕/相/马/车/炮/兵；黑方棋子：将/士/象/馬/車/砲/卒。',
    '走法记谱格式：棋子+起始列+动作(平/进/退)+目标。例如"炮二平五"、"马八进七"、"车九平八"。',
    '红方列号用中文一二三四五六七八九（从右到左），黑方列号用阿拉伯1-9（从左到右）。',
    '必须仅输出严格JSON，不要包含任何额外文字或代码块标记。',
  ].join('\n');

  const user = [
    `当前轮到${sideLabel}行棋。`,
    '棋盘状态（FEN）：',
    boardToFen(board, side),
    '',
    '棋盘可视化（顶为黑方，底为红方）：',
    '```',
    boardToText(board),
    '```',
    '',
    `请为${sideLabel}选择一步走法，输出JSON格式：`,
    '{"thinking":"局面分析30-80字","candidates":[{"notation":"走法1","reason":"理由"}],"move":"最终走法"}',
    '注意：move必须是合法的中文记谱，candidates数组包含2-3个候选。',
  ].join('\n');

  return { system, user };
}

function extractJson(text: string): any | null {
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  }
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
}

async function callOpenAICompatible(endpoint: string, apiKey: string, model: string, system: string, user: string, temperature: number, maxTokens: number) {
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      temperature,
      max_tokens: maxTokens,
    }),
  });
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`API ${resp.status}: ${txt.slice(0, 200)}`);
  }
  const data: any = await resp.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

async function callAnthropic(endpoint: string, apiKey: string, model: string, system: string, user: string, temperature: number, maxTokens: number) {
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      system,
      max_tokens: maxTokens,
      temperature,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`Anthropic ${resp.status}: ${txt.slice(0, 200)}`);
  }
  const data: any = await resp.json();
  return data?.content?.[0]?.text ?? '';
}

async function callLLM(req: ThinkRequest) {
  const defaults = ENGINE_DEFAULTS[req.engineId];
  const model = req.model || defaults.model;
  const endpoint = defaults.endpoint;
  const temperature = req.temperature ?? 0.7;
  const maxTokens = req.maxTokens ?? 800;
  if (!req.apiKey) throw new Error('未配置API Key');

  const { system, user } = buildPrompt(req.state.board, req.side);

  if (req.engineId === 'claude') {
    return callAnthropic(endpoint, req.apiKey, model, system, user, temperature, maxTokens);
  }
  return callOpenAICompatible(endpoint, req.apiKey, model, system, user, temperature, maxTokens);
}

export async function* llmThink(req: ThinkRequest): AsyncGenerator<ThinkEvent> {
  const { state, side, engineId } = req;
  const defaults = ENGINE_DEFAULTS[engineId];

  yield { type: 'thinking', text: `调用 ${defaults.brandLabel} ${req.model || defaults.model} …\n` };
  await sleep(100);

  if (!req.apiKey) {
    yield { type: 'thinking', text: '⚠ 未配置API Key，自动降级到本地规则AI（Mock模式）。\n\n' };
    yield* mockThink({ side, board: state.board });
    return;
  }

  let rawOutput = '';
  try {
    rawOutput = await callLLM(req);
  } catch (err: any) {
    yield { type: 'thinking', text: `❌ 调用失败：${err.message}\n降级到Mock模式。\n\n` };
    yield* mockThink({ side, board: state.board });
    return;
  }

  const parsed = extractJson(rawOutput);
  if (!parsed) {
    yield { type: 'thinking', text: '⚠ LLM返回格式无法解析，降级到Mock。\n\n原始输出：\n' + rawOutput.slice(0, 300) + '\n\n' };
    yield* mockThink({ side, board: state.board });
    return;
  }

  const thinking = parsed.thinking ?? '(LLM未提供思考过程)';
  const chunks = thinking.match(/.{1,12}/g) ?? [thinking];
  for (const chunk of chunks) {
    yield { type: 'thinking', text: chunk };
    await sleep(30);
  }
  yield { type: 'thinking', text: '\n\n' };

  const candidates: { notation: string; score: number; reason?: string }[] = [];
  if (Array.isArray(parsed.candidates)) {
    for (const c of parsed.candidates) {
      if (c.notation) candidates.push({ notation: c.notation, score: 0, reason: c.reason });
    }
  }
  if (candidates.length > 0) yield { type: 'candidates', moves: candidates };

  const moveText = parsed.move;
  if (!moveText || typeof moveText !== 'string') {
    yield { type: 'error', message: 'LLM未给出走法' };
    yield* mockThink({ side, board: state.board });
    return;
  }

  const parseResult = parseNotation(moveText, state.board, side);
  if (!parseResult.ok || !parseResult.move) {
    yield { type: 'thinking', text: `⚠ LLM给出的走法"${moveText}"非法，降级到Mock。\n\n` };
    yield* mockThink({ side, board: state.board });
    return;
  }

  const notation = formatNotation(parseResult.move, state.board);
  yield { type: 'move', move: parseResult.move, notation, thinking: thinking + `\n最终走法：${notation}` };
  yield { type: 'done' };
}
