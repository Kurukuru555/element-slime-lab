import { ElementId, RecipeItem } from '../types/game';
import { ELEMENTS } from './elements';

export const RECIPES: RecipeItem[] = [
  // === 基本元素レシピ ===
  {
    id: 'water_slime',
    name: 'H₂O 水スライム',
    formula: 'H₂O',
    emoji: '💧',
    ingredients: ['H', 'O'],
    basePrice: 120,
    rarity: 1,
    category: 'slime',
    primaryElement: 'H',
    scienceNote: '水素と酸素がくっつくと水になる！地球のすべての生命の源だよ。',
  },
  {
    id: 'hydrogen_rocket',
    name: '水素ロケットスライム',
    formula: 'H₂',
    emoji: '🚀',
    ingredients: ['H', 'H'],
    basePrice: 110,
    rarity: 1,
    category: 'mecha',
    primaryElement: 'H',
    scienceNote: '水素は宇宙で一番軽い気体！液体にしてロケットを宇宙へ打ち上げる燃料になるぞ。',
  },
  {
    id: 'ozone_barrier',
    name: 'オゾンバリアスライム',
    formula: 'O₃',
    emoji: '🛡️',
    ingredients: ['O', 'O'],
    basePrice: 115,
    rarity: 1,
    category: 'slime',
    primaryElement: 'O',
    scienceNote: '酸素が3つくっついたオゾンは、太陽の強い紫外線から地球を守るバリアになるよ！',
  },
  {
    id: 'graphite_slime',
    name: 'えんぴつ芯スライム（黒鉛）',
    formula: 'C (黒鉛)',
    emoji: '✏️',
    ingredients: ['C', 'C'],
    basePrice: 130,
    rarity: 1,
    category: 'slime',
    primaryElement: 'C',
    scienceNote: '炭素がシート状に重なるとやわらかい黒鉛に。紙にこすると文字が書けるんだ！',
  },
  {
    id: 'diamond_golem',
    name: 'ダイヤモンドゴーレム',
    formula: 'C (ダイヤ)',
    emoji: '💎',
    ingredients: ['C', 'C'],
    basePrice: 1450,
    rarity: 4,
    category: 'crystal',
    primaryElement: 'C',
    pressMinLevel: 3,
    altOfRecipeId: 'graphite_slime',
    scienceNote: '同じ炭素でも超高圧でギュッと押しつぶすと、世界で一番かたい宝石ダイヤになる！',
  },
  {
    id: 'soda_slime',
    name: '炭酸しゅわしゅわスライム',
    formula: 'CO₂',
    emoji: '🫧',
    ingredients: ['C', 'O'],
    basePrice: 125,
    rarity: 1,
    category: 'slime',
    primaryElement: 'C',
    scienceNote: '炭素と酸素で二酸化炭素に！水に溶かすとサイダーのしゅわしゅわ泡になるよ。',
  },
  {
    id: 'methane_fire',
    name: 'メタンファイアスライム',
    formula: 'CH₄',
    emoji: '🔥',
    ingredients: ['C', 'H'],
    basePrice: 135,
    rarity: 1,
    category: 'slime',
    primaryElement: 'C',
    scienceNote: '天然ガスの主成分！燃やすと強いエネルギーを出すから発電やコンロに使われるよ。',
  },
  {
    id: 'ammonia_slime',
    name: 'ひりょう・アンモニアスライム',
    formula: 'NH₃',
    emoji: '🌱',
    ingredients: ['N', 'H'],
    basePrice: 140,
    rarity: 1,
    category: 'slime',
    primaryElement: 'N',
    scienceNote: '空気の8割を占める窒素と水素から、植物をぐんぐん育てる栄養ができる！',
  },
  {
    id: 'liquid_nitrogen',
    name: '液体窒素フリーズスライム',
    formula: 'N₂ (-196℃)',
    emoji: '❄️',
    ingredients: ['N', 'N'],
    basePrice: 150,
    rarity: 2,
    category: 'slime',
    primaryElement: 'N',
    scienceNote: '窒素をマイナス196℃まで冷やすと液体に！バナナでクギが打てるほどカチコチになるぞ。',
  },
  {
    id: 'lightning_no',
    name: 'カミナリ窒素スライム',
    formula: 'NO₂',
    emoji: '⚡',
    ingredients: ['N', 'O'],
    basePrice: 145,
    rarity: 2,
    category: 'slime',
    primaryElement: 'N',
    scienceNote: 'ふだんは反応しない窒素と酸素も、カミナリのすごいエネルギーで結びつくんだ！',
  },
  {
    id: 'steel_robo',
    name: 'はがね（鋼鉄）ロボ',
    formula: 'Fe + C',
    emoji: '⚔️',
    ingredients: ['Fe', 'C'],
    basePrice: 210,
    rarity: 2,
    category: 'mecha',
    primaryElement: 'Fe',
    scienceNote: '鉄に少しだけ炭素を混ぜると、めちゃくちゃ頑丈な「鋼（はがね）」になる！',
  },
  {
    id: 'magnet_slime',
    name: 'じしゃく（酸化鉄）スライム',
    formula: 'Fe₃O₄',
    emoji: '🧲',
    ingredients: ['Fe', 'O'],
    basePrice: 185,
    rarity: 2,
    category: 'slime',
    primaryElement: 'Fe',
    scienceNote: '鉄が酸素と結びついてさびると、黒さび（磁鉄鉱）になって磁石の力が生まれることも！',
  },
  {
    id: 'iron_mecha',
    name: '超合金アイアンメカ',
    formula: 'Fe',
    emoji: '🤖',
    ingredients: ['Fe', 'Fe'],
    basePrice: 195,
    rarity: 2,
    category: 'mecha',
    primaryElement: 'Fe',
    scienceNote: '鉄の原子がぎっしり並ぶと、大きな橋や電車、高層ビルを支えるすごい力持ちになる！',
  },
  {
    id: 'hydrogen_tank_robo',
    name: '水素吸蔵タンクロボ',
    formula: 'Fe-H',
    emoji: '🔋',
    ingredients: ['Fe', 'H'],
    basePrice: 190,
    rarity: 2,
    category: 'mecha',
    primaryElement: 'Fe',
    scienceNote: '金属の原子のすき間に、小さな水素をスポンジみたいにぎゅっと閉じ込めて運べるよ！',
  },

  // === 中級元素レシピ ===
  {
    id: 'salt_crystal',
    name: 'しおの結晶スライム',
    formula: 'NaCl',
    emoji: '🧂',
    ingredients: ['Na', 'Cl'],
    basePrice: 520,
    rarity: 3,
    category: 'crystal',
    primaryElement: 'Na',
    scienceNote: '危ない金属ナトリウムと毒ガス塩素が混ざると、なんと食べられる塩に変身する！',
  },
  {
    id: 'soap_slime',
    name: 'せっけんのもとスライム',
    formula: 'NaOH',
    emoji: '🧼',
    ingredients: ['Na', 'O'],
    basePrice: 410,
    rarity: 2,
    category: 'slime',
    primaryElement: 'Na',
    scienceNote: 'ナトリウムの仲間は油をとかすパワーが強く、せっけん作りに大活躍するよ。',
  },
  {
    id: 'sodium_boom',
    name: 'ばくはつナトリウムスライム',
    formula: 'Na + H₂O',
    emoji: '💥',
    ingredients: ['Na', 'H'],
    basePrice: 430,
    rarity: 2,
    category: 'slime',
    primaryElement: 'Na',
    scienceNote: 'ナトリウムは水と出会うとパチパチ水素を出しながら激しく反応する超元気な金属！',
  },
  {
    id: 'stomach_acid',
    name: '胃酸パワー・塩酸スライム',
    formula: 'HCl',
    emoji: '🧪',
    ingredients: ['H', 'Cl'],
    basePrice: 390,
    rarity: 2,
    category: 'slime',
    primaryElement: 'Cl',
    scienceNote: '強い酸の塩酸は、じつはぼくたちの胃の中にもあって食べ物をとかしているよ！',
  },
  {
    id: 'pool_clean',
    name: 'プールぴかぴかスライム',
    formula: 'ClO',
    emoji: '🏊',
    ingredients: ['Cl', 'O'],
    basePrice: 400,
    rarity: 2,
    category: 'slime',
    primaryElement: 'Cl',
    scienceNote: '塩素と酸素のチームワークでバイキンをやっつけ、プールや水道水をきれいに守るよ！',
  },
  {
    id: 'crystal_glass',
    name: 'くりすたるガラススライム',
    formula: 'SiO₂',
    emoji: '🔮',
    ingredients: ['Si', 'O'],
    basePrice: 450,
    rarity: 2,
    category: 'crystal',
    primaryElement: 'Si',
    scienceNote: '砂の主成分ケイ素と酸素をドロドロにとかして冷やすと、透き通ったガラスに変身！',
  },
  {
    id: 'quartz_clock_mecha',
    name: 'クォーツ時計メカ',
    formula: 'SiO₂ (水晶)',
    emoji: '⏱️',
    ingredients: ['Si', 'O'],
    basePrice: 1680,
    rarity: 4,
    category: 'mecha',
    primaryElement: 'Si',
    pressMinLevel: 4,
    altOfRecipeId: 'crystal_glass',
    scienceNote: '超高圧で育った水晶に電気を流すと、1秒を正確にきざむ「圧電効果」が起きるんだ！',
  },
  {
    id: 'semiconductor_mecha',
    name: '半導体チップメカ',
    formula: 'Si + Cu',
    emoji: '💻',
    ingredients: ['Si', 'Cu'],
    basePrice: 680,
    rarity: 3,
    category: 'mecha',
    primaryElement: 'Si',
    scienceNote: '砂からとれるケイ素と電気を通す銅で、スマホやゲーム機の頭脳（CPU）ができる！',
  },
  {
    id: 'sic_armor_robo',
    name: 'シリコンカーバイド装甲ロボ',
    formula: 'SiC',
    emoji: '🦾',
    ingredients: ['Si', 'C'],
    basePrice: 490,
    rarity: 3,
    category: 'mecha',
    primaryElement: 'Si',
    scienceNote: 'ケイ素と炭素ががっちり組むとダイヤにせまる硬さに！宇宙船の耐熱パネルにも使うぞ。',
  },
  {
    id: 'magma_ore_slime',
    name: 'マグマ鉱石スライム',
    formula: 'Al-Si',
    emoji: '🌋',
    ingredients: ['Si', 'Al'],
    basePrice: 560,
    rarity: 3,
    category: 'crystal',
    primaryElement: 'Si',
    scienceNote: '地球の地面のほとんどはケイ素とアルミでできた岩石！大地をつくる名コンビだ。',
  },
  {
    id: 'duralumin_plane',
    name: 'ジュラルミン飛行機ロボ',
    formula: 'Al + Cu',
    emoji: '✈️',
    ingredients: ['Al', 'Cu'],
    basePrice: 640,
    rarity: 3,
    category: 'mecha',
    primaryElement: 'Al',
    scienceNote: '軽いアルミに銅を少し混ぜると、軽くてめちゃくちゃ強い合金「ジュラルミン」になり空を飛べる！',
  },
  {
    id: 'ruby_crystal',
    name: 'ルビー結晶スライム',
    formula: 'Al₂O₃',
    emoji: '♦️',
    ingredients: ['Al', 'O'],
    basePrice: 480,
    rarity: 3,
    category: 'crystal',
    primaryElement: 'Al',
    scienceNote: 'アルミと酸素の結晶（コランダム）はすごく硬く、少し別の元素が混ざると宝石ルビーやサファイアに！',
  },
  {
    id: 'one_yen_robo',
    name: '1円玉メタリックロボ',
    formula: 'Al (1g)',
    emoji: '🪙',
    ingredients: ['Al', 'Al'],
    basePrice: 510,
    rarity: 3,
    category: 'mecha',
    primaryElement: 'Al',
    scienceNote: '1円玉は100%アルミニウムで重さはぴったり1グラム！水にそっと置くと表面張力で浮くよ。',
  },
  {
    id: 'patina_slime',
    name: '自由の女神・緑青スライム',
    formula: 'CuO / 緑青',
    emoji: '🗽',
    ingredients: ['Cu', 'O'],
    basePrice: 440,
    rarity: 2,
    category: 'slime',
    primaryElement: 'Cu',
    scienceNote: '銅が酸素と反応してできる緑色のさび「緑青」は、中身の銅を守るバリアになるんだ！',
  },
  {
    id: 'electromagnet_mecha',
    name: '電磁石モーターメカ',
    formula: 'Cu + Fe',
    emoji: '⚙️',
    ingredients: ['Cu', 'Fe'],
    basePrice: 470,
    rarity: 3,
    category: 'mecha',
    primaryElement: 'Cu',
    scienceNote: '銅線のコイルと鉄の芯に電気を流すと強力な電磁石に！ミニ四駆や新幹線を動かすよ。',
  },
  {
    id: 'cable_slime',
    name: 'でんせんパワー・スライム',
    formula: 'Cu',
    emoji: '🔌',
    ingredients: ['Cu', 'Cu'],
    basePrice: 530,
    rarity: 3,
    category: 'slime',
    primaryElement: 'Cu',
    scienceNote: '銅は電気をスイスイ通すので、家の壁の中の電線や充電ケーブルに大活躍しているよ！',
  },
  {
    id: 'water_glass_slime',
    name: '水ガラス・スライム',
    formula: 'Na₂SiO₃',
    emoji: '🧊',
    ingredients: ['Na', 'Si'],
    basePrice: 540,
    rarity: 3,
    category: 'slime',
    primaryElement: 'Na',
    scienceNote: 'ナトリウムとケイ素でできる「水ガラス」は、水に溶けるふしぎなガラス。ケミカルガーデン実験の主役！',
  },

  // === 超レア元素レシピ ===
  {
    id: 'solar_fusion',
    name: '太陽核融合スライム',
    formula: 'H + He',
    emoji: '☀️',
    ingredients: ['H', 'He'],
    basePrice: 1850,
    rarity: 5,
    category: 'cosmic',
    primaryElement: 'He',
    scienceNote: '太陽の中で水素がヘリウムに変わるとき、地球を照らす莫大な核融合エネルギーが生まれる！',
  },
  {
    id: 'stratosphere_balloon',
    name: '成層圏バルーンメカ',
    formula: 'He',
    emoji: '🎈',
    ingredients: ['He', 'He'],
    basePrice: 2100,
    rarity: 4,
    category: 'mecha',
    primaryElement: 'He',
    scienceNote: '軽くてぜったい燃えないヘリウム気球なら、青い地球が見える高さ30kmの成層圏まで飛べる！',
  },
  {
    id: 'deep_sea_diver',
    name: '深海ダイバー・スライム',
    formula: 'He + O₂',
    emoji: '🤿',
    ingredients: ['He', 'O'],
    basePrice: 1650,
    rarity: 4,
    category: 'slime',
    primaryElement: 'He',
    scienceNote: '深い海では窒素が体によくないため、酸素にヘリウムを混ぜた特別な空気（ヘリオックス）で潜るよ！',
  },
  {
    id: 'neon_light_mecha',
    name: 'ネオンライト・メカ',
    formula: 'Ne + Cu',
    emoji: '🌈',
    ingredients: ['Ne', 'Cu'],
    basePrice: 2250,
    rarity: 4,
    category: 'mecha',
    primaryElement: 'Ne',
    scienceNote: 'ネオンガスに銅の電極から電気を流すと、電子が元気になってカラフルにピカッと光る！',
  },
  {
    id: 'laser_beam_mecha',
    name: 'レーザービーム・メカ',
    formula: 'He-Ne',
    emoji: '🔦',
    ingredients: ['Ne', 'He'],
    basePrice: 2950,
    rarity: 5,
    category: 'mecha',
    primaryElement: 'Ne',
    scienceNote: 'ヘリウムとネオンのガスを組み合わせると、まっすぐ遠くまで届く赤いレーザー光線が生まれる！',
  },
  {
    id: 'film_camera_slime',
    name: 'フィルムカメラ・スライム',
    formula: 'AgCl',
    emoji: '📸',
    ingredients: ['Ag', 'Cl'],
    basePrice: 2300,
    rarity: 4,
    category: 'crystal',
    primaryElement: 'Ag',
    scienceNote: '銀と塩素の「塩化銀」は、光が当たると色が変わる性質を使って写真のフィルムに活躍したよ！',
  },
  {
    id: 'magic_mirror_slime',
    name: 'ぴかぴか魔法の鏡スライム',
    formula: 'Ag',
    emoji: '🪞',
    ingredients: ['Ag', 'O'],
    basePrice: 2150,
    rarity: 4,
    category: 'crystal',
    primaryElement: 'Ag',
    scienceNote: '銀はすべての金属の中でいちばん光を反射するチャンピオン！本物の鏡の裏に塗られているよ。',
  },
  {
    id: 'sterling_silver_mecha',
    name: 'スターリングシルバーメカ',
    formula: 'Ag + Cu',
    emoji: '⚔️',
    ingredients: ['Ag', 'Cu'],
    basePrice: 2450,
    rarity: 4,
    category: 'mecha',
    primaryElement: 'Ag',
    scienceNote: '純銀に銅を7.5%混ぜると、美しさと強さを両立した「スターリングシルバー」になるんだ！',
  },
  {
    id: 'satellite_robo',
    name: '人工衛星ロボ',
    formula: 'Au + Si',
    emoji: '🛰️',
    ingredients: ['Au', 'Si'],
    basePrice: 3600,
    rarity: 5,
    category: 'cosmic',
    primaryElement: 'Au',
    scienceNote: '宇宙の熱い太陽の光や極寒から精密なケイ素チップを守るため、本物の金のシートが使われている！',
  },
  {
    id: 'pink_gold_crown',
    name: 'ピンクゴールド王冠ロボ',
    formula: 'Au + Cu',
    emoji: '👑',
    ingredients: ['Au', 'Cu'],
    basePrice: 3400,
    rarity: 5,
    category: 'mecha',
    primaryElement: 'Au',
    scienceNote: 'やわらかい金に銅を混ぜると、あたたかいピンク色に輝いて傷つきにくくなるよ！',
  },
  {
    id: 'gold_ingot_golem',
    name: '黄金インゴットゴーレム',
    formula: 'Au (純金)',
    emoji: '🏆',
    ingredients: ['Au', 'Au'],
    basePrice: 4800,
    rarity: 5,
    category: 'cosmic',
    primaryElement: 'Au',
    scienceNote: '金はたった1グラムで3キロものびるほど加工しやすく、何千年たってもさびない王様金属！',
  },
];

