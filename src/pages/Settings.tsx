// 设置页 - 各AI引擎 API Key 与参数配置
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Save, Check, Info } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { ENGINES, ENGINE_DEFAULTS } from '@shared/engineList';
import type { EngineId, EngineSettings, EngineSettingsMap } from '@shared/types';

export default function Settings() {
  const { settings, setSettings } = useGameStore();
  const [draft, setDraft] = useState<EngineSettingsMap>(() => ({
    ...settings,
  }));
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);

  const update = (id: EngineId, patch: Partial<EngineSettings>) => {
    setDraft({ ...draft, [id]: { ...draft[id], ...patch } });
    setSaved(false);
  };

  const onSave = () => {
    setSettings(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
      {/* 顶部 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="btn-ink-ghost px-3 py-1.5 text-xs">
            <ArrowLeft size={14} /> 返回
          </Link>
          <h2 className="font-title text-2xl text-gradient-gold">引擎配置</h2>
        </div>
        <button className="btn-ink btn-ink-primary" onClick={onSave}>
          {saved ? <Check size={14} /> : <Save size={14} />}
          {saved ? '已保存' : '保存设置'}
        </button>
      </div>

      {/* 说明 */}
      <div className="card-ink p-4 mb-5 flex items-start gap-3">
        <Info size={16} className="text-gold/60 mt-0.5 shrink-0" />
        <div className="text-xs text-paper/80 leading-relaxed">
          <p className="mb-1.5">
            <span className="text-gold-light font-body">未配置 API Key 时</span>，所有 LLM 引擎将自动降级到本地规则 AI（Mock 模式），可正常体验对战流程，但走法质量较弱。
          </p>
          <p>
            <span className="text-gold-light font-body">配置 Key 后</span>，将真实调用对应厂商 API。Key 仅保存在浏览器 localStorage，不会上传至任何第三方。
          </p>
        </div>
      </div>

      {/* 引擎卡片列表 */}
      <div className="space-y-4">
        {ENGINES.map((e) => {
          const s = draft[e.id];
          const isPikafish = e.id === 'pikafish';
          const showKey = showKeys[e.id];
          return (
            <div key={e.id} className="card-ink p-4">
              <div className="flex items-start gap-3 mb-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-base font-bold border-2 shrink-0"
                  style={{
                    backgroundColor: `${e.brandColor}22`,
                    color: e.brandColor,
                    borderColor: `${e.brandColor}55`,
                  }}
                >
                  {e.initial}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-title text-lg text-paper">{e.name}</h3>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded-full border"
                      style={{
                        color: e.brandColor,
                        borderColor: `${e.brandColor}55`,
                      }}
                    >
                      {e.type === 'engine' ? '本地引擎' : 'LLM'}
                    </span>
                    <span className="text-[10px] text-gold/50">
                      {ENGINE_DEFAULTS[e.id].brandLabel}
                    </span>
                  </div>
                  <p className="text-xs text-gold/60 mt-0.5">{e.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* API Key / 路径 */}
                <div>
                  <label className="block text-[11px] text-gold/60 mb-1">
                    {isPikafish ? '二进制路径（可选）' : 'API Key'}
                  </label>
                  <div className="relative">
                    <input
                      className="input-ink pr-9 font-mono"
                      type={showKey ? 'text' : 'password'}
                      placeholder={
                        isPikafish
                          ? '留空则自动检测 which pikafish'
                          : 'sk-...'
                      }
                      value={s.apiKey}
                      onChange={(ev) => update(e.id, { apiKey: ev.target.value })}
                    />
                    {!isPikafish && (
                      <button
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gold/50 hover:text-gold"
                        onClick={() => setShowKeys({ ...showKeys, [e.id]: !showKey })}
                      >
                        {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    )}
                  </div>
                </div>

                {/* 模型 */}
                <div>
                  <label className="block text-[11px] text-gold/60 mb-1">模型</label>
                  <input
                    className="input-ink font-mono"
                    placeholder={ENGINE_DEFAULTS[e.id].model}
                    value={s.model}
                    onChange={(ev) => update(e.id, { model: ev.target.value })}
                  />
                </div>

                {/* 参数 */}
                {isPikafish ? (
                  <div>
                    <label className="block text-[11px] text-gold/60 mb-1">
                      搜索深度（1-20，建议 8-15）
                    </label>
                    <input
                      className="input-ink font-mono"
                      type="number"
                      min={1}
                      max={20}
                      value={s.depth ?? 12}
                      onChange={(ev) =>
                        update(e.id, { depth: parseInt(ev.target.value, 10) || 12 })
                      }
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] text-gold/60 mb-1">
                        温度（0-1.5）
                      </label>
                      <input
                        className="input-ink font-mono"
                        type="number"
                        step={0.1}
                        min={0}
                        max={2}
                        value={s.temperature ?? 0.7}
                        onChange={(ev) =>
                          update(e.id, {
                            temperature: parseFloat(ev.target.value) || 0.7,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gold/60 mb-1">
                        最大 Token
                      </label>
                      <input
                        className="input-ink font-mono"
                        type="number"
                        min={100}
                        max={4096}
                        value={s.maxTokens ?? 800}
                        onChange={(ev) =>
                          update(e.id, {
                            maxTokens: parseInt(ev.target.value, 10) || 800,
                          })
                        }
                      />
                    </div>
                  </>
                )}
              </div>

              {isPikafish && (
                <div className="mt-3 text-[10px] text-gold/50 bg-ink-900/60 border border-gold/10 rounded p-2">
                  提示：Pikafish 是开源象棋专用引擎（<a href="https://github.com/official-pikafish/Pikafish" target="_blank" rel="noopener noreferrer" className="text-jade-light underline">GitHub</a>）。
                  需在系统 PATH 中安装 <code className="text-gold-light">pikafish</code>，或在此填写二进制绝对路径。未安装时将自动降级 Mock。
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end mt-6">
        <button className="btn-ink btn-ink-primary" onClick={onSave}>
          {saved ? <Check size={14} /> : <Save size={14} />}
          {saved ? '已保存' : '保存设置'}
        </button>
      </div>
    </div>
  );
}
