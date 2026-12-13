import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, X, Atom, Zap } from 'lucide-react';
import { SynthesisOutcome } from '../hooks/useGameState';

interface SynthesisModalProps {
  outcome: SynthesisOutcome | null;
  onClose: () => void;
}

export const SynthesisModal: React.FC<SynthesisModalProps> = ({ outcome, onClose }) => {
  useEffect(() => {
    if (!outcome) return;
    const isBig = outcome.item.isIsotope || outcome.wasHighPressureUpgrade || outcome.recipe.rarity >= 4;
    confetti({
      particleCount: isBig ? 110 : 55,
      spread: isBig ? 95 : 70,
      origin: { y: 0.55 },
      colors: outcome.item.isIsotope
        ? ['#facc15', '#f472b6', '#22d3ee', '#ffffff']
        : ['#22d3ee', '#34d399', '#a78bfa', '#fbbf24'],
    });
  }, [outcome]);

  if (!outcome) return null;

  const {
    item,
    recipe,
    isNewDiscovery,
    isNewIsotopeDiscovery,
    wasHighPressureUpgrade,
    xpGained,
    discoveryBonusGold,
  } = outcome;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-sm rounded-3xl p-5 border-2 shadow-2xl overflow-hidden ${
          item.isIsotope
            ? 'holo-card border-yellow-300 shadow-yellow-400/30'
            : 'bg-gradient-to-b from-slate-900 to-[#0a132c] border-cyan-400/70 shadow-cyan-500/25'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 閃光エフェクト */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-48 h-48 rounded-full bg-cyan-300/60 blur-2xl animate-flash-burst" />
        </div>

        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800/80 border border-slate-600 flex items-center justify-center text-slate-300 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        {/* バッジ群 */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2">
          {item.isIsotope && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-gradient-to-r from-yellow-400 via-pink-400 to-cyan-400 text-slate-950 flex items-center gap-1 shadow">
              <Sparkles className="w-3.5 h-3.5" />
              ✨ キラキラ同位体（売値2.5倍）
            </span>
          )}
          {wasHighPressureUpgrade && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-fuchsia-500 text-white flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />
              超高圧ミラクル変化！
            </span>
          )}
          {isNewDiscovery && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-400 text-slate-950">
              NEW! 図鑑登録
            </span>
          )}
          {!isNewDiscovery && isNewIsotopeDiscovery && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-300 text-slate-950">
              NEW! キラ図鑑登録
            </span>
          )}
        </div>

        {/* アイコンと名前 */}
        <div className="text-center my-3">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-slate-950/70 border border-cyan-400/40 text-6xl shadow-inner animate-float-slow">
            {item.emoji}
          </div>
          <div className="mt-2 inline-block px-2.5 py-0.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-xs font-mono font-bold text-cyan-200">
            {recipe.formula}
          </div>
          <h2 className="mt-1.5 text-xl font-black text-white leading-snug">
            {item.isIsotope ? `✨ ${item.name}` : item.name}
          </h2>
          <div className="mt-1 flex items-center justify-center gap-2 text-xs">
            <span className="text-amber-300 font-bold">
              {'★'.repeat(recipe.rarity)}
              <span className="text-slate-600">{'★'.repeat(5 - recipe.rarity)}</span>
            </span>
            <span className="text-slate-400">|</span>
            <span className="text-emerald-300 font-bold">+{xpGained} XP</span>
          </div>
          {discoveryBonusGold > 0 && (
            <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300 text-xs font-black text-amber-200">
              🎉 新発見ボーナス +{discoveryBonusGold.toLocaleString()} G！
            </div>
          )}
        </div>

        {/* 科学・物理の一言解説 */}
        <div className="mt-3 p-3.5 rounded-2xl bg-slate-950/80 border border-cyan-500/30 text-left">
          <div className="text-[11px] font-black text-cyan-300 flex items-center gap-1 mb-1">
            <Atom className="w-3.5 h-3.5" />
            ハカセの科学メモ
          </div>
          <p className="text-sm text-slate-100 leading-relaxed">{recipe.scienceNote}</p>
        </div>

        <button
          onClick={onClose}
          className="mt-4 w-full py-3 rounded-2xl font-black text-slate-950 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 active:scale-[0.98] transition shadow-lg shadow-cyan-500/25"
        >
          すごい！コレクションにしまう
        </button>
      </div>
    </div>
  );
};
