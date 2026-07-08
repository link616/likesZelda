import { useState } from 'react';
import { ChevronRight, Save, Info } from 'lucide-react';
import { ENGINES } from '@shared/engineList';
import { useGameStore } from '@/store/gameStore';

export default function Settings() {
  const { settings, setSettings } = useGameStore();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [localSettings, setLocalSettings] = useState(settings);
  const [saved, setSaved] = useState(false);

  const hasApiKey = (engineId: string) => !!localSettings[engineId]?.apiKey;

  const updateSetting = (engineId: string, key: string, value: string | number | undefined) => {
    setLocalSettings((prev) => ({
      ...prev,
      [engineId]: { ...prev[engineId], [key]: value },
    }));
    setSaved(false);
  };

  const save = () => {
    setSettings(localSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-title text-2xl text-gold-light tracking-wider">引擎设置</h1>
          <p className="text-xs text-gold/50 mt-1">配置各AI引擎的API密钥与参数</p>
        </div>
        <button className="btn-ink btn-ink-primary" onClick={save}>
          <Save size={14} /> 保存
        </button>
      </div>
      {saved && <div className="mb-4 text-xs text-jade-light bg-jade/10 border border-jade/30 rounded-md p-3">设置已保存</div>}
      <div className="space-y-2">
        {ENGINES.map((engine) => {
          const s = localSettings[engine.id] ?? {};
          const isOpen = expanded === engine.id;
          return (
            <div key={engine.id} className="panel-ink overflow-hidden">
              <button className="w-full flex items-center gap-3 p-4 text-left hover:bg-ink-850/50 transition-colors">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border shrink-0" style={{ backgroundColor: `${engine.brandColor}22`, color: engine.brandColor, borderColor: `${engine.brandColor}55` }}>
                  {engine.initial}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-body text-paper">{engine.name}</span>
                    {hasApiKey(engine.id) && <span className="text-[9px] px-1.5 py-px rounded bg-jade/30 text-jade-light">已配置</span>}
                    {engine.type === 'engine' && <span className="text-[9px] px-1.5 py-px rounded bg-gold/30 text-gold">本地引擎</span>}
                  </div>
                  <div className="text-[11px] text-gold/50 mt-0.5">{engine.description}</div>
                </div>
                <ChevronRight size={16} className={`text-gold/50 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 space-y-4">
                  <div className="h-px bg-gold/10" />
                  {engine.type !== 'engine' && (
                    <div>
                      <label className="flex items-center gap-1.5 text-xs text-gold/70 mb-1.5">
                        <Info size={12} /> API Key
                      </label>
                      <input type="password" value={s.apiKey || ''} onChange={(e) => updateSetting(engine.id, 'apiKey', e.target.value)} className="input-ink font-mono" placeholder={`输入 ${engine.name} API Key`} />
                      <div className="text-[10px] text-gold/40 mt-1">获取地址：{engine.apiUrl}</div>
                    </div>
                  )}
                  {engine.type === 'engine' && (
                    <div>
                      <label className="text-xs text-gold/70 mb-1.5 block">搜索深度</label>
                      <input type="range" min="1" max="20" value={s.depth || 12} onChange={(e) => updateSetting(engine.id, 'depth', parseInt(e.target.value))} className="w-full accent-gold" />
                      <div className="flex justify-between text-[10px] text-gold/50 mt-1">
                        <span>1</span>
                        <span className="font-mono text-gold/70">{s.depth || 12}</span>
                        <span>20</span>
                      </div>
                    </div>
                  )}
                  {engine.type !== 'engine' && (
                    <>
                      <div>
                        <label className="text-xs text-gold/70 mb-1.5 block">模型</label>
                        <input type="text" value={s.model || ''} onChange={(e) => updateSetting(engine.id, 'model', e.target.value)} className="input-ink font-mono" placeholder="模型名称" />
                      </div>
                      <div>
                        <label className="text-xs text-gold/70 mb-1.5 block">温度</label>
                        <input type="range" min="0" max="2" step="0.1" value={s.temperature || 0.7} onChange={(e) => updateSetting(engine.id, 'temperature', parseFloat(e.target.value))} className="w-full accent-gold" />
                        <div className="flex justify-between text-[10px] text-gold/50 mt-1">
                          <span>0 (严谨)</span>
                          <span className="font-mono text-gold/70">{s.temperature || 0.7}</span>
                          <span>2 (随机)</span>
                        </div>
                      </div>
                      <div>
                        <label className="text-xs text-gold/70 mb-1.5 block">最大 Token</label>
                        <input type="number" min="100" max="8000" value={s.maxTokens || 800} onChange={(e) => updateSetting(engine.id, 'maxTokens', parseInt(e.target.value))} className="input-ink font-mono" />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-6 panel-ink p-4">
        <h3 className="text-xs font-title text-gold-light mb-2">使用说明</h3>
        <ul className="text-[11px] text-gold/60 space-y-1.5">
          <li>• Pikafish 为本地引擎，无需 API Key，可直接使用</li>
          <li>• 未配置 API Key 的 LLM 引擎将使用 Mock 模式（规则AI）</li>
          <li>• API Key 仅存储在本地浏览器中，不会上传至服务器</li>
          <li>• 建议将温度设为较低值（0.1-0.7）以保证走法稳定性</li>
        </ul>
      </div>
    </div>
  );
}
