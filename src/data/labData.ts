import {
  AchievementMaster,
  FacilityMaster,
  LabRank,
  MissionMaster,
  SeasonBonus,
  TestSubject,
} from '../types/game';
import { RECIPES } from './recipes';

export const FACILITIES: FacilityMaster[] = [
  {
    id: 'microscope',
    name: '黄金けんび鏡',
    emoji: '🔬',
    description: '物質の細部を見ぬき、売値UP＆✨キラキラ同位体の発見率アップ！',
    effectSummary: (lv) =>
      `売値 +${lv * 5}% ／ キラ変異率 ${Math.min(18, 3 + lv * 1.5).toFixed(1)}%`,
    maxLevel: 10,
    baseCost: 2500,
    costMultiplier: 2.0,
    accentColor: 'from-amber-500 to-yellow-400',
  },
  {
    id: 'synthesizer',
    name: '元素増産マシン',
    emoji: '⚗️',
    description: '毎日のミッションで手に入る元素が増える！Lv.5以上で中級元素もたまに混ざるぞ！',
    effectSummary: (lv) =>
      `ミッション報酬 +${Math.floor(lv / 2)}個${lv >= 5 ? '（中級ボーナスあり）' : ''}`,
    maxLevel: 10,
    baseCost: 3000,
    costMultiplier: 2.1,
    accentColor: 'from-cyan-500 to-emerald-400',
  },
  {
    id: 'press',
    name: '超高圧プレス機',
    emoji: '🗜️',
    description: 'Lv.3で💎ダイヤモンドゴーレム、Lv.4で⏱️クォーツ時計メカを解放！レベルが高いほど高確率！',
    effectSummary: (lv) =>
      lv < 3
        ? `Lv.3でダイヤ解放（現在Lv.${lv}）`
        : `ダイヤ出現率 ${Math.min(80, 25 + (lv - 3) * 8)}%${lv >= 4 ? ' ／ 水晶解放済' : ''}`,
    maxLevel: 10,
    baseCost: 5000,
    costMultiplier: 2.1,
    accentColor: 'from-fuchsia-500 to-purple-500',
  },
  {
    id: 'spaceLab',
    name: '宇宙ラボ拡張',
    emoji: '🛸',
    description: '無重力実験室を増設し、全アイテムの売値をドカンと大幅アップ！究極のやりこみ設備！',
    effectSummary: (lv) => `全アイテム売値 +${lv * 15}%`,
    maxLevel: 10,
    baseCost: 12000,
    costMultiplier: 2.3,
    accentColor: 'from-indigo-500 to-sky-400',
  },
];

export function getFacilityUpgradeCost(facility: FacilityMaster, currentLevel: number): number {
  if (currentLevel >= facility.maxLevel) return 0;
  return Math.round((facility.baseCost * Math.pow(facility.costMultiplier, currentLevel)) / 10) * 10;
}

export const DAILY_MISSIONS: MissionMaster[] = [
  {
    id: 'dad_shopping',
    title: 'お父さんとのお買い物',
    emoji: '🛒',
    description: 'いっしょにお買い物お手伝い！大ボーナス！',
    baseCount: 3,
    xpReward: 55,
  },
  {
    id: 'reading',
    title: '音読（おんどく）',
    emoji: '📖',
    description: '大きな声でハキハキ読めた！',
    baseCount: 1,
    xpReward: 15,
  },
  {
    id: 'english',
    title: '英語（えいご）',
    emoji: '🌍',
    description: '英単語やリスニング・スピーキングをがんばった！',
    baseCount: 2,
    xpReward: 25,
  },
  {
    id: 'veggies',
    title: '野菜を食べた',
    emoji: '🥗',
    description: 'モリモリ食べてパワーチャージ！',
    baseCount: 1,
    xpReward: 15,
  },
  {
    id: 'cleanup',
    title: 'かたづけ・お手伝い',
    emoji: '🧹',
    description: '机や部屋をピカピカにした！',
    baseCount: 1,
    xpReward: 15,
  },
  {
    id: 'prep',
    title: '明日のじゅんび',
    emoji: '🎒',
    description: '時間割と持ち物をそろえた！',
    baseCount: 1,
    xpReward: 15,
  },
];

