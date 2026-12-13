import React, { useEffect, useRef, useState } from 'react';
import { Trophy, Award, BarChart3, GraduationCap, Gift, MessageCircle, Send, RefreshCw } from 'lucide-react';
import { GameState } from '../types/game';
import { ACHIEVEMENTS } from '../data/labData';
import { getLabRank } from '../utils/gameLogic';
import { RemoteApprovalRequest, RemoteChatMessage } from '../utils/remoteApproval';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';

const CHILD_CHAT_PRESETS = ['🙌 終わったよ！', '🙏 みてね！', 'ありがとう！', 'がんばったよ！'];

interface RecordsTabProps {
  state: GameState;
  remoteRequests: RemoteApprovalRequest[];
  remoteMessages: RemoteChatMessage[];
  onSendChatMessage: (text: string) => Promise<boolean>;
  onRefreshRemote: () => void;
  onClaimAchievement: (id: string) => number;
  onNotify: (msg: string) => void;
}

export const RecordsTab: React.FC<RecordsTabProps> = ({
  state,
  remoteRequests,
  remoteMessages,
  onSendChatMessage,
  onRefreshRemote,
  onClaimAchievement,
  onNotify,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const lastChatMsgId =
    remoteMessages.length > 0 ? remoteMessages[remoteMessages.length - 1].id : '';

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lastChatMsgId]);

  const handleSendChat = async (textOverride?: string) => {
    if (sendingChat) return;
    const text = (textOverride ?? chatInput).trim();
    if (!text) return;
    setSendingChat(true);
    const ok = await onSendChatMessage(text);
    setSendingChat(false);
    if (ok) {
      sound.playTap();
      if (!textOverride) setChatInput('');
    }
  };

  const pastApprovals = remoteRequests.filter((r) => r.status !== 'pending').slice(0, 10);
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

      {/* おうちの人とミニチャット ＆ 承認履歴 */}
      <section className="rounded-3xl p-3.5 bg-slate-900/90 border border-cyan-500/35 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-cyan-200 flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4 text-cyan-300" />
            おうちの人とミニチャット＆きろく
          </h3>
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onRefreshRemote();
            }}
            className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 flex items-center gap-1 active:scale-95"
          >
            <RefreshCw className="w-3 h-3" />
            更新
          </button>
        </div>

        {/* チャット欄 */}
        <div className="rounded-2xl bg-slate-950/85 border border-slate-800 p-2.5 space-y-2">
          <div ref={chatScrollRef} className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {remoteMessages.length === 0 ? (
              <p className="text-[11px] text-slate-500 text-center py-3">
                おうちの人へひとことメッセージを送れるよ💬
              </p>
            ) : (
              remoteMessages.slice(-20).map((m) => {
                if (m.senderRole === 'system') {
                  const isApprovedLog = m.text.startsWith('✅');
                  const isRejectedLog = m.text.startsWith('❌');
                  return (
                    <div key={m.id} className="flex justify-center py-0.5">
                      <div
                        className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold text-center max-w-[95%] leading-snug ${
                          isApprovedLog
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                            : isRejectedLog
                            ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                            : 'bg-slate-900/90 border-cyan-500/35 text-cyan-200'
                        }`}
                      >
                        <span>{m.text}</span>
                        <span className="ml-1.5 text-[9px] opacity-65 font-mono">
                          {new Date(m.createdAt).toLocaleTimeString('ja-JP', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  );
                }
                const isChildMsg = m.senderRole === 'child';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isChildMsg ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[9px] text-slate-500 px-1 mb-0.5">
                      {m.senderName} ・{' '}
                      {new Date(m.createdAt).toLocaleTimeString('ja-JP', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div
                      className={`max-w-[85%] px-3 py-1.5 rounded-2xl text-xs font-bold leading-snug break-words ${
                        isChildMsg
                          ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-100 rounded-tr-sm'
                          : 'bg-amber-400/20 border border-amber-400/45 text-amber-100 rounded-tl-sm'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/80">
            {CHILD_CHAT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={sendingChat}
                onClick={() => handleSendChat(preset)}
                className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-cyan-200 active:scale-95 transition"
              >
                {preset}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              maxLength={140}
              placeholder="おうちの人へメッセージ…"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={sendingChat || !chatInput.trim()}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1 shrink-0 active:scale-95 transition"
            >
              <Send className="w-3.5 h-3.5" />
              送信
            </button>
          </form>
        </div>

        {/* さいきんの承認・却下きろく */}
        {pastApprovals.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-bold text-slate-400">さいきんの承認きろく</div>
            {pastApprovals.map((r) => {
              const isRejected = r.decision === 'rejected' || r.status === 'rejected';
              return (
                <div
                  key={r.id}
                  className={`px-3 py-2 rounded-xl border space-y-1 text-xs ${
                    isRejected
                      ? 'bg-rose-950/25 border-rose-500/35'
                      : 'bg-slate-950/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-200 truncate">{r.title}</span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                        isRejected
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                      }`}
                    >
                      {isRejected ? '却下' : '承認済'}
                      {r.decidedBy ? `（${r.decidedBy}）` : ''}
                    </span>
                  </div>
                  {r.rewardSummary && !isRejected && (
                    <div className="text-[11px] font-bold text-cyan-300/95">
                      🎁 {r.rewardSummary}
                    </div>
                  )}
                  {r.parentComment && (
                    <div className="text-[11px] text-amber-200/90">
                      💬「{r.parentComment}」
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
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
