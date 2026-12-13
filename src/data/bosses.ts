import { BattleStatType, ElementId, RecipeItem } from '../types/game';
import { ELEMENTS } from './elements';
import { RECIPES } from './recipes';

export const MAX_BOSS_BATTLES_PER_DAY = 3;

export const BATTLE_STAT_META: Record<
  BattleStatType,
  { label: string; shortLabel: string; emoji: string; colorClass: string; bgClass: string }
> = {
  vitality: {
    label: '体力・魔力',
    shortLabel: '体力魔力',
    emoji: '💚',
    colorClass: 'text-emerald-300',
    bgClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200',
  },
  power: {
    label: '攻撃・防御',
    shortLabel: '攻撃防御',
    emoji: '⚔️',
    colorClass: 'text-rose-300',
    bgClass: 'bg-rose-500/15 border-rose-400/40 text-rose-200',
  },
  agility: {
    label: '素早さ・器用さ',
    shortLabel: '素早器用',
    emoji: '⚡',
    colorClass: 'text-amber-300',
    bgClass: 'bg-amber-500/15 border-amber-400/40 text-amber-200',
  },
};

const RARITY_STAT_VALUE: Record<number, number> = {
  1: 10,
  2: 20,
  3: 35,
  4: 55,
  5: 80,
};

/**
 * 全101種のスライム・メカを「体力・魔力」「攻撃・防御」「素早さ・器用さ」のいずれかに割り振る
 */
export function getRecipeBattleStat(recipe: RecipeItem): {
  type: BattleStatType;
  baseValue: number;
  isotopeBonus: number;
} {
  const primary = ELEMENTS[recipe.primaryElement];
  const elCat = primary?.category ?? 'nonmetal';

  let type: BattleStatType;
  if (recipe.category === 'slime') {
    type = 'vitality';
  } else if (recipe.category === 'cosmic') {
    type = 'agility';
  } else if (recipe.category === 'crystal') {
    type =
      elCat === 'nonmetal' || elCat === 'noble_gas' || elCat === 'halogen' || elCat === 'lanthanide'
        ? 'vitality'
        : 'power';
  } else {
    // mecha: 金属・貴金属・アクチノイド等は攻撃防御系、それ以外（半導体・ロケット・ガス・電池等）は素早さ器用さ系
    type =
      elCat === 'metal' || elCat === 'precious' || elCat === 'actinide' || elCat === 'alkaline_earth'
        ? 'power'
        : 'agility';
  }

  const baseValue = RARITY_STAT_VALUE[recipe.rarity] ?? 10;
  const isotopeBonus = Math.round(baseValue * 0.5);
  return { type, baseValue, isotopeBonus };
}

export interface LabBattleStats {
  vitality: number;
  power: number;
  agility: number;
  total: number;
  counts: Record<BattleStatType, number>;
}

/**
 * 図鑑登録ベースで3属性の合計値を計算（通常発見＋✨キラ発見で+50%）
 */
export function calculateLabBattleStats(
  discoveredRecipes: Record<string, { normal: boolean; isotope: boolean }>
): LabBattleStats {
  const stats: LabBattleStats = {
    vitality: 0,
    power: 0,
    agility: 0,
    total: 0,
    counts: { vitality: 0, power: 0, agility: 0 },
  };

  for (const recipe of RECIPES) {
    const entry = discoveredRecipes[recipe.id];
    if (!entry || (!entry.normal && !entry.isotope)) continue;
    const { type, baseValue, isotopeBonus } = getRecipeBattleStat(recipe);
    const gained = baseValue + (entry.isotope ? isotopeBonus : 0);
    stats[type] += gained;
    stats.total += gained;
    stats.counts[type] += 1;
  }

  return stats;
}

export interface BossMaster {
  id: string;
  index: number;
  unlockLevel: number;
  name: string;
  title: string;
  specialty: BattleStatType | 'balanced';
  image: string;
  recommendedPower: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  magicSkill: string;
  specialSkill: string;
  canHeal?: boolean;
  firstClearGold: number;
  firstClearElements: Partial<Record<ElementId, number>>;
  rematchGold: number;
  introQuote: string;
  defeatQuote: string;
}

