import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Gamepad2, Play, Pause, RotateCcw, Settings2, Lock, Unlock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ElementId, ScreenTimerState } from '../types/game';
import { ELEMENTS } from '../data/elements';
import { RemoteAuthPayload } from './StudyTimerCard';
import { sound } from '../utils/sound';

interface ScreenTimerCardProps {
  timer: ScreenTimerState;
  timeMultiplier: number;
  isSleep: boolean;
  isParentUnlocked: boolean;
  onRequireParentAuth: (
    label: string,
    action: () => void,
    remote?: RemoteAuthPayload
  ) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: (resetDetail?: string) => void;
  onExtend: (minutes: number) => void;
  onSetMinutes: (minutes: number) => void;
  onFinish: (
    inTime: boolean,
    timeMultiplier: number,
    extraUsed?: number
  ) => {
    success: boolean;
    isPerfect: boolean;
    xpGained: number;
    gained: Partial<Record<ElementId, number>>;
    cleanedDust: boolean;
  };
  onNotify: (msg: string) => void;
}

export const ScreenTimerCard: React.FC<ScreenTimerCardProps> = ({
  timer,
  timeMultiplier,
  isSleep,
  isParentUnlocked,
  onRequireParentAuth,
  onStart,
  onPause,
  onReset,
  onExtend,
  onSetMinutes,
  onFinish,
  onNotify,
}) => {
  const [now, setNow] = useState(Date.now());
  const [showTimeEditor, setShowTimeEditor] = useState(false);
  const [customMin, setCustomMin] = useState(String(timer.limitMinutes));
  const [showExtendPanel, setShowExtendPanel] = useState(false);
  const [extendMinutes, setExtendMinutes] = useState(5);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const lastAlarmStepRef = useRef(-1);

  useEffect(() => {
    setCustomMin(String(timer.limitMinutes));
  }, [timer.limitMinutes]);

  useEffect(() => {
    if (!timer.isRunning) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [timer.isRunning]);

  const elapsedRun =
    timer.isRunning && timer.startedAt ? Math.floor((now - timer.startedAt) / 1000) : 0;
  const currentRemainingSec = timer.remainingSec - elapsedRun;
  const isOvertime = currentRemainingSec < 0;
  const isLowTime = !isOvertime && currentRemainingSec <= 5 * 60 && currentRemainingSec < timer.limitMinutes * 60;
  const hasStarted = timer.isRunning || currentRemainingSec < timer.limitMinutes * 60;

  // Play alarm at 00:00 and then every 5 minutes until stopped/paused/finished
  useEffect(() => {
    if (!isOvertime) {
      lastAlarmStepRef.current = -1;
      return;
    }
    if (!timer.isRunning) return;
    const overtimeSec = Math.abs(currentRemainingSec);
    const alarmStep = Math.floor(overtimeSec / (5 * 60)); // 0 at 00:00, 1 at +05:00, 2 at +10:00...
    if (alarmStep > lastAlarmStepRef.current) {
      lastAlarmStepRef.current = alarmStep;
      sound.playTimerAlarm();
    }
  }, [isOvertime, timer.isRunning, currentRemainingSec]);

  const absSec = Math.abs(currentRemainingSec);
  const mm = Math.floor(absSec / 60);
  const ss = absSec % 60;
  const timeDisplay = `${isOvertime ? '+' : ''}${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

  const hasUsedExtension = (timer.extraMinutesUsed ?? 0) > 0;
  const totalSec = Math.max(1, (timer.limitMinutes + (timer.extraMinutesUsed ?? 0)) * 60);
  const progressPct = isOvertime ? 0 : Math.min(100, Math.max(0, (currentRemainingSec / totalSec) * 100));

  const handleOpenEditor = () => {
    if (showTimeEditor) {
      setShowTimeEditor(false);
      return;
    }
    onRequireParentAuth('ゲーム・テレビ制限時間の変更', () => {
      setCustomMin(String(timer.limitMinutes));
      setShowTimeEditor(true);
    });
  };

  const handleApplyMinutes = (mins: number) => {
    if (Number.isNaN(mins) || mins < 5 || mins > 180) {
      sound.playError();
      onNotify('5〜180分のあいだで設定してね！');
      return;
    }
    onSetMinutes(mins);
    setShowTimeEditor(false);
    onNotify(`🎮 ゲーム・テレビの制限時間を ${mins}分 に設定したよ！`);
  };

  const handleFinishClick = () => {
    if (isSleep) {
      sound.playError();
      onNotify('22:00〜5:59はおやすみタイム！朝6時以降に確認しよう');
      return;
    }
    const inTime = !isOvertime;
    const extraUsed = timer.extraMinutesUsed ?? 0;
    const extraNote = extraUsed > 0 ? `（キリのいいとこ＋${extraUsed}分宣言）` : '';
    const label = inTime
      ? `ゲーム・テレビを時間内に終了（残り${mm}分${ss}秒）${extraNote}`
      : `ゲーム・テレビ終了（${mm}分${ss}秒オーバー）${extraNote}`;

    onRequireParentAuth(
      label,
      () => {
        const res = onFinish(inTime, timeMultiplier, extraUsed);
        if (res.success) {
          const elSummary = (Object.entries(res.gained) as [ElementId, number][])
            .map(([id, c]) => `${ELEMENTS[id].symbol}×${c}`)
            .join(' ');
          confetti({
            particleCount: res.isPerfect ? 120 : 75,
            spread: res.isPerfect ? 95 : 70,
            origin: { y: 0.6 },
          });
          onNotify(
            `${res.cleanedDust ? '🧹ホコリ掃除完了！ ' : ''}${
              res.isPerfect
                ? '🌟 パーフェクト！制限時間内ボーナス！'
                : '👍 自分で決めた時間で終われたね！'
            } +${res.xpGained}XP ＆ ${elSummary}`
          );
        } else {
          onNotify('⏰ 時間オーバーでアイテムなし！次は自分で決めた時間内に終わろう！');
        }
      },
      {
        kind: 'screen',
        title: !inTime
          ? '🎮 ゲーム・テレビ終了（時間オーバー）'
          : extraUsed === 0
          ? '🌟 ゲーム・テレビを時間内パーフェクト終了！'
          : '🎮 自分で決めた延長時間内で終了！',
        detail: inTime
          ? `制限${timer.limitMinutes}分のうち 残り${mm}分${ss}秒で終了${extraNote}`
          : `制限${timer.limitMinutes}分から ${mm}分${ss}秒オーバー${extraNote}`,
        payload: { inTime, timeMultiplier, extraUsed },
        onSent: () => onReset(),
      }
    );
  };

  return (
    <section
      className={`rounded-3xl p-4 border shadow-xl transition-all ${
        isOvertime
          ? 'bg-gradient-to-b from-rose-950/60 via-slate-900/95 to-slate-950 border-rose-500/70'
          : 'bg-gradient-to-b from-indigo-950/50 via-slate-900/95 to-slate-950 border-indigo-400/40'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <h2 className="text-sm font-black text-white flex items-center gap-1.5">
          <Gamepad2 className={`w-4 h-4 ${isOvertime ? 'text-rose-400' : 'text-indigo-400'}`} />
          ゲーム・テレビタイマー
        </h2>

        <button
          onClick={handleOpenEditor}
          className="px-2.5 py-1 rounded-xl bg-slate-800/90 border border-slate-700 hover:border-amber-400/60 text-[10px] font-black text-amber-300 flex items-center gap-1 active:scale-95 transition"
        >
          {isParentUnlocked ? <Settings2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
          設定 {timer.limitMinutes}分
        </button>
      </div>

      {/* 親専用：時間変更パネル */}
      {showTimeEditor && (
        <div className="mb-3 p-3 rounded-2xl bg-slate-950/90 border border-amber-400/45 space-y-2">
          <div className="text-[11px] font-black text-amber-300">
            ⚙️ おや設定：今日の制限時間をえらぶ
          </div>
          <div className="grid grid-cols-5 gap-1">
            {[15, 20, 30, 45, 60].map((m) => (
              <button
                key={m}
                onClick={() => handleApplyMinutes(m)}
                className={`py-1.5 rounded-xl text-xs font-black border transition active:scale-95 ${
                  timer.limitMinutes === m
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700'
                }`}
              >
                {m}分
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={5}
              max={180}
              value={customMin}
              onChange={(e) => setCustomMin(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-black text-white outline-none"
              placeholder="5〜180"
            />
            <span className="text-xs text-slate-400 font-bold">分</span>
            <button
              onClick={() => handleApplyMinutes(Number(customMin))}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black active:scale-95 transition"
            >
              変更する
            </button>
          </div>
        </div>
      )}

      {/* 残り時間デジタル表示 */}
      <div
        className={`rounded-2xl p-3.5 bg-slate-950/85 border text-center transition ${
          isOvertime
            ? 'border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
            : timer.isRunning
            ? isLowTime
              ? 'border-amber-400/80 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
              : 'border-indigo-400/70 shadow-[0_0_18px_rgba(129,140,248,0.25)]'
            : 'border-slate-800'
        }`}
      >
        <div
          className={`text-4xl font-black font-mono tracking-wider tabular-nums ${
            isOvertime ? 'text-rose-400 animate-pulse' : isLowTime ? 'text-amber-300' : 'text-white'
          }`}
        >
          {timeDisplay}
        </div>

        {/* プログレスバー */}
        <div className="mt-2 h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isOvertime
                ? 'bg-rose-500'
                : isLowTime
                ? 'bg-amber-400'
                : 'bg-gradient-to-r from-indigo-400 to-cyan-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <p className="mt-1.5 text-[11px] font-bold flex items-center justify-center gap-1">
          {isOvertime ? (
            <span className="text-rose-300 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              時間オーバー！止めるまで5分ごとに鳴るよ
            </span>
          ) : isLowTime ? (
            <span className="text-amber-300">もうすぐ時間だよ！キリのいいところで終わろう！</span>
          ) : (
            <span className="text-indigo-200/80">
              {!hasUsedExtension
                ? `${timer.limitMinutes}分以内なら大ボーナス！1回だけ延長宣言でも特典あり！`
                : `自分で決めた延長（+${timer.extraMinutesUsed}分）以内に「おわった！」で特典GET！`}
            </span>
          )}
        </p>
      </div>

      {/* 操作ボタン */}
      <div className="mt-3 flex items-center gap-2">
        {!timer.isRunning ? (
          <button
            onClick={() => {
              if (isSleep) {
                sound.playError();
                onNotify('おやすみタイム中だよ！明日にしよう');
                return;
              }
              setNow(Date.now());
              onStart();
            }}
            disabled={isSleep}
            className={`flex-1 py-2.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 ${
              isSleep
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-400 to-cyan-400 text-slate-950 shadow'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            {hasStarted ? '再開' : 'スタート'}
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

        <button
          onClick={handleFinishClick}
          disabled={isSleep || !hasStarted}
          className={`flex-1 py-2.5 px-2 rounded-2xl font-black text-xs flex items-center justify-center gap-1 transition active:scale-95 ${
            isSleep || !hasStarted
              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              : isOvertime
              ? 'bg-rose-500 text-white shadow'
              : 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow shadow-emerald-500/25'
          }`}
        >
          {isParentUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          おわった！
        </button>

        {hasStarted && (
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
        )}
      </div>

      {/* アプリ内リセット確認ポップアップ */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-3xl p-5 bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-rose-400/70 shadow-2xl shadow-rose-500/20 text-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-3xl">🔄</div>
            <h3 className="text-sm font-black text-white">
              ゲーム・テレビタイマーをリセットしますか？
            </h3>
            <p className="text-[11px] text-amber-200/90 leading-relaxed">
              リセットすると、おうちの人のスマホに通知が送られます。
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  const stateText = isOvertime
                    ? `${mm}分${ss}秒オーバーの時点でリセット`
                    : `残り${mm}分${ss}秒の時点でリセット`;
                  onReset(stateText);
                  onNotify('🔄 タイマーをリセットしたよ（おうちの人に通知しました）');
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

      {/* キリのいいところで終わりにする（1回きり・最大30分スライダー） */}
      {hasStarted && !isSleep && (
        <div className="mt-2">
          {hasUsedExtension ? (
            <div className="w-full py-2 px-3 rounded-2xl bg-slate-900/80 border border-slate-700/80 text-slate-400 font-black text-[11px] flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
              <span>
                延長チケット使用済み（＋{timer.extraMinutesUsed}分宣言・これ以上は延長不可）
              </span>
            </div>
          ) : !showExtendPanel ? (
            <button
              onClick={() => {
                sound.playTap();
                setExtendMinutes(5);
                setShowExtendPanel(true);
              }}
              className="w-full py-2 px-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 font-black text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
            >
              <span>⏳ キリのいいところで終わりにする！（1回だけ延長OK）</span>
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-950/90 border border-amber-400/60 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-300">
                  ⏳ キリのいいとこ宣言（1回きり・最大30分）
                </span>
                <span className="text-base font-black font-mono text-amber-200">
                  ＋{extendMinutes}分
                </span>
              </div>

              <div>
                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={extendMinutes}
                  onChange={(e) => setExtendMinutes(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-0.5">
                  <span>1分</span>
                  <span>10分</span>
                  <span>20分</span>
                  <span>30分</span>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {[3, 5, 10, 15, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setExtendMinutes(m);
                    }}
                    className={`py-1 rounded-xl text-[10px] font-black border transition active:scale-95 ${
                      extendMinutes === m
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    +{m}分
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onExtend(extendMinutes);
                    setShowExtendPanel(false);
                    onNotify(
                      `⏳ ＋${extendMinutes}分 延長宣言したよ！（1回きり）この時間内に終わろう！`
                    );
                  }}
                  className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black text-xs active:scale-95 transition"
                >
                  ✋ あと{extendMinutes}分で終わる！（決定）
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    setShowExtendPanel(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs active:scale-95 transition"
                >
                  やめる
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