export const TEST_SUBJECTS: TestSubject[] = ['算数', '国語', '理科', '社会', 'その他'];

export const SEASON_BONUSES: SeasonBonus[] = [
  { month: 1,  title: 'お正月ゴールド月間',   emoji: '🎍', description: '金(Au)・銀(Ag)系の売値が1.2倍！',         boostedElements: ['Au', 'Ag'], multiplier: 1.2 },
  { month: 2,  title: '雪と氷のフリーズ月間', emoji: '❄️', description: '窒素(N)・水素(H)系の売値が1.2倍！',       boostedElements: ['N', 'H'],   multiplier: 1.2 },
  { month: 3,  title: '光のプリズム月間',     emoji: '🌸', description: 'ケイ素(Si)・ネオン(Ne)系の売値が1.2倍！', boostedElements: ['Si', 'Ne'], multiplier: 1.2 },
  { month: 4,  title: '新学期スタート月間',   emoji: '✏️', description: '炭素(C)・鉄(Fe)系の売値が1.2倍！',        boostedElements: ['C', 'Fe'],  multiplier: 1.2 },
  { month: 5,  title: '青空フライト月間',     emoji: '🎏', description: 'アルミ(Al)・ヘリウム(He)系の売値が1.2倍！', boostedElements: ['Al', 'He'], multiplier: 1.2 },
  { month: 6,  title: 'あめふりウォーター月間', emoji: '☔', description: '水素(H)・酸素(O)系の売値が1.2倍！',       boostedElements: ['H', 'O'],   multiplier: 1.2 },
  { month: 7,  title: 'プール＆うみ月間',     emoji: '🏊', description: '塩素(Cl)・ナトリウム(Na)系の売値が1.2倍！', boostedElements: ['Cl', 'Na'], multiplier: 1.2 },
  { month: 8,  title: '真夏の太陽パワー月間', emoji: '☀️', description: 'ヘリウム(He)・銅(Cu)系の売値が1.2倍！',   boostedElements: ['He', 'Cu'], multiplier: 1.2 },
  { month: 9,  title: 'お月見スペース月間',   emoji: '🌕', description: '金(Au)・ケイ素(Si)系の売値が1.2倍！',     boostedElements: ['Au', 'Si'], multiplier: 1.2 },
  { month: 10, title: 'ハロウィン発光月間',   emoji: '🎃', description: 'ネオン(Ne)・炭素(C)系の売値が1.2倍！',    boostedElements: ['Ne', 'C'],  multiplier: 1.2 },
  { month: 11, title: 'ロボット工作月間',     emoji: '🤖', description: '鉄(Fe)・銅(Cu)・アルミ(Al)系が1.2倍！',   boostedElements: ['Fe', 'Cu', 'Al'], multiplier: 1.2 },
  { month: 12, title: 'キラキラ結晶月間',     emoji: '🎄', description: '銀(Ag)・金(Au)・炭素(C)系が1.2倍！',      boostedElements: ['Ag', 'Au', 'C'], multiplier: 1.2 },
];

export const MAX_LAB_LEVEL = 99;

export function getMinXpForLevel(level: number): number {
  const lv = Math.max(1, Math.min(MAX_LAB_LEVEL, level));
  if (lv <= 1) return 0;
  const n = lv - 1;
  // 毎日コツコツ約400XP × 約1年(320日) ≈ 138,000XP で Lv.99 に到達するカーブ
  return Math.round(13.5 * n * n + 85 * n);
}

