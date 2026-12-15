import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Swords,
  X,
  Lock,
  Crown,
  FastForward,
  ArrowLeft,
  Sparkles,
  Shield,
  Zap,
  Heart,
} from 'lucide-react';
import { ElementId, GameState } from '../types/game';
import { ELEMENTS } from '../data/elements';
import {
  BATTLE_STAT_META,
  BOSSES,
  BossMaster,
  BattleSimulationResult,
  calculateLabBattleStats,
  MAX_BOSS_BATTLES_PER_DAY,
  simulateBossBattle,
} from '../data/bosses';
import { getLabRank, getTodayKey } from '../utils/gameLogic';
import { sound } from '../utils/sound';

export interface BossRewardResult {
  allowed: boolean;
  isFirstClear: boolean;
  goldGained: number;
  xpGained: number;
  elementsGained: Partial<Record<ElementId, number>>;
}

interface BossArenaModalProps {
  open: boolean;
  state: GameState;
  onStartBattleEntry: () => { allowed: boolean; usedTicket: boolean };
  onClaimBattleReward: (bossId: string, won: boolean) => BossRewardResult;
  onClose: () => void;
}

export const BossArenaModal: React.FC<BossArenaModalProps> = ({
  open,
  state,
  onStartBattleEntry,
  onClaimBattleReward,
  onClose,
}) => {
  const [activeBoss, setActiveBoss] = useState<BossMaster | null>(null);
  const [battleSim, setBattleSim] = useState<BattleSimulationResult | null>(null);
  const [shownSteps, setShownSteps] = useState(0);
  const [battleDone, setBattleDone] = useState(false);
  const [reward, setReward] = useState<BossRewardResult | null>(null);
  const rewardClaimedRef = useRef(false);
  const logRef = useRef<HTMLDivElement | null>(null);

  const labStats = useMemo(
    () => calculateLabBattleStats(state.discoveredRecipes),
    [state.discoveredRecipes]
  );
  const rank = useMemo(() => getLabRank(state.xp), [state.xp]);
  const today = getTodayKey();
  const battlesUsedToday = state.bossBattleDate === today ? state.bossBattlesToday : 0;
  const remainingToday = Math.max(0, MAX_BOSS_BATTLES_PER_DAY - battlesUsedToday);
  const ticketsOwned = state.battleTickets ?? 0;

  // Finish battle & grant rewards once all steps are revealed
  const finishBattle = (sim: BattleSimulationResult, boss: BossMaster) => {
    if (rewardClaimedRef.current) return;
    rewardClaimedRef.current = true;
    setBattleDone(true);
    const res = onClaimBattleReward(boss.id, sim.won);
    setReward(res);
    if (sim.won) {
      sound.playPerfectScoreFanfare();
      confetti({
        particleCount: 130,
        spread: 100,
        origin: { y: 0.55 },
        colors: ['#facc15', '#22d3ee', '#34d399', '#f472b6'],
      });
    } else {
      sound.playError();
    }
  };

  const handleNextStep = () => {
    if (!battleSim || !activeBoss || battleDone) return;
    if (shownSteps < battleSim.steps.length) {
      const nextStep = battleSim.steps[shownSteps];
      if (nextStep) {
        if (nextStep.actionType === 'heal') {
          sound.playSynthesisSuccess();
        } else if (nextStep.isCrit) {
          sound.playUpgrade();
        } else if (nextStep.actor === 'boss' && nextStep.damage > 0) {
          sound.playError();
        } else {
          sound.playTap();
        }
      }
      const nextCount = shownSteps + 1;
      setShownSteps(nextCount);
      if (nextCount >= battleSim.steps.length) {
        finishBattle(battleSim, activeBoss);
      }
    }
  };

  useEffect(() => {
    const el = logRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [shownSteps]);

  if (!open) return null;

  const handleStartBattle = (boss: BossMaster) => {
    if (rank.current.level < boss.unlockLevel || state.defeatedBosses.includes(boss.id)) {
      sound.playError();
      return;
    }
    if (remainingToday <= 0 && ticketsOwned <= 0) {
      sound.playError();
      return;
    }
    // 途中離脱による回数リセットを防ぐため、開始した瞬間に挑戦回数（またはチケット）を消費！
    const entry = onStartBattleEntry();
    if (!entry.allowed) {
      sound.playError();
      return;
    }
    sound.playSelectElement();
    rewardClaimedRef.current = false;
    const sim = simulateBossBattle(labStats, boss);
    setActiveBoss(boss);
    setBattleSim(sim);
    setShownSteps(0);
    setBattleDone(false);
    setReward(null);
  };

  const handleSkipToResult = () => {
    if (!battleSim || !activeBoss || battleDone) return;
    setShownSteps(battleSim.steps.length);
    finishBattle(battleSim, activeBoss);
  };

  const handleBackToList = () => {
    sound.playTap();
    setActiveBoss(null);
    setBattleSim(null);
    setShownSteps(0);
    setBattleDone(false);
    setReward(null);
  };

  const visibleSteps = battleSim ? battleSim.steps.slice(0, shownSteps) : [];
  const lastStep = visibleSteps.length > 0 ? visibleSteps[visibleSteps.length - 1] : null;
  const currentPlayerHp = lastStep ? lastStep.playerHpAfter : battleSim?.playerMaxHp ?? 100;
  const currentBossHp = lastStep ? lastStep.bossHpAfter : battleSim?.bossMaxHp ?? 100;
  const currentTurn = lastStep ? lastStep.turn : 1;

  const playerHpPct = battleSim
    ? Math.max(0, Math.min(100, (currentPlayerHp / Math.max(1, battleSim.playerMaxHp)) * 100))
    : 100;
  const bossHpPct = battleSim
    ? Math.max(0, Math.min(100, (currentBossHp / Math.max(1, battleSim.bossMaxHp)) * 100))
    : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-black/85 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl p-4 bg-gradient-to-b from-slate-900 via-[#0b1028] to-slate-950 border-2 border-amber-400/70 shadow-2xl shadow-amber-500/20 relative">
        <button
          onClick={() => {
            handleBackToList();
            onClose();
          }}
          aria-label="とじる"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ===== バトル進行画面 ===== */}
        {activeBoss && battleSim ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 pr-8">
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/25 border border-rose-400/60 text-[10px] font-black text-rose-200">
                ⚔️ BOSS #{activeBoss.index} ・ TURN {currentTurn}/{battleSim.maxTurns}
              </span>
              {!battleDone && (
                <button
                  type="button"
                  onClick={handleSkipToResult}
                  className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 flex items-center gap-1 active:scale-95"
                >
                  <FastForward className="w-3 h-3" />
                  スキップ
                </button>
              )}
            </div>

            {/* ボスカード＆HPバー */}
            <div className="p-3 rounded-2xl bg-slate-950/90 border border-rose-500/45 space-y-2">
              <div className="flex items-center gap-3">
                <img
                  src={activeBoss.image}
                  alt={activeBoss.name}
                  className={`w-24 h-24 rounded-2xl object-cover border-2 shrink-0 transition-transform ${
                    lastStep?.actor === 'player' && lastStep.damage > 0
                      ? 'border-amber-300 scale-95'
                      : 'border-rose-500/70'
                  } ${currentBossHp <= 0 ? 'grayscale opacity-50' : ''}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-bold text-rose-300">{activeBoss.title}</div>
                  <div className="text-sm font-black text-white leading-tight">
                    {activeBoss.name}
                  </div>
                  <p className="text-[10px] text-slate-400 italic mt-0.5 leading-snug">
                    「{battleDone && battleSim.won ? activeBoss.defeatQuote : activeBoss.introQuote}」
                  </p>
                  <div className="mt-2">
                    <div className="flex justify-between text-[10px] font-mono font-black mb-0.5">
                      <span className="text-rose-300">BOSS HP</span>
                      <span className="text-white tabular-nums">
                        {currentBossHp.toLocaleString()} / {battleSim.bossMaxHp.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500"
                        style={{ width: `${bossHpPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 味方スライム隊HPバー */}
            <div className="p-2.5 rounded-2xl bg-slate-950/85 border border-cyan-500/40">
              <div className="flex items-center justify-between text-[11px] font-black mb-1">
                <span className="text-cyan-200">🧪 スライム研究所チーム（総パワー {labStats.total}）</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  HP {currentPlayerHp.toLocaleString()} / {battleSim.playerMaxHp.toLocaleString()}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-500"
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
            </div>

            {/* RPGオートバトルログ */}
            <div
              ref={logRef}
              className="h-44 overflow-y-auto rounded-2xl bg-slate-950/90 border border-slate-800 p-2.5 space-y-1.5"
            >
              {visibleSteps.length === 0 ? (
                <div className="text-xs text-amber-200 font-bold text-center py-6">
                  ⚔️ じゅんびOK！下の「次のターン」ボタンでバトルを進めよう！
                </div>
              ) : (
                visibleSteps.map((st, idx) => (
                  <div
                    key={idx}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold leading-snug border ${
                      st.actor === 'player'
                        ? st.isCrit
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                          : 'bg-cyan-500/15 border-cyan-500/35 text-cyan-100'
                        : st.actor === 'boss'
                        ? 'bg-rose-500/15 border-rose-500/35 text-rose-100'
                        : 'bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <span className="text-[9px] font-mono opacity-70 mr-1.5">T{st.turn}</span>
                    {st.text}
                  </div>
                ))
              )}
            </div>

            {/* 1行ずつ進める「次のターン」ボタン */}
            {!battleDone && (
              <button
                type="button"
                onClick={handleNextStep}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition flex items-center justify-center gap-1.5"
              >
                <Swords className="w-4 h-4" />
                {shownSteps === 0
                  ? '⚔️ 次のターン（バトル開始！）'
                  : shownSteps === battleSim.steps.length - 1
                  ? '⚔️ 次のターン（決着へ！）'
                  : `⚔️ 次のターン（${shownSteps}/${battleSim.steps.length}）`}
              </button>
            )}

            {/* 結果表示 */}
            {battleDone && (
              <div
                className={`p-3.5 rounded-2xl border-2 text-center space-y-2 ${
                  battleSim.won
                    ? 'bg-gradient-to-b from-amber-500/20 to-emerald-950/60 border-amber-300'
                    : 'bg-gradient-to-b from-rose-950/60 to-slate-950 border-rose-400/70'
                }`}
              >
                <div className="text-lg font-black text-white">
                  {battleSim.won ? '🏆 ボス撃破！大勝利！！' : '💥 ざんねん…惜敗！！'}
                </div>

                {battleSim.won && reward ? (
                  <div className="space-y-1 text-xs font-bold text-amber-100">
                    {reward.isFirstClear && (
                      <div className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                        👑 初回撃破大ボーナス！
                      </div>
                    )}
                    <div>
                      💰 +{reward.goldGained.toLocaleString()} G ／ ⭐ +{reward.xpGained} XP
                    </div>
                    {Object.keys(reward.elementsGained).length > 0 && (
                      <div className="text-cyan-200">
                        🎁 レア元素：
                        {(Object.entries(reward.elementsGained) as [ElementId, number][])
                          .map(([id, c]) => `${ELEMENTS[id]?.symbol ?? id}×${c}`)
                          .join(' ')}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-200 leading-relaxed">
                    新しいスライムやメカ（✨キラ版）を図鑑に増やすと3属性パワーが上がって勝率アップ！（参加賞 +15 XP）
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleBackToList}
                    className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1 active:scale-95 transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    ボス一覧にもどる
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ===== ボス選択アリーナ画面 ===== */
          <div className="space-y-3">
            <div className="pr-8">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-[11px] font-black text-amber-200">
                <Swords className="w-3.5 h-3.5" />
                9大ボスバトル・アリーナ
              </div>
              <p className="text-[11px] text-slate-300 mt-1">
                図鑑に登録したスライム＆メカの3属性パワーでオートバトル！
              </p>
            </div>

            {/* 研究所の3属性パワーカード */}
            <div className="p-3 rounded-2xl bg-slate-950/90 border border-cyan-500/40 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-white flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  研究所 総パワー：
                  <span className="text-amber-300 font-mono text-sm">
                    {labStats.total.toLocaleString()}
                  </span>
                </span>
                <div className="flex items-center gap-1">
                  <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-black text-cyan-200">
                    無料 {remainingToday}/{MAX_BOSS_BATTLES_PER_DAY}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-[10px] font-black text-amber-200">
                    🎟️ {ticketsOwned}枚
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-400/35">
                  <div className="text-[10px] font-bold text-emerald-300 flex items-center justify-center gap-0.5">
                    <Heart className="w-3 h-3" /> 体力・魔力
                  </div>
                  <div className="text-sm font-black font-mono text-white tabular-nums">
                    {labStats.vitality}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-400/35">
                  <div className="text-[10px] font-bold text-rose-300 flex items-center justify-center gap-0.5">
                    <Shield className="w-3 h-3" /> 攻撃・防御
                  </div>
                  <div className="text-sm font-black font-mono text-white tabular-nums">
                    {labStats.power}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-400/35">
                  <div className="text-[10px] font-bold text-amber-300 flex items-center justify-center gap-0.5">
                    <Zap className="w-3 h-3" /> 素早・器用
                  </div>
                  <div className="text-sm font-black font-mono text-white tabular-nums">
                    {labStats.agility}
                  </div>
                </div>
              </div>
              <div className="text-[10px] text-slate-400 text-center">
                撃破済み：{state.defeatedBosses.length}/9体 ・ 現在 Lv.{rank.current.level}（Lv.10ごとに新ボス解放！）
              </div>
            </div>

            {/* 9大ボス一覧 */}
            <div className="space-y-2">
              {BOSSES.map((boss) => {
                const unlocked = rank.current.level >= boss.unlockLevel;
                const defeated = state.defeatedBosses.includes(boss.id);
                const canFight = unlocked && !defeated && (remainingToday > 0 || ticketsOwned > 0);
                const ratio = labStats.total / Math.max(1, boss.recommendedPower);
                const chanceHint =
                  ratio >= 1.25
                    ? { label: '勝率 高め🔥', cls: 'text-emerald-300' }
                    : ratio >= 0.9
                    ? { label: '互角の勝負⚔️', cls: 'text-amber-300' }
                    : { label: '強敵⚠️', cls: 'text-rose-300' };

                return (
                  <div
                    key={boss.id}
                    className={`p-2.5 rounded-2xl border flex items-center gap-2.5 transition ${
                      defeated
                        ? 'bg-emerald-950/25 border-emerald-500/45'
                        : unlocked
                        ? 'bg-slate-950/90 border-slate-700'
                        : 'bg-slate-950/50 border-slate-800/80 opacity-65'
                    }`}
                  >
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-700 shrink-0 bg-slate-900">
                      <img
                        src={boss.image}
                        alt={boss.name}
                        className={`w-full h-full object-cover ${!unlocked ? 'grayscale brightness-50' : ''}`}
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                          <Lock className="w-5 h-5 text-slate-300" />
                        </div>
                      )}
                      {defeated && (
                        <div className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                          <Crown className="w-3 h-3" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                          Lv.{boss.unlockLevel}〜
                        </span>
                        {boss.specialty !== 'balanced' && (
                          <span className="text-[9px] font-bold text-slate-400">
                            {BATTLE_STAT_META[boss.specialty].emoji}
                            {BATTLE_STAT_META[boss.specialty].shortLabel}型
                          </span>
                        )}
                        {defeated && (
                          <span className="text-[9px] font-black text-emerald-300">👑撃破済</span>
                        )}
                      </div>
                      <div className="text-xs font-black text-white truncate mt-0.5">
                        {boss.name}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>推奨パワー {boss.recommendedPower.toLocaleString()}</span>
                        {unlocked && !defeated && (
                          <span className={`font-black ${chanceHint.cls}`}>{chanceHint.label}</span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canFight}
                      onClick={() => handleStartBattle(boss)}
                      className={`px-3 py-2 rounded-xl font-black text-xs shrink-0 transition active:scale-95 ${
                        defeated
                          ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-not-allowed'
                          : canFight
                          ? 'bg-gradient-to-r from-rose-500 to-amber-400 text-slate-950 shadow'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {defeated
                        ? '👑 撃破済'
                        : !unlocked
                        ? `Lv.${boss.unlockLevel}`
                        : remainingToday > 0
                        ? '戦う！'
                        : ticketsOwned > 0
                        ? '🎟️戦う！'
                        : '明日また'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
