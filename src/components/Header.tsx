import React from 'react';
import { Volume2, VolumeX, Sparkles, Clock, AlertTriangle, Lock, Unlock, Bell, HelpCircle } from 'lucide-react';
import { TimeMultiplierInfo, getCurrentSeasonBonus, getLabRank } from '../utils/gameLogic';
import { GameState } from '../types/game';
import { APP_VERSION } from '../version';

interface HeaderProps {
  state: GameState;
  timeInfo: TimeMultiplierInfo;
  isParentUnlocked: boolean;
  childPushEnabled: boolean;
  onEnableChildPush: () => void;
  onOpenHelp: () => void;
  onLockParent: () => void;
  onOpenPinSettings: () => void;
  onToggleMute: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  state,
  timeInfo,
  isParentUnlocked,
  childPushEnabled,
  onEnableChildPush,
  onOpenHelp,
  onLockParent,
  onOpenPinSettings,
  onToggleMute,
}) => {
  const rank = getLabRank(state.xp);
  const season = getCurrentSeasonBonus();
  const multiplierPercent = Math.round((timeInfo.multiplier / 2) * 100);

  return (
    <header className="sticky top-0 z-30 border-b border-cyan-500/25 bg-[#070d1f]/95 backdrop-blur-md px-3.5 pt-2.5 pb-2">
      {/* 1段目：アプリ名＋バージョン ／ 所持G */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-500 flex items-center justify-center text-base shadow-md shadow-cyan-500/25 shrink-0">
            🧪
          </div>
          <div className="flex items-baseline gap-1.5 min-w-0">
            <h1 className="text-base font-black tracking-tight text-white leading-tight truncate">
              元素スライム研究所
            </h1>
            <span className="text-[10px] font-mono text-slate-400 shrink-0">{APP_VERSION}</span>
          </div>
        </div>

        <div className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center gap-1 shadow-inner shrink-0">
          <span className="text-sm">🪙</span>
          <span className="font-black text-amber-300 text-sm tabular-nums">
            {state.gold.toLocaleString()}
          </span>
          <span className="text-[10px] font-bold text-amber-200/80">G</span>
        </div>
      </div>

      {/* 2段目：研究所レベル＆称号 ／ 操作アイコン群 */}
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full bg-cyan-500/25 text-cyan-200 border border-cyan-400/40">
            Lv.{rank.current.level}
          </span>
          <span className="text-[11px] font-bold text-cyan-100/90 truncate">
            {rank.current.badge} {rank.current.title}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onOpenHelp}
            aria-label="あそびかたガイドをひらく"
            title="博士のひみつガイド（あそびかた）"
            className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-400/60 flex items-center justify-center text-cyan-200 hover:brightness-110 active:scale-95 transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onEnableChildPush}
            aria-label="承認プッシュ通知をオンにする"
            title={childPushEnabled ? '承認通知ON（タップで再登録）' : '承認通知をONにする'}
            className={`w-7 h-7 rounded-lg border flex items-center justify-center active:scale-95 transition ${
              childPushEnabled
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-cyan-400/50'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={isParentUnlocked ? onLockParent : onOpenPinSettings}
            aria-label={isParentUnlocked ? 'おやロックをかける' : 'おや暗証番号を変更'}
            title={isParentUnlocked ? 'タップでおやロックをかける' : 'おや暗証番号の設定'}
            className={`h-7 px-2 rounded-lg border flex items-center justify-center gap-1 text-[10px] font-black active:scale-95 transition ${
              isParentUnlocked
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                : 'bg-slate-800/80 border-slate-700 text-amber-300 hover:border-amber-400/50'
            }`}
          >
            {isParentUnlocked ? (
              <>
                <Unlock className="w-3 h-3" />
                <span>ロック</span>
              </>
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            onClick={onToggleMute}
            aria-label={state.soundMuted ? '効果音をオンにする' : '効果音をミュートする'}
            className="w-7 h-7 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-200 hover:border-cyan-400/50 active:scale-95 transition"
          >
            {state.soundMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-300" />}
          </button>
        </div>
      </div>

      {/* 時間帯倍率バー & シーズンバッジ */}
      <div className="mt-2 flex items-center gap-2">
        <div className="flex-1 bg-slate-900/90 border border-slate-700/80 rounded-xl px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 font-bold text-slate-200">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              {timeInfo.timeText}
              <span className={`ml-1 ${timeInfo.colorClass}`}>{timeInfo.label}</span>
            </span>
            <span className={`font-black tabular-nums ${timeInfo.colorClass}`}>
              ×{timeInfo.multiplier.toFixed(2)}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                timeInfo.isSleepTime
                  ? 'bg-indigo-500'
                  : timeInfo.multiplier >= 1.8
                  ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                  : timeInfo.multiplier >= 1.0
                  ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${Math.max(timeInfo.isSleepTime ? 100 : 4, multiplierPercent)}%` }}
            />
          </div>
        </div>

        <div
          className="shrink-0 px-2 py-1.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-center"
          title={season.description}
        >
          <div className="text-[10px] font-bold text-fuchsia-200 flex items-center gap-0.5 justify-center">
            <Sparkles className="w-3 h-3" />
            {season.month}月
          </div>
          <div className="text-[11px] font-black text-white leading-tight">
            {season.emoji}1.2倍
          </div>
        </div>
      </div>

      {/* ホコリ警告バナー */}
      {state.isDusty && (
        <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-amber-950/80 border border-amber-500/60 flex items-center gap-2 text-xs text-amber-200 animate-pulse">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="leading-snug">
            <strong>研究所がホコリだらけ！</strong> 48時間以上あいたため売値20%ダウン中。ミッションを1回クリアしてそうじしよう！
          </span>
        </div>
      )}
    </header>
  );
};