export const BOSSES: BossMaster[] = [
  {
    id: 'boss_10',
    index: 1,
    unlockLevel: 10,
    name: 'サビサビ鉄食いスライム',
    title: '第1の刺客',
    specialty: 'power',
    image: './bosses/boss-1.jpg',
    recommendedPower: 120,
    hp: 220,
    atk: 46,
    def: 12,
    spd: 25,
    magicSkill: '酸化ドロドロ液',
    specialSkill: 'さびギア・クラッシュ',
    firstClearGold: 1500,
    firstClearElements: { Fe: 3, Cu: 2 },
    rematchGold: 150,
    introQuote: 'ギシシ…お前の研究所の鉄をぜんぶサビさせてやる！',
    defeatQuote: 'ぐわぁ…ピカピカの元素パワーに負けた…！',
  },
  {
    id: 'boss_20',
    index: 2,
    unlockLevel: 20,
    name: '静電気ファントム',
    title: '第2の刺客',
    specialty: 'agility',
    image: './bosses/boss-2.jpg',
    recommendedPower: 320,
    hp: 460,
    atk: 78,
    def: 22,
    spd: 68,
    magicSkill: '高圧スパーク波',
    specialSkill: '音速ボルトラッシュ',
    firstClearGold: 2500,
    firstClearElements: { Li: 2, Ti: 2, Ag: 1 },
    rematchGold: 250,
    introQuote: 'ビリビリッ！ボクのスピードについてこられるかな？',
    defeatQuote: 'パチッ…電気がショートしちゃったぁ！',
  },
  {
    id: 'boss_30',
    index: 3,
    unlockLevel: 30,
    name: '強酸キメラ',
    title: '第3の刺客',
    specialty: 'vitality',
    image: './bosses/boss-3.jpg',
    recommendedPower: 600,
    hp: 820,
    atk: 112,
    def: 34,
    spd: 55,
    magicSkill: '超濃硫酸シャワー',
    specialSkill: 'ベノム・メルトバイト',
    canHeal: true,
    firstClearGold: 4000,
    firstClearElements: { F: 2, Ne: 1, Kr: 1 },
    rematchGold: 350,
    introQuote: 'グツグツ…どんなメカも一瞬で溶かしてやろう！',
    defeatQuote: 'シュワワ…中和されて力が抜けていく…！',
  },
  {
    id: 'boss_40',
    index: 4,
    unlockLevel: 40,
    name: 'クロガネ重装甲ゴーレム',
    title: '第4の刺客',
    specialty: 'power',
    image: './bosses/boss-4.jpg',
    recommendedPower: 950,
    hp: 1320,
    atk: 158,
    def: 68,
    spd: 42,
    magicSkill: '超重力プレス波',
    specialSkill: 'タングステン鉄拳',
    firstClearGold: 6000,
    firstClearElements: { W: 2, Pt: 1, Au: 1 },
    rematchGold: 450,
    introQuote: 'ドゴォン！ワシの超硬装甲を打ちぬけるかな？',
    defeatQuote: 'ガガガ…見事な一撃だ…装甲が砕けたぞ！',
  },
  {
    id: 'boss_50',
    index: 5,
    unlockLevel: 50,
    name: 'マグマ・デストロイヤー',
    title: '第5の刺客（折り返し大ボス）',
    specialty: 'balanced',
    image: './bosses/boss-5.jpg',
    recommendedPower: 1400,
    hp: 1920,
    atk: 215,
    def: 76,
    spd: 92,
    magicSkill: '大噴火プラズマフレア',
    specialSkill: 'メテオ・マグマハンマー',
    firstClearGold: 9000,
    firstClearElements: { Au: 2, Nd: 2, Xe: 1 },
    rematchGold: 600,
    introQuote: 'ゴオオォ！地球のマグマパワーを味わえぇっ！',
    defeatQuote: 'ドォォン…熱いバトルだったぜ、若き博士よ！',
  },
  {
    id: 'boss_60',
    index: 6,
    unlockLevel: 60,
    name: 'プリズム結晶ドラゴン',
    title: '第6の刺客',
    specialty: 'vitality',
    image: './bosses/boss-6.jpg',
    recommendedPower: 1950,
    hp: 2650,
    atk: 278,
    def: 95,
    spd: 120,
    magicSkill: '七色プリズムレーザー',
    specialSkill: 'ダイヤストームブレス',
    firstClearGold: 13000,
    firstClearElements: { Ir: 2, Os: 1, Eu: 2 },
    rematchGold: 750,
    introQuote: 'キィィン！まぶしき結晶の輝きにひれ伏すがよい！',
    defeatQuote: 'パリンッ…お前の光のほうが、さらに強かったか…！',
  },
  {
    id: 'boss_70',
    index: 7,
    unlockLevel: 70,
    name: '音速クォンタムナイト',
    title: '第7の刺客',
    specialty: 'agility',
    image: './bosses/boss-7.jpg',
    recommendedPower: 2600,
    hp: 3500,
    atk: 345,
    def: 118,
    spd: 185,
    magicSkill: '量子ワープ斬撃',
    specialSkill: '光速ツインプラズマ剣',
    firstClearGold: 18000,
    firstClearElements: { Rh: 2, Pd: 2, Yb: 2 },
    rematchGold: 900,
    introQuote: 'シュバッ！光より速い剣技、見切ってみせよ！',
    defeatQuote: '見事だ…俺の量子スピードを上回るとはな！',
  },
  {
    id: 'boss_80',
    index: 8,
    unlockLevel: 80,
    name: '核融合タイタン',
    title: '第8の刺客',
    specialty: 'power',
    image: './bosses/boss-8.jpg',
    recommendedPower: 3400,
    hp: 4650,
    atk: 430,
    def: 155,
    spd: 155,
    magicSkill: '超新星ガンマバースト',
    specialSkill: 'アクチノイド・コアスマッシュ',
    firstClearGold: 25000,
    firstClearElements: { U: 2, Pu: 2, Cf: 1 },
    rematchGold: 1200,
    introQuote: 'ズゥゥン…太陽の力を超える究極エネルギーだ！',
    defeatQuote: '炉心が…静まった…お前なら最後の神にも届く！',
  },
  {
    id: 'boss_90',
    index: 9,
    unlockLevel: 90,
    name: '宇宙創世神オガネソンΩ',
    title: '最終ラスボス（第9の刺客）',
    specialty: 'balanced',
    image: './bosses/boss-9.jpg',
    recommendedPower: 4500,
    hp: 6200,
    atk: 540,
    def: 195,
    spd: 210,
    magicSkill: 'ビッグバン・ジェネシス',
    specialSkill: '全118元素・終焉の裁き',
    canHeal: true,
    firstClearGold: 50000,
    firstClearElements: { Og: 3, Nh: 3, Au: 5 },
    rematchGold: 2000,
    introQuote: '我は全元素の頂点オガネソンΩ。真の元素マスターか試そう！',
    defeatQuote: '素晴らしい…宇宙の真理を解き明かした真の元素博士よ！',
  },
];

