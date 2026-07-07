// 走法输入框 - 接受"炮二平五"等中文记谱
import { useState, KeyboardEvent } from 'react';
import { Send, AlertCircle } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';

export default function MoveInput() {
  const { mode, state, isAiThinking, userSubmitNotation } = useGameStore();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const disabled =
    mode !== 'pvc' ||
    state.sideToMove !== 'red' ||
    state.status !== 'playing' ||
    isAiThinking;

  const onSubmit = async () => {
    if (!text.trim()) return;
    setError(null);
    setOk(null);
    const err = await userSubmitNotation(text.trim());
    if (err) {
      setError(err);
    } else {
      setOk(`已落子：${text.trim()}`);
      setText('');
      setTimeout(() => setOk(null), 1500);
    }
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  };

  // 示例走法
  const examples = ['炮二平五', '马八进七', '车九平八', '兵七进一'];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <input
          className="input-ink font-mono"
          placeholder={disabled ? '当前不可输入' : '输入走法，如"炮二平五"'}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={onKey}
          disabled={disabled}
          maxLength={5}
        />
        <button
          className="btn-ink btn-ink-primary px-4 py-2 shrink-0"
          onClick={onSubmit}
          disabled={disabled || !text.trim()}
        >
          <Send size={14} />
          提交
        </button>
      </div>

      {/* 示例标签 */}
      {!disabled && (
        <div className="flex flex-wrap gap-1.5">
          {examples.map((ex) => (
            <button
              key={ex}
              className="px-2 py-0.5 text-[11px] font-mono rounded bg-ink-800/60 border border-gold/15 text-gold/70 hover:border-gold/40 hover:text-gold transition-colors"
              onClick={() => setText(ex)}
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-vermilion-light animate-fade-in">
          <AlertCircle size={12} />
          {error}
        </div>
      )}
      {ok && (
        <div className="text-xs text-jade-light animate-fade-in">{ok}</div>
      )}
    </div>
  );
}
