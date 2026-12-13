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
      `売値 +${lv * 8}% ／ キラ変異率 ${Math.min(25, 5 + lv * 2)}%`,
    maxLevel: 10,
    baseCost: 300,
    costMultiplier: 1.75,
    accentColor: 'from-amber-500 to-yellow-400',
  },
  {
    id: 'synthesizer',
    name: '元素増産マシン',
    emoji: '⚗️',
    description: '毎日のミッションで手に入る元素の数が増える！Lv.5以上で中級元素もたまに混ざるぞ！',
    effectSummary: (lv) =>
      `ミッション報酬 +${lv}個${lv >= 5 ? '（中級ボーナスあり）' : ''}`,
    maxLevel: 10,
    baseCost: 350,
    costMultiplier: 1.8,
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
    baseCost: 450,
    costMultiplier: 1.85,
    accentColor: 'from-fuchsia-500 to-purple-500',
  },
  {
    id: 'spaceLab',
    name: '宇宙ラボ拡張',
    emoji: '🛸',
    description: '無重力実験室を増設し、全アイテムの売値をドカンと大幅アップ！究極のやりこみ設備！',
    effectSummary: (lv) => `全アイテム売値 +${lv * 25}%`,
    maxLevel: 10,
    baseCost: 1200,
    costMultiplier: 2.05,
    accentColor: 'from-indigo-500 to-sky-400',
  },
];

export function getFacilityUpgradeCost(facility: FacilityMaster, currentLevel: number): number {
  if (currentLevel >= facility.maxLevel) return 0;
  return Math.round((facility.baseCost * Math.pow(facility.costMultiplier, currentLevel)) / 10) * 10;
}

export const DAILY_MISSIONS: MissionMaster[] = [
  {
    id: 'reading',
    title: '音読（おんどく）',
    emoji: '📖',
    description: '大きな声でハキハキ読めた！',
    baseCount: 2,
    xpReward: 25,
  },
  {
    id: 'homework',
    title: '学校の宿題',
    emoji: '📝',
    description: 'ていねいに最後までやりきった！',
    baseCount: 3,
    xpReward: 35,
  },
  {
    id: 'cleanup',
    title: 'かたづけ・お手伝い',
    emoji: '🧹',
    description: '机や部屋をピカピカにした！',
    baseCount: 2,
    xpReward: 25,
  },
  {
    id: 'prep',
    title: '明日のじゅんび',
    emoji: '🎒',
    description: '時間割と持ち物をそろえた！',
    baseCount: 2,
    xpReward: 25,
  },
  {
    id: 'drill',
    title: '計算・漢字トレーニング',
    emoji: '🔥',
    description: 'コツコツ勉強してレベルアップ！',
    baseCount: 3,
    xpReward: 35,
  },
];

export const TEST_SUBJECTS: TestSubject[] = ['算数', '国語', '理科', '社会', '漢字・計算'];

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

export const LAB_RANKS: LabRank[] = [
  { level: 1,  title: '見習いスライム研究員', minXp: 0,     badge: '🧪' },
  { level: 2,  title: 'ビーカー使いの小学生', minXp: 120,   badge: '🫧' },
  { level: 3,  title: '元素マスター候補生',   minXp: 320,   badge: '⚗️' },
  { level: 4,  title: 'サイバー理科室リーダー', minXp: 650, badge: '⚡' },
  { level: 5,  title: '合金メカ開発エンジニア', minXp: 1150, badge: '🤖' },
  { level: 6,  title: '同位体ハンター博士',   minXp: 1900,  badge: '✨' },
  { level: 7,  title: '超高圧クリスタル賢者', minXp: 3000,  badge: '💎' },
  { level: 8,  title: 'ノーベル級ジュニア教授', minXp: 4600, badge: '🏅' },
  { level: 9,  title: '銀河ステーション所長', minXp: 7000,  badge: '🛰️' },
  { level: 10, title: '宇宙一の科学王',       minXp: 10500, badge: '👑' },
];

const totalUniqueRecipes = RECIPES.length;

