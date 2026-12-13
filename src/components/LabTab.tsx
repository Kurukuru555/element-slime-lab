import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { FlaskConical, Sparkles, GraduationCap, CheckCircle2, Moon, Zap, Search, Lock, Unlock } from 'lucide-react';
import { ElementId, GameState, StudyMode, TestSubject } from '../types/game';
import { ELEMENT_LIST, ELEMENTS } from '../data/elements';
import { DAILY_MISSIONS, TEST_SUBJECTS } from '../data/labData';
import { TimeMultiplierInfo, TestRewardResult } from '../utils/gameLogic';
import { SynthesisOutcome } from '../hooks/useGameState';
import { StudyTimerCard, RemoteAuthPayload } from './StudyTimerCard';
import { ScreenTimerCard } from './ScreenTimerCard';
import { sound } from '../utils/sound';

interface LabTabProps {
  state: GameState;
  timeInfo: TimeMultiplierInfo;
  isParentUnlocked: boolean;
  onRequireParentAuth: (
    label: string,
    action: () => void,
    remote?: RemoteAuthPayload
  ) => void;
  onStartStudy: (mode?: StudyMode) => void;
  onPauseStudy: () => void;
  onSwitchStudyMode: (mode: StudyMode) => void;
  onResetStudy: () => void;
  onFinishStudy: (
    elapsedSec: number,
    timeMultiplier: number
  ) => {
    minutes: number;
    xpGained: number;
    gained: Partial<Record<ElementId, number>>;
    isBoost: boolean;
    cleanedDust: boolean;
  };
  onStartScreen: () => void;
  onPauseScreen: () => void;
  onResetScreen: () => void;
  onExtendScreenOneMin: () => void;
  onSetScreenMinutes: (minutes: number) => void;
  onFinishScreen: (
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
  onCompleteMission: (
    missionId: string,
    baseCount: number,
    xpReward: number,
    timeMultiplier: number
  ) => { gained: Partial<Record<ElementId, number>>; xpGained: number; cleanedDust: boolean };
  onSubmitTest: (subject: TestSubject, score: number, timeMultiplier: number) => TestRewardResult;
  onSynthesize: (elA: ElementId, elB: ElementId, timeMultiplier: number) => SynthesisOutcome | null;
  onSynthesisDone: (outcome: SynthesisOutcome) => void;
  onNotify: (msg: string) => void;
}

export const LabTab: React.FC<LabTabProps> = ({
  state,
  timeInfo,
  isParentUnlocked,
  onRequireParentAuth,
  onStartStudy,
  onPauseStudy,
  onSwitchStudyMode,
  onResetStudy,
  onFinishStudy,
  onStartScreen,
  onPauseScreen,
  onResetScreen,
  onExtendScreenOneMin,
  onSetScreenMinutes,
  onFinishScreen,
  onCompleteMission,
  onSubmitTest,
  onSynthesize,
  onSynthesisDone,
  onNotify,
}) => {
  const [slotA, setSlotA] = useState<ElementId | null>(null);
  const [slotB, setSlotB] = useState<ElementId | null>(null);
  const [isMixing, setIsMixing] = useState(false);
  const [paletteFilter, setPaletteFilter] = useState<'owned' | 'basic' | 'intermediate' | 'rare' | 'all'>('owned');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredElements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ELEMENT_LIST.filter((el) => {
      if (q) {
        const hit =
          el.symbol.toLowerCase().includes(q) ||
          el.name.toLowerCase().includes(q) ||
          el.reading.includes(q) ||
          String(el.atomicNumber) === q;
        if (!hit) return false;
      }
      if (paletteFilter === 'owned') return (state.elements[el.id] ?? 0) > 0;
      if (paletteFilter === 'all') return true;
      return el.tier === paletteFilter;
    });
  }, [paletteFilter, searchQuery, state.elements]);

  // Test score input
  const [subject, setSubject] = useState<TestSubject>('算数');
  const [scoreInput, setScoreInput] = useState<string>('90');
  const [testFeedback, setTestFeedback] = useState<TestRewardResult | null>(null);

  const isSleep = timeInfo.isSleepTime;

  const getAvailableCount = (id: ElementId) => {
    const owned = state.elements[id] ?? 0;
    const used = (slotA === id ? 1 : 0) + (slotB === id ? 1 : 0);
    return Math.max(0, owned - used);
  };

  const handleSelectElement = (id: ElementId) => {
    if (isMixing) return;
    if (isSleep) {
      sound.playError();
      onNotify('22:00〜5:59はおやすみタイム！あした朝6時から実験しよう！');
      return;
    }
    if (getAvailableCount(id) <= 0) {
      sound.playError();
      onNotify(`${ELEMENTS[id].name}(${ELEMENTS[id].symbol})がたりないよ！ミッションやショップで集めよう`);
      return;
    }
    sound.playSelectElement();
    if (!slotA) {
      setSlotA(id);
    } else if (!slotB) {
      setSlotB(id);
    } else {
      setSlotA(slotB);
      setSlotB(id);
    }
  };

  const handleStartSynthesis = () => {
    if (isMixing || !slotA || !slotB) return;
    if (isSleep) {
      sound.playError();
      onNotify('おやすみタイム中は実験できないよ！ゆっくり寝て明日にそなえよう');
      return;
    }

    setIsMixing(true);
    sound.playBubbleMix();

    const elA = slotA;
    const elB = slotB;

    window.setTimeout(() => {
      const outcome = onSynthesize(elA, elB, timeInfo.multiplier);
      setIsMixing(false);
      setSlotA(null);
      setSlotB(null);
      if (outcome) {
        onSynthesisDone(outcome);
      }
    }, 850);
  };

  const handleMissionClick = (missionId: string, missionTitle: string, baseCount: number, xpReward: number) => {
    if (isSleep) {
      sound.playError();
      onNotify('22:00〜5:59はおやすみタイム！ミッションは朝6時から受付だよ');
      return;
    }
    onRequireParentAuth(
      `ミッション「${missionTitle}」`,
      () => {
        const res = onCompleteMission(missionId, baseCount, xpReward, timeInfo.multiplier);
        const summary = (Object.entries(res.gained) as [ElementId, number][])
          .map(([id, c]) => `${ELEMENTS[id].symbol}×${c}`)
          .join(' ');
        onNotify(
          `${res.cleanedDust ? '🧹ホコリ掃除完了！ ' : ''}ミッション達成！ ${summary} (+${res.xpGained}XP)`
        );
      },
      {
        kind: 'mission',
        title: `📖 ミッション「${missionTitle}」`,
        detail: `基本報酬 ×${baseCount}（現在 ×${timeInfo.multiplier.toFixed(2)}倍）`,
        payload: { missionId, baseCount, xpReward, timeMultiplier: timeInfo.multiplier },
      }
    );
  };

  const handleTestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSleep) {
      sound.playError();
      onNotify('おやすみタイム中は登録できないよ！明日の朝に登録しよう');
      return;
    }
    const parsed = Number(scoreInput);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
      sound.playError();
      onNotify('0〜100の点数を入力してね！');
      return;
    }
    const score = Math.round(parsed);
    onRequireParentAuth(
      `テスト「${subject} ${score}点」の登録`,
      () => {
        const result = onSubmitTest(subject, score, timeInfo.multiplier);
        setTestFeedback(result);

        if (result.tier === 'perfect') {
          confetti({
            particleCount: 140,
            spread: 110,
            origin: { y: 0.6 },
            colors: ['#facc15', '#f472b6', '#22d3ee', '#4ade80', '#ffffff'],
          });
        }
      },
      {
        kind: 'test',
        title: `🎓 テスト結果：${subject} ${score}点`,
        detail:
          score === 100
            ? '100点満点！超レア元素ごほうび対象'
            : score >= 90
            ? '90点以上！中級レア元素対象'
            : score >= 80
            ? '80点以上！基本元素セット対象'
            : '80点未満（記録のみ）',
        payload: { subject, score, timeMultiplier: timeInfo.multiplier },
      }
    );
  };

  const elAObj = slotA ? ELEMENTS[slotA] : null;
  const elBObj = slotB ? ELEMENTS[slotB] : null;

  return (
    <div className="px-3 pt-3 space-y-4">
      {/* おやすみタイム案内 */}
      {isSleep && (
        <div className="p-4 rounded-2xl bg-indigo-950/80 border border-indigo-400/50 flex items-center gap-3 shadow-lg">
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 flex items-center justify-center shrink-0">
            <Moon className="w-6 h-6 text-indigo-300" />
          </div>
          <div>
            <h2 className="text-sm font-black text-indigo-100">おやすみタイム中（22:00〜翌5:59）</h2>
            <p className="text-xs text-indigo-200/80 mt-0.5 leading-relaxed">
              研究所はただいまスリープモード。ぐっすり寝て、朝6:00からの2.0倍ゴールデンタイムに実験しよう！（図鑑やショップはいつでも見られるよ）
            </p>
          </div>
        </div>
      )}

      {/* ビーカー合成装置 */}
      <section className="rounded-3xl p-4 bg-gradient-to-b from-slate-900/95 to-[#0a132c]/95 border border-cyan-500/35 shadow-xl shadow-cyan-950/40 relative overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-black text-cyan-200 flex items-center gap-1.5">
            <FlaskConical className="w-4 h-4 text-cyan-400" />
            サイバー合成ビーカー
          </h2>
          <span className="text-[11px] font-bold text-slate-400">
            元素を2つえらんで混ぜよう！
          </span>
        </div>

        {/* ビーカー中央ビジュアル */}
        <div className="relative flex flex-col items-center justify-center py-2">
          <div className="flex items-center justify-center gap-3 w-full">
            {/* Slot A */}
            <button
              onClick={() => {
                if (!isMixing && slotA) {
                  sound.playTap();
                  setSlotA(null);
                }
              }}
              className={`w-20 h-20 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition active:scale-95 ${
                elAObj
                  ? `bg-gradient-to-br ${elAObj.bgGradient} ${elAObj.borderColor} border-solid shadow-lg`
                  : 'bg-slate-950/60 border-slate-700 text-slate-500'
              }`}
            >
              {elAObj ? (
                <>
                  <span className="text-[10px] font-mono text-slate-300">{elAObj.atomicNumber}</span>
                  <span className="text-2xl font-black text-white leading-none">{elAObj.symbol}</span>
                  <span className="text-[10px] text-slate-200 mt-0.5">{elAObj.name}</span>
                </>
              ) : (
                <span className="text-xs font-bold">元素 1</span>
              )}
            </button>

            {/* 中央ビーカー */}
            <div className="relative flex flex-col items-center">
              <div
                className={`relative w-24 h-24 rounded-full bg-slate-950/90 border-2 flex items-center justify-center shadow-inner transition-all ${
                  isMixing
                    ? 'animate-beaker-shake border-cyan-300 shadow-[0_0_28px_rgba(34,211,238,0.65)]'
                    : slotA && slotB
                    ? 'border-emerald-400/80 shadow-[0_0_18px_rgba(16,185,129,0.35)]'
                    : 'border-slate-700'
                }`}
              >
                {/* 泡パーティクル */}
                {(isMixing || (slotA && slotB)) && (
                  <>
                    <span
                      className="absolute bottom-3 left-6 w-2.5 h-2.5 rounded-full bg-cyan-300/80 animate-bubble"
                      style={{ animationDelay: '0s' }}
                    />
                    <span
                      className="absolute bottom-2 right-6 w-2 h-2 rounded-full bg-emerald-300/80 animate-bubble"
                      style={{ animationDelay: '0.25s' }}
                    />
                    <span
                      className="absolute bottom-4 left-11 w-3 h-3 rounded-full bg-fuchsia-300/80 animate-bubble"
                      style={{ animationDelay: '0.5s' }}
                    />
                  </>
                )}
                <span className="text-4xl select-none">{isMixing ? '⚗️' : '🧪'}</span>
              </div>
              <span className="mt-1 text-[10px] font-bold text-cyan-300/80">
                {isMixing ? '化学反応中…！' : '＋'}
              </span>
            </div>

            {/* Slot B */}
            <button
              onClick={() => {
                if (!isMixing && slotB) {
                  sound.playTap();
                  setSlotB(null);
                }
              }}
              className={`w-20 h-20 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition active:scale-95 ${
                elBObj
                  ? `bg-gradient-to-br ${elBObj.bgGradient} ${elBObj.borderColor} border-solid shadow-lg`
                  : 'bg-slate-950/60 border-slate-700 text-slate-500'
              }`}
            >
              {elBObj ? (
                <>
                  <span className="text-[10px] font-mono text-slate-300">{elBObj.atomicNumber}</span>
                  <span className="text-2xl font-black text-white leading-none">{elBObj.symbol}</span>
                  <span className="text-[10px] text-slate-200 mt-0.5">{elBObj.name}</span>
                </>
              ) : (
                <span className="text-xs font-bold">元素 2</span>
              )}
            </button>
          </div>

          {/* 合成スタートボタン */}
          <button
            onClick={handleStartSynthesis}
            disabled={!slotA || !slotB || isMixing || isSleep}
            className={`mt-4 w-full py-3.5 rounded-2xl font-black text-base flex items-center justify-center gap-2 transition active:scale-[0.98] ${
              !slotA || !slotB || isMixing || isSleep
                ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                : 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-teal-400 text-slate-950 shadow-lg shadow-cyan-500/30 hover:brightness-110'
            }`}
          >
            <Zap className="w-5 h-5" />
            {isMixing ? 'ビーカー振動中…ドッキドキ！' : '実験スタート！混ぜてみる'}
          </button>

          {state.facilities.press >= 3 && (
            <p className="mt-2 text-[11px] text-fuchsia-300 font-bold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              超高圧プレス機 Lv.{state.facilities.press} 稼働中（C+Cでダイヤのチャンス！）
            </p>
          )}
        </div>

        {/* 所持元素パレット（全118元素対応） */}
        <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-200">
              元素カード（全118種）
            </span>
            <span className="text-[10px] text-slate-400">タップでビーカーへ投入</span>
          </div>

          {/* フィルタ＆検索 */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="記号・名前・番号で検索 (例: Au, 金, 113)"
                className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {[
              { id: 'owned', label: '所持中' },
              { id: 'basic', label: '基本' },
              { id: 'intermediate', label: '中級' },
              { id: 'rare', label: '超レア' },
              { id: 'all', label: '全118' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playTap();
                  setPaletteFilter(tab.id as typeof paletteFilter);
                }}
                className={`py-1 rounded-lg text-[10px] font-black border transition ${
                  paletteFilter === tab.id
                    ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                    : 'bg-slate-950/70 text-slate-300 border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-5 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
            {filteredElements.length === 0 ? (
              <div className="col-span-5 py-6 text-center text-xs text-slate-400">
                該当する元素がないよ。ミッションやショップで元素を集めよう！
              </div>
            ) : (
              filteredElements.map((el) => {
                const remain = getAvailableCount(el.id);
                const total = state.elements[el.id] ?? 0;
                return (
                  <button
                    key={el.id}
                    onClick={() => handleSelectElement(el.id)}
                    className={`relative rounded-xl p-1.5 border text-center transition active:scale-95 ${
                      remain > 0
                        ? `bg-gradient-to-b ${el.bgGradient} ${el.borderColor} hover:brightness-110`
                        : 'bg-slate-950/60 border-slate-800/90 opacity-45'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[9px] font-mono text-slate-300 leading-none">
                      <span>{el.atomicNumber}</span>
                      <span>{el.icon}</span>
                    </div>
                    <div className="text-base font-black text-white leading-tight mt-0.5">
                      {el.symbol}
                    </div>
                    <div className="text-[9px] text-slate-200 truncate">{el.name}</div>
                    <div
                      className={`mt-0.5 text-[10px] font-black rounded-md px-1 ${
                        remain > 0 ? 'bg-slate-950/75 text-cyan-300' : 'bg-slate-900 text-slate-500'
                      }`}
                    >
                      ×{remain}
                      {total !== remain && <span className="text-[8px] text-amber-300">({total})</span>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* 宿題＆自主勉強ブーストタイマー */}
      <StudyTimerCard
        timer={state.studyTimer}
        timeMultiplier={timeInfo.multiplier}
        isSleep={isSleep}
        isParentUnlocked={isParentUnlocked}
        onRequireParentAuth={onRequireParentAuth}
        onStart={onStartStudy}
        onPause={onPauseStudy}
        onSwitchMode={onSwitchStudyMode}
        onReset={onResetStudy}
        onFinish={onFinishStudy}
        onNotify={onNotify}
      />

      {/* ゲーム・テレビ制限時間タイマー */}
      <ScreenTimerCard
        timer={state.screenTimer}
        timeMultiplier={timeInfo.multiplier}
        isSleep={isSleep}
        isParentUnlocked={isParentUnlocked}
        onRequireParentAuth={onRequireParentAuth}
        onStart={onStartScreen}
        onPause={onPauseScreen}
        onReset={onResetScreen}
        onExtendOneMin={onExtendScreenOneMin}
        onSetMinutes={onSetScreenMinutes}
        onFinish={onFinishScreen}
        onNotify={onNotify}
      />

      {/* デイリーミッション */}
      <section className="rounded-3xl p-4 bg-slate-900/90 border border-slate-700/80 shadow-lg">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm font-black text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            まいにちミッション（元素ゲット！）
          </h2>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
            いま ×{timeInfo.multiplier.toFixed(2)}倍
          </span>
        </div>

        <div className="space-y-2">
          {(state.customMissions && state.customMissions.length > 0
            ? state.customMissions
            : DAILY_MISSIONS
          ).map((m) => {
            const doneToday = state.completedMissionsToday.includes(m.id);
            return (
              <div
                key={m.id}
                className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 transition ${
                  doneToday
                    ? 'bg-emerald-950/30 border-emerald-500/35'
                    : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl shrink-0">{m.emoji}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white flex items-center gap-1.5">
                      <span className="truncate">{m.title}</span>
                      {doneToday && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 shrink-0">
                          きょう達成済
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{m.description}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleMissionClick(m.id, m.title, m.baseCount, m.xpReward)}
                  disabled={isSleep}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1 transition active:scale-95 ${
                    isSleep
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow shadow-emerald-500/20'
                  }`}
                >
                  {isParentUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                  おや確認
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* テスト点数ボーナス */}
      <section className="rounded-3xl p-4 bg-gradient-to-b from-amber-950/30 to-slate-900/95 border border-amber-400/35 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4" />
            テスト点数ボーナス
          </h2>
          <span className="text-[10px] font-bold text-amber-200/80">100点で超レア元素！</span>
        </div>

        <p className="text-[11px] text-slate-300 mb-3 leading-relaxed">
          💯 <strong>100点</strong>：Au/Ne/Heなど超レア ／ 🌟 <strong>90〜99点</strong>：中級レア ／ 👍 <strong>80〜89点</strong>：基本セット ／ <strong>79点以下</strong>：アイテムなし
        </p>

        <form onSubmit={handleTestSubmit} className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {TEST_SUBJECTS.map((subj) => (
              <button
                type="button"
                key={subj}
                onClick={() => {
                  sound.playTap();
                  setSubject(subj);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                  subject === subj
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-950/70 text-slate-300 border-slate-700'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center bg-slate-950/90 border border-slate-700 rounded-xl px-3 py-2">
              <input
                type="number"
                min={0}
                max={100}
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                className="w-full bg-transparent text-lg font-black text-white outline-none tabular-nums"
                placeholder="0〜100"
              />
              <span className="text-xs font-bold text-slate-400 shrink-0">点</span>
            </div>
            <button
              type="submit"
              disabled={isSleep}
              className={`px-4 py-3 rounded-xl text-xs font-black flex items-center gap-1 transition active:scale-95 shrink-0 ${
                isSleep
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-lg shadow-amber-500/25'
              }`}
            >
              {isParentUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              おや確認で受取
            </button>
          </div>
        </form>

        {testFeedback && (
          <div
            className={`mt-3 p-3 rounded-2xl border text-xs ${
              testFeedback.tier === 'perfect'
                ? 'bg-amber-500/20 border-amber-300 text-amber-100'
                : testFeedback.tier === 'retry'
                ? 'bg-rose-950/60 border-rose-400/50 text-rose-200'
                : 'bg-emerald-950/60 border-emerald-400/50 text-emerald-100'
            }`}
          >
            <p className="font-black leading-relaxed">{testFeedback.message}</p>
            {Object.keys(testFeedback.elements).length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(Object.entries(testFeedback.elements) as [ElementId, number][]).map(([id, c]) => (
                  <span
                    key={id}
                    className="px-2 py-0.5 rounded-lg bg-slate-950/80 border border-slate-600 font-bold text-cyan-200"
                  >
                    {ELEMENTS[id].icon} {ELEMENTS[id].symbol}（{ELEMENTS[id].name}）×{c}
                  </span>
                ))}
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold">
                  +{testFeedback.xp} XP
                </span>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
