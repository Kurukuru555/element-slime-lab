import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, HelpCircle, CheckCircle2, XCircle, X, ArrowRight, Award } from 'lucide-react';
import { ElementId, ElementMaster, ElementMastery } from '../types/game';
import { BASIC_ELEMENTS, ELEMENT_LIST, ELEMENTS } from '../data/elements';
import { sound } from '../utils/sound';

export interface QuizOutcome {
  goldGained: number;
  xpGained: number;
  unlockedNumber: boolean;
  completedMastery: boolean;
  isFirstTimeMastery: boolean;
  masteryReset: boolean;
  dailyLimitReached: boolean;
}

interface ElementQuizModalProps {
  open: boolean;
  mode: 'popup' | 'dojo';
  discoveredElements: ElementId[];
  elementMastery: Record<ElementId, ElementMastery>;
  quizCountToday: number;
  onRecordResult: (
    elementId: ElementId,
    stage: 'symbol' | 'number',
    isCorrect: boolean
  ) => QuizOutcome;
  onClose: () => void;
}

type QuestionType =
  | 'symbolToName'
  | 'nameToSymbol'
  | 'triviaToElement'
  | 'elementToNumber'
  | 'numberToElement';

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskElementHint(text: string, target: ElementMaster): string {
  let masked = text;
  const terms = new Set<string>([target.name]);
  // 「白金（プラチナ）」のようにカッコ付きの場合は両方マスク
  const parenMatch = target.name.match(/^(.+?)（(.+?)）$/);
  if (parenMatch) {
    terms.add(parenMatch[1]);
    terms.add(parenMatch[2]);
  }
  if (target.name === 'アルミニウム') {
    terms.add('アルミ');
  }
  if (target.reading.length >= 2) {
    terms.add(target.reading);
  }

  // 長い語から順にマスクして部分一致のズレを防ぐ
  const sortedTerms = Array.from(terms).sort((a, b) => b.length - a.length);
  for (const term of sortedTerms) {
    if (!term) continue;
    masked = masked.replace(new RegExp(escapeRegExp(term), 'g'), '〇〇');
  }

  // 元素記号（H₂O や NaCl など）も答えのネタバレにならないようマスク
  if (target.symbol) {
    masked = masked.replace(
      new RegExp(`(?<![A-Za-z])${escapeRegExp(target.symbol)}(?![A-Za-z])`, 'g'),
      '〇〇'
    );
  }
  return masked;
}

interface QuizQuestion {
  target: ElementMaster;
  stage: 'symbol' | 'number';
  qType: QuestionType;
  choices: ElementMaster[];
  wasFullyMastered: boolean;
}

function generateQuiz(
  discoveredElements: ElementId[],
  elementMastery: Record<ElementId, ElementMastery>,
  prevElementId: string | null
): QuizQuestion {
  const poolIds = Array.from(new Set([...BASIC_ELEMENTS, ...discoveredElements]));
  const knownElements = poolIds.map((id) => ELEMENTS[id]).filter(Boolean);
  const candidates = knownElements.filter((e) => e.id !== prevElementId);

  const fullyMastered = candidates.filter((el) => {
    const m = elementMastery[el.id];
    return Boolean(m && m.symbolCorrect >= 3 && m.numberCorrect >= 3);
  });
  const unmastered = candidates.filter((el) => {
    const m = elementMastery[el.id];
    return !m || m.symbolCorrect < 3 || m.numberCorrect < 3;
  });

  // 完全マスター済みの元素がある場合、20%の確率で「抜き打ち復習問題」を出題！
  let targetPool: ElementMaster[];
  if (fullyMastered.length > 0 && unmastered.length > 0) {
    targetPool = Math.random() < 0.2 ? fullyMastered : unmastered;
  } else if (unmastered.length > 0) {
    targetPool = unmastered;
  } else if (fullyMastered.length > 0) {
    targetPool = fullyMastered;
  } else {
    targetPool = knownElements;
  }

  const fallbackPool = targetPool.length > 0 ? targetPool : ELEMENT_LIST;
  const target = fallbackPool[Math.floor(Math.random() * fallbackPool.length)] ?? ELEMENT_LIST[0];

  const m = elementMastery[target.id] ?? { symbolCorrect: 0, numberCorrect: 0 };
  const wasFullyMastered = m.symbolCorrect >= 3 && m.numberCorrect >= 3;

  // Step 1: 記号3回までは記号問題。3回覚えたら番号へ。完全マスター済の復習は番号65%・記号35%でランダム出題！
  const stage: 'symbol' | 'number' = wasFullyMastered
    ? Math.random() < 0.65
      ? 'number'
      : 'symbol'
    : m.symbolCorrect >= 3
      ? 'number'
      : 'symbol';

  let qType: QuestionType;
  if (stage === 'symbol') {
    const r = Math.random();
    if (r < 0.35) {
      qType = 'symbolToName';
    } else if (r < 0.7) {
      qType = 'nameToSymbol';
    } else {
      qType = 'triviaToElement';
    }
  } else {
    qType = Math.random() < 0.5 ? 'elementToNumber' : 'numberToElement';
  }

  // For number questions, pick distractors with somewhat nearby atomic numbers to make it fun & educational
  let distractors: ElementMaster[];
  if (stage === 'number') {
    const nearby = ELEMENT_LIST.filter(
      (e) => e.id !== target.id && Math.abs(e.atomicNumber - target.atomicNumber) <= 15
    );
    const pool = nearby.length >= 3 ? nearby : ELEMENT_LIST.filter((e) => e.id !== target.id);
    distractors = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
  } else {
    const others = ELEMENT_LIST.filter((e) => e.id !== target.id);
    distractors = [...others].sort(() => Math.random() - 0.5).slice(0, 3);
  }

  const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
  return { target, stage, qType, choices, wasFullyMastered };
}