export const ACHIEVEMENTS: AchievementMaster[] = [
  {
    id: 'first_exp',
    title: 'はじめての大実験',
    description: 'ビーカーで初めて合成実験を成功させる',
    emoji: '🧪',
    rewardGold: 200,
    check: (s) => s.stats.totalExperiments >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.totalExperiments), target: 1 }),
  },
  {
    id: 'exp_10',
    title: '実験マニア',
    description: '合成実験を合計10回行う',
    emoji: '⚗️',
    rewardGold: 500,
    check: (s) => s.stats.totalExperiments >= 10,
    progress: (s) => ({ current: Math.min(10, s.stats.totalExperiments), target: 10 }),
  },
  {
    id: 'exp_50',
    title: '止まらない科学魂',
    description: '合成実験を合計50回行う',
    emoji: '🔥',
    rewardGold: 2500,
    check: (s) => s.stats.totalExperiments >= 50,
    progress: (s) => ({ current: Math.min(50, s.stats.totalExperiments), target: 50 }),
  },
  {
    id: 'exp_150',
    title: '伝説の実験マスター',
    description: '合成実験を合計150回行う',
    emoji: '🌌',
    rewardGold: 10000,
    check: (s) => s.stats.totalExperiments >= 150,
    progress: (s) => ({ current: Math.min(150, s.stats.totalExperiments), target: 150 }),
  },
  {
    id: 'mission_5',
    title: 'コツコツ毎日の力',
    description: 'ミッションを合計5回クリアする',
    emoji: '📖',
    rewardGold: 400,
    check: (s) => s.stats.totalMissions >= 5,
    progress: (s) => ({ current: Math.min(5, s.stats.totalMissions), target: 5 }),
  },
  {
    id: 'mission_30',
    title: '習慣化のチャンピオン',
    description: 'ミッションを合計30回クリアする',
    emoji: '🌟',
    rewardGold: 3000,
    check: (s) => s.stats.totalMissions >= 30,
    progress: (s) => ({ current: Math.min(30, s.stats.totalMissions), target: 30 }),
  },
  {
    id: 'perfect_1',
    title: '祝・テスト100点満点！',
    description: 'テストで100点を1回記録する',
    emoji: '💯',
    rewardGold: 1000,
    check: (s) => s.stats.perfectScores >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.perfectScores), target: 1 }),
  },
  {
    id: 'perfect_5',
    title: '満点量産マシン',
    description: 'テストで100点を合計5回記録する',
    emoji: '🎓',
    rewardGold: 5000,
    check: (s) => s.stats.perfectScores >= 5,
    progress: (s) => ({ current: Math.min(5, s.stats.perfectScores), target: 5 }),
  },
  {
    id: 'gold_5000',
    title: 'はじめての大金持ち',
    description: '累計売上 5,000 G を達成する',
    emoji: '💰',
    rewardGold: 1000,
    check: (s) => s.totalGoldEarned >= 5000,
    progress: (s) => ({ current: Math.min(5000, s.totalGoldEarned), target: 5000 }),
  },
  {
    id: 'gold_50000',
    title: '研究所大富豪',
    description: '累計売上 50,000 G を達成する',
    emoji: '🏦',
    rewardGold: 8000,
    check: (s) => s.totalGoldEarned >= 50000,
    progress: (s) => ({ current: Math.min(50000, s.totalGoldEarned), target: 50000 }),
  },
  {
    id: 'isotope_1',
    title: 'キラキラ同位体発見！',
    description: 'レア変異種（キラ版）を初めて生み出す',
    emoji: '✨',
    rewardGold: 800,
    check: (s) => s.stats.isotopesFound >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.isotopesFound), target: 1 }),
  },
  {
    id: 'isotope_10',
    title: '黄金同位体コレクター',
    description: 'レア変異種（キラ版）を合計10回生み出す',
    emoji: '🌈',
    rewardGold: 4500,
    check: (s) => s.stats.isotopesFound >= 10,
    progress: (s) => ({ current: Math.min(10, s.stats.isotopesFound), target: 10 }),
  },
  {
    id: 'diamond_1',
    title: '超高圧の奇跡・ダイヤ誕生',
    description: '炭素＋炭素からダイヤモンドゴーレムを生み出す',
    emoji: '💎',
    rewardGold: 2000,
    check: (s) => s.stats.diamondsFound >= 1,
    progress: (s) => ({ current: Math.min(1, s.stats.diamondsFound), target: 1 }),
  },
  {
    id: 'elements_all',
    title: 'ミニ周期表コンプリート',
    description: '全14種類の元素をすべて入手する',
    emoji: '🧬',
    rewardGold: 4000,
    check: (s) => s.discoveredElements.length >= 14,
    progress: (s) => ({ current: Math.min(14, s.discoveredElements.length), target: 14 }),
  },
  {
    id: 'dex_half',
    title: '図鑑ハカセ（50%達成）',
    description: `固有スライム・メカ図鑑を${Math.ceil(totalUniqueRecipes / 2)}種以上発見する`,
    emoji: '📚',
    rewardGold: 3500,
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
    rewardGold: 25000,
    check: (s) => Object.keys(s.discoveredRecipes).length >= totalUniqueRecipes,
    progress: (s) => ({
      current: Math.min(totalUniqueRecipes, Object.keys(s.discoveredRecipes).length),
      target: totalUniqueRecipes,
    }),
  },
];