export interface BattleStep {
  turn: number;
  actor: 'player' | 'boss' | 'system';
  actionType: 'attack' | 'magic' | 'weapon' | 'heal' | 'dodge' | 'info';
  text: string;
  damage: number;
  heal: number;
  isCrit: boolean;
  playerHpAfter: number;
  bossHpAfter: number;
}

export interface BattleSimulationResult {
  won: boolean;
  timedOut: boolean;
  maxTurns: number;
  playerMaxHp: number;
  bossMaxHp: number;
  finalPlayerHp: number;
  finalBossHp: number;
  steps: BattleStep[];
  powerRatio: number;
}

const PLAYER_MAGIC_NAMES = [
  '元素プラズマ波',
  '絶対零度ブリザード',
  'ネオン・レーザー閃光',
  'オゾン・サンダー',
  'イオン嵐ストーム',
];

const PLAYER_WEAPON_NAMES = [
  'ダイヤブレード斬り',
  '超電導レールガン',
  '量子イオンキャノン',
  'チタン・ロケットパンチ',
  '反物質レーザー砲',
];

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * 4〜6ターン（ランダム）の完全自動RPGバトルをシミュレート
 * 属性合計が推奨パワー付近で勝率~50%、1.3倍で~85%+、0.7倍でも会心でワンチャン勝利！
 */
