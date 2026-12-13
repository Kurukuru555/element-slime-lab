import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Timer, Play, Pause, RotateCcw, Flame, Lock, Unlock, Sparkles } from 'lucide-react';
import { ElementId, StudyMode, StudyTimerState } from '../types/game';
import { ELEMENTS } from '../data/elements';
import { RemoteRequestKind } from '../utils/remoteApproval';
import { sound } from '../utils/sound';

export interface RemoteAuthPayload {
  kind: RemoteRequestKind;
  title: string;
  detail: string;
  payload: Record<string, unknown>;
  onSent?: () => void;
}

interface StudyTimerCardProps {
  timer: StudyTimerState;
  timeMultiplier: number;
  isSleep: boolean;
  isParentUnlocked: boolean;
  onRequireParentAuth: (
    label: string,
    action: () => void,
    remote?: RemoteAuthPayload
  ) => void;
  onStart: (mode?: StudyMode) => void;
  onPause: () => void;
  onSwitchMode: (mode: StudyMode) => void;
  onReset: () => void;
  onFinish: (
    elapsedSec: number,
    timeMultiplier: number
  ) => {
    minutes: number;
    xpGained: number;
    gained: Partial<Record<ElementId, number>>;
    isBoost: boolean;
    cleanedDust: boolean;
  };
  onNotify: (msg: string) => void;
}

