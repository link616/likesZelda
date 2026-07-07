// 顶部栏 - 品牌 / 模式切换 / 设置入口
import { Link, useLocation } from 'react-router-dom';
import { Settings as SettingsIcon, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';

export default function TopBar() {
  const { mode, setMode, flipped, setFlipped, reset, isAiThinking, isAutoPlaying } = useGameStore();
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-ink-950/80 border-b border-gold/15">
      <div className="max-w-[1400px] mx-auto px-6 py-3 flex items-center justify-between gap-4">
        {/* 品牌 */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-vermilion to-vermilion-dark border border-gold/40 flex items-center justify-center shadow-piece-red">
            <span className="font-brush text-paper text-lg leading-none">棋</span>
          </div>
          <div>
            <h1 className="font-title text-xl text-gradient-gold leading-none tracking-wider">
              chessgame.com
            </h1>
            <p className="text-[10px] text-gold/50 font-body mt-0.5 tracking-widest">
              多 · AI · 象棋 · 对战 · 平台
            </p>
          </div>
        </div>

        {/* 模式切换 */}
        {location.pathname === '/' && (
          <div className="flex items-center gap-1 p-1 bg-ink-900/80 border border-gold/20 rounded-lg">
            <button
              className={[
                'px-4 py-1.5 rounded text-sm font-body transition-all',
                mode === 'pvc'
                  ? 'bg-gradient-to-b from-vermilion to-vermilion-dark text-paper shadow-piece-red'
                  : 'text-gold/70 hover:text-gold',
              ].join(' ')}
              onClick={() => setMode('pvc')}
              disabled={isAiThinking || isAutoPlaying}
            >
              人机对战
            </button>
            <button
              className={[
                'px-4 py-1.5 rounded text-sm font-body transition-all',
                mode === 'cvc'
                  ? 'bg-gradient-to-b from-jade to-jade-dark text-paper shadow-md'
                  : 'text-gold/70 hover:text-gold',
              ].join(' ')}
              onClick={() => setMode('cvc')}
              disabled={isAiThinking || isAutoPlaying}
            >
              AI 对战
            </button>
          </div>
        )}

        {/* 操作按钮 */}
        {location.pathname === '/' && (
          <div className="flex items-center gap-2">
            <button
              className="btn-ink-ghost px-3 py-1.5 text-xs"
              onClick={() => setFlipped(!flipped)}
              title="翻转棋盘"
            >
              {flipped ? <EyeOff size={14} /> : <Eye size={14} />}
              <span className="hidden sm:inline">翻转</span>
            </button>
            <button
              className="btn-ink-ghost px-3 py-1.5 text-xs"
              onClick={() => reset()}
              disabled={isAiThinking || isAutoPlaying}
              title="重开对局"
            >
              <RefreshCw size={14} />
              <span className="hidden sm:inline">重开</span>
            </button>
            <Link to="/settings" className="btn-ink-ghost px-3 py-1.5 text-xs">
              <SettingsIcon size={14} />
              <span className="hidden sm:inline">设置</span>
            </Link>
          </div>
        )}

        {location.pathname !== '/' && (
          <Link to="/" className="btn-ink-ghost px-3 py-1.5 text-xs">
            返回对战
          </Link>
        )}
      </div>
    </header>
  );
}