export function simulateBossBattle(
  stats: LabBattleStats,
  boss: BossMaster
): BattleSimulationResult {
  const maxTurns = 4 + Math.floor(Math.random() * 3); // 4, 5, or 6 turns
  const powerRatio = stats.total / Math.max(1, boss.recommendedPower);

  // プレイヤー戦闘パラメータ（3属性すべてが活きるバランス）
  const playerMaxHp = Math.round(110 + stats.vitality * 1.45 + stats.power * 0.45 + stats.agility * 0.2);
  const playerAtk = 22 + stats.power * 0.48 + stats.total * 0.14;
  const playerMag = 26 + stats.vitality * 0.52 + stats.total * 0.14;
  const playerWeaponAtk = 30 + (stats.power * 0.34 + stats.agility * 0.38) + stats.total * 0.14;
  const playerDef = 6 + stats.power * 0.18 + stats.vitality * 0.05;
  const playerSpd = 20 + stats.agility * 0.45;

  const critChance = Math.min(0.45, Math.max(0.08, 0.1 + (stats.agility / Math.max(80, boss.recommendedPower * 0.9)) * 0.25));
  const playerDodgeChance = Math.min(0.32, Math.max(0.05, 0.05 + (stats.agility / Math.max(80, boss.recommendedPower * 1.2)) * 0.2));
  const bossDodgeChance = boss.specialty === 'agility' ? 0.14 : 0.05;

  let playerHp = playerMaxHp;
  let bossHp = boss.hp;
  const steps: BattleStep[] = [];

  for (let turn = 1; turn <= maxTurns; turn++) {
    if (playerHp <= 0 || bossHp <= 0) break;

    const playerFirst = playerSpd * randRange(0.85, 1.15) >= boss.spd * randRange(0.85, 1.15);
    const order: ('player' | 'boss')[] = playerFirst ? ['player', 'boss'] : ['boss', 'player'];

    for (const actor of order) {
      if (playerHp <= 0 || bossHp <= 0) break;

      if (actor === 'player') {
        const roll = Math.random();
        // HPが42%以下なら確率で元素回復魔法
        if (playerHp < playerMaxHp * 0.42 && roll < 0.22) {
          const heal = Math.max(25, Math.round((playerMaxHp * 0.24 + stats.vitality * 0.18) * randRange(0.85, 1.2)));
          playerHp = Math.min(playerMaxHp, playerHp + heal);
          steps.push({
            turn,
            actor: 'player',
            actionType: 'heal',
            text: `💚 元素ヒーリング！スライム隊のHPが ${heal} 回復した！`,
            damage: 0,
            heal,
            isCrit: false,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
          continue;
        }

        // ボスの回避判定
        if (Math.random() < bossDodgeChance) {
          steps.push({
            turn,
            actor: 'player',
            actionType: 'dodge',
            text: `💨 スライム隊の攻撃！しかし ${boss.name} にかわされた！`,
            damage: 0,
            heal: 0,
            isCrit: false,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
          continue;
        }

        const isCrit = Math.random() < critChance;
        const critMult = isCrit ? 1.75 : 1.0;

        if (roll < 0.36) {
          // ⚔️ 通常攻撃
          const raw = Math.max(12, playerAtk * 1.18 - boss.def * 0.55);
          const dmg = Math.max(10, Math.round(raw * randRange(0.82, 1.24) * critMult));
          bossHp = Math.max(0, bossHp - dmg);
          steps.push({
            turn,
            actor: 'player',
            actionType: 'attack',
            text: `${isCrit ? '💥 会心の一撃！' : '⚔️'} スライム隊の総攻撃！ ${dmg} ダメージ！`,
            damage: dmg,
            heal: 0,
            isCrit,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
        } else if (roll < 0.68) {
          // ✨ 元素魔法（高防御の敵にも通りやすい）
          const magicName = PLAYER_MAGIC_NAMES[Math.floor(Math.random() * PLAYER_MAGIC_NAMES.length)];
          const raw = Math.max(15, playerMag * 1.24 - boss.def * 0.25);
          const dmg = Math.max(12, Math.round(raw * randRange(0.82, 1.28) * critMult));
          bossHp = Math.max(0, bossHp - dmg);
          steps.push({
            turn,
            actor: 'player',
            actionType: 'magic',
            text: `${isCrit ? '💥 魔力暴走クリティカル！' : '✨'} 元素魔法「${magicName}」！ ${dmg} ダメージ！`,
            damage: dmg,
            heal: 0,
            isCrit,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
        } else {
          // 🔫 特殊武器
          const weaponName = PLAYER_WEAPON_NAMES[Math.floor(Math.random() * PLAYER_WEAPON_NAMES.length)];
          const raw = Math.max(18, playerWeaponAtk * 1.32 - boss.def * 0.38);
          const dmg = Math.max(14, Math.round(raw * randRange(0.8, 1.3) * critMult));
          bossHp = Math.max(0, bossHp - dmg);
          steps.push({
            turn,
            actor: 'player',
            actionType: 'weapon',
            text: `${isCrit ? '💥 超必殺クリティカル！' : '🔫'} 特殊武器「${weaponName}」！ ${dmg} ダメージ！`,
            damage: dmg,
            heal: 0,
            isCrit,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
        }
      } else {
        // Boss turn
        const bRoll = Math.random();
        if (boss.canHeal && bossHp < boss.hp * 0.5 && bRoll < 0.2) {
          const heal = Math.round(boss.hp * 0.1 * randRange(0.85, 1.15));
          bossHp = Math.min(boss.hp, bossHp + heal);
          steps.push({
            turn,
            actor: 'boss',
            actionType: 'heal',
            text: `🧪 ${boss.name} はエネルギーを吸収し HPを ${heal} 回復した！`,
            damage: 0,
            heal,
            isCrit: false,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
          continue;
        }

        if (Math.random() < playerDodgeChance) {
          steps.push({
            turn,
            actor: 'boss',
            actionType: 'dodge',
            text: `⚡ ${boss.name} の攻撃！スライム隊はすばやく回避した！`,
            damage: 0,
            heal: 0,
            isCrit: false,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
          continue;
        }

        const bossCrit = Math.random() < 0.1;
        const critMult = bossCrit ? 1.5 : 1.0;

        if (bRoll < 0.45) {
          const raw = Math.max(10, boss.atk * 0.92 - playerDef * 0.55);
          const dmg = Math.max(8, Math.round(raw * randRange(0.8, 1.22) * critMult));
          playerHp = Math.max(0, playerHp - dmg);
          steps.push({
            turn,
            actor: 'boss',
            actionType: 'attack',
            text: `${bossCrit ? '💢 痛恨の一撃！' : '👾'} ${boss.name} の攻撃！ ${dmg} ダメージを受けた！`,
            damage: dmg,
            heal: 0,
            isCrit: bossCrit,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
        } else if (bRoll < 0.78) {
          const raw = Math.max(12, boss.atk * 1.06 - playerDef * 0.35);
          const dmg = Math.max(10, Math.round(raw * randRange(0.82, 1.22) * critMult));
          playerHp = Math.max(0, playerHp - dmg);
          steps.push({
            turn,
            actor: 'boss',
            actionType: 'magic',
            text: `🔥 ${boss.name} の魔法「${boss.magicSkill}」！ ${dmg} ダメージ！`,
            damage: dmg,
            heal: 0,
            isCrit: bossCrit,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
        } else {
          const raw = Math.max(15, boss.atk * 1.18 - playerDef * 0.45);
          const dmg = Math.max(12, Math.round(raw * randRange(0.85, 1.25) * critMult));
          playerHp = Math.max(0, playerHp - dmg);
          steps.push({
            turn,
            actor: 'boss',
            actionType: 'weapon',
            text: `💀 ${boss.name} の必殺「${boss.specialSkill}」！ ${dmg} の大ダメージ！`,
            damage: dmg,
            heal: 0,
            isCrit: bossCrit,
            playerHpAfter: playerHp,
            bossHpAfter: bossHp,
          });
        }
      }
    }
  }

  const won = bossHp <= 0 && playerHp > 0;
  const timedOut = bossHp > 0 && playerHp > 0;

  if (timedOut) {
    steps.push({
      turn: maxTurns,
      actor: 'system',
      actionType: 'info',
      text: `⏱️ ${maxTurns}ターン終了！あと少しで倒せそうだったが、${boss.name} に逃げられてしまった…！`,
      damage: 0,
      heal: 0,
      isCrit: false,
      playerHpAfter: playerHp,
      bossHpAfter: bossHp,
    });
  }

  return {
    won,
    timedOut,
    maxTurns,
    playerMaxHp,
    bossMaxHp: boss.hp,
    finalPlayerHp: playerHp,
    finalBossHp: bossHp,
    steps,
    powerRatio,
  };
}