export const StudyTimerCard: React.FC<StudyTimerCardProps> = ({
  timer,
  timeMultiplier,
  isSleep,
  isParentUnlocked,
  onRequireParentAuth,
  onStart,
  onPause,
  onSwitchMode,
  onReset,
  onFinish,
  onNotify,
}) => {
  const [now, setNow] = useState(Date.now());
  const [confirmStartOpen, setConfirmStartOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    if (!timer.isRunning) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [timer.isRunning]);

  const runningDelta =
    timer.isRunning && timer.startedAt ? Math.max(0, Math.floor((now - timer.startedAt) / 1000)) : 0;
  const elapsedSec = timer.accumulatedSec + runningDelta;

  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const isBoost = timer.mode === 'extra';
  const boostMult = isBoost ? 1.5 : 1.0;
  const calcMinutes = elapsedSec > 0 ? Math.max(1, mins) : 0;
  const previewXp =
    calcMinutes > 0 ? Math.max(5, Math.ceil(calcMinutes * 5 * Math.max(1, timeMultiplier) * boostMult)) : 0;

  const handleFinishClick = () => {
    if (elapsedSec <= 0) return;
    if (isSleep) {
      sound.playError();
      onNotify('22:00〜5:59はおやすみタイム！朝6時以降に受け取ろう');
      return;
    }
    const modeLabel = isBoost ? '宿題以外の勉強（1.5倍ブースト）' : '学校の宿題';
    onRequireParentAuth(
      `${modeLabel} ${Math.max(1, mins)}分の完了確認`,
      () => {
        const res = onFinish(elapsedSec, timeMultiplier);
        const elSummary = (Object.entries(res.gained) as [ElementId, number][])
          .map(([id, c]) => `${ELEMENTS[id].symbol}×${c}`)
          .join(' ');
        if (res.isBoost) {
          confetti({
            particleCount: 95,
            spread: 85,
            origin: { y: 0.6 },
            colors: ['#f97316', '#facc15', '#22d3ee', '#f472b6'],
          });
        }
        onNotify(
          `${res.cleanedDust ? '🧹ホコリ掃除完了！ ' : ''}${
            res.isBoost ? '🚀自主勉強ブースト！' : '📝宿題完了！'
          } ${res.minutes}分がんばった！ +${res.xpGained}XP ＆ ${elSummary}`
        );
      },
      {
        kind: 'study',
        title: `${isBoost ? '🚀 宿題以外の勉強' : '📝 学校の宿題'}（${Math.max(1, mins)}分）`,
        detail: `${isBoost ? '1.5倍ブースト対象！ ' : ''}獲得予定 +${previewXp} XP`,
        payload: { elapsedSec, mode: timer.mode, timeMultiplier },
        onSent: () => onReset(),
      }
    );
  };

  return (
    <section
      className={`rounded-3xl p-4 border shadow-xl transition-all ${
        isBoost
          ? 'bg-gradient-to-b from-fuchsia-950/50 via-slate-900/95 to-orange-950/35 border-fuchsia-400/50 shadow-fuchsia-950/40'
          : 'bg-gradient-to-b from-cyan-950/45 via-slate-900/95 to-slate-950 border-cyan-400/40 shadow-cyan-950/40'
      }`}
    >
      <div className="flex items-center justify-between mb-2.5">
        <h2 className="text-sm font-black text-white flex items-center gap-1.5">
          <Timer className={`w-4 h-4 ${isBoost ? 'text-fuchsia-400' : 'text-cyan-400'}`} />
          宿題＆べんきょうタイマー
        </h2>
        {isBoost ? (
          <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-400 to-fuchsia-500 text-slate-950 text-[10px] font-black flex items-center gap-0.5 shadow">
            <Flame className="w-3 h-3" />
            XP 1.5倍ブースト！
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 text-[10px] font-bold">
            時間に応じてXPゲット
          </span>
        )}
      </div>

      {/* モード切替 */}
      <div className="grid grid-cols-2 gap-1.5 mb-3">
        <button
          onClick={() => {
            setConfirmStartOpen(false);
            onSwitchMode('homework');
          }}
          className={`py-2 px-2.5 rounded-2xl border text-xs font-black transition active:scale-95 ${
            !isBoost
              ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow'
              : 'bg-slate-950/70 text-slate-300 border-slate-700'
          }`}
        >
          📝 学校の宿題 (1.0x)
        </button>
        <button
          onClick={() => {
            setConfirmStartOpen(false);
            onSwitchMode('extra');
          }}
          className={`py-2 px-2.5 rounded-2xl border text-xs font-black transition active:scale-95 flex items-center justify-center gap-1 ${
            isBoost
              ? 'bg-gradient-to-r from-orange-400 to-fuchsia-400 text-slate-950 border-orange-300 shadow'
              : 'bg-slate-950/70 text-slate-300 border-slate-700'
          }`}
        >
          🚀 宿題以外 (1.5x🔥)
        </button>
      </div>

      {/* デジタルタイマー表示 */}
      <div
        className={`rounded-2xl p-3.5 bg-slate-950/85 border text-center transition ${
          timer.isRunning
            ? isBoost
              ? 'border-fuchsia-400/70 shadow-[0_0_20px_rgba(232,121,249,0.28)]'
              : 'border-cyan-400/70 shadow-[0_0_20px_rgba(34,211,238,0.25)]'
            : 'border-slate-800'
        }`}
      >
        <div className="text-4xl font-black font-mono tracking-wider text-white tabular-nums">
          {formattedTime}
        </div>
        <div className="mt-1.5 flex items-center justify-center gap-2 text-xs">
          <span className="font-black text-emerald-300 tabular-nums">
            獲得予定：+{previewXp} XP
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-cyan-200 font-bold text-[11px]">
            5分ごとに元素UP！
          </span>
        </div>
        {isBoost && (
          <p className="mt-1 text-[10px] font-bold text-amber-300 flex items-center justify-center gap-1">
            <Sparkles className="w-3 h-3" />
            自主勉強ブースト中！10分以上で中級元素ボーナス確定！
          </p>
        )}
      </div>

      {/* スタート前のモード確認パネル（選択ミス防止） */}
      {confirmStartOpen && !timer.isRunning && (
        <div
          className={`mt-3 p-3 rounded-2xl border-2 text-center space-y-2.5 ${
            isBoost
              ? 'bg-fuchsia-950/70 border-orange-400/80'
              : 'bg-cyan-950/70 border-cyan-400/80'
          }`}
        >
          <div className="text-xs font-black text-white">
            {isBoost
              ? '🚀 「宿題以外」をスタートします。よろしいですか？'
              : '📝 「学校の宿題」をスタートします。よろしいですか？'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmStartOpen(false);
                setNow(Date.now());
                onStart();
              }}
              className={`py-2 rounded-xl font-black text-xs text-slate-950 active:scale-95 transition ${
                isBoost
                  ? 'bg-gradient-to-r from-orange-400 to-fuchsia-400'
                  : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
              }`}
            >
              はい（スタート！）
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setConfirmStartOpen(false);
              }}
              className="py-2 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 font-black text-xs active:scale-95 transition"
            >
              いいえ
            </button>
          </div>
        </div>
      )}

      {/* 操作ボタン */}
      <div className="mt-3 flex items-center gap-2">
        {!timer.isRunning ? (
          <button
            onClick={() => {
              if (isSleep) {
                sound.playError();
                onNotify('おやすみタイム中だよ！明日の朝からタイマーを使おう');
                return;
              }
              if (elapsedSec === 0) {
                sound.playTap();
                setConfirmStartOpen(true);
                return;
              }
              setNow(Date.now());
              onStart();
            }}
            disabled={isSleep}
            className={`flex-1 py-2.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 ${
              isSleep
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : isBoost
                ? 'bg-gradient-to-r from-orange-400 to-fuchsia-400 text-slate-950 shadow'
                : 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            {elapsedSec > 0 ? '再開する' : 'タイマースタート'}
          </button>
        ) : (
          <button
            onClick={onPause}
            className="flex-1 py-2.5 rounded-2xl bg-slate-800 border border-slate-600 text-white font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Pause className="w-4 h-4" />
            一時停止
          </button>
        )}

        {elapsedSec > 0 && (
          <>
            <button
              onClick={handleFinishClick}
              disabled={isSleep}
              className={`flex-1 py-2.5 px-2 rounded-2xl font-black text-xs flex items-center justify-center gap-1 transition active:scale-95 ${
                isSleep
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow shadow-amber-500/25'
              }`}
            >
              {isParentUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              おや確認でGET
            </button>
            <button
              onClick={() => {
                sound.playTap();
                setConfirmResetOpen(true);
              }}
              aria-label="タイマーをリセット"
              className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white active:scale-95 transition shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* アプリ内リセット確認ポップアップ */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-3xl p-5 bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-cyan-400/70 shadow-2xl shadow-cyan-500/20 text-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-3xl">🔄</div>
            <h3 className="text-sm font-black text-white">
              タイマーを 00:00 にリセットしますか？
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              いま測っている時間は消えて最初に戻ります。
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onReset();
                }}
                className="py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 text-white font-black text-xs active:scale-95 transition shadow"
              >
                はい（リセット）
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setConfirmResetOpen(false);
                }}
                className="py-2.5 rounded-2xl bg-slate-800 border border-slate-600 text-slate-200 font-black text-xs active:scale-95 transition"
              >
                いいえ
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
