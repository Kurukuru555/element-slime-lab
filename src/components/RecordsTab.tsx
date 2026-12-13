import React from 'react';
import { Trophy, Award, BarChart3, GraduationCap, Gift } from 'lucide-react';
import { GameState } from '../types/game';
import { ACHIEVEMENTS } from '../data/labData';
import { getLabRank } from '../utils/gameLogic';
import confetti from 'canvas-confetti';

interface RecordsTabProps {
  state: GameState;
  onClaimAchievement: (id: string) => number;
  onNotify: (msg: string) => void;
}

export const RecordsTab: React.FC<RecordsTabProps> = ({
  state,
  onClaimAchievement,
  onNotify,
}) => {
  const rank = getLabRank(state.xp);
  const claimableCount = ACHIEVEMENTS.filter(
    (a) => a.check(state) && !state.claimedAchievements.includes(a.id)
  ).length;

  return (
    <div className="px-3 pt-3 space-y-4">
      {/* 研究所ランクカード */}
      <section className="rounded-3xl p-4 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-cyan-950/70 border border-cyan-400/40 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-950/80 border border-cyan-400/50 flex items-center justify-center text-3xl shadow-inner">
              {rank.current.badge}
            </div>
            <div>
              <div className="text-xs font-bold text-cyan-300">
                研究所ランク Lv.{rank.current.level} / 99
              </div>
              <h2 className="text-lg font-black text-white">{rank.current.title}</h2>
              <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                累計経験値：{state.xp.toLocaleString()} XP
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex justify-between text-[11px] text-slate-300 mb-1">
            <span>
              {rank.next ? `次の称号：${rank.next.title}` : '🎉 最高ランク到達！'}
            </span>
            <span className="font-bold text-cyan-300 tabular-nums">
              {rank.next ? `あと ${(rank.next.minXp - state.xp).toLocaleString()} XP` : 'MAX'}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 transition-all duration-500"
              style={{ width: `${rank.progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* 研究記録サマリー */}
      <section className="rounded-3xl p-3.5 bg-slate-900/90 border border-slate-700/80">
        <h3 className="text-sm font-black text-slate-200 flex items-center gap-1.5 mb-2.5">
          <BarChart3 className="w-4 h-4 text-cyan-400" />
          研究データ記録
        </h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: '合成回数', value: `${state.stats.totalExperiments}回`, icon: '🧪' },
            { label: '累計売上', value: `${state.totalGoldEarned.toLocaleString()}G`, icon: '💰' },
            { label: '勉強時間', value: `${state.stats.totalStudyMinutes ?? 0}分`, icon: '⏱️' },
            { label: '自主勉強', value: `${state.stats.totalExtraStudyMinutes ?? 0}分`, icon: '🚀' },
            { label: '100点回数', value: `${state.stats.perfectScores}回`, icon: '💯' },
            { label: '✨キラ発見', value: `${state.stats.isotopesFound}体`, icon: '✨' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-2.5 rounded-2xl bg-slate-950/75 border border-slate-800"
            >
              <div className="text-lg">{stat.icon}</div>
              <div className="text-xs font-black text-white tabular-nums mt-0.5">{stat.value}</div>
              <div className="text-[10px] text-slate-400">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* やりこみ実績トロフィー */}
      <section className="rounded-3xl p-3.5 bg-slate-900/90 border border-slate-700/80 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
            <Trophy className="w-4 h-4" />
            やりこみ実績トロフィー（{state.claimedAchievements.length}/{ACHIEVEMENTS.length}）
          </h3>
          {claimableCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black animate-bounce">
              受取OK {claimableCount}件！
            </span>
          )}
        </div>

        <div className="space-y-2">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = ach.check(state);
            const claimed = state.claimedAchievements.includes(ach.id);
            const prog = ach.progress(state);
            const pct = Math.round((prog.current / prog.target) * 100);

            return (
              <div
                key={ach.id}
                className={`p-3 rounded-2xl border transition ${
                  claimed
                    ? 'bg-emerald-950/25 border-emerald-500/30'
                    : unlocked
                    ? 'bg-amber-500/15 border-amber-400/60 shadow-md shadow-amber-500/10'
                    : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`text-2xl shrink-0 ${unlocked ? '' : 'grayscale opacity-50'}`}>
                      {ach.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">{ach.title}</div>
                      <p className="text-[11px] text-slate-400 leading-snug">{ach.description}</p>
                    </div>
                  </div>

                  {claimed ? (
                    <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-[11px] font-black flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" />
                      済
                    </span>
                  ) : unlocked ? (
                    <button
                      onClick={() => {
                        const gold = onClaimAchievement(ach.id);
                        if (gold > 0) {
                          confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
                          onNotify(`🏆 実績「${ach.title}」達成！ +${gold.toLocaleString()} G ゲット！`);
                        }
                      }}
                      className="shrink-0 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-black flex items-center gap-1 shadow active:scale-95 transition"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      +{ach.rewardGold.toLocaleString()}G
                    </button>
                  ) : (
                    <span className="shrink-0 text-[11px] font-bold text-amber-300/70 tabular-nums">
                      {ach.rewardGold.toLocaleString()} G
                    </span>
                  )}
                </div>

                {!claimed && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          unlocked ? 'bg-amber-400' : 'bg-cyan-500/70'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                      {prog.current.toLocaleString()}/{prog.target.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* テスト履歴 */}
      <section className="rounded-3xl p-3.5 bg-slate-900/90 border border-slate-700/80">
        <h3 className="text-sm font-black text-slate-200 flex items-center gap-1.5 mb-2">
          <GraduationCap className="w-4 h-4 text-amber-300" />
          さいきんのテスト記録
        </h3>
        {state.testHistory.length === 0 ? (
          <p className="text-xs text-slate-400 py-3 text-center">
            まだテストの記録がないよ。実験室タブから点数を登録してみよう！
          </p>
        ) : (
          <div className="space-y-1.5">
            {state.testHistory.slice(0, 10).map((t) => (
              <div
                key={t.id}
                className="px-3 py-2 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between text-xs gap-2"
              >
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-500 mr-1.5">{t.date}</span>
                  <span className="font-bold text-slate-200">{t.subject}</span>
                  <div className="text-[10px] text-cyan-300/90 truncate">{t.rewardSummary}</div>
                </div>
                <span
                  className={`font-black text-sm tabular-nums shrink-0 ${
                    t.score === 100
                      ? 'text-amber-300'
                      : t.score >= 90
                      ? 'text-emerald-300'
                      : t.score >= 80
                      ? 'text-cyan-300'
                      : 'text-rose-400'
                  }`}
                >
                  {t.score}点
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
