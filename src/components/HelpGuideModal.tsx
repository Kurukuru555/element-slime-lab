import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { sound } from '../utils/sound';

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const PAGES = [
  {
    id: 'basics',
    tab: 'あそびかた',
    emoji: '🧪',
    title: 'ようこそ！元素スライム研究所へ！',
    subtitle: 'きみも今日から「かがく博士」だ！',
    accent: 'from-cyan-400 to-emerald-400',
    content: (
      <div className="space-y-2.5 text-xs">
        <div className="p-3 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-start gap-2.5">
          <span className="text-2xl shrink-0">①</span>
          <div>
            <div className="font-black text-cyan-200 text-sm">元素カードをあつめよう！</div>
            <p className="text-slate-200 mt-0.5 leading-relaxed">
              宿題タイマー・まいにちミッション・テストの点数で、<strong>H（水素）</strong>や<strong>O（酸素）</strong>などの元素カードがもらえるよ！
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-400/40 flex items-start gap-2.5">
          <span className="text-2xl shrink-0">②</span>
          <div>
            <div className="font-black text-fuchsia-200 text-sm">ビーカーで2つをまぜよう！</div>
            <p className="text-slate-200 mt-0.5 leading-relaxed">
              元素カードを2枚えらんで「実験スタート！」をおすと、ブクブク反応して<strong>スライムやカッコいいメカ</strong>がうまれるぞ！
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-start gap-2.5">
          <span className="text-2xl shrink-0">③</span>
          <div>
            <div className="font-black text-amber-200 text-sm">出荷して研究所をパワーアップ！</div>
            <p className="text-slate-200 mt-0.5 leading-relaxed">
              つくったスライムを売って<strong>G（お金）</strong>をためよう！すごい設備を強化したり、レア元素ガチャをまわせるよ！
            </p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'recipes',
    tab: 'ひみつレシピ',
    emoji: '💎',
    title: '博士のひみつレシピ大公開！',
    subtitle: 'どんな組み合わせでもハズレなし！',
    accent: 'from-fuchsia-400 to-amber-400',
    content: (
      <div className="space-y-2 text-xs">
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { pair: 'H + O', result: '💧 H₂O 水スライム' },
            { pair: 'Na + Cl', result: '🧂 しおの結晶' },
            { pair: 'Fe + C', result: '⚔️ はがねロボ' },
            { pair: 'Si + Cu', result: '💻 半導体チップ' },
          ].map((r) => (
            <div
              key={r.pair}
              className="p-2 rounded-xl bg-slate-950/80 border border-slate-700 text-center"
            >
              <div className="font-mono font-black text-cyan-300 text-[11px]">{r.pair}</div>
              <div className="font-bold text-white mt-0.5 text-[11px]">{r.result}</div>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-2xl bg-gradient-to-r from-fuchsia-500/20 to-cyan-500/20 border border-fuchsia-400/50">
          <div className="font-black text-fuchsia-200 flex items-center gap-1">
            🗜️ 超ひみつ：ダイヤのつくりかた！
          </div>
          <p className="text-slate-100 mt-1 leading-relaxed">
            <strong>C（炭素）＋ C（炭素）</strong>はふつう「えんぴつの芯」だけど、設備の<strong>「超高圧プレス機」をLv.3以上</strong>にすると…なんと<strong>💎ダイヤモンドゴーレム</strong>に変身するぞ！
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-amber-500/15 border border-yellow-300/50">
          <div className="font-black text-yellow-200 flex items-center gap-1">
            ✨ キラキラ同位体（売値 2.5倍！）
          </div>
          <p className="text-slate-100 mt-0.5 leading-relaxed">
            まれに虹色に光る<strong>✨キラ版</strong>がうまれるよ！「黄金けんび鏡」を強化すると確率アップ！
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'timers',
    tab: '時間＆タイマー',
    emoji: '⏱️',
    title: '時間とタイマーのヒミツ！',
    subtitle: '早くやるほど超おトクになるぞ！',
    accent: 'from-emerald-400 to-cyan-400',
    content: (
      <div className="space-y-2 text-xs">
        <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/45">
          <div className="font-black text-emerald-300">☀️ あさ6時〜ゆうがた5時（17:00）は 2.0倍！</div>
          <p className="text-slate-100 mt-0.5 leading-relaxed">
            17:00まではごほうびが<strong>2倍のゴールデンタイム</strong>！17時をすぎると少しずつ減って、<strong>夜10時（22:00）はおやすみタイム</strong>になるよ。
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-orange-500/15 border border-orange-400/45">
          <div className="font-black text-orange-300">🚀 宿題以外のべんきょうは 1.5倍ブースト！</div>
          <p className="text-slate-100 mt-0.5 leading-relaxed">
            タイマーを「宿題以外」にすると<strong>経験値が1.5倍🔥</strong>！10分以上がんばると<strong>中級レア元素</strong>も確定でもらえるよ！
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-indigo-500/15 border border-indigo-400/45">
          <div className="font-black text-indigo-200">🎮 ゲーム・テレビタイマーのコツ</div>
          <p className="text-slate-100 mt-0.5 leading-relaxed">
            30分以内に「おわった！」なら<strong>大ボーナス！</strong>どうしてもキリのいい所まで続けたいときは<strong>1回だけ最大30分まで延長宣言</strong>できて、自分で決めた時間で終わればちゃんと特典ゲット！
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'tests',
    tab: 'テスト＆そうじ',
    emoji: '💯',
    title: 'テストごほうび＆おそうじ！',
    subtitle: '100点で超レア元素が大放出！',
    accent: 'from-amber-400 to-orange-400',
    content: (
      <div className="space-y-2 text-xs">
        <div className="p-3 rounded-2xl bg-slate-950/80 border border-amber-400/40 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-black text-amber-300">💯 100点まんてん！</span>
            <span className="text-slate-100 font-bold">金Au・ネオンNeなど超レア！</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-black text-emerald-300">🌟 90〜99点</span>
            <span className="text-slate-100 font-bold">中級レア元素をゲット！</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-black text-cyan-300">👍 80〜89点</span>
            <span className="text-slate-100 font-bold">基本元素セットをゲット！</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-black text-rose-300">💪 79点以下</span>
            <span className="text-slate-300">まちがい直しして次めざそう！</span>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-amber-950/50 border border-amber-500/50">
          <div className="font-black text-amber-200">🧹 48時間あけるとホコリだらけに！</div>
          <p className="text-slate-100 mt-0.5 leading-relaxed">
            2日以上おやすみすると、研究所にホコリがたまって売値が20%ダウン！でも、<strong>ミッションやタイマーを1回クリアすればピカピカにもどる</strong>よ！
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'goal',
    tab: 'めざせ科学王！',
    emoji: '👑',
    title: 'めざせ！宇宙一の科学王！',
    subtitle: '全118元素と全100種スライム・メカを制覇しよう！',
    accent: 'from-yellow-300 to-fuchsia-400',
    content: (
      <div className="space-y-2.5 text-xs">
        <div className="p-3 rounded-2xl bg-cyan-500/15 border border-cyan-400/40">
          <div className="font-black text-cyan-200">📖 全118元素の周期表をコンプしよう！</div>
          <p className="text-slate-100 mt-0.5 leading-relaxed">
            日本が発見した<strong>113番 ニホニウム（Nh）</strong>や、さいごの<strong>118番 オガネソン（Og）</strong>まで全部入ってるぞ！図鑑でタップすると元素のひみつが読めるよ。
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-400/40">
          <div className="font-black text-fuchsia-200">🎲 ガチャ＆日替わり高値買取をつかおう！</div>
          <p className="text-slate-100 mt-0.5 leading-relaxed">
            ショップの<strong>「元素ガチャ」</strong>は未発見の元素が出やすい！毎日かわる<strong>1.5倍の高値買取</strong>や<strong>月替わり1.2倍ボーナス</strong>もねらおう！
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/45 text-center">
          <div className="text-lg">🧪 ➡️ 🤖 ➡️ 💎 ➡️ 👑</div>
          <div className="font-black text-amber-200 mt-0.5">
            経験値をためて Lv.99「宇宙一の科学王」をめざせ！
          </div>
        </div>
      </div>
    ),
  },
];

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({ open, onClose }) => {
  const [pageIdx, setPageIdx] = useState(0);

  if (!open) return null;

  const page = PAGES[pageIdx];
  const isFirst = pageIdx === 0;
  const isLast = pageIdx === PAGES.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl p-4 bg-gradient-to-b from-slate-900 to-[#081128] border-2 border-cyan-400/70 shadow-2xl shadow-cyan-500/20 relative max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="とじる"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ヘッダー */}
        <div className="flex items-center gap-2.5 pr-8">
          <div
            className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${page.accent} flex items-center justify-center text-2xl shadow-lg shrink-0`}
          >
            {page.emoji}
          </div>
          <div>
            <div className="text-[10px] font-black text-cyan-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              博士のひみつガイド（{pageIdx + 1}/{PAGES.length}）
            </div>
            <h2 className="text-base font-black text-white leading-tight">{page.title}</h2>
            <p className="text-[11px] text-slate-300">{page.subtitle}</p>
          </div>
        </div>

        {/* ページ切替タブ */}
        <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
          {PAGES.map((p, idx) => (
            <button
              key={p.id}
              onClick={() => {
                sound.playTap();
                setPageIdx(idx);
              }}
              className={`shrink-0 px-2.5 py-1 rounded-xl text-[10px] font-black border transition ${
                idx === pageIdx
                  ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                  : 'bg-slate-950/70 text-slate-400 border-slate-800'
              }`}
            >
              {p.emoji} {p.tab}
            </button>
          ))}
        </div>

        {/* 本文 */}
        <div className="mt-2.5 flex-1 overflow-y-auto pr-0.5">{page.content}</div>

        {/* ナビゲーション */}
        <div className="mt-3.5 pt-2.5 border-t border-slate-800 flex items-center gap-2">
          <button
            onClick={() => {
              sound.playTap();
              setPageIdx((i) => Math.max(0, i - 1));
            }}
            disabled={isFirst}
            className={`px-3 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1 border transition ${
              isFirst
                ? 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                : 'bg-slate-800 border-slate-700 text-slate-200 active:scale-95'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            もどる
          </button>

          {!isLast ? (
            <button
              onClick={() => {
                sound.playTap();
                setPageIdx((i) => Math.min(PAGES.length - 1, i + 1));
              }}
              className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1 shadow active:scale-95 transition"
            >
              つぎのひみつへ
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                sound.playSynthesisSuccess();
                setPageIdx(0);
                onClose();
              }}
              className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-black text-xs shadow active:scale-95 transition"
            >
              🧪 さあ、実験をはじめよう！
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
