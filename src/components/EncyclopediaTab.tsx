import React, { useState } from 'react';
import { Atom, BookOpen, Sparkles, X, Lock } from 'lucide-react';
import { ElementId, GameState, RecipeItem } from '../types/game';
import { ELEMENT_LIST, ELEMENTS, MINI_PERIODIC_POSITIONS } from '../data/elements';
import { RECIPES } from '../data/recipes';
import { sound } from '../utils/sound';

interface EncyclopediaTabProps {
  state: GameState;
}

export const EncyclopediaTab: React.FC<EncyclopediaTabProps> = ({ state }) => {
  const [selectedElement, setSelectedElement] = useState<ElementId | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeItem | null>(null);
  const [filter, setFilter] = useState<'all' | 'discovered' | 'isotope'>('all');

  const discoveredNormalCount = Object.values(state.discoveredRecipes).filter((v) => v.normal).length;
  const discoveredIsotopeCount = Object.values(state.discoveredRecipes).filter((v) => v.isotope).length;
  const totalSlots = RECIPES.length * 2;
  const filledSlots = discoveredNormalCount + discoveredIsotopeCount;

  const filteredRecipes = RECIPES.filter((r) => {
    const entry = state.discoveredRecipes[r.id];
    if (filter === 'discovered') return Boolean(entry?.normal || entry?.isotope);
    if (filter === 'isotope') return Boolean(entry?.isotope);
    return true;
  });

  // Build 6x8 mini periodic table grid
  const gridCells: (ElementId | null)[][] = Array.from({ length: 6 }, () =>
    Array.from({ length: 8 }, () => null)
  );
  ELEMENT_LIST.forEach((el) => {
    const pos = MINI_PERIODIC_POSITIONS[el.id];
    if (pos) {
      gridCells[pos.row - 1][pos.col - 1] = el.id;
    }
  });

  const activeEl = selectedElement ? ELEMENTS[selectedElement] : null;

  return (
    <div className="px-3 pt-3 space-y-4">
      {/* ミニ元素周期表ビュー */}
      <section className="rounded-3xl p-3.5 bg-slate-900/95 border border-cyan-500/35 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-black text-cyan-200 flex items-center gap-1.5">
            <Atom className="w-4 h-4 text-cyan-400" />
            ミニ元素周期表
          </h2>
          <span className="text-[11px] font-bold text-cyan-300">
            発見 {state.discoveredElements.length} / {ELEMENT_LIST.length}
          </span>
        </div>
        <p className="text-[11px] text-slate-400 mb-2.5">
          元素カードをタップすると、原子番号・ひみつ・身近な使い道が読めるよ！
        </p>

        <div className="grid grid-cols-8 gap-1">
          {gridCells.flatMap((row, rIdx) =>
            row.map((elId, cIdx) => {
              if (!elId) {
                return <div key={`${rIdx}-${cIdx}`} className="aspect-square" />;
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
                  className={`aspect-square rounded-lg border flex flex-col items-center justify-center p-0.5 transition active:scale-95 ${
                    isDiscovered
                      ? `bg-gradient-to-b ${el.bgGradient} ${el.borderColor} text-white shadow-sm`
                      : 'bg-slate-950/70 border-slate-800 text-slate-600'
                  }`}
                >
                  <span className="text-[8px] font-mono leading-none opacity-80">
                    {el.atomicNumber}
                  </span>
                  <span className="text-xs font-black leading-tight">{el.symbol}</span>
                </button>
              );
            })
          )}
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