export const LAB_RANKS: LabRank[] = [
  { level: 1,  title: '見習いスライム研究員',   minXp: getMinXpForLevel(1),  badge: '🧪' },
  { level: 10, title: 'ビーカー使いの小学生',   minXp: getMinXpForLevel(10), badge: '🫧' },
  { level: 20, title: '元素マスター候補生',     minXp: getMinXpForLevel(20), badge: '⚗️' },
  { level: 30, title: 'サイバー理科室リーダー', minXp: getMinXpForLevel(30), badge: '⚡' },
  { level: 40, title: '合金メカ開発エンジニア', minXp: getMinXpForLevel(40), badge: '🤖' },
  { level: 50, title: '同位体ハンター博士',     minXp: getMinXpForLevel(50), badge: '✨' },
  { level: 60, title: '超高圧クリスタル賢者',   minXp: getMinXpForLevel(60), badge: '💎' },
  { level: 70, title: 'ノーベル級ジュニア教授', minXp: getMinXpForLevel(70), badge: '🏅' },
  { level: 80, title: '銀河ステーション所長',   minXp: getMinXpForLevel(80), badge: '🛰️' },
  { level: 90, title: '銀河系・超元素マエストロ', minXp: getMinXpForLevel(90), badge: '🌌' },
  { level: 99, title: '宇宙一の科学王',         minXp: getMinXpForLevel(99), badge: '👑' },
];

const totalUniqueRecipes = RECIPES.length;

