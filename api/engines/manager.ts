import type { ThinkEvent, ThinkRequest } from '@shared/types';
import { llmThink } from './llm';
import { pikafishThink, isPikafishAvailableSync } from './pikafish';

export async function* dispatchThink(req: ThinkRequest): AsyncGenerator<ThinkEvent> {
  if (req.engineId === 'pikafish') { yield* pikafishThink(req); return; }
  yield* llmThink(req);
}

export function isEngineAvailable(engineId: string): boolean {
  if (engineId === 'pikafish') return isPikafishAvailableSync();
  return true;
}