export const ElementQuizModal: React.FC<ElementQuizModalProps> = ({
  open,
  mode,
  discoveredElements,
  elementMastery,
  quizCountToday,
  onRecordResult,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);
  const [quizSeed, setQuizSeed] = useState(0);
  const [prevElId, setPrevElId] = useState<string | null>(null);

  const quiz = useMemo(
    () => generateQuiz(discoveredElements, elementMastery, prevElId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, quizSeed]
  );

  const symbolMasteredCount = useMemo(
    () => Object.values(elementMastery).filter((m) => m.symbolCorrect >= 3).length,
    [elementMastery]
  );
  const fullMasteredCount = useMemo(
    () => Object.values(elementMastery).filter((m) => m.symbolCorrect >= 3 && m.numberCorrect >= 3).length,
    [elementMastery]
  );

  if (!open) return null;

  const isAnswered = selectedId !== null;
  const isCorrect = selectedId === quiz.target.id;
  const targetMastery = elementMastery[quiz.target.id] ?? { symbolCorrect: 0, numberCorrect: 0 };

  const handleChoose = (el: ElementMaster) => {
    if (isAnswered) return;
    setSelectedId(el.id);
    const correct = el.id === quiz.target.id;
    const res = onRecordResult(quiz.target.id, quiz.stage, correct);
    setOutcome(res);

    if (correct) {
      if (res.unlockedNumber || res.completedMastery) {
        sound.playIsotopeFanfare();
        confetti({
          particleCount: 100,
          spread: 85,
          origin: { y: 0.6 },
          colors: ['#facc15', '#22d3ee', '#34d399', '#f472b6'],
        });
      } else {
        sound.playSynthesisSuccess();
        confetti({
          particleCount: 45,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#22d3ee', '#34d399', '#facc15'],
        });
      }
    } else {
      sound.playError();
    }
  };

  const handleNext = () => {
    sound.playTap();
    setPrevElId(quiz.target.id);
    setSelectedId(null);
    setOutcome(null);
    setQuizSeed((s) => s + 1);
  };

  const handleClose = () => {
    setSelectedId(null);
    setOutcome(null);
    setQuizSeed((s) => s + 1);
    onClose();
  };

  const remainRewardToday = Math.max(0, 20 - quizCountToday);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 bg-black/80 backdrop-blur-sm"
      onClick={isAnswered && mode === 'popup' ? handleClose : undefined}
    >
      <div
        className="w-full max-w-sm rounded-3xl p-4 bg-gradient-to-b from-slate-900 to-[#0a132c] border-2 border-cyan-400/75 shadow-2xl shadow-cyan-500/25 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          aria-label="とじる"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ヘッダー＆習熟度ステータス */}
        <div className="text-center pr-6">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-[11px] font-black text-cyan-200">
            <HelpCircle className="w-3.5 h-3.5" />
            {mode === 'dojo' ? '⚡ 元素問題モード（道場）' : '⚡ 博士の抜き打ち元素クイズ！'}
          </span>

          <div className="mt-2 flex items-center justify-center gap-2 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 border border-cyan-500/30 text-cyan-200">
              🌟 記号済 {symbolMasteredCount}/118
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 border border-amber-400/40 text-amber-200">
              👑 番号まで完全 {fullMasteredCount}/118
            </span>
          </div>
        </div>

        {/* 問題カード */}
        <div className="mt-2.5 p-4 rounded-2xl bg-slate-950/85 border border-slate-700 text-center">
          {/* ステージバッジ */}
          <div className="mb-1.5 flex items-center justify-center">
            {quiz.wasFullyMastered ? (
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[10px] font-black">
                👑 完全マスター済（ふくしゅう！間違えるとやり直し！）
              </span>
            ) : quiz.stage === 'symbol' ? (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-black">
                STEP 1：記号をおぼえよう（{Math.min(3, targetMastery.symbolCorrect)}/3 で番号解放！）
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-fuchsia-500/25 text-fuchsia-200 text-[10px] font-black">
                STEP 2：原子番号チャレンジ！（{Math.min(3, targetMastery.numberCorrect)}/3 で完全マスター！）
              </span>
            )}
          </div>

          {quiz.qType === 'symbolToName' && (
            <>
              <div className="text-[11px] font-mono text-slate-400">
                カテゴリ：{quiz.target.categoryLabel}
              </div>
              <div className="text-5xl font-black text-cyan-300 my-1.5 tracking-wide">
                {quiz.target.symbol}
              </div>
              <p className="text-xs font-bold text-slate-200">この元素記号の名前はどれかな？</p>
            </>
          )}

          {quiz.qType === 'nameToSymbol' && (
            <>
              <div className="text-2xl font-black text-amber-300 my-1.5">
                {quiz.target.icon} {quiz.target.name}
              </div>
              <div className="text-[11px] text-slate-400 mb-1">（{quiz.target.reading}）</div>
              <p className="text-xs font-bold text-slate-200">この元素の記号はどれかな？</p>
            </>
          )}

          {quiz.qType === 'triviaToElement' && (
            <>
              <div className="text-[11px] font-mono text-slate-400 mb-1.5">
                カテゴリ：{quiz.target.categoryLabel}
              </div>
              <div className="text-3xl mb-1.5">{quiz.target.icon}</div>
              <p className="text-sm font-black text-emerald-200 leading-relaxed text-left bg-slate-900/90 border border-emerald-500/30 rounded-xl p-2.5">
                {maskElementHint(quiz.target.trivia, quiz.target)}
              </p>
              <div className="mt-1.5 text-[11px] text-amber-200/90 text-left px-1">
                💡 つかいみち：{maskElementHint(quiz.target.realWorldUse, quiz.target)}
              </div>
              <p className="mt-2 text-xs font-bold text-slate-200">
                この説明にあてはまる元素はどれかな？
              </p>
            </>
          )}

          {quiz.qType === 'elementToNumber' && (
            <>
              <div className="text-3xl font-black text-fuchsia-300 my-1.5">
                {quiz.target.icon} {quiz.target.symbol}（{quiz.target.name}）
              </div>
              <p className="text-xs font-bold text-slate-200">
                この元素の「原子番号」はいくつかな？
              </p>
            </>
          )}

          {quiz.qType === 'numberToElement' && (
            <>
              <div className="text-[11px] text-slate-400">原子番号</div>
              <div className="text-5xl font-black font-mono text-fuchsia-300 my-1">
                No.{quiz.target.atomicNumber}
              </div>
              <p className="text-xs font-bold text-slate-200">この原子番号の元素はどれかな？</p>
            </>
          )}
        </div>

        {/* 4択ボタン */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {quiz.choices.map((choice) => {
            const picked = selectedId === choice.id;
            const isAnswer = choice.id === quiz.target.id;

            let btnStyle = 'bg-slate-800/90 hover:bg-slate-700 border-slate-600 text-white';
            if (isAnswered) {
              if (isAnswer) {
                btnStyle = 'bg-emerald-500/30 border-emerald-400 text-emerald-100';
              } else if (picked && !isAnswer) {
                btnStyle = 'bg-rose-500/30 border-rose-400 text-rose-200';
              } else {
                btnStyle = 'bg-slate-900/60 border-slate-800 text-slate-500';
              }
            }

            return (
              <button
                key={choice.id}
                onClick={() => handleChoose(choice)}
                disabled={isAnswered}
                className={`py-3 px-2 rounded-2xl border-2 font-black transition active:scale-95 ${btnStyle}`}
              >
                {(quiz.qType === 'symbolToName' || quiz.qType === 'triviaToElement') && (
                  <div>
                    <div className="text-sm leading-tight">{choice.name}</div>
                    <div className="text-[10px] font-normal opacity-75">{choice.reading}</div>
                    <div className="text-[10px] font-mono text-cyan-300/85 mt-0.5">
                      No.{choice.atomicNumber}
                    </div>
                  </div>
                )}
                {quiz.qType === 'nameToSymbol' && (
                  <div>
                    <div className="text-xl font-mono leading-tight">{choice.symbol}</div>
                    <div className="text-[10px] font-mono text-cyan-300/85 mt-0.5">
                      No.{choice.atomicNumber}
                    </div>
                  </div>
                )}
                {quiz.qType === 'elementToNumber' && (
                  <div className="text-xl font-mono">No.{choice.atomicNumber}</div>
                )}
                {quiz.qType === 'numberToElement' && (
                  <div>
                    <div className="text-base font-mono leading-tight">{choice.symbol}</div>
                    <div className="text-[11px] font-bold opacity-90">{choice.name}</div>
                    {isAnswered && (
                      <div className="text-[10px] font-mono text-fuchsia-300/90 mt-0.5">
                        No.{choice.atomicNumber}
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* 回答結果＆昇格お祝い＆豆知識 */}
        {isAnswered && outcome && (
          <div className="mt-3 space-y-2.5">
            {outcome.unlockedNumber && (
              <div className="p-2.5 rounded-2xl bg-fuchsia-500/25 border border-fuchsia-300 text-center text-xs font-black text-fuchsia-100 flex items-center justify-center gap-1.5">
                <Award className="w-4 h-4 text-amber-300" />
                🌟 「{quiz.target.name}」の記号マスター！次は原子番号が出るぞ！
              </div>
            )}
            {outcome.completedMastery && (
              <div className="p-2.5 rounded-2xl bg-amber-400/25 border border-yellow-300 text-center text-xs font-black text-amber-100 flex items-center justify-center gap-1.5">
                <Award className="w-4 h-4 text-yellow-300 shrink-0" />
                {outcome.isFirstTimeMastery
                  ? `👑 「${quiz.target.name}」記号＆番号 完全マスター！（+200Gボーナス！）`
                  : `👑 「${quiz.target.name}」完全マスターふっかつ！しっかり覚え直したぞ！`}
              </div>
            )}
            {outcome.masteryReset && (
              <div className="p-2.5 rounded-2xl bg-rose-500/25 border border-rose-300 text-center text-xs font-black text-rose-100">
                🔄 わすれちゃった！「{quiz.target.name}」は STEP 1（記号）から もういちどやり直しだ！
              </div>
            )}

            <div
              className={`p-3 rounded-2xl border text-xs ${
                isCorrect
                  ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-100'
                  : 'bg-rose-950/60 border-rose-400/50 text-rose-100'
              }`}
            >
              <div className="font-black text-sm flex items-center gap-1.5 mb-1">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>
                      大正解！
                      {outcome.goldGained > 0
                        ? ` +${outcome.goldGained}G ＆ +${outcome.xpGained}XP`
                        : '（本日のG上限達成・練習バッチリ！）'}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                    <span>
                      おしい！正解は No.{quiz.target.atomicNumber} {quiz.target.symbol}（{quiz.target.name}）
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed flex items-start gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <span>{quiz.target.trivia}</span>
              </p>
            </div>

            <div className="flex gap-2">
              {mode === 'dojo' && (
                <button
                  onClick={handleNext}
                  className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1 active:scale-95 transition"
                >
                  つぎの問題へ
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleClose}
                className={`${
                  mode === 'dojo'
                    ? 'px-4 bg-slate-800 text-slate-200 border border-slate-700'
                    : 'w-full bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950'
                } py-2.5 rounded-2xl font-black text-xs active:scale-95 transition`}
              >
                {mode === 'dojo' ? 'おわる' : '実験にもどる！'}
              </button>
            </div>
          </div>
        )}

        {mode === 'dojo' && (
          <p className="mt-2.5 text-center text-[10px] text-slate-400">
            きょうのごほうびG対象：あと {remainRewardToday} 問（それ以降も何度でも練習OK！）
          </p>
        )}
      </div>
    </div>
  );
};
