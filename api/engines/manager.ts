// 引擎管理器 - 统一调度 Pikafish / LLM / Mock
import type { ThinkEvent, ThinkRequest } from '../../shared/types';
import { llmThink } from './llm';
import { pikafishThink, isPikafishAvailableSync } from './pikafish';

export async function* dispatchThink(req: ThinkRequest): AsyncGenerator<ThinkEvent> {
  if (req.engineId === 'pikafish') {
    yield* pikafishThink(req);
    return;
  }
  // 其余 5 个 LLM 引擎走统一通道
  yield* llmThink(req);
}

export function isEngineAvailable(engineId: string, hasApiKey: boolean): boolean {
  if (engineId === 'pikafish') return isPikafishAvailableSync();
  // LLM 引擎：有 Key 算可用，无 Key 也允许（会降级 Mock）
  return true;
}
