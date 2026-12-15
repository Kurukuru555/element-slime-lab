import React from 'react';
import { AlertTriangle, Coins, EyeOff } from 'lucide-react';

export interface ScarySlimeAlert {
  isWarning: boolean;
  penaltyGold: number;
  penaltyPercent?: number;
  minutesOpen: number;
  message: string;
}

interface ScarySlimeModalProps {
  alert: ScarySlimeAlert | null;
  onClose: () => void;
}

export const ScarySlimeModal: React.FC<ScarySlimeModalProps> = ({ alert, onClose }) => {
  if (!alert) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl p-4 bg-gradient-to-b from-[#1a0514] via-[#12071b] to-slate-950 border-2 border-rose-500/85 shadow-[0_0_40px_rgba(244,63,94,0.45)] space-y-3 text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/25 border border-rose-400/60 text-[11px] font-black text-rose-200 animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-300" />
          {alert.isWarning
            ? `⚠️ 連続 ${alert.minutesOpen}分！監視スライム出現！`
            : `💀 連続 ${alert.minutesOpen}分 突破！ゴールド徴収！`}
        </div>

        {/* 怖いスライム画像 */}
        <div className="relative mx-auto w-48 h-48 rounded-2xl overflow-hidden border-2 border-fuchsia-500/70 shadow-[0_0_25px_rgba(192,38,211,0.45)] bg-slate-950">
          <img
            src="./scary-slime.jpg"
            alt="スマホ見すぎ監視スライム"
            className="w-full h-full object-cover"
          />
        </div>

        {/* ゴールド減少バッジ */}
        {!alert.isWarning && (
          <div className="inline-flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-2xl bg-rose-600/35 border border-rose-400 text-rose-100 font-black tabular-nums shadow">
            <div className="flex items-center gap-1.5 text-lg">
              <Coins className="w-5 h-5 text-amber-300" />
              <span>
                {alert.penaltyGold > 0
                  ? `-${alert.penaltyGold.toLocaleString()} G 奪われた！！`
                  : '0 G（もうスッカラカンだ…！）'}
              </span>
            </div>
            {alert.penaltyGold > 0 && alert.penaltyPercent !== undefined && (
              <span className="text-[11px] font-bold text-amber-200">
                （所持金の {alert.penaltyPercent}% 没収！）
              </span>
            )}
          </div>
        )}

        {/* セリフ吹き出し */}
        <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-rose-500/50 text-sm font-black text-rose-100 leading-relaxed">
          「{alert.message}」
        </div>

        <p className="text-[11px] text-slate-300 flex items-center justify-center gap-1">
          <EyeOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>1分以上アプリを閉じて目を休めると消えるぞ！（一瞬閉じてもリセットされないぞ）</span>
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-black text-sm shadow-lg active:scale-95 transition"
        >
          {alert.isWarning ? '😱 わかった…そろそろ閉じる！' : '😭 ぐぬぬ…目を休める！'}
        </button>
      </div>
    </div>
  );
};
