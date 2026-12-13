import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, HelpCircle, CheckCircle2, XCircle, X } from 'lucide-react';
import { ElementId, ElementMaster } from '../types/game';
import { BASIC_ELEMENTS, ELEMENT_LIST, ELEMENTS } from '../data/elements';
import { sound } from '../utils/sound';

interface ElementQuizModalProps {
  open: boolean;
  discoveredElements: ElementId[];
  onReward: (gold: number, xp: number) => void;
  onClose: () => void;
}

interface QuizQuestion {
  target: ElementMaster;
  mode: 'symbolToName' | 'nameToSymbol';
  choices: ElementMaster[];
}

function generateQuiz(discoveredElements: ElementId[]): QuizQuestion {
  // Prioritize discovered elements (+ basic elements) so kids feel confident while learning!
  const poolIds = Array.from(new Set([...BASIC_ELEMENTS, ...discoveredElements]));
  const useUndiscovered = Math.random() < 0.2;
  const targetPool = useUndiscovered
    ? ELEMENT_LIST
    : poolIds.map((id) => ELEMENTS[id]).filter(Boolean);

  const target = targetPool[Math.floor(Math.random() * targetPool.length)] ?? ELEMENT_LIST[0];
  const mode: 'symbolToName' | 'nameToSymbol' =
    Math.random() < 0.5 ? 'symbolToName' : 'nameToSymbol';

  // Pick 3 distractors
  const others = ELEMENT_LIST.filter((e) => e.id !== target.id);
  const shuffled = [...others].sort(() => Math.random() - 0.5);
  const distractors = shuffled.slice(0, 3);
  const choices = [target, ...distractors].sort(() => Math.random() - 0.5);

  return { target, mode, choices };
}

export const ElementQuizModal: React.FC<ElementQuizModalProps> = ({
  open,
  discoveredElements,
  onReward,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quizSeed, setQuizSeed] = useState(0);

  const quiz = useMemo(
    () => generateQuiz(discoveredElements),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, quizSeed]
  );

  if (!open) return null;

  const isAnswered = selectedId !== null;
  const isCorrect = selectedId === quiz.target.id;
  const rewardGold = 80;
  const rewardXp = 10;

  const handleChoose = (el: ElementMaster) => {
    if (isAnswered) return;
    setSelectedId(el.id);

    if (el.id === quiz.target.id) {
      sound.playSynthesisSuccess();
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#22d3ee', '#34d399', '#facc15'],
      });
      onReward(rewardGold, rewardXp);
    } else {
      sound.playError();
    }
  };

  const handleClose = () => {
    setSelectedId(null);
    setQuizSeed((s) => s + 1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={isAnswered ? handleClose : undefined}
    >
      <div
        className="w-full max-w-sm rounded-3xl p-5 bg-gradient-to-b from-slate-900 to-[#0a132c] border-2 border-cyan-400/75 shadow-2xl shadow-cyan-500/25 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          aria-label="スキップして閉じる"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ヘッダー */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-[11px] font-black text-cyan-200">
            <HelpCircle className="w-3.5 h-3.5" />
            ⚡ 博士の抜き打ち元素クイズ！
          </span>

          <div className="mt-3 p-4 rounded-2xl bg-slate-950/85 border border-slate-700">
            <div className="text-[11px] font-mono text-slate-400">
              原子番号 {quiz.target.atomicNumber} ・ {quiz.target.categoryLabel}
            </div>
            {quiz.mode === 'symbolToName' ? (
              <>
                <div className="text-5xl font-black text-cyan-300 my-1.5 tracking-wide">
                  {quiz.target.symbol}
                </div>
                <p className="text-xs font-bold text-slate-200">
                  この元素記号の名前はどれかな？
                </p>
              </>
            ) : (
              <>
                <div className="text-2xl font-black text-amber-300 my-2">
                  {quiz.target.icon} {quiz.target.name}
                </div>
                <div className="text-[11px] text-slate-400 mb-1">（{quiz.target.reading}）</div>
                <p className="text-xs font-bold text-slate-200">
                  この元素の記号はどれかな？
                </p>
              </>
            )}
          </div>
        </div>

        {/* 4択ボタン */}
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {quiz.choices.map((choice) => {
            const picked = selectedId === choice.id;
            const isAnswer = choice.id === quiz.target.id;

            let btnStyle =
              'bg-slate-800/90 hover:bg-slate-700 border-slate-600 text-white';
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
                {quiz.mode === 'symbolToName' ? (
                  <div>
                    <div className="text-sm leading-tight">{choice.name}</div>
                    <div className="text-[10px] font-normal opacity-75">{choice.reading}</div>
                  </div>
                ) : (
                  <div className="text-xl font-mono">{choice.symbol}</div>
                )}
              </button>
            );
          })}
        </div>

        {/* 回答結果＆豆知識 */}
        {isAnswered && (
          <div className="mt-3.5 space-y-2.5">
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
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>大正解！！ +{rewardGold} G ＆ +{rewardXp} XP！</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-300" />
                    <span>
                      おしい！正解は {quiz.target.symbol}（{quiz.target.name}）
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed flex items-start gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <span>{quiz.target.trivia}</span>
              </p>
            </div>

            <button
              onClick={handleClose}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black text-xs active:scale-95 transition"
            >
              実験にもどる！
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