export const ACHIEVEMENTS: AchievementMaster[] = [
  {
    id: 'first_exp',
    title: 'はじめての大実験',
    description: 'ビーカーで初めて合成実験を成功させる',
    emoji: '🧪',
    rewardGold: 50,
    check: (s) => s.stats.totalExperiments >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.totalExperiments), target: 1 }),
  },
  {
    id: 'exp_10',
    title: '実験マニア',
    description: '合成実験を合計10回行う',
    emoji: '⚗️',
    rewardGold: 150,
    check: (s) => s.stats.totalExperiments >= 10,
    progress: (s) => ({ current: Math.min(10, s.stats.totalExperiments), target: 10 }),
  },
  {
    id: 'exp_50',
    title: '止まらない科学魂',
    description: '合成実験を合計50回行う',
    emoji: '🔥',
    rewardGold: 600,
    check: (s) => s.stats.totalExperiments >= 50,
    progress: (s) => ({ current: Math.min(50, s.stats.totalExperiments), target: 50 }),
  },
  {
    id: 'exp_150',
    title: '伝説の実験マスター',
    description: '合成実験を合計150回行う',
    emoji: '🌌',
    rewardGold: 2500,
    check: (s) => s.stats.totalExperiments >= 150,
    progress: (s) => ({ current: Math.min(150, s.stats.totalExperiments), target: 150 }),
  },
  {
    id: 'mission_5',
    title: 'コツコツ毎日の力',
    description: 'ミッションを合計5回クリアする',
    emoji: '📖',
    rewardGold: 120,
    check: (s) => s.stats.totalMissions >= 5,
    progress: (s) => ({ current: Math.min(5, s.stats.totalMissions), target: 5 }),
  },
  {
    id: 'mission_30',
    title: '習慣化のチャンピオン',
    description: 'ミッションを合計30回クリアする',
    emoji: '🌟',
    rewardGold: 800,
    check: (s) => s.stats.totalMissions >= 30,
    progress: (s) => ({ current: Math.min(30, s.stats.totalMissions), target: 30 }),
  },
  {
    id: 'study_30',
    title: '集中タイマー30分突破',
    description: '勉強タイマーで累計30分以上がんばる',
    emoji: '⏱️',
    rewardGold: 200,
    check: (s) => (s.stats.totalStudyMinutes ?? 0) >= 30,
    progress: (s) => ({ current: Math.min(30, s.stats.totalStudyMinutes ?? 0), target: 30 }),
  },
  {
    id: 'extra_study_60',
    title: '自主勉強ブーストマスター',
    description: '宿題以外の勉強（ブースト）を累計60分以上がんばる',
    emoji: '🚀',
    rewardGold: 900,
    check: (s) => (s.stats.totalExtraStudyMinutes ?? 0) >= 60,
    progress: (s) => ({ current: Math.min(60, s.stats.totalExtraStudyMinutes ?? 0), target: 60 }),
  },
  {
    id: 'perfect_1',
    title: '祝・テスト100点満点！',
    description: 'テストで100点を1回記録する',
    emoji: '💯',
    rewardGold: 400,
    check: (s) => s.stats.perfectScores >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.perfectScores), target: 1 }),
  },
  {
    id: 'perfect_5',
    title: '満点量産マシン',
    description: 'テストで100点を合計5回記録する',
    emoji: '🎓',
    rewardGold: 1800,
    check: (s) => s.stats.perfectScores >= 5,
    progress: (s) => ({ current: Math.min(5, s.stats.perfectScores), target: 5 }),
  },
  {
    id: 'gold_5000',
    title: 'はじめての大金持ち',
    description: '累計売上 5,000 G を達成する',
    emoji: '💰',
    rewardGold: 300,
    check: (s) => s.totalGoldEarned >= 5000,
    progress: (s) => ({ current: Math.min(5000, s.totalGoldEarned), target: 5000 }),
  },
  {
    id: 'gold_50000',
    title: '研究所大富豪',
    description: '累計売上 50,000 G を達成する',
    emoji: '🏦',
    rewardGold: 2500,
    check: (s) => s.totalGoldEarned >= 50000,
    progress: (s) => ({ current: Math.min(50000, s.totalGoldEarned), target: 50000 }),
  },
  {
    id: 'isotope_1',
    title: 'キラキラ同位体発見！',
    description: 'レア変異種（キラ版）を初めて生み出す',
    emoji: '✨',
    rewardGold: 250,
    check: (s) => s.stats.isotopesFound >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.isotopesFound), target: 1 }),
  },
  {
    id: 'isotope_10',
    title: '黄金同位体コレクター',
    description: 'レア変異種（キラ版）を合計10回生み出す',
    emoji: '🌈',
    rewardGold: 1200,
    check: (s) => s.stats.isotopesFound >= 10,
    progress: (s) => ({ current: Math.min(10, s.stats.isotopesFound), target: 10 }),
  },
  {
    id: 'diamond_1',
    title: '超高圧の奇跡・ダイヤ誕生',
    description: '炭素＋炭素からダイヤモンドゴーレムを生み出す',
    emoji: '💎',
    rewardGold: 600,
    check: (s) => s.stats.diamondsFound >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.diamondsFound), target: 1 }),
  },
  {
    id: 'elements_30',
    title: '元素コレクター（30種）',
    description: '全118元素のうち30種類以上を入手する',
    emoji: '🧬',
    rewardGold: 800,
    check: (s) => s.discoveredElements.length >= 30,
    progress: (s) => ({ current: Math.min(30, s.discoveredElements.length), target: 30 }),
  },
  {
    id: 'elements_60',
    title: '周期表マスター（60種）',
    description: '全118元素のうち60種類以上を入手する',
    emoji: '⚛️',
    rewardGold: 2500,
    check: (s) => s.discoveredElements.length >= 60,
    progress: (s) => ({ current: Math.min(60, s.discoveredElements.length), target: 60 }),
  },
  {
    id: 'elements_all',
    title: '全118元素・周期表完全制覇！',
    description: '水素(1)からオガネソン(118)まで全118元素をコンプリート！',
    emoji: '🌌',
    rewardGold: 15000,
    check: (s) => s.discoveredElements.length >= 118,
    progress: (s) => ({ current: Math.min(118, s.discoveredElements.length), target: 118 }),
  },
  {
    id: 'dex_half',
    title: '図鑑ハカセ（50%達成）',
    description: `固有スライム・メカ図鑑を${Math.ceil(totalUniqueRecipes / 2)}種以上発見する`,
    emoji: '📚',
    rewardGold: 1200,
    check: (s) => Object.keys(s.discoveredRecipes).length >= Math.ceil(totalUniqueRecipes / 2),
    progress: (s) => ({
      current: Math.min(Math.ceil(totalUniqueRecipes / 2), Object.keys(s.discoveredRecipes).length),
      target: Math.ceil(totalUniqueRecipes / 2),
    }),
  },
  {
    id: 'dex_all',
    title: '全種制覇！元素スライム王',
    description: `固有スライム・メカ図鑑 全${totalUniqueRecipes}種をコンプリート！`,
    emoji: '👑',
    rewardGold: 10000,
    check: (s) => Object.keys(s.discoveredRecipes).length >= totalUniqueRecipes,
    progress: (s) => ({
      current: Math.min(totalUniqueRecipes, Object.keys(s.discoveredRecipes).length),
      target: totalUniqueRecipes,
    }),
  },
];
