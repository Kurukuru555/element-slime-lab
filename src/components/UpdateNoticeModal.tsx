import React, { useState } from 'react';
import { Sparkles, Swords, Ticket, Timer, MessageCircle, AlertTriangle } from 'lucide-react';
import { APP_VERSION } from '../version';

export const UPDATE_NOTICE_STORAGE_KEY = 'slime_lab_dismissed_update_v2_4';

interface UpdateNoticeModalProps {
  open: boolean;
  onClose: (dontShowAgain: boolean) => void;
}

export const UpdateNoticeModal: React.FC<UpdateNoticeModalProps> = ({ open, onClose }) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-3.5 bg-black/85 backdrop-blur-sm">
      <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl p-4 bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 border-2 border-amber-400/80 shadow-2xl shadow-amber-500/25 space-y-3">
        <div className="text-center space-y-1">
          <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-[11px] font-black shadow">
            <Sparkles className="w-3.5 h-3.5" />
            大型アップデート {APP_VERSION}
          </span>
          <h2 className="text-lg font-black text-white leading-tight">
            元素スライム研究所が<br />超パワーアップしたぞ！！
          </h2>
        </div>

        <div className="space-y-2 text-xs">
          <div className="p-2.5 rounded-2xl bg-rose-950/45 border border-rose-400/45 flex items-start gap-2.5">
            <Swords className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-black text-amber-200">⚔️ 9大ボスバトル新登場！</div>
              <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                図鑑に集めたスライム＆メカの<strong>3属性パワー</strong>で、Lv.10ごとの強敵ボスとRPGオートバトル！（1日3回無料）
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-amber-950/40 border border-amber-400/45 flex items-start gap-2.5">
            <Ticket className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-black text-amber-200">🎟️ バトルチケット実装！</div>
              <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                ミッション・勉強・ゲームタイマー・テストで<strong>20%の確率</strong>（テスト100点は確定！）でゲット！3回使い切っても追加でボスに挑めるぞ！
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-cyan-950/45 border border-cyan-400/45 flex items-start gap-2.5">
            <Timer className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-black text-cyan-200">⏱️ タイマー専用タブが誕生！</div>
              <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                下のメニューに<strong>「タイマー」タブ</strong>が追加！ゲームタイマーは1回きり最大30分の延長スライダー付き！
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-emerald-950/40 border border-emerald-400/40 flex items-start gap-2.5">
            <MessageCircle className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-black text-emerald-200">💬 家族ミニチャット＆元素道場強化！</div>
              <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                「きろく」タブでおうちの人と会話できるよ！元素クイズには説明クイズ＆完全マスター抜き打ち復習も追加！
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-2xl bg-fuchsia-950/45 border border-fuchsia-400/45 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-fuchsia-300 shrink-0 mt-0.5" />
            <div>
              <div className="font-black text-fuchsia-200">👀 スマホ見すぎ監視スライムに注意！</div>
              <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                5分以上つづけて画面を見ていると怖いスライムが現れてゴールドを狙うぞ！（タイマータブ中は安全！）
              </p>
            </div>
          </div>
        </div>

        <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
            className="w-4 h-4 accent-amber-400"
          />
          <span>次回からこのお知らせを表示しない</span>
        </label>

        <button
          type="button"
          onClick={() => onClose(dontShowAgain)}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition"
        >
          🚀 わかった！研究所へGO！
        </button>
      </div>
    </div>
  );
};
