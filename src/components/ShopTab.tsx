import React, { useMemo, useState } from 'react';
import { Coins, TrendingUp, Wrench, ShoppingBag, Sparkles, Flame, Search, Dices } from 'lucide-react';
import { ElementId, FacilityId, GameState } from '../types/game';
import { ELEMENT_LIST, ELEMENTS } from '../data/elements';
import { FACILITIES, getFacilityUpgradeCost } from '../data/labData';
import { RECIPE_BY_ID } from '../data/recipes';
import {
  calculateSellPrice,
  getCurrentSeasonBonus,
  getDailyHotRecipeIds,
} from '../utils/gameLogic';
import confetti from 'canvas-confetti';

interface ShopTabProps {
  state: GameState;
  onSellItem: (uid: string) => number;
  onSellAll: () => { totalEarned: number; count: number };
  onUpgradeFacility: (id: FacilityId) => boolean;
  onBuyElement: (id: ElementId, qty?: number) => boolean;
  onRollGacha: (tier: 'intermediate' | 'rare') => { elementId: ElementId; isNew: boolean } | null;
  onNotify: (msg: string) => void;
}

export const ShopTab: React.FC<ShopTabProps> = ({
  state,
  onSellItem,
  onSellAll,
  onUpgradeFacility,
  onBuyElement,
  onRollGacha,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'sell' | 'facilities' | 'elements'>('sell');
  const [elTierFilter, setElTierFilter] = useState<'all' | 'basic' | 'intermediate' | 'rare'>('all');
  const [elSearch, setElSearch] = useState('');
  const dailyHotIds = useMemo(() => getDailyHotRecipeIds(), []);
  const season = useMemo(() => getCurrentSeasonBonus(), []);

  const filteredShopElements = useMemo(() => {
    const q = elSearch.trim().toLowerCase();
    return ELEMENT_LIST.filter((el) => {
      if (elTierFilter !== 'all' && el.tier !== elTierFilter) return false;
      if (q) {
        return (
          el.symbol.toLowerCase().includes(q) ||
          el.name.toLowerCase().includes(q) ||
          el.reading.includes(q) ||
          String(el.atomicNumber) === q
        );
      }
      return true;
    });
  }, [elTierFilter, elSearch]);

  const totalInventoryValue = useMemo(() => {
    return state.inventory.reduce((sum, item) => {
      const { finalPrice } = calculateSellPrice(
        item,
        state.facilities,
        state.isDusty,
        dailyHotIds,
        season
      );
      return sum + finalPrice;
    }, 0);
  }, [state.inventory, state.facilities, state.isDusty, dailyHotIds, season]);

  return (
    <div className="px-3 pt-3 space-y-3">
      {/* 日替わり高値買取＆月替わりボーナスバナー */}
      <div className="rounded-2xl p-3 bg-gradient-to-r from-amber-500/15 via-fuchsia-500/15 to-cyan-500/15 border border-amber-400/35 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
          <Flame className="w-4 h-4" />
          本日の高値買取（売値 1.5倍！）
        </div>
        <div className="flex flex-wrap gap-1.5">
          {dailyHotIds.map((rid) => {
            const r = RECIPE_BY_ID[rid];
            if (!r) return null;
            return (
              <span
                key={rid}
                className="px-2 py-1 rounded-xl bg-slate-950/80 border border-amber-400/40 text-xs font-bold text-white flex items-center gap-1"
              >
                <span>{r.emoji}</span>
                <span>{r.name}</span>
              </span>
            );
          })}
        </div>
        <div className="text-[11px] text-fuchsia-200 flex items-center gap-1 pt-0.5">
          <span>{season.emoji}</span>
          <span>
            <strong>{season.month}月シーズン：</strong>
            {season.description}
          </span>
        </div>
      </div>

      {/* サブタブ切替 */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-900/90 p-1 rounded-2xl border border-slate-800">
        <button
          onClick={() => setSubTab('sell')}
          className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition ${
            subTab === 'sell'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          出荷 ({state.inventory.length})
        </button>
        <button
          onClick={() => setSubTab('facilities')}
          className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition ${
            subTab === 'facilities'
              ? 'bg-cyan-400 text-slate-950 shadow'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          設備強化
        </button>
        <button
          onClick={() => setSubTab('elements')}
          className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition ${
            subTab === 'elements'
              ? 'bg-fuchsia-400 text-slate-950 shadow'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          元素購入
        </button>
      </div>

      {/* 出荷（売却）リスト */}
      {subTab === 'sell' && (
        <div className="space-y-2.5">
          {state.inventory.length > 0 && (
            <button
              onClick={() => {
                const { totalEarned, count } = onSellAll();
                if (count > 0) {
                  onNotify(`${count}体まとめて出荷！ +${totalEarned.toLocaleString()} G ゲット！`);
                }
              }}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black text-sm flex items-center justify-between shadow-lg shadow-amber-500/25 active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" />
                ぜんぶまとめて出荷する（{state.inventory.length}体）
              </span>
              <span className="tabular-nums">+{totalInventoryValue.toLocaleString()} G</span>
            </button>
          )}

          {state.inventory.length === 0 ? (
            <div className="rounded-2xl p-8 bg-slate-900/80 border border-slate-800 text-center space-y-2">
              <div className="text-4xl">📦</div>
              <p className="text-sm font-bold text-slate-200">出荷できるスライムがまだいないよ</p>
              <p className="text-xs text-slate-400">
                「実験室」タブで元素を2つ混ぜて、新しいスライムやメカを生み出そう！
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {state.inventory.map((item) => {
                const priceInfo = calculateSellPrice(
                  item,
                  state.facilities,
                  state.isDusty,
                  dailyHotIds,
                  season
                );
                return (
                  <div
                    key={item.uid}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                      item.isIsotope
                        ? 'holo-card border-yellow-300/70'
                        : 'bg-slate-900/90 border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-950/80 border border-slate-700 flex items-center justify-center text-2xl shrink-0">
                        {item.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate flex items-center gap-1">
                          {item.isIsotope && <Sparkles className="w-3.5 h-3.5 text-yellow-300 shrink-0" />}
                          <span className="truncate">{item.name}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-cyan-300">
                            {item.formula}
                          </span>
                          {priceInfo.isIsotope && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-yellow-400/25 text-yellow-200">
                              キラ2.5x
                            </span>
                          )}
                          {priceInfo.isHotDeal && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200">
                              高値1.5x
                            </span>
                          )}
                          {priceInfo.isSeasonBoosted && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-fuchsia-500/30 text-fuchsia-200">
                              季節1.2x
                            </span>
                          )}
                          {priceInfo.isDusty && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200">
                              ホコリ-20%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        const earned = onSellItem(item.uid);
                        if (earned > 0) {
                          onNotify(`${item.name} を ${earned.toLocaleString()} G で出荷したよ！`);
                        }
                      }}
                      className="shrink-0 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs tabular-nums active:scale-95 transition"
                    >
                      {priceInfo.finalPrice.toLocaleString()} G
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 設備アップグレード */}
      {subTab === 'facilities' && (
        <div className="space-y-2.5">
          {FACILITIES.map((fac) => {
            const lv = state.facilities[fac.id];
            const isMax = lv >= fac.maxLevel;
            const cost = getFacilityUpgradeCost(fac, lv);
            const canAfford = state.gold >= cost;

            return (
              <div
                key={fac.id}
                className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-700/80 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${fac.accentColor} flex items-center justify-center text-2xl shadow-md shrink-0`}
                    >
                      {fac.emoji}
                    </div>
                    <div>
                      <div className="text-sm font-black text-white flex items-center gap-1.5">
                        {fac.name}
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-lg bg-slate-800 text-cyan-300">
                          Lv.{lv}/{fac.maxLevel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {fac.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                  <span className="text-[11px] font-bold text-cyan-300">
                    現在：{fac.effectSummary(lv)}
                  </span>
                  <button
                    onClick={() => {
                      if (onUpgradeFacility(fac.id)) {
                        onNotify(`${fac.name} が Lv.${lv + 1} にパワーアップ！`);
                      } else {
                        onNotify('G（お金）がたりないよ！スライムを出荷して貯めよう');
                      }
                    }}
                    disabled={isMax}
                    className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tabular-nums transition active:scale-95 ${
                      isMax
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : canAfford
                        ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isMax ? 'MAX!' : `強化 ${cost.toLocaleString()} G`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 全118元素ショップ＆ガチャ */}
      {subTab === 'elements' && (
        <div className="space-y-3">
          {/* ランダム元素ガチャ（未発見が出やすい！） */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-fuchsia-950/70 via-indigo-950/70 to-cyan-950/70 border border-fuchsia-400/45 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-fuchsia-200 flex items-center gap-1.5">
                <Dices className="w-4 h-4 text-fuchsia-300" />
                未発見が出やすい！元素ガチャ
              </span>
              <span className="text-[10px] text-cyan-300 font-bold">
                全118種コンプに最適
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const res = onRollGacha('intermediate');
                  if (!res) {
                    onNotify('Gがたりないよ！（450 G 必要）');
                    return;
                  }
                  const el = ELEMENTS[res.elementId];
                  if (res.isNew) confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 } });
                  onNotify(
                    `${res.isNew ? '🎉 NEW! ' : ''}${el.icon} No.${el.atomicNumber} ${el.name}(${el.symbol}) をゲット！`
                  );
                }}
                className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-left hover:brightness-110 active:scale-95 transition"
              >
                <div className="text-xs font-black text-white">🎲 中級ガチャ</div>
                <div className="text-[10px] text-cyan-200 mt-0.5">Li・Ti・Ga・Biなど</div>
                <div className="mt-1.5 text-xs font-black text-amber-300 tabular-nums">450 G</div>
              </button>
              <button
                onClick={() => {
                  const res = onRollGacha('rare');
                  if (!res) {
                    onNotify('Gがたりないよ！（1,800 G 必要）');
                    return;
                  }
                  const el = ELEMENTS[res.elementId];
                  if (res.isNew) confetti({ particleCount: 90, spread: 90, origin: { y: 0.6 } });
                  onNotify(
                    `${res.isNew ? '✨ 超レアNEW! ' : ''}${el.icon} No.${el.atomicNumber} ${el.name}(${el.symbol}) をゲット！`
                  );
                }}
                className="p-2.5 rounded-xl bg-fuchsia-500/25 border border-fuchsia-400/60 text-left hover:brightness-110 active:scale-95 transition"
              >
                <div className="text-xs font-black text-white">🌟 超レアガチャ</div>
                <div className="text-[10px] text-fuchsia-200 mt-0.5">Au・U・Nh・Ogなど</div>
                <div className="mt-1.5 text-xs font-black text-amber-300 tabular-nums">1,800 G</div>
              </button>
            </div>
          </div>

          {/* 検索＆フィルタ */}
          <div className="space-y-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={elSearch}
                onChange={(e) => setElSearch(e.target.value)}
                placeholder="118元素を検索（例: ニホニウム, 113, Au, チタン）"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus:border-fuchsia-400"
              />
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'all', label: '全118' },
                { id: 'basic', label: '基本' },
                { id: 'intermediate', label: '中級' },
                { id: 'rare', label: '超レア' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setElTierFilter(t.id as typeof elTierFilter)}
                  className={`py-1.5 rounded-xl text-[11px] font-black border transition ${
                    elTierFilter === t.id
                      ? 'bg-fuchsia-400 text-slate-950 border-fuchsia-300'
                      : 'bg-slate-900 text-slate-300 border-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {filteredShopElements.map((el) => {
              if (!el.shopPrice) return null;
              const canAfford = state.gold >= el.shopPrice;
              const owned = state.elements[el.id] ?? 0;

              return (
                <div
                  key={el.id}
                  className={`p-3 rounded-2xl border bg-gradient-to-b ${el.bgGradient} ${el.borderColor} flex flex-col justify-between gap-2`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-slate-300 truncate">
                        No.{el.atomicNumber} ・ {el.categoryLabel}
                      </div>
                      <div className="text-base font-black text-white flex items-center gap-1">
                        <span>{el.icon}</span>
                        <span>{el.symbol}</span>
                        <span className="text-xs font-bold text-slate-200 truncate">{el.name}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-lg bg-slate-950/75 text-cyan-200 shrink-0">
                      所持 {owned}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      if (onBuyElement(el.id, 1)) {
                        onNotify(`${el.icon} ${el.name}(${el.symbol}) を1個ゲット！`);
                      } else {
                        onNotify('Gがたりないよ！');
                      }
                    }}
                    className={`w-full py-2 rounded-xl text-xs font-black tabular-nums transition active:scale-95 ${
                      canAfford
                        ? 'bg-slate-950/90 hover:bg-slate-900 text-amber-300 border border-amber-400/50'
                        : 'bg-slate-950/50 text-slate-500 border border-slate-800'
                    }`}
                  >
                    買う {el.shopPrice.toLocaleString()} G
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
