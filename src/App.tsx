import React, { useEffect, useMemo, useState } from 'react';
import { FlaskConical, Store, BookOpen, Trophy } from 'lucide-react';
import { useGameState, SynthesisOutcome } from './hooks/useGameState';
import { getTimeMultiplierInfo } from './utils/gameLogic';
import { ACHIEVEMENTS } from './data/labData';
import { Header } from './components/Header';
import { LabTab } from './components/LabTab';
import { ShopTab } from './components/ShopTab';
import { EncyclopediaTab } from './components/EncyclopediaTab';
import { RecordsTab } from './components/RecordsTab';
import { SynthesisModal } from './components/SynthesisModal';
import { DebugPanel } from './components/DebugPanel';
import { ParentPinModal } from './components/ParentPinModal';
import { sound } from './utils/sound';

type TabId = 'lab' | 'shop' | 'dex' | 'records';

export default function App() {
  const {
    state,
    toggleMute,
    updateParentPin,
    startStudyTimer,
    pauseStudyTimer,
    switchStudyMode,
    resetStudyTimer,
    finishStudyTimer,
    startScreenTimer,
    pauseScreenTimer,
    resetScreenTimer,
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
    claimAchievement,
    debugRefillAllElements,
    debugAddGold,
    debugToggleDusty,
    resetGame,
  } = useGameState();

  const [activeTab, setActiveTab] = useState<TabId>('lab');
  const [overrideHour, setOverrideHour] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [synthesisOutcome, setSynthesisOutcome] = useState<SynthesisOutcome | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Parent PIN lock state (3-minute optional session unlock)
  const [parentUnlockedUntil, setParentUnlockedUntil] = useState<number>(0);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'verify' | 'change'>('verify');
  const [pendingAction, setPendingAction] = useState<{ label: string; fn: () => void } | null>(
    null
  );

  const isParentUnlocked = Date.now() < parentUnlockedUntil;

  // Auto-expire parent unlock timer
  useEffect(() => {
    if (parentUnlockedUntil <= Date.now()) return;
    const remaining = parentUnlockedUntil - Date.now();
    const id = window.setTimeout(() => {
      setParentUnlockedUntil(0);
    }, remaining + 50);
    return () => window.clearTimeout(id);
  }, [parentUnlockedUntil]);

  const requireParentAuth = (label: string, action: () => void) => {
    if (Date.now() < parentUnlockedUntil) {
      action();
      return;
    }
    sound.playTap();
    setPendingAction({ label, fn: action });
    setPinModalMode('verify');
    setPinModalOpen(true);
  };

  const handleOpenPinSettings = () => {
    sound.playTap();
    setPendingAction(null);
    setPinModalMode('change');
    setPinModalOpen(true);
  };

  const handleLockParent = () => {
    sound.playTap();
    setParentUnlockedUntil(0);
    showToast('🔒 おやロックをかけたよ！');
  };

  // Refresh clock every 30s when using real time
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const timeInfo = useMemo(
    () => getTimeMultiplierInfo(overrideHour),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [overrideHour, tick]
  );

  const claimableAchievements = useMemo(
    () =>
      ACHIEVEMENTS.filter(
        (a) => a.check(state) && !state.claimedAchievements.includes(a.id)
      ).length,
    [state]
  );

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'lab', label: '実験室', icon: <FlaskConical className="w-5 h-5" /> },
    {
      id: 'shop',
      label: '出荷・ショップ',
      icon: <Store className="w-5 h-5" />,
      badge: state.inventory.length > 0 ? state.inventory.length : undefined,
    },
    { id: 'dex', label: '元素図鑑', icon: <BookOpen className="w-5 h-5" /> },
    {
      id: 'records',
      label: '実績・記録',
      icon: <Trophy className="w-5 h-5" />,
      badge: claimableAchievements > 0 ? claimableAchievements : undefined,
    },
  ];

  return (
    <div className="min-h-screen cyber-grid-bg flex justify-center">
      <div className="w-full max-w-md min-h-screen flex flex-col relative shadow-2xl shadow-black/80 bg-[#070d1f]/60 border-x border-cyan-500/15">
        <Header
          state={state}
          timeInfo={timeInfo}
          isParentUnlocked={isParentUnlocked}
          onLockParent={handleLockParent}
          onOpenPinSettings={handleOpenPinSettings}
          onToggleMute={toggleMute}
        />

        {/* トースト通知 */}
        {toast && (
          <div className="fixed top-24 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-sm px-4 py-2.5 rounded-2xl bg-slate-900/95 border border-cyan-400/70 text-cyan-100 text-xs font-bold text-center shadow-xl shadow-cyan-500/20">
            {toast}
          </div>
        )}

        <main className="flex-1 pb-4">
          {activeTab === 'lab' && (
            <LabTab
              state={state}
              timeInfo={timeInfo}
              isParentUnlocked={isParentUnlocked}
              onRequireParentAuth={requireParentAuth}
              onStartStudy={startStudyTimer}
              onPauseStudy={pauseStudyTimer}
              onSwitchStudyMode={switchStudyMode}
              onResetStudy={resetStudyTimer}
              onFinishStudy={finishStudyTimer}
              onStartScreen={startScreenTimer}
              onPauseScreen={pauseScreenTimer}
              onResetScreen={resetScreenTimer}
              onSetScreenMinutes={setScreenTimerMinutes}
              onFinishScreen={finishScreenTimer}
              onCompleteMission={completeMission}
              onSubmitTest={submitTestScore}
              onSynthesize={synthesize}
              onSynthesisDone={(out) => setSynthesisOutcome(out)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'shop' && (
            <ShopTab
              state={state}
              onSellItem={sellItem}
              onSellAll={sellAllItems}
              onUpgradeFacility={upgradeFacility}
              onBuyElement={buyElement}
              onRollGacha={rollElementGacha}
              onNotify={showToast}
            />
          )}

          {activeTab === 'dex' && <EncyclopediaTab state={state} />}

          {activeTab === 'records' && (
            <RecordsTab
              state={state}
              onClaimAchievement={claimAchievement}
              onNotify={showToast}
            />
          )}

          {/* 折りたたみ式デバッグパネル */}
          <DebugPanel
            overrideHour={overrideHour}
            onChangeOverrideHour={setOverrideHour}
            onRefillAllElements={() => {
              debugRefillAllElements();
              showToast('テスト用：全118元素を +5 個ずつ補充したよ！');
            }}
            onAddGold={(amt) => {
              debugAddGold(amt);
              showToast(`テスト用：+${amt.toLocaleString()} G 追加したよ！`);
            }}
            onToggleDusty={() => {
              debugToggleDusty();
              showToast(`ホコリ状態を ${!state.isDusty ? 'ON' : 'OFF'} に切り替えたよ`);
            }}
            isDusty={state.isDusty}
            isParentUnlocked={isParentUnlocked}
            onRequireParentAuth={requireParentAuth}
            onResetGame={() => {
              resetGame();
              setOverrideHour(null);
              showToast('研究データを初期化したよ！');
            }}
          />
        </main>

        {/* ボトム4タブナビゲーション */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-[#070d1f]/95 backdrop-blur-md border-t border-cyan-500/25 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-4 gap-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    sound.playTap();
                    setActiveTab(tab.id);
                  }}
                  className={`relative py-1.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab.badge !== undefined && (
                    <span className="absolute top-0.5 right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center shadow">
                      {tab.badge}
                    </span>
                  )}
                  {tab.icon}
                  <span className="text-[10px] font-black leading-tight">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* 合成結果モーダル */}
        <SynthesisModal
          outcome={synthesisOutcome}
          onClose={() => setSynthesisOutcome(null)}
        />

        {/* おや暗証番号ロックモーダル */}
        <ParentPinModal
          open={pinModalOpen}
          mode={pinModalMode}
          actionLabel={pendingAction?.label}
          correctPin={state.parentPin}
          pinChanged={state.parentPinChanged}
          onSuccessVerify={(keepUnlocked) => {
            setPinModalOpen(false);
            if (keepUnlocked) {
              setParentUnlockedUntil(Date.now() + 3 * 60 * 1000);
            }
            const fn = pendingAction?.fn;
            setPendingAction(null);
            if (fn) fn();
          }}
          onChangePin={(newPin) => {
            updateParentPin(newPin);
            setPinModalOpen(false);
            showToast('🔐 おや暗証番号を新しく保存したよ！');
          }}
          onClose={() => {
            setPinModalOpen(false);
            setPendingAction(null);
          }}
        />
      </div>
    </div>
  );
}
