import React, { useState } from 'react';
import { Atom, BookOpen, Sparkles, X, Lock, Search } from 'lucide-react';
import { CreationCategory, ElementId, GameState, RecipeItem } from '../types/game';
import { ELEMENT_LIST, ELEMENTS } from '../data/elements';
import { RECIPES } from '../data/recipes';
import { BATTLE_STAT_META, getRecipeBattleStat } from '../data/bosses';
import { sound } from '../utils/sound';

interface EncyclopediaTabProps {
  state: GameState;
  onOpenQuizDojo: () => void;
}

export const EncyclopediaTab: React.FC<EncyclopediaTabProps> = ({ state, onOpenQuizDojo }) => {
  const [selectedElement, setSelectedElement] = useState<ElementId | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [filter, setFilter] = useState<'all' | 'discovered' | 'isotope'>('all');
  const [catFilter, setCatFilter] = useState<'all' | CreationCategory>('all');
  const [dexSearch, setDexSearch] = useState('');

  const discoveredNormalCount = Object.values(state.discoveredRecipes).filter((v) => v.normal).length;
  const discoveredIsotopeCount = Object.values(state.discoveredRecipes).filter((v) => v.isotope).length;
  const totalSlots = RECIPES.length * 2;
  const filledSlots = discoveredNormalCount + discoveredIsotopeCount;

  const filteredRecipes = RECIPES.filter((r) => {
    const entry = state.discoveredRecipes[r.id];
    if (filter === 'discovered' && !(entry?.normal || entry?.isotope)) return false;
    if (filter === 'isotope' && !entry?.isotope) return false;
    if (catFilter !== 'all' && r.category !== catFilter) return false;
    const q = dexSearch.trim().toLowerCase();
    if (q) {
      const hit =
        r.name.toLowerCase().includes(q) ||
        r.formula.toLowerCase().includes(q) ||
        r.ingredients[0].toLowerCase().includes(q) ||
        r.ingredients[1].toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  // Build full 9x18 periodic table grid (rows 1..7 + Lanthanides row 8 + Actinides row 9)
  const gridCells: (ElementId | null)[][] = Array.from({ length: 9 }, () =>
    Array.from({ length: 18 }, () => null)
  );
  ELEMENT_LIST.forEach((el) => {
    if (el.period >= 1 && el.period <= 9 && el.group >= 1 && el.group <= 18) {
      gridCells[el.period - 1][el.group - 1] = el.id;
    }
  });

  const activeEl = selectedElement ? ELEMENTS[selectedElement] : null;
  const elementCompPct = Math.round((state.discoveredElements.length / ELEMENT_LIST.length) * 100);
  const symbolMasterCount = Object.values(state.elementMastery ?? {}).filter(
    (m) => m.symbolCorrect >= 3
  ).length;
  const fullMasterCount = Object.values(state.elementMastery ?? {}).filter(
    (m) => m.symbolCorrect >= 3 && m.numberCorrect >= 3
  ).length;

  return (
    <div className="px-3 pt-3 space-y-4">
      {/* 元素問題モード（道場）起動カード */}
      <section className="rounded-3xl p-4 bg-gradient-to-r from-cyan-950/80 via-indigo-950/80 to-fuchsia-950/70 border border-cyan-400/50 shadow-xl flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-black text-white flex items-center gap-1.5">
            ⚡ 元素問題モード（クイズ道場）
          </div>
          <p className="text-[11px] text-cyan-200/90 mt-0.5 leading-snug">
            まずは記号を3回クリア → 覚えた元素は<strong>原子番号</strong>にも挑戦！
          </p>
          <div className="mt-1.5 flex items-center gap-2 text-[10px] font-bold">
            <span className="text-cyan-300">🌟 記号済 {symbolMasterCount}/118</span>
            <span className="text-amber-300">👑 番号まで {fullMasterCount}/118</span>
          </div>
        </div>
        <button
          onClick={() => {
            sound.playTap();
            onOpenQuizDojo();
          }}
          className="shrink-0 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black text-xs shadow-lg active:scale-95 transition"
        >
          挑戦する！
        </button>
      </section>

      {/* 本格・全118元素周期表ビュー */}
      <section className="rounded-3xl p-3.5 bg-slate-900/95 border border-cyan-500/35 shadow-lg">
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-sm font-black text-cyan-200 flex items-center gap-1.5">
            <Atom className="w-4 h-4 text-cyan-400" />
            全118元素・周期表
          </h2>
          <span className="text-[11px] font-bold text-cyan-300 tabular-nums">
            発見 {state.discoveredElements.length} / {ELEMENT_LIST.length} ({elementCompPct}%)
          </span>
        </div>

        <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden mb-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-fuchsia-400 transition-all duration-500"
            style={{ width: `${elementCompPct}%` }}
          />
        </div>

        <p className="text-[10px] text-slate-400 mb-2">
          ← 左右にスクロールして全118元素が見られるよ！タップすると原子番号・ひみつが読めるぞ！
        </p>

        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div className="min-w-[680px] space-y-1">
            {gridCells.map((row, rIdx) => (
              <React.Fragment key={rIdx}>
                {rIdx === 7 && (
                  <div className="h-2 flex items-center text-[9px] text-pink-300/80 font-bold pl-1">
                    ▼ ランタノイド (57〜71) ／ アクチノイド (89〜103)
                  </div>
                )}
                <div
                  className="grid gap-0.5"
                  style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
                >
                  {row.map((elId, cIdx) => {
                    if (!elId) {
                      if (rIdx === 5 && cIdx === 2) {
                        return (
                          <div
                            key={`${rIdx}-${cIdx}`}
                            className="h-9 rounded bg-pink-500/15 border border-pink-400/30 flex items-center justify-center text-[8px] font-bold text-pink-300"
                          >
                            57-71
                          </div>
                        );
                      }
                      if (rIdx === 6 && cIdx === 2) {
                        return (
                          <div
                            key={`${rIdx}-${cIdx}`}
                            className="h-9 rounded bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-[8px] font-bold text-rose-300"
                          >
                            89-103
                          </div>
                        );
                      }
                      return <div key={`${rIdx}-${cIdx}`} className="h-9" />;
                    }
                    const el = ELEMENTS[elId];
                    const isDiscovered = state.discoveredElements.includes(elId);
                    return (
                      <button
                        key={elId}
                        onClick={() => {
                          sound.playTap();
                          setSelectedElement(elId);
                        }}
                        className={`h-9 rounded border flex flex-col items-center justify-center px-0.5 transition active:scale-95 ${
                          isDiscovered
                            ? `bg-gradient-to-b ${el.bgGradient} ${el.borderColor} text-white shadow-sm`
                            : 'bg-slate-950/75 border-slate-800 text-slate-500 hover:border-slate-600'
                        }`}
                      >
                        <span className="text-[7px] font-mono leading-none opacity-80">
                          {el.atomicNumber}
                        </span>
                        <span className="text-[11px] font-black leading-tight">{el.symbol}</span>
                      </button>
                    );
                  })}
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* スライム・メカ図鑑 */}
      <section className="rounded-3xl p-3.5 bg-slate-900/95 border border-slate-700/80 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-white flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            スライム・メカ大図鑑
          </h2>
          <span className="text-[11px] font-bold text-emerald-300">
            達成 {filledSlots} / {totalSlots}（通常{discoveredNormalCount}・✨{discoveredIsotopeCount}）
          </span>
        </div>

        {/* 検索＆カテゴリフィルタ */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={dexSearch}
            onChange={(e) => setDexSearch(e.target.value)}
            placeholder="名前や元素記号でさがす（例: ロボ, Au, ダイヤ）"
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
          />
        </div>

        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'all', label: '全種類' },
            { id: 'slime', label: '💧スライム' },
            { id: 'mecha', label: '🤖メカ' },
            { id: 'crystal', label: '💎結晶' },
            { id: 'cosmic', label: '🌌宇宙' },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => {
                sound.playTap();
                setCatFilter(c.id as typeof catFilter);
              }}
              className={`py-1 rounded-lg text-[10px] font-black border transition ${
                catFilter === c.id
                  ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                  : 'bg-slate-950/70 text-slate-300 border-slate-800'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* フィルタ */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'all', label: `ぜんぶ (${RECIPES.length})` },
            { id: 'discovered', label: `発見済 (${Object.keys(state.discoveredRecipes).length})` },
            { id: 'isotope', label: `✨キラ (${discoveredIsotopeCount})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => {
                sound.playTap();
                setFilter(f.id as typeof filter);
              }}
              className={`py-1.5 rounded-xl text-[11px] font-bold border transition ${
                filter === f.id
                  ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                  : 'bg-slate-950/70 text-slate-300 border-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* カードグリッド */}
        <div className="grid grid-cols-3 gap-2">
          {filteredRecipes.map((r) => {
            const entry = state.discoveredRecipes[r.id];
            const isFound = Boolean(entry?.normal || entry?.isotope);
            const hasIsotope = Boolean(entry?.isotope);
            const bStat = getRecipeBattleStat(r);
            const bMeta = BATTLE_STAT_META[bStat.type];
            const statTotal = bStat.baseValue + (hasIsotope ? bStat.isotopeBonus : 0);

            return (
              <button
                key={r.id}
                onClick={() => {
                  sound.playTap();
                  setSelectedRecipe(r);
                }}
                className={`relative p-2.5 rounded-2xl border text-center flex flex-col items-center justify-between min-h-[112px] transition active:scale-95 ${
                  hasIsotope
                    ? 'holo-card border-yellow-300/70'
                    : isFound
                    ? 'bg-slate-950/85 border-cyan-500/35 hover:border-cyan-400'
                    : 'bg-slate-950/50 border-slate-800/90 opacity-65'
                }`}
              >
                {hasIsotope && (
                  <span className="absolute top-1.5 right-1.5 text-[10px] text-yellow-300">
                    ✨
                  </span>
                )}
                <div className={`text-3xl mt-0.5 ${isFound ? '' : 'grayscale brightness-0 invert-[0.2]'}`}>
                  {isFound ? r.emoji : '❓'}
                </div>
                <div className="w-full mt-1">
                  <div className="text-[10px] font-black text-white leading-tight line-clamp-2">
                    {isFound ? r.name : '？？？'}
                  </div>
                  <div className="text-[9px] font-mono text-cyan-300/80 mt-0.5">
                    {isFound
                      ? r.formula
                      : `${r.ingredients[0]} + ${r.ingredients[1]}${r.pressMinLevel ? ' (超高圧)' : ''}`}
                  </div>
                  <div className={`text-[9px] font-black mt-0.5 ${bMeta.colorClass}`}>
                    {bMeta.emoji}+{statTotal}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 元素詳細モーダル */}
      {activeEl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedElement(null)}
        >
          <div
            className={`w-full max-w-sm rounded-3xl p-5 border-2 bg-slate-900 ${activeEl.borderColor} shadow-2xl relative`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedElement(null)}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3.5">
              <div
                className={`w-18 h-18 rounded-2xl border bg-gradient-to-br ${activeEl.bgGradient} ${activeEl.borderColor} flex flex-col items-center justify-center shrink-0 p-2`}
              >
                <span className="text-[10px] font-mono text-slate-200">
                  No.{activeEl.atomicNumber}
                </span>
                <span className="text-3xl font-black text-white leading-none">
                  {activeEl.symbol}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300">
                  {activeEl.categoryLabel}
                </span>
                <h3 className="text-xl font-black text-white mt-1">
                  {activeEl.icon} {activeEl.name}
                </h3>
                <p className="text-xs text-slate-400">よみかた：{activeEl.reading}</p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
                <div className="font-black text-cyan-300 mb-1">💡 元素のひみつ</div>
                <p className="text-slate-100 leading-relaxed">{activeEl.trivia}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
                <div className="font-black text-emerald-300 mb-1">🌍 身近なつかわれ方</div>
                <p className="text-slate-100 leading-relaxed">{activeEl.realWorldUse}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* レシピ詳細モーダル */}
      {selectedRecipe && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedRecipe(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-5 border-2 border-cyan-400/60 bg-slate-900 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedRecipe(null)}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>

            {(() => {
              const entry = state.discoveredRecipes[selectedRecipe.id];
              const isFound = Boolean(entry?.normal || entry?.isotope);

              return (
                <div className="text-center">
                  <div className="text-5xl my-2">{isFound ? selectedRecipe.emoji : '❓'}</div>
                  <h3 className="text-lg font-black text-white">
                    {isFound ? selectedRecipe.name : 'まだ発見されていない物質'}
                  </h3>
                  <div className="mt-1 flex items-center justify-center gap-1.5 text-xs">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-800 font-mono text-cyan-300">
                      レシピ：{selectedRecipe.ingredients[0]} ＋ {selectedRecipe.ingredients[1]}
                    </span>
                    {selectedRecipe.pressMinLevel && (
                      <span className="px-2 py-0.5 rounded-lg bg-fuchsia-500/20 text-fuchsia-300 font-bold">
                        プレス機Lv.{selectedRecipe.pressMinLevel}+
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-center gap-2 text-xs">
                    <span
                      className={`px-2.5 py-1 rounded-xl border font-bold ${
                        entry?.normal
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      通常版：{entry?.normal ? '発見済' : '未発見'}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-xl border font-bold flex items-center gap-1 ${
                        entry?.isotope
                          ? 'bg-yellow-400/20 border-yellow-300 text-yellow-200'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      キラ版：{entry?.isotope ? '発見済' : '未発見'}
                    </span>
                  </div>

                  <div className="mt-4 p-3.5 rounded-2xl bg-slate-950/85 border border-slate-800 text-left text-xs">
                    {isFound ? (
                      <>
                        <div className="font-black text-cyan-300 mb-1">
                          🔬 科学・物理の解説（{selectedRecipe.formula}）
                        </div>
                        <p className="text-slate-100 leading-relaxed">{selectedRecipe.scienceNote}</p>
                        <div className="mt-2 pt-2 border-t border-slate-800 flex justify-between text-slate-400">
                          <span>基本売値：{selectedRecipe.basePrice.toLocaleString()} G</span>
                          <span>レア度：{'★'.repeat(selectedRecipe.rarity)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-slate-400">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>
                          実験室で <strong>{selectedRecipe.ingredients[0]}</strong> と{' '}
                          <strong>{selectedRecipe.ingredients[1]}</strong> を合成すると解説が読めるよ！
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
