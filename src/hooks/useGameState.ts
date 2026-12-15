import { useCallback, useEffect, useState } from 'react';
import {
  ElementId,
  FacilityId,
  GameState,
  InventoryItem,
  MissionMaster,
  RecipeItem,
  StudyMode,
  TestSubject,
} from '../types/game';
import { ELEMENT_LIST, ELEMENTS, INTERMEDIATE_ELEMENTS, RARE_ELEMENTS } from '../data/elements';
import { ACHIEVEMENTS, FACILITIES, getFacilityUpgradeCost } from '../data/labData';
import { BOSSES, MAX_BOSS_BATTLES_PER_DAY } from '../data/bosses';
import { resolveRecipe } from '../data/recipes';
import {
  calculateSellPrice,
  getCurrentSeasonBonus,
  getDailyHotRecipeIds,
  getIsotopeChance,
  getTodayKey,
  isDustyByTimestamp,
  rollMissionElements,
  rollTestRewards,
  TestRewardResult,
} from '../utils/gameLogic';
import { sound } from '../utils/sound';
import { generateFamilyCode } from '../utils/remoteApproval';

const STORAGE_KEY = 'slime_lab_save_v1';

function createInitialElements(): Record<ElementId, number> {
  const map: Record<ElementId, number> = {};
  ELEMENT_LIST.forEach((el) => {
    map[el.id] = 0;
  });
  map.H = 2;
  map.O = 2;
  map.C = 1;
  return map;
}

export function createInitialState(): GameState {
  return {
    gold: 50,
    totalGoldEarned: 0,
    xp: 0,
    elements: createInitialElements(),
    discoveredElements: ['H', 'O', 'C'],
    elementMastery: {},
    quizRewardDate: getTodayKey(),
    quizRewardCountToday: 0,
    defeatedBosses: [],
    bossBattleDate: getTodayKey(),
    bossBattlesToday: 0,
    battleTickets: 0,
    inventory: [],
    discoveredRecipes: {},
    facilities: {
      microscope: 0,
      synthesizer: 0,
      press: 0,
      spaceLab: 0,
    },
    claimedAchievements: [],
    lastExperimentAt: null,
    isDusty: false,
    stats: {
      totalExperiments: 0,
      totalMissions: 0,
      totalSold: 0,
      perfectScores: 0,
      totalTests: 0,
      isotopesFound: 0,
      diamondsFound: 0,
      totalStudyMinutes: 0,
      totalExtraStudyMinutes: 0,
    },
    studyTimer: {
      isRunning: false,
      mode: 'homework',
      startedAt: null,
      accumulatedSec: 0,
    },
    screenTimer: {
      isRunning: false,
      limitMinutes: 30,
      remainingSec: 30 * 60,
      startedAt: null,
      extraMinutesUsed: 0,
    },
    missionLogDate: getTodayKey(),
    completedMissionsToday: [],
    customMissions: null,
    testHistory: [],
    soundMuted: false,
    parentPin: '1234',
    parentPinChanged: false,
    familyId: generateFamilyCode(),
    claimedRemoteIds: [],
  };
}

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialState();
    const merged: GameState = {
      ...base,
      ...parsed,
      elements: { ...base.elements, ...(parsed.elements ?? {}) },
      elementMastery: { ...(parsed.elementMastery ?? {}) },
      facilities: { ...base.facilities, ...(parsed.facilities ?? {}) },
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      studyTimer: { ...base.studyTimer, ...(parsed.studyTimer ?? {}) },
      screenTimer: { ...base.screenTimer, ...(parsed.screenTimer ?? {}) },
    };

    // Reset daily missions if date changed
    const today = getTodayKey();
    if (merged.missionLogDate !== today) {
      merged.missionLogDate = today;
      merged.completedMissionsToday = [];
    }
    if (merged.quizRewardDate !== today) {
      merged.quizRewardDate = today;
      merged.quizRewardCountToday = 0;
    }
    if (merged.bossBattleDate !== today) {
      merged.bossBattleDate = today;
      merged.bossBattlesToday = 0;
    }

    // Check 48h dust penalty
    if (isDustyByTimestamp(merged.lastExperimentAt)) {
      merged.isDusty = true;
    }

    sound.muted = merged.soundMuted;
    return merged;
  } catch {
    return createInitialState();
  }
}

export interface SynthesisOutcome {
  item: InventoryItem;
  recipe: RecipeItem;
  isNewDiscovery: boolean;
  isNewIsotopeDiscovery: boolean;
  wasHighPressureUpgrade: boolean;
  xpGained: number;
  discoveryBonusGold: number;
}

