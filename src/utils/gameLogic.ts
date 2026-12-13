import { ElementId, FacilityId, InventoryItem, LabRank, RecipeItem, SeasonBonus } from '../types/game';
import { BASIC_ELEMENTS, INTERMEDIATE_ELEMENTS, RARE_ELEMENTS } from '../data/elements';
import { LAB_RANKS, MAX_LAB_LEVEL, SEASON_BONUSES, getMinXpForLevel } from '../data/labData';
import { RECIPES } from '../data/recipes';

export interface TimeMultiplierInfo {
  hourFloat: number;
  multiplier: number;
  isSleepTime: boolean;
  label: string;
  colorClass: string;
  timeText: string;
}

/**
 * 時間帯による報酬倍率カーブ:
 * - 6:00 〜 17:00: 2.00倍（ピークタイム）
 * - 17:00 〜 21:00: 2.00倍 → 1.00倍 へ線形減衰
 * - 21:00 〜 22:00: 1.00倍 → 0.00倍 へ急減衰
 * - 22:00 〜 翌5:59: 0.00倍（おやすみタイム：実験・ミッション受付停止）
 */
export function getTimeMultiplierInfo(overrideHourFloat: number | null): TimeMultiplierInfo {
  let hourFloat: number;
  if (overrideHourFloat !== null) {
    hourFloat = overrideHourFloat;
  } else {
    const now = new Date();
    hourFloat = now.getHours() + now.getMinutes() / 60;
  }

  const hh = Math.floor(hourFloat) % 24;
  const mm = Math.floor((hourFloat - Math.floor(hourFloat)) * 60);
  const timeText = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  if (hourFloat >= 6 && hourFloat < 17) {
    return {
      hourFloat,
      multiplier: 2.0,
      isSleepTime: false,
      label: 'ゴールデン実験タイム！',
      colorClass: 'text-emerald-300',
      timeText,
    };
  }

  if (hourFloat >= 17 && hourFloat < 21) {
    const ratio = (hourFloat - 17) / 4; // 0..1
    const multiplier = Math.max(1.0, Number((2.0 - ratio * 1.0).toFixed(2)));
    return {
      hourFloat,
      multiplier,
      isSleepTime: false,
      label: '夕方ダウン中（早めがおトク！）',
      colorClass: 'text-amber-300',
      timeText,
    };
  }

  if (hourFloat >= 21 && hourFloat < 22) {
    const ratio = hourFloat - 21; // 0..1
    const multiplier = Math.max(0.05, Number((1.0 - ratio * 1.0).toFixed(2)));
    return {
      hourFloat,
      multiplier,
      isSleepTime: false,
      label: 'もうすぐおやすみ急降下！',
      colorClass: 'text-rose-400',
      timeText,
    };
  }

  return {
    hourFloat,
    multiplier: 0.0,
    isSleepTime: true,
    label: 'おやすみタイム（22:00〜5:59）',
    colorClass: 'text-indigo-300',
    timeText,
  };
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentSeasonBonus(): SeasonBonus {
  const month = new Date().getMonth() + 1;
  return SEASON_BONUSES.find((s) => s.month === month) ?? SEASON_BONUSES[0];
}

/**
 * 日替わり高値買取（毎日2つの固有レシピが1.5倍になる）
 */
export function getDailyHotRecipeIds(): string[] {
  const today = getTodayKey();
  let hash = 0;
  for (let i = 0; i < today.length; i++) {
    hash = (hash * 31 + today.charCodeAt(i)) >>> 0;
  }
  const idx1 = hash % RECIPES.length;
  const idx2 = (hash * 7 + 13) % RECIPES.length;
  const second = idx2 === idx1 ? (idx1 + 1) % RECIPES.length : idx2;
  return [RECIPES[idx1].id, RECIPES[second].id];
}

export function getIsotopeChance(microscopeLevel: number): number {
  return Math.min(0.25, 0.03 + microscopeLevel * 0.015);
}

export interface PriceBreakdown {
  finalPrice: number;
  isHotDeal: boolean;
  isSeasonBoosted: boolean;
  isDusty: boolean;
  isIsotope: boolean;
}

export function calculateSellPrice(
  item: Pick<InventoryItem, 'recipeId' | 'basePrice' | 'primaryElement' | 'isIsotope'>,
  facilities: Record<FacilityId, number>,
  isDusty: boolean,
  dailyHotIds: string[],
  season: SeasonBonus
): PriceBreakdown {
  // 加算式バフ（上限1.65倍）で転売不可を数学的に保証しつつ、通常売値を0.50倍へ回復
  let bonus = 0;

  // 黄金けんび鏡: +3% per level (max +30%)
  bonus += facilities.microscope * 0.03;

  // 宇宙ラボ拡張: +5% per level (max +50%)
  bonus += facilities.spaceLab * 0.05;

  // キラキラ同位体: +100%
  if (item.isIsotope) {
    bonus += 1.0;
  }

  // 月替わりシーズンボーナス: +20%
  const isSeasonBoosted = season.boostedElements.includes(item.primaryElement);
  if (isSeasonBoosted) {
    bonus += 0.2;
  }

  // 日替わり高値買取: +30%
  const isHotDeal = dailyHotIds.includes(item.recipeId);
  if (isHotDeal) {
    bonus += 0.3;
  }

  let mult = 0.5 * (1 + bonus);

  // 放置ペナルティ（ホコリだらけ）: 20%ダウン
  if (isDusty) {
    mult *= 0.8;
  }

  return {
    finalPrice: Math.max(10, Math.round(item.basePrice * mult)),
    isHotDeal,
    isSeasonBoosted,
    isDusty,
    isIsotope: item.isIsotope,
  };
}

export function getLabRank(xp: number): {
  current: LabRank;
  next: LabRank | null;
  progressPercent: number;
} {
  let level = 1;
  for (let lv = 2; lv <= MAX_LAB_LEVEL; lv++) {
    if (xp >= getMinXpForLevel(lv)) {
      level = lv;
    } else {
      break;
    }
  }

  let titleEntry = LAB_RANKS[0];
  for (const r of LAB_RANKS) {
    if (level >= r.level) {
      titleEntry = r;
    }
  }

  const current: LabRank = {
    level,
    title: titleEntry.title,
    minXp: getMinXpForLevel(level),
    badge: titleEntry.badge,
  };

  if (level >= MAX_LAB_LEVEL) {
    return { current, next: null, progressPercent: 100 };
  }

  const nextLevel = level + 1;
  let nextTitleEntry = titleEntry;
  for (const r of LAB_RANKS) {
    if (nextLevel >= r.level) {
      nextTitleEntry = r;
    }
  }

  const next: LabRank = {
    level: nextLevel,
    title:
      nextTitleEntry.level === nextLevel
        ? `Lv.${nextLevel} ${nextTitleEntry.title}`
        : `Lv.${nextLevel}`,
    minXp: getMinXpForLevel(nextLevel),
    badge: nextTitleEntry.badge,
  };

  const span = Math.max(1, next.minXp - current.minXp);
  const gained = xp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return { current, next, progressPercent };
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function rollMissionElements(
  baseCount: number,
  synthesizerLevel: number,
  timeMultiplier: number
): Partial<Record<ElementId, number>> {
  const synthBonus = Math.floor(synthesizerLevel / 2);
  const totalCount = Math.max(1, Math.round((baseCount + synthBonus) * timeMultiplier));
  const result: Partial<Record<ElementId, number>> = {};

  for (let i = 0; i < totalCount; i++) {
    // Synthesizer Lv.5+ gives a 20% chance per drop to get an intermediate element
    const pool =
      synthesizerLevel >= 5 && Math.random() < 0.2 ? INTERMEDIATE_ELEMENTS : BASIC_ELEMENTS;
    const picked = pickRandom(pool);
    result[picked] = (result[picked] ?? 0) + 1;
  }
  return result;
}

export interface TestRewardResult {
  tier: 'perfect' | 'great' | 'pass' | 'retry';
  elements: Partial<Record<ElementId, number>>;
  xp: number;
  message: string;
}

export function rollTestRewards(score: number, timeMultiplier: number): TestRewardResult {
  const mult = Math.max(1, timeMultiplier);

  if (score === 100) {
    const elements: Partial<Record<ElementId, number>> = {};
    // 100点: 超レア元素を2〜3個＋中級1個！
    const rareCount = mult >= 1.5 ? 3 : 2;
    for (let i = 0; i < rareCount; i++) {
      const r = pickRandom(RARE_ELEMENTS);
      elements[r] = (elements[r] ?? 0) + 1;
    }
    const mid = pickRandom(INTERMEDIATE_ELEMENTS);
    elements[mid] = (elements[mid] ?? 0) + 1;

    return {
      tier: 'perfect',
      elements,
      xp: Math.round(120 * mult),
      message: '💯 100点満点すごい！！超レア元素を大放出したぞ！！',
    };
  }

  if (score >= 90) {
    const elements: Partial<Record<ElementId, number>> = {};
    const count = mult >= 1.5 ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const el = pickRandom(INTERMEDIATE_ELEMENTS);
      elements[el] = (elements[el] ?? 0) + 1;
    }
    return {
      tier: 'great',
      elements,
      xp: Math.round(70 * mult),
      message: '🌟 90点以上バッチリ！レアな中級元素をゲットしたぞ！',
    };
  }

  if (score >= 80) {
    const elements: Partial<Record<ElementId, number>> = {};
    const count = mult >= 1.5 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const el = pickRandom(BASIC_ELEMENTS);
      elements[el] = (elements[el] ?? 0) + 1;
    }
    return {
      tier: 'pass',
      elements,
      xp: Math.round(45 * mult),
      message: '👍 80点以上クリア！基本元素セットを受け取ったよ！',
    };
  }

  return {
    tier: 'retry',
    elements: {},
    xp: 0,
    message: '80点未満はアイテムなし！まちがい直しをして次は80点以上を目指そう！',
  };
}

export function isDustyByTimestamp(lastExperimentAt: number | null): boolean {
  if (!lastExperimentAt) return false;
  const elapsedMs = Date.now() - lastExperimentAt;
  return elapsedMs >= 48 * 60 * 60 * 1000;
}
