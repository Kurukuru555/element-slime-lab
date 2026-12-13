export type ElementId = string;

export type ElementTier = 'basic' | 'intermediate' | 'rare';

export type ElementCategory =
  | 'nonmetal'
  | 'noble_gas'
  | 'alkali'
  | 'alkaline_earth'
  | 'metal'
  | 'post_transition'
  | 'metalloid'
  | 'halogen'
  | 'precious'
  | 'lanthanide'
  | 'actinide';

export interface ElementMaster {
  id: ElementId;
  atomicNumber: number;
  symbol: string;
  name: string;
  reading: string;
  tier: ElementTier;
  category: ElementCategory;
  categoryLabel: string;
  color: string;
  bgGradient: string;
  borderColor: string;
  icon: string;
  period: number; // 1..6 for mini periodic table
  group: number;  // 1..18 (mapped to compact columns)
  shopPrice: number | null; // null if not sold or cheap basic
  trivia: string;
  realWorldUse: string;
}

export type CreationCategory = 'slime' | 'mecha' | 'crystal' | 'cosmic';

export type BattleStatType = 'vitality' | 'power' | 'agility';

export interface RecipeItem {
  id: string;
  name: string;
  formula: string;
  emoji: string;
  ingredients: [ElementId, ElementId];
  basePrice: number;
  rarity: 1 | 2 | 3 | 4 | 5; // 1: Common .. 5: Mythic
  category: CreationCategory;
  primaryElement: ElementId;
  scienceNote: string;
  pressMinLevel?: number; // Required press level for alt/upgrade form (e.g. Diamond Golem)
  altOfRecipeId?: string; // If this is a high-pressure upgrade of another recipe
  isComposite?: boolean;  // Dynamically generated fallback
}

export type FacilityId = 'microscope' | 'synthesizer' | 'press' | 'spaceLab';

export interface FacilityMaster {
  id: FacilityId;
  name: string;
  emoji: string;
  description: string;
  effectSummary: (level: number) => string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  accentColor: string;
}

export interface MissionMaster {
  id: string;
  title: string;
  emoji: string;
  description: string;
  baseCount: number;
  xpReward: number;
}

export type TestSubject = '算数' | '国語' | '理科' | '社会' | 'その他';

export interface TestRecord {
  id: string;
  date: string;
  subject: TestSubject;
  score: number;
  rewardSummary: string;
}

export interface InventoryItem {
  uid: string;
  recipeId: string;
  name: string;
  formula: string;
  emoji: string;
  basePrice: number;
  rarity: 1 | 2 | 3 | 4 | 5;
  primaryElement: ElementId;
  isIsotope: boolean; // キラキラ同位体 (2.5x price)
  isComposite?: boolean;
  scienceNote: string;
  createdAt: number;
}

export interface AchievementMaster {
  id: string;
  title: string;
  description: string;
  emoji: string;
  rewardGold: number;
  check: (state: GameState) => boolean;
  progress: (state: GameState) => { current: number; target: number };
}

export interface SeasonBonus {
  month: number; // 1..12
  title: string;
  emoji: string;
  description: string;
  boostedElements: ElementId[];
  multiplier: number;
}

export interface LabRank {
  level: number;
  title: string;
  minXp: number;
  badge: string;
}

export type StudyMode = 'homework' | 'extra';

export interface StudyTimerState {
  isRunning: boolean;
  mode: StudyMode;
  startedAt: number | null; // epoch ms when current run started
  accumulatedSec: number;   // accumulated seconds before current run
}

export interface ScreenTimerState {
  isRunning: boolean;
  limitMinutes: number;     // default 30, parent-configurable
  remainingSec: number;     // remaining seconds when paused/idle
  startedAt: number | null; // epoch ms when current countdown started
  extraMinutesUsed?: number; // count of "+1 min" taps used
}

export interface ElementMastery {
  symbolCorrect: number; // 3回正解で記号マスター → 原子番号問題が解放！
  numberCorrect: number; // 3回正解で原子番号まで完全マスター！
  everMastered?: boolean; // 初回完全マスター済み（再マスター時の+200G重複防止）
}

export interface GameState {
  gold: number;
  totalGoldEarned: number;
  xp: number;
  elements: Record<ElementId, number>;
  discoveredElements: ElementId[];
  elementMastery: Record<ElementId, ElementMastery>;
  quizRewardDate: string;
  quizRewardCountToday: number;
  defeatedBosses: string[];
  bossBattleDate: string;
  bossBattlesToday: number;
  battleTickets: number;
  inventory: InventoryItem[];
  discoveredRecipes: Record<string, { normal: boolean; isotope: boolean }>;
  facilities: Record<FacilityId, number>;
  claimedAchievements: string[];
  lastExperimentAt: number | null;
  isDusty: boolean;
  stats: {
    totalExperiments: number;
    totalMissions: number;
    totalSold: number;
    perfectScores: number;
    totalTests: number;
    isotopesFound: number;
    diamondsFound: number;
    totalStudyMinutes: number;
    totalExtraStudyMinutes: number;
  };
  studyTimer: StudyTimerState;
  screenTimer: ScreenTimerState;
  missionLogDate: string; // YYYY-MM-DD
  completedMissionsToday: string[];
  customMissions: MissionMaster[] | null;
  testHistory: TestRecord[];
  soundMuted: boolean;
  parentPin: string;
  parentPinChanged: boolean;
  familyId: string;
  claimedRemoteIds: string[];
}
