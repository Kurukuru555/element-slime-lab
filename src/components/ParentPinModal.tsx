import React, { useEffect, useState } from 'react';
import { Lock, X, Delete, ShieldCheck, KeyRound, Send, Smartphone } from 'lucide-react';
import { sound } from '../utils/sound';

interface ParentPinModalProps {
  open: boolean;
  mode: 'verify' | 'change';
  actionLabel?: string;
  correctPin: string;
  pinChanged: boolean;
  canSendRemote?: boolean;
  sendingRemote?: boolean;
  onSendRemote?: () => void;
  onOpenParentDashboard?: () => void;
  onSuccessVerify: (keepUnlocked: boolean) => void;
  onChangePin: (newPin: string) => void;
  onClose: () => void;
}

export const ParentPinModal: React.FC<ParentPinModalProps> = ({
  open,
  mode,
  actionLabel,
  correctPin,
  pinChanged,
  canSendRemote,
  sendingRemote,
  onSendRemote,
  onOpenParentDashboard,
  onSuccessVerify,
  onChangePin,
  onClose,
}) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [keepUnlocked, setKeepUnlocked] = useState(true);
  const [changeStep, setChangeStep] = useState<'old' | 'new'>('old');

  useEffect(() => {
    if (open) {
      setInput('');
      setError(null);
      setChangeStep('old');
    }
  }, [open, mode]);

  if (!open) return null;

  const handleDigit = (digit: string) => {
    if (input.length >= 4) return;
    sound.playTap();
    setError(null);
    const next = input + digit;
    setInput(next);

    if (next.length === 4) {
      window.setTimeout(() => {
        if (mode === 'verify') {
          if (next === correctPin) {
            onSuccessVerify(keepUnlocked);
          } else {
            sound.playError();
            setError('暗証番号がちがうよ！おうちの人にきいてね');
            setInput('');
          }
        } else {
          // mode === 'change'
          if (changeStep === 'old') {
            if (next === correctPin) {
              sound.playSynthesisSuccess();
              setChangeStep('new');
              setInput('');
              setError(null);
            } else {
              sound.playError();
              setError('いまの暗証番号がちがいます');
              setInput('');
            }
          } else {
            onChangePin(next);
          }
        }
      }, 120);
    }
  };

  const handleBackspace = () => {
    sound.playTap();
    setInput((prev) => prev.slice(0, -1));
    setError(null);
  };

  const title =
    mode === 'verify'
      ? 'おうちの人チェック'
      : changeStep === 'old'
      ? 'いまの暗証番号を入力'
      : '新しい暗証番号（4ケタ）';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-3xl p-5 bg-slate-900 border-2 border-amber-400/60 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-300 mb-2">
            {mode === 'verify' ? <Lock className="w-6 h-6" /> : <KeyRound className="w-6 h-6" />}
          </div>
          <h3 className="text-base font-black text-white">{title}</h3>
          {mode === 'verify' && actionLabel && (
            <p className="text-xs text-cyan-300 font-bold mt-1">{actionLabel}</p>
          )}
          <p className="text-[11px] text-slate-400 mt-0.5">
            {mode === 'verify'
              ? 'おうちの人に暗証番号（4ケタ）を入れてもらおう！'
              : changeStep === 'old'
              ? '変更するには、まず現在の4ケタを入力してください'
              : '子どもにわかりにくい4ケタを決めてください'}
          </p>
        </div>

        {/* リモート承認送信ボタン（親のスマホに飛ばす！） */}
        {mode === 'verify' && canSendRemote && onSendRemote && (
          <div className="mt-3 mb-2">
            <button
              onClick={onSendRemote}
              disabled={sendingRemote}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-500/25 active:scale-95 transition disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {sendingRemote ? '送信中…' : '📩 親のスマホに送って承認してもらう'}
            </button>
            <div className="my-2 flex items-center gap-2 text-[10px] text-slate-500">
              <div className="flex-1 h-px bg-slate-800" />
              <span>または この場で暗証番号を入力</span>
              <div className="flex-1 h-px bg-slate-800" />
            </div>
          </div>
        )}

        {/* 4桁ドット表示 */}
        <div className="flex items-center justify-center gap-3 my-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-11 h-12 rounded-2xl border-2 flex items-center justify-center text-xl font-black transition ${
                input.length > i
                  ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                  : 'bg-slate-950 border-slate-700 text-slate-600'
              }`}
            >
              {input.length > i ? '●' : ''}
            </div>
          ))}
        </div>

        {error && (
          <p className="text-center text-xs font-bold text-rose-400 mb-3">{error}</p>
        )}

        {/* 3分間連続解除チェック（verifyモード時） */}
        {mode === 'verify' && (
          <label className="mb-3 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={keepUnlocked}
              onChange={(e) => setKeepUnlocked(e.target.checked)}
              className="accent-amber-400 w-4 h-4"
            />
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>3分間だけ連続で押せるようにする</span>
          </label>
        )}

        {/* テンキー */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              onClick={() => handleDigit(d)}
              className="h-12 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-lg font-black text-white active:scale-95 transition"
            >
              {d}
            </button>
          ))}
          <button
            onClick={() => {
              sound.playTap();
              setInput('');
              setError(null);
            }}
            className="h-12 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-bold text-slate-400 active:scale-95 transition"
          >
            クリア
          </button>
          <button
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-lg font-black text-white active:scale-95 transition"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            className="h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-300 active:scale-95 transition"
            aria-label="1文字消す"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {!pinChanged && (
          <p className="mt-3 text-center text-[10px] text-slate-400">
            ※初期暗証番号は <span className="font-mono font-bold text-amber-300">1234</span> です（ヘッダーの🔒から変更できます）
          </p>
        )}

        {mode === 'change' && onOpenParentDashboard && (
          <button
            onClick={onOpenParentDashboard}
            className="mt-3 w-full py-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Smartphone className="w-4 h-4" />
            親スマホ連携・通知設定をひらく
          </button>
        )}
      </div>
    </div>
  );
};
