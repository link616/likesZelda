// 引擎设置持久化（localStorage）
import type { EngineId, EngineSettings, EngineSettingsMap } from '@shared/types';
import { ENGINE_DEFAULTS } from '@shared/engineList';

const KEYS_STORAGE_KEY = 'xq_engine_keys_v1';
const SETTINGS_STORAGE_KEY = 'xq_engine_settings_v1';

// 默认设置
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
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaultSettings();
    const parsed = JSON.parse(raw);
    return { ...defaultSettings(), ...parsed };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: EngineSettingsMap): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

// 仅读写 Key（旧字段，兼容）
export function loadKeys(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEYS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