export function useGameState() {
  const [state, setState] = useState<GameState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    sound.muted = state.soundMuted;
  }, [state.soundMuted]);

  const toggleMute = useCallback(() => {
    setState((prev) => {
      const nextMuted = !prev.soundMuted;
      sound.muted = nextMuted;
      if (!nextMuted) sound.playTap();
      return { ...prev, soundMuted: nextMuted };
    });
  }, []);

  const updateParentPin = useCallback((newPin: string) => {
    setState((prev) => ({
      ...prev,
      parentPin: newPin,
      parentPinChanged: true,
    }));
    sound.playUpgrade();
  }, []);

  const setFamilyId = useCallback((familyId: string) => {
    const clean = familyId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
    if (!clean) return;
    setState((prev) => ({ ...prev, familyId: clean }));
  }, []);

  const setCustomMissions = useCallback((missions: MissionMaster[] | null) => {
    setState((prev) => ({
      ...prev,
      customMissions: missions,
    }));
  }, []);

  const markRemoteClaimed = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    setState((prev) => ({
      ...prev,
      claimedRemoteIds: Array.from(new Set([...prev.claimedRemoteIds, ...ids])).slice(-100),
    }));
  }, []);

  const startStudyTimer = useCallback((mode?: StudyMode) => {
    setState((prev) => {
      if (prev.studyTimer.isRunning) return prev;
      return {
        ...prev,
        studyTimer: {
          ...prev.studyTimer,
          mode: mode ?? prev.studyTimer.mode,
          isRunning: true,
          startedAt: Date.now(),
        },
      };
    });
    sound.playSelectElement();
  }, []);

  const pauseStudyTimer = useCallback(() => {
    setState((prev) => {
      if (!prev.studyTimer.isRunning || !prev.studyTimer.startedAt) return prev;
      const deltaSec = Math.max(0, Math.floor((Date.now() - prev.studyTimer.startedAt) / 1000));
      return {
        ...prev,
        studyTimer: {
          ...prev.studyTimer,
          isRunning: false,
          startedAt: null,
          accumulatedSec: prev.studyTimer.accumulatedSec + deltaSec,
        },
      };
    });
    sound.playTap();
  }, []);

  const switchStudyMode = useCallback((mode: StudyMode) => {
    setState((prev) => ({
      ...prev,
      studyTimer: {
        ...prev.studyTimer,
        mode,
      },
    }));
    sound.playTap();
  }, []);

  const resetStudyTimer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      studyTimer: {
        isRunning: false,
        mode: prev.studyTimer.mode,
        startedAt: null,
        accumulatedSec: 0,
      },
    }));
    sound.playTap();
  }, []);

  const finishStudyTimer = useCallback(
    (elapsedSec: number, timeMultiplier: number) => {
      const minutes = Math.max(1, Math.floor(elapsedSec / 60));
      const mode = state.studyTimer.mode;
      const isBoost = mode === 'extra';
      const boostMultiplier = isBoost ? 1.5 : 1.0;

      // 1分あたり 5 XP × 時間帯倍率 × 自主勉強1.5倍ブースト
      const xpGained = Math.max(
        5,
        Math.ceil(minutes * 5 * Math.max(1, timeMultiplier) * boostMultiplier)
      );
      // 毎日の頑張り(80%)が主軸になるよう、勉強時間に応じた研究費Gを直接支給！
      const goldGained = Math.max(
        50,
        Math.round(minutes * 30 * Math.max(1, timeMultiplier) * boostMultiplier)
      );

      // 5分ごとに基本元素1個（最低1個、最大10個ベース）＋増産マシン対応
      const baseElCount = Math.min(8, Math.max(1, Math.floor(minutes / 6) + 1));
      const gained = rollMissionElements(baseElCount, state.facilities.synthesizer, timeMultiplier);

      // 自主勉強ブーストで10分以上がんばると中級元素ボーナス1個確定！
      if (isBoost && minutes >= 10) {
        const bonusEl =
          INTERMEDIATE_ELEMENTS[Math.floor(Math.random() * INTERMEDIATE_ELEMENTS.length)];
        gained[bonusEl] = (gained[bonusEl] ?? 0) + 1;
      }

      const wasDusty = state.isDusty;
      const ticketGained = Math.random() < 0.2 ? 1 : 0;

      setState((prev) => {
        const nextElements = { ...prev.elements };
        const nextDiscovered = new Set(prev.discoveredElements);
        (Object.entries(gained) as [ElementId, number][]).forEach(([id, count]) => {
          nextElements[id] = (nextElements[id] ?? 0) + count;
          nextDiscovered.add(id);
        });

        return {
          ...prev,
          gold: prev.gold + goldGained,
          totalGoldEarned: prev.totalGoldEarned + goldGained,
          elements: nextElements,
          discoveredElements: Array.from(nextDiscovered),
          xp: prev.xp + xpGained,
          battleTickets: (prev.battleTickets ?? 0) + ticketGained,
          isDusty: false,
          studyTimer: {
            isRunning: false,
            mode: prev.studyTimer.mode,
            startedAt: null,
            accumulatedSec: 0,
          },
          stats: {
            ...prev.stats,
            totalMissions: prev.stats.totalMissions + 1,
            totalStudyMinutes: (prev.stats.totalStudyMinutes ?? 0) + minutes,
            totalExtraStudyMinutes:
              (prev.stats.totalExtraStudyMinutes ?? 0) + (isBoost ? minutes : 0),
          },
        };
      });

      if (isBoost) {
        sound.playIsotopeFanfare();
      } else {
        sound.playSynthesisSuccess();
      }

      return { minutes, xpGained, goldGained, gained, isBoost, cleanedDust: wasDusty, ticketGained };
    },
    [state.studyTimer.mode, state.facilities.synthesizer, state.isDusty]
  );

  const startScreenTimer = useCallback(() => {
    setState((prev) => {
      if (prev.screenTimer.isRunning) return prev;
      return {
        ...prev,
        screenTimer: {
          ...prev.screenTimer,
          isRunning: true,
          startedAt: Date.now(),
        },
      };
    });
    sound.playSelectElement();
  }, []);

  const pauseScreenTimer = useCallback(() => {
    setState((prev) => {
      if (!prev.screenTimer.isRunning || !prev.screenTimer.startedAt) return prev;
      const elapsed = Math.floor((Date.now() - prev.screenTimer.startedAt) / 1000);
      return {
        ...prev,
        screenTimer: {
          ...prev.screenTimer,
          isRunning: false,
          startedAt: null,
          remainingSec: prev.screenTimer.remainingSec - elapsed,
        },
      };
    });
    sound.playTap();
  }, []);

  const resetScreenTimer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      screenTimer: {
        isRunning: false,
        limitMinutes: prev.screenTimer.limitMinutes,
        remainingSec: prev.screenTimer.limitMinutes * 60,
        startedAt: null,
        extraMinutesUsed: 0,
      },
    }));
    sound.playTap();
  }, []);

  const extendScreenTimer = useCallback((minutes: number) => {
    const safeMin = Math.min(30, Math.max(1, Math.round(minutes)));
    setState((prev) => {
      if ((prev.screenTimer.extraMinutesUsed ?? 0) > 0) return prev;
      return {
        ...prev,
        screenTimer: {
          ...prev.screenTimer,
          remainingSec: prev.screenTimer.remainingSec + safeMin * 60,
          extraMinutesUsed: safeMin,
        },
      };
    });
    sound.playSelectElement();
  }, []);

  const setScreenTimerMinutes = useCallback((minutes: number) => {
    const safeMin = Math.min(180, Math.max(5, Math.round(minutes)));
    setState((prev) => ({
      ...prev,
      screenTimer: {
        isRunning: false,
        limitMinutes: safeMin,
        remainingSec: safeMin * 60,
        startedAt: null,
        extraMinutesUsed: 0,
      },
    }));
    sound.playUpgrade();
  }, []);

  const finishScreenTimer = useCallback(
    (inTime: boolean, timeMultiplier: number, extraUsed = 0) => {
      if (!inTime) {
        setState((prev) => ({
          ...prev,
          screenTimer: {
            isRunning: false,
            limitMinutes: prev.screenTimer.limitMinutes,
            remainingSec: prev.screenTimer.limitMinutes * 60,
            startedAt: null,
            extraMinutesUsed: 0,
          },
        }));
        sound.playError();
        return {
          success: false,
          isPerfect: false,
          xpGained: 0,
          goldGained: 0,
          gained: {} as Partial<Record<ElementId, number>>,
          cleanedDust: false,
          ticketGained: 0,
        };
      }

      // 元の制限時間内（延長なし）ならパーフェクト大ボーナス！自分で決めた延長時間内でもしっかり特典あり！
      const isPerfect = extraUsed === 0;
      const baseCount = isPerfect ? 3 : 1;
      const gained = rollMissionElements(baseCount, state.facilities.synthesizer, timeMultiplier);
      if (isPerfect) {
        const bonusEl =
          INTERMEDIATE_ELEMENTS[Math.floor(Math.random() * INTERMEDIATE_ELEMENTS.length)];
        gained[bonusEl] = (gained[bonusEl] ?? 0) + 1;
      }
      const xpGained = Math.max(10, Math.round((isPerfect ? 60 : 35) * Math.max(1, timeMultiplier)));
      const goldGained = Math.round((isPerfect ? 400 : 200) * Math.max(1, timeMultiplier));
      const wasDusty = state.isDusty;
      const ticketGained = Math.random() < 0.2 ? 1 : 0;

      setState((prev) => {
        const nextElements = { ...prev.elements };
        const nextDiscovered = new Set(prev.discoveredElements);
        (Object.entries(gained) as [ElementId, number][]).forEach(([id, count]) => {
          nextElements[id] = (nextElements[id] ?? 0) + count;
          nextDiscovered.add(id);
        });

        return {
          ...prev,
          gold: prev.gold + goldGained,
          totalGoldEarned: prev.totalGoldEarned + goldGained,
          elements: nextElements,
          discoveredElements: Array.from(nextDiscovered),
          xp: prev.xp + xpGained,
          battleTickets: (prev.battleTickets ?? 0) + ticketGained,
          isDusty: false,
          screenTimer: {
            isRunning: false,
            limitMinutes: prev.screenTimer.limitMinutes,
            remainingSec: prev.screenTimer.limitMinutes * 60,
            startedAt: null,
            extraMinutesUsed: 0,
          },
          stats: {
            ...prev.stats,
            totalMissions: prev.stats.totalMissions + 1,
          },
        };
      });

      if (isPerfect) {
        sound.playIsotopeFanfare();
      } else {
        sound.playSynthesisSuccess();
      }
      return { success: true, isPerfect, xpGained, goldGained, gained, cleanedDust: wasDusty, ticketGained };
    },
    [state.facilities.synthesizer, state.isDusty]
  );

  const completeMission = useCallback(
    (missionId: string, baseCount: number, xpReward: number, timeMultiplier: number) => {
      const gained = rollMissionElements(baseCount, state.facilities.synthesizer, timeMultiplier);
      const xpGained = Math.max(5, Math.round(xpReward * timeMultiplier));
      const goldGained = Math.max(80, Math.round(baseCount * 140 * Math.max(1, timeMultiplier)));
      const wasDusty = state.isDusty;
      const ticketGained = Math.random() < 0.2 ? 1 : 0;

      setState((prev) => {
        const nextElements = { ...prev.elements };
        const nextDiscovered = new Set(prev.discoveredElements);
        (Object.entries(gained) as [ElementId, number][]).forEach(([id, count]) => {
          nextElements[id] = (nextElements[id] ?? 0) + count;
          nextDiscovered.add(id);
        });

        const today = getTodayKey();
        const completedToday =
          prev.missionLogDate === today ? [...prev.completedMissionsToday] : [];
        if (!completedToday.includes(missionId)) {
          completedToday.push(missionId);
        }

        return {
          ...prev,
          gold: prev.gold + goldGained,
          totalGoldEarned: prev.totalGoldEarned + goldGained,
          elements: nextElements,
          discoveredElements: Array.from(nextDiscovered),
          xp: prev.xp + xpGained,
          battleTickets: (prev.battleTickets ?? 0) + ticketGained,
          isDusty: false, // 掃除完了でホコリ解除
          missionLogDate: today,
          completedMissionsToday: completedToday,
          stats: {
            ...prev.stats,
            totalMissions: prev.stats.totalMissions + 1,
          },
        };
      });

      sound.playSynthesisSuccess();
      return { gained, xpGained, goldGained, cleanedDust: wasDusty, ticketGained };
    },
    [state.facilities.synthesizer, state.isDusty]
  );

  const submitTestScore = useCallback(
    (subject: TestSubject, score: number, timeMultiplier: number): TestRewardResult & { ticketGained: number } => {
      const reward = rollTestRewards(score, timeMultiplier);
      const testGold =
        score === 100 ? 2500 : score >= 90 ? 1000 : score >= 80 ? 500 : 0;
      const ticketGained = score === 100 ? 1 : score >= 80 && Math.random() < 0.2 ? 1 : 0;

      const summary =
        Object.keys(reward.elements).length > 0
          ? (Object.entries(reward.elements) as [ElementId, number][])
              .map(([id, c]) => `${ELEMENTS[id].symbol}×${c}`)
              .join(' ') +
            (testGold > 0 ? ` (+${testGold.toLocaleString()}G)` : '') +
            (ticketGained > 0 ? ' 🎟️チケット×1' : '')
          : 'アイテムなし（次は80点以上！）';

      setState((prev) => {
        const nextElements = { ...prev.elements };
        const nextDiscovered = new Set(prev.discoveredElements);
        (Object.entries(reward.elements) as [ElementId, number][]).forEach(([id, count]) => {
          nextElements[id] = (nextElements[id] ?? 0) + count;
          nextDiscovered.add(id);
        });

        return {
          ...prev,
          gold: prev.gold + testGold,
          totalGoldEarned: prev.totalGoldEarned + testGold,
          elements: nextElements,
          discoveredElements: Array.from(nextDiscovered),
          xp: prev.xp + reward.xp,
          battleTickets: (prev.battleTickets ?? 0) + ticketGained,
          stats: {
            ...prev.stats,
            totalTests: prev.stats.totalTests + 1,
            perfectScores: prev.stats.perfectScores + (score === 100 ? 1 : 0),
          },
          testHistory: [
            {
              id: `test_${Date.now()}`,
              date: getTodayKey(),
              subject,
              score,
              rewardSummary: summary,
            },
            ...prev.testHistory,
          ].slice(0, 30),
        };
      });

      if (reward.tier === 'perfect') {
        sound.playPerfectScoreFanfare();
      } else if (reward.tier === 'retry') {
        sound.playError();
      } else {
        sound.playSynthesisSuccess();
      }

      return { ...reward, ticketGained };
    },
    []
  );

  const synthesize = useCallback(
    (elA: ElementId, elB: ElementId, timeMultiplier: number): SynthesisOutcome | null => {
      // Check element availability
      if (elA === elB) {
        if ((state.elements[elA] ?? 0) < 2) return null;
      } else {
        if ((state.elements[elA] ?? 0) < 1 || (state.elements[elB] ?? 0) < 1) return null;
      }

      const { recipe, wasHighPressureUpgrade } = resolveRecipe(elA, elB, state.facilities.press);
      const isotopeChance = getIsotopeChance(state.facilities.microscope);
      const isIsotope = Math.random() < isotopeChance;

      const prevEntry = state.discoveredRecipes[recipe.id];
      const isNewDiscovery = !recipe.isComposite && !prevEntry;
      const isNewIsotopeDiscovery = !recipe.isComposite && isIsotope && !(prevEntry?.isotope);

      // 1回限りの「新発見・研究奨励金」ボーナス（レア元素を買って新発見したときのワクワク還元！）
      const rarityGrant: Record<number, number> = { 1: 100, 2: 300, 3: 1200, 4: 3500, 5: 7000 };
      const baseGrant = rarityGrant[recipe.rarity] ?? 100;
      let discoveryBonusGold = 0;
      if (isNewDiscovery) discoveryBonusGold += baseGrant;
      if (isNewIsotopeDiscovery) discoveryBonusGold += Math.round(baseGrant * 0.5);

      // 合成XPは控えめ（毎日の頑張り80 : ポチポチ20）
      const xpGained = Math.max(
        5,
        Math.round(6 + recipe.rarity * 4 + (isIsotope ? 12 : 0))
      );

      const newItem: InventoryItem = {
        uid: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        recipeId: recipe.id,
        name: recipe.name,
        formula: recipe.formula,
        emoji: recipe.emoji,
        basePrice: recipe.basePrice,
        rarity: recipe.rarity,
        primaryElement: recipe.primaryElement,
        isIsotope,
        isComposite: recipe.isComposite,
        scienceNote: recipe.scienceNote,
        createdAt: Date.now(),
      };

      setState((prev) => {
        const nextElements = { ...prev.elements };
        nextElements[elA] = Math.max(0, (nextElements[elA] ?? 0) - 1);
        nextElements[elB] = Math.max(0, (nextElements[elB] ?? 0) - 1);

        const nextDiscoveredRecipes = { ...prev.discoveredRecipes };
        if (!recipe.isComposite) {
          const existing = nextDiscoveredRecipes[recipe.id] ?? { normal: false, isotope: false };
          nextDiscoveredRecipes[recipe.id] = {
            normal: existing.normal || !isIsotope,
            isotope: existing.isotope || isIsotope,
          };
        }

        return {
          ...prev,
          gold: prev.gold + discoveryBonusGold,
          totalGoldEarned: prev.totalGoldEarned + discoveryBonusGold,
          elements: nextElements,
          inventory: [newItem, ...prev.inventory],
          discoveredRecipes: nextDiscoveredRecipes,
          xp: prev.xp + xpGained,
          lastExperimentAt: Date.now(),
          stats: {
            ...prev.stats,
            totalExperiments: prev.stats.totalExperiments + 1,
            isotopesFound: prev.stats.isotopesFound + (isIsotope ? 1 : 0),
            diamondsFound: prev.stats.diamondsFound + (recipe.id === 'diamond_golem' ? 1 : 0),
          },
        };
      });

      if (isIsotope || wasHighPressureUpgrade || recipe.rarity >= 5 || discoveryBonusGold >= 1200) {
        sound.playIsotopeFanfare();
      } else {
        sound.playSynthesisSuccess();
      }

      return {
        item: newItem,
        recipe,
        isNewDiscovery,
        isNewIsotopeDiscovery,
        wasHighPressureUpgrade,
        xpGained,
        discoveryBonusGold,
      };
    },
    [state.elements, state.facilities.microscope, state.facilities.press, state.discoveredRecipes]
  );

  const sellItem = useCallback((uid: string) => {
    const dailyHot = getDailyHotRecipeIds();
    const season = getCurrentSeasonBonus();
    let earned = 0;

    setState((prev) => {
      const target = prev.inventory.find((it) => it.uid === uid);
      if (!target) return prev;
      const { finalPrice } = calculateSellPrice(target, prev.facilities, prev.isDusty, dailyHot, season);
      earned = finalPrice;
      return {
        ...prev,
        gold: prev.gold + finalPrice,
        totalGoldEarned: prev.totalGoldEarned + finalPrice,
        inventory: prev.inventory.filter((it) => it.uid !== uid),
        stats: {
          ...prev.stats,
          totalSold: prev.stats.totalSold + 1,
        },
      };
    });

    sound.playCoin();
    return earned;
  }, []);

  const sellAllItems = useCallback(() => {
    const dailyHot = getDailyHotRecipeIds();
    const season = getCurrentSeasonBonus();
    let totalEarned = 0;
    let count = 0;

    setState((prev) => {
      if (prev.inventory.length === 0) return prev;
      count = prev.inventory.length;
      totalEarned = prev.inventory.reduce((sum, item) => {
        const { finalPrice } = calculateSellPrice(item, prev.facilities, prev.isDusty, dailyHot, season);
        return sum + finalPrice;
      }, 0);

      return {
        ...prev,
        gold: prev.gold + totalEarned,
        totalGoldEarned: prev.totalGoldEarned + totalEarned,
        inventory: [],
        stats: {
          ...prev.stats,
          totalSold: prev.stats.totalSold + count,
        },
      };
    });

    if (count > 0) sound.playCoin();
    return { totalEarned, count };
  }, []);

  const upgradeFacility = useCallback((facilityId: FacilityId): boolean => {
    const master = FACILITIES.find((f) => f.id === facilityId);
    if (!master) return false;

    const currentLv = state.facilities[facilityId];
    if (currentLv >= master.maxLevel) return false;

    const cost = getFacilityUpgradeCost(master, currentLv);
    if (state.gold < cost) {
      sound.playError();
      return false;
    }

    setState((prev) => ({
      ...prev,
      gold: prev.gold - cost,
      xp: prev.xp + 40 + currentLv * 15,
      facilities: {
        ...prev.facilities,
        [facilityId]: prev.facilities[facilityId] + 1,
      },
    }));

    sound.playUpgrade();
    return true;
  }, [state.facilities, state.gold]);

  const buyElement = useCallback((elementId: ElementId, qty = 1): boolean => {
    const el = ELEMENTS[elementId];
    if (!el.shopPrice) return false;
    const totalCost = el.shopPrice * qty;
    if (state.gold < totalCost) {
      sound.playError();
      return false;
    }

    setState((prev) => {
      const nextDiscovered = new Set(prev.discoveredElements);
      nextDiscovered.add(elementId);
      return {
        ...prev,
        gold: prev.gold - totalCost,
        elements: {
          ...prev.elements,
          [elementId]: (prev.elements[elementId] ?? 0) + qty,
        },
        discoveredElements: Array.from(nextDiscovered),
      };
    });

    sound.playCoin();
    return true;
  }, [state.gold]);

  const rollElementGacha = useCallback(
    (tier: 'intermediate' | 'rare'): { elementId: ElementId; isNew: boolean } | null => {
      const cost = tier === 'rare' ? 3000 : 900;
      if (state.gold < cost) {
        sound.playError();
        return null;
      }

      const pool = tier === 'rare' ? RARE_ELEMENTS : INTERMEDIATE_ELEMENTS;
      const undiscovered = pool.filter((id) => !state.discoveredElements.includes(id));
      const useUndiscovered = undiscovered.length > 0 && Math.random() < 0.75;
      const targetPool = useUndiscovered ? undiscovered : pool;
      const picked = targetPool[Math.floor(Math.random() * targetPool.length)];
      const isNew = !state.discoveredElements.includes(picked);

      setState((prev) => {
        const nextDiscovered = new Set(prev.discoveredElements);
        nextDiscovered.add(picked);
        return {
          ...prev,
          gold: prev.gold - cost,
          xp: prev.xp + (isNew ? 35 : 10),
          elements: {
            ...prev.elements,
            [picked]: (prev.elements[picked] ?? 0) + 1,
          },
          discoveredElements: Array.from(nextDiscovered),
        };
      });

      if (isNew) {
        sound.playIsotopeFanfare();
      } else {
        sound.playSynthesisSuccess();
      }
      return { elementId: picked, isNew };
    },
    [state.gold, state.discoveredElements]
  );

  const recordElementQuizResult = useCallback(
    (elementId: ElementId, stage: 'symbol' | 'number', isCorrect: boolean) => {
      const prevM = state.elementMastery[elementId] ?? { symbolCorrect: 0, numberCorrect: 0 };
      const wasFullyMastered = prevM.symbolCorrect >= 3 && prevM.numberCorrect >= 3;

      if (!isCorrect) {
        if (wasFullyMastered) {
          setState((prev) => ({
            ...prev,
            elementMastery: {
              ...prev.elementMastery,
              [elementId]: {
                symbolCorrect: 0,
                numberCorrect: 0,
                everMastered: true,
              },
            },
          }));
        }
        return {
          goldGained: 0,
          xpGained: 0,
          unlockedNumber: false,
          completedMastery: false,
          isFirstTimeMastery: false,
          masteryReset: wasFullyMastered,
          dailyLimitReached: false,
        };
      }

      const today = getTodayKey();
      const currentCount = state.quizRewardDate === today ? state.quizRewardCountToday : 0;
      const dailyLimitReached = currentCount >= 20;

      const nextSymbol = prevM.symbolCorrect + (stage === 'symbol' ? 1 : 0);
      const nextNumber = prevM.numberCorrect + (stage === 'number' ? 1 : 0);

      const unlockedNumber = stage === 'symbol' && prevM.symbolCorrect < 3 && nextSymbol >= 3;
      const completedMastery = stage === 'number' && prevM.numberCorrect < 3 && nextNumber >= 3;
      const isFirstTimeMastery = completedMastery && !prevM.everMastered;

      let goldGained = dailyLimitReached ? 0 : stage === 'number' ? 80 : 50;
      let xpGained = dailyLimitReached ? 0 : stage === 'number' ? 12 : 8;
      if (isFirstTimeMastery) {
        goldGained += 200;
        xpGained += 25;
      }

      setState((prev) => {
        const prevTodayCount = prev.quizRewardDate === today ? prev.quizRewardCountToday : 0;
        const m = prev.elementMastery[elementId] ?? { symbolCorrect: 0, numberCorrect: 0 };
        const updatedSymbol = m.symbolCorrect + (stage === 'symbol' ? 1 : 0);
        const updatedNumber = m.numberCorrect + (stage === 'number' ? 1 : 0);
        const nowMastered = updatedSymbol >= 3 && updatedNumber >= 3;
        return {
          ...prev,
          gold: prev.gold + goldGained,
          totalGoldEarned: prev.totalGoldEarned + goldGained,
          xp: prev.xp + xpGained,
          quizRewardDate: today,
          quizRewardCountToday: prevTodayCount + 1,
          elementMastery: {
            ...prev.elementMastery,
            [elementId]: {
              symbolCorrect: updatedSymbol,
              numberCorrect: updatedNumber,
              everMastered: Boolean(m.everMastered || nowMastered),
            },
          },
        };
      });

      return {
        goldGained,
        xpGained,
        unlockedNumber,
        completedMastery,
        isFirstTimeMastery,
        masteryReset: false,
        dailyLimitReached,
      };
    },
    [state.elementMastery, state.quizRewardDate, state.quizRewardCountToday]
  );

  const rewardQuizCorrect = useCallback((gold: number, xp: number) => {
    setState((prev) => ({
      ...prev,
      gold: prev.gold + gold,
      totalGoldEarned: prev.totalGoldEarned + gold,
      xp: prev.xp + xp,
    }));
  }, []);

  const consumeBossBattleEntry = useCallback(() => {
    const today = getTodayKey();
    const usedToday = state.bossBattleDate === today ? state.bossBattlesToday : 0;
    const useTicket = usedToday >= MAX_BOSS_BATTLES_PER_DAY;
    const ticketsOwned = state.battleTickets ?? 0;

    if (useTicket && ticketsOwned <= 0) {
      return { allowed: false, usedTicket: false };
    }

    setState((prev) => {
      const prevTodayUsed = prev.bossBattleDate === today ? prev.bossBattlesToday : 0;
      const consumingTicket = prevTodayUsed >= MAX_BOSS_BATTLES_PER_DAY;
      if (consumingTicket && (prev.battleTickets ?? 0) <= 0) {
        return prev;
      }
      return {
        ...prev,
        bossBattleDate: today,
        bossBattlesToday: consumingTicket ? prevTodayUsed : prevTodayUsed + 1,
        battleTickets: consumingTicket
          ? Math.max(0, (prev.battleTickets ?? 0) - 1)
          : (prev.battleTickets ?? 0),
      };
    });

    return { allowed: true, usedTicket: useTicket };
  }, [state.bossBattleDate, state.bossBattlesToday, state.battleTickets]);

  const claimBossBattleReward = useCallback(
    (bossId: string, won: boolean) => {
      const boss = BOSSES.find((b) => b.id === bossId);
      if (!boss) {
        return {
          allowed: false,
          isFirstClear: false,
          goldGained: 0,
          xpGained: 0,
          elementsGained: {} as Partial<Record<ElementId, number>>,
        };
      }

      const isFirstClear = won && !state.defeatedBosses.includes(bossId);
      const goldGained = won ? (isFirstClear ? boss.firstClearGold : boss.rematchGold) : 0;
      const xpGained = won ? (isFirstClear ? 100 * boss.index : 30) : 15;
      const elementsGained = isFirstClear ? boss.firstClearElements : {};

      setState((prev) => {
        const nextElements = { ...prev.elements };
        const nextDiscovered = new Set(prev.discoveredElements);
        (Object.entries(elementsGained) as [ElementId, number][]).forEach(([id, count]) => {
          if (count > 0) {
            nextElements[id] = (nextElements[id] ?? 0) + count;
            nextDiscovered.add(id);
          }
        });
        const nextDefeated =
          won && !prev.defeatedBosses.includes(bossId)
            ? [...prev.defeatedBosses, bossId]
            : prev.defeatedBosses;

        return {
          ...prev,
          gold: prev.gold + goldGained,
          totalGoldEarned: prev.totalGoldEarned + goldGained,
          xp: prev.xp + xpGained,
          elements: nextElements,
          discoveredElements: Array.from(nextDiscovered),
          defeatedBosses: nextDefeated,
        };
      });

      return { allowed: true, isFirstClear, goldGained, xpGained, elementsGained };
    },
    [state.defeatedBosses]
  );

  const deductGold = useCallback((amount: number) => {
    const safeAmount = Math.max(0, Math.round(amount));
    if (safeAmount <= 0) return;
    setState((prev) => ({
      ...prev,
      gold: Math.max(0, prev.gold - safeAmount),
    }));
  }, []);

  const claimAchievement = useCallback((achievementId: string): number => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
    if (!ach) return 0;
    if (state.claimedAchievements.includes(achievementId)) return 0;
    if (!ach.check(state)) return 0;

    setState((prev) => ({
      ...prev,
      gold: prev.gold + ach.rewardGold,
      totalGoldEarned: prev.totalGoldEarned + ach.rewardGold,
      xp: prev.xp + 60,
      claimedAchievements: [...prev.claimedAchievements, achievementId],
    }));

    sound.playPerfectScoreFanfare();
    return ach.rewardGold;
  }, [state]);

  // Debug helpers
  const debugRefillAllElements = useCallback(() => {
    setState((prev) => {
      const nextElements = { ...prev.elements };
      ELEMENT_LIST.forEach((el) => {
        nextElements[el.id] = (nextElements[el.id] ?? 0) + 5;
      });
      return {
        ...prev,
        elements: nextElements,
        discoveredElements: ELEMENT_LIST.map((e) => e.id),
      };
    });
    sound.playSynthesisSuccess();
  }, []);

  const debugAddGold = useCallback((amount: number) => {
    setState((prev) => ({
      ...prev,
      gold: prev.gold + amount,
      totalGoldEarned: prev.totalGoldEarned + amount,
    }));
    sound.playCoin();
  }, []);

  const debugToggleDusty = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isDusty: !prev.isDusty,
    }));
    sound.playTap();
  }, []);

  const resetGame = useCallback(() => {
    setState((prev) => {
      const fresh = createInitialState();
      return {
        ...fresh,
        // Keep family pairing, parent PIN, custom missions, and screen time limit!
        familyId: prev.familyId,
        parentPin: prev.parentPin,
        parentPinChanged: prev.parentPinChanged,
        customMissions: prev.customMissions,
        screenTimer: {
          isRunning: false,
          limitMinutes: prev.screenTimer.limitMinutes,
          remainingSec: prev.screenTimer.limitMinutes * 60,
          startedAt: null,
        },
      };
    });
    sound.playTap();
  }, []);

  return {
    state,
    toggleMute,
    updateParentPin,
    setFamilyId,
    setCustomMissions,
    markRemoteClaimed,
    startStudyTimer,
    pauseStudyTimer,
    switchStudyMode,
    resetStudyTimer,
    finishStudyTimer,
    startScreenTimer,
    pauseScreenTimer,
    resetScreenTimer,
    extendScreenTimer,
    setScreenTimerMinutes,
    finishScreenTimer,
    completeMission,
    submitTestScore,
    synthesize,
    sellItem,
    sellAllItems,
    upgradeFacility,
    buyElement,
    rollElementGacha,
    recordElementQuizResult,
    consumeBossBattleEntry,
    claimBossBattleReward,
    rewardQuizCorrect,
    deductGold,
    claimAchievement,
    debugRefillAllElements,
    debugAddGold,
    debugToggleDusty,
    resetGame,
  };
}
