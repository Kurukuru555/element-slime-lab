import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { ElementId, GameState, StudyMode } from '../types/game';
import { TimeMultiplierInfo } from '../utils/gameLogic';
import { StudyTimerCard, RemoteAuthPayload } from './StudyTimerCard';
import { ScreenTimerCard } from './ScreenTimerCard';

interface TimersTabProps {
  state: GameState;
  timeInfo: TimeMultiplierInfo;
  isParentUnlocked: boolean;
  onRequireParentAuth: (
    label: string,
    action: () => void,
    remote?: RemoteAuthPayload
  ) => void;
  onStartStudy: (mode?: StudyMode) => void;
  onPauseStudy: () => void;
  onSwitchStudyMode: (mode: StudyMode) => void;
  onResetStudy: () => void;
  onFinishStudy: (
    elapsedSec: number,
    timeMultiplier: number
  ) => {
    minutes: number;
    xpGained: number;
    gained: Partial<Record<ElementId, number>>;
    isBoost: boolean;
    cleanedDust: boolean;
  };
  onStartScreen: () => void;
  onPauseScreen: () => void;
  onResetScreen: (resetDetail?: string) => void;
  onExtendScreen: (minutes: number) => void;
  onSetScreenMinutes: (minutes: number) => void;
  onFinishScreen: (
    inTime: boolean,
    timeMultiplier: number,
    extraUsed?: number
  ) => {
    success: boolean;
    isPerfect: boolean;
    xpGained: number;
    gained: Partial<Record<ElementId, number>>;
    cleanedDust: boolean;
  };
  onNotify: (msg: string) => void;
}

export const TimersTab: React.FC<TimersTabProps> = ({
  state,
  timeInfo,
  isParentUnlocked,
  onRequireParentAuth,
  onStartStudy,
  onPauseStudy,
  onSwitchStudyMode,
  onResetStudy,
  onFinishStudy,
  onStartScreen,
  onPauseScreen,
  onResetScreen,
  onExtendScreen,
  onSetScreenMinutes,
  onFinishScreen,
  onNotify,
}) => {
  const isSleep = timeInfo.isSleepTime;

  return (
    <div className="px-3 pt-3 space-y-4">
      <div className="px-3 py-2 rounded-2xl bg-emerald-950/50 border border-emerald-500/35 flex items-center gap-2 text-[11px] font-bold text-emerald-200">
        <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
        <span>タイマー画面を開いている間は、スマホ見すぎスライムはカウントされません 👍</span>
      </div>

      {/* 宿題＆自主勉強ブーストタイマー */}
      <StudyTimerCard
        timer={state.studyTimer}
        timeMultiplier={timeInfo.multiplier}
        isSleep={isSleep}
        isParentUnlocked={isParentUnlocked}
        onRequireParentAuth={onRequireParentAuth}
        onStart={onStartStudy}
        onPause={onPauseStudy}
        onSwitchMode={onSwitchStudyMode}
        onReset={onResetStudy}
        onFinish={onFinishStudy}
        onNotify={onNotify}
      />

      {/* ゲーム・テレビ制限時間タイマー */}
      <ScreenTimerCard
        timer={state.screenTimer}
        timeMultiplier={timeInfo.multiplier}
        isSleep={isSleep}
        isParentUnlocked={isParentUnlocked}
        onRequireParentAuth={onRequireParentAuth}
        onStart={onStartScreen}
        onPause={onPauseScreen}
        onReset={onResetScreen}
        onExtend={onExtendScreen}
        onSetMinutes={onSetScreenMinutes}
        onFinish={onFinishScreen}
        onNotify={onNotify}
      />
    </div>
  );
};