export const RECIPE_BY_ID: Record<string, RecipeItem> = Object.fromEntries(
  RECIPES.map((r) => [r.id, r])
);

/**
 * Find matching recipe(s) for a pair of elements (order-insensitive).
 * Handles high-pressure press upgrade forms (e.g. C+C -> Diamond Golem at press Lv.3+).
 */
export function resolveRecipe(
  elA: ElementId,
  elB: ElementId,
  pressLevel: number
): { recipe: RecipeItem; wasHighPressureUpgrade: boolean } {
  const matches = RECIPES.filter(
    (r) =>
      (r.ingredients[0] === elA && r.ingredients[1] === elB) ||
      (r.ingredients[0] === elB && r.ingredients[1] === elA)
  );

  if (matches.length > 0) {
    // Check if there is an alt high-pressure upgrade unlocked
    const alt = matches.find((r) => r.pressMinLevel && pressLevel >= r.pressMinLevel);
    const base = matches.find((r) => !r.pressMinLevel) ?? matches[0];

    if (alt && alt.pressMinLevel) {
      // Chance scales from 25% at minLevel up to 80% at Lv.10
      const extraLevels = pressLevel - alt.pressMinLevel;
      const upgradeChance = Math.min(0.8, 0.25 + extraLevels * 0.08);
      if (Math.random() < upgradeChance) {
        return { recipe: alt, wasHighPressureUpgrade: true };
      }
    }
    return { recipe: base, wasHighPressureUpgrade: false };
  }

  // Fallback: generate a scientific composite slime so NO combination is wasted
  const a = ELEMENTS[elA];
  const b = ELEMENTS[elB];
  const sorted = [a, b].sort((x, y) => x.atomicNumber - y.atomicNumber);
  const tierScore = (tier: string) => (tier === 'rare' ? 3 : tier === 'intermediate' ? 2 : 1);
  const combinedTier = tierScore(a.tier) + tierScore(b.tier);

  const isMetalPair =
    (a.category === 'metal' || a.category === 'precious' || a.category === 'alkali') &&
    (b.category === 'metal' || b.category === 'precious' || b.category === 'alkali');
  const hasNobleGas = a.category === 'noble_gas' || b.category === 'noble_gas';

  let suffix = '複合スライム';
  let emoji = '🧬';
  let scienceNote = `${sorted[0].name}(${sorted[0].symbol})と${sorted[1].name}(${sorted[1].symbol})がまざった未知の複合スライム！それぞれの性質をあわせ持っているぞ。`;

  if (isMetalPair) {
    suffix = '合金スライム';
    emoji = '⚙️';
    scienceNote = `${sorted[0].name}と${sorted[1].name}をとかして混ぜたオリジナル合金！金属は混ぜ合わせると新しい強さや色が生まれるよ。`;
  } else if (hasNobleGas) {
    suffix = 'プラズマスライム';
    emoji = '✨';
    scienceNote = `反応しにくい希ガスと${sorted[0].category === 'noble_gas' ? sorted[1].name : sorted[0].name}にエネルギーを与えたふしぎなプラズマ状態！`;
  }

  const basePrice = Math.round(
    (sorted[0].shopPrice ?? 60) * 0.65 + (sorted[1].shopPrice ?? 60) * 0.65 + combinedTier * 35
  );
  const rarity = Math.min(4, Math.max(1, Math.ceil(combinedTier / 1.5))) as 1 | 2 | 3 | 4;

  return {
    recipe: {
      id: `composite_${sorted[0].id}_${sorted[1].id}`,
      name: `${sorted[0].name}×${sorted[1].name} ${suffix}`,
      formula: `${sorted[0].symbol}+${sorted[1].symbol}`,
      emoji,
      ingredients: [sorted[0].id, sorted[1].id],
      basePrice,
      rarity,
      category: isMetalPair ? 'mecha' : 'slime',
      primaryElement: sorted[1].tier === 'rare' ? sorted[1].id : sorted[0].id,
      scienceNote,
      isComposite: true,
    },
    wasHighPressureUpgrade: false,
  };
}
