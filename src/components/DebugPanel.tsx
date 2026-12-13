import React, { useEffect, useState } from 'react';
import { Wrench, ChevronDown, ChevronUp, RotateCcw, PlusCircle, Sparkles, Clock, Lock } from 'lucide-react';

interface DebugPanelProps {
  overrideHour: number | null;
  onChangeOverrideHour: (hour: number | null) => void;
  onRefillAllElements: () => void;
  onAddGold: (amount: number) => void;
  onToggleDusty: () => void;
  isDusty: boolean;
  isParentUnlocked: boolean;
  onRequireParentAuth: (label: string, action: () => void) => void;
  onResetGame: () => void;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({
  overrideHour,
  onChangeOverrideHour,
  onRefillAllElements,
  onAddGold,
  onToggleDusty,
  isDusty,
  isParentUnlocked,
  onRequireParentAuth,
  onResetGame,
}) => {
  const [open, setOpen] = useState(false);

  // Auto-close debug panel when parent re-locks
  useEffect(() => {
    if (!isParentUnlocked && open) {
      setOpen(false);
    }
  }, [isParentUnlocked, open]);

  const handleToggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    onRequireParentAuth('デバッグ・管理パネルを開く', () => {
      setOpen(true);
    });
  };

  const sliderVal = overrideHour ?? 12;
  const hh = Math.floor(sliderVal);
  const mm = Math.round((sliderVal - hh) * 60);

  return (
    <div className="mx-3 mb-24 mt-4 rounded-2xl border border-slate-700/80 bg-slate-900/80 overflow-hidden">
      <button
        onClick={handleToggle}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-400 hover:text-slate-200 transition"
      >
        <span className="flex items-center gap-1.5">
          <Wrench className="w-3.5 h-3.5 text-cyan-400" />
          おや専用・デバッグパネル
          {!isParentUnlocked && <Lock className="w-3 h-3 text-amber-400" />}
          {overrideHour !== null && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
              時刻テスト中
            </span>
          )}
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-800 space-y-3 text-xs">
          {/* 時刻スライダー */}
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-slate-200 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                時刻シミュレーター（6:00〜23:00）
              </span>
              <span className="font-mono font-bold text-cyan-300">
                {overrideHour === null
                  ? '現在時刻（自動）'
                  : `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`}
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={23}
              step={0.25}
              value={sliderVal}
              onChange={(e) => onChangeOverrideHour(parseFloat(e.target.value))}
              className="w-full accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
              <span>6:00 (2.0x)</span>
              <span>15:00</span>
              <span>20:00 (1.0x)</span>
              <span>21:00 (おやすみ)</span>
              <span>23:00</span>
            </div>
            {overrideHour !== null && (
              <button
                onClick={() => onChangeOverrideHour(null)}
                className="mt-2 w-full py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 font-bold"
              >
                実際の時刻に戻す
              </button>
            )}
          </div>

          {/* テスト補充・ホコリ切替 */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onRefillAllElements}
              className="py-2 px-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              全118元素 +5 補充
            </button>
            <button
              onClick={() => onAddGold(5000)}
              className="py-2 px-2.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              +5,000 G 追加
            </button>
            <button
              onClick={onToggleDusty}
              className="py-2 px-2.5 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 font-bold active:scale-95 transition"
            >
              ホコリ状態: {isDusty ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => {
                if (window.confirm('研究データをすべて初期化しますか？')) {
                  onResetGame();
                }
              }}
              className="py-2 px-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              データ初期化
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
