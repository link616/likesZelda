import type { EngineId, EngineSettings, EngineSettingsMap } from '@shared/types';
import { ENGINE_DEFAULTS } from '@shared/engineList';

export function defaultSettings(): EngineSettingsMap {
  const ids: EngineId[] = ['pikafish', 'gpt4o', 'claude', 'grok', 'doubao', 'qwen'];
  return Object.fromEntries(
    ids.map((id) => [
      id,
      {
        apiKey: '',
        model: ENGINE_DEFAULTS[id].model,
        depth: id === 'pikafish' ? 12 : undefined,
        temperature: id === 'pikafish' ? undefined : 0.7,
        maxTokens: id === 'pikafish' ? undefined : 800,
      } as EngineSettings,
    ]),
  ) as EngineSettingsMap;
}

export function loadSettings(): EngineSettingsMap {
  try {
    const raw = localStorage.getItem('xq_engine_settings_v1');
    if (!raw) return defaultSettings();
    const parsed = JSON.parse(raw);
    return { ...defaultSettings(), ...parsed };
  } catch { return defaultSettings(); }
}

export function saveSettings(settings: EngineSettingsMap): void {
  try { localStorage.setItem('xq_engine_settings_v1', JSON.stringify(settings)); } catch {}
}
