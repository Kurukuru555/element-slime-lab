import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { FlaskConical, Store, BookOpen, Trophy, Clock, Timer } from 'lucide-react';
import { useGameState, SynthesisOutcome } from './hooks/useGameState';
import { getTimeMultiplierInfo } from './utils/gameLogic';
import { ACHIEVEMENTS } from './data/labData';
import { ELEMENTS } from './data/elements';
import { ElementId, StudyMode, TestSubject } from './types/game';
import { Header } from './components/Header';
import { LabTab } from './components/LabTab';
import { ShopTab } from './components/ShopTab';
import { TimersTab } from './components/TimersTab';
import { EncyclopediaTab } from './components/EncyclopediaTab';
import { RecordsTab } from './components/RecordsTab';
import { SynthesisModal } from './components/SynthesisModal';
import { DebugPanel } from './components/DebugPanel';
import { ParentPinModal } from './components/ParentPinModal';
import { ParentDashboard } from './components/ParentDashboard';
import { HelpGuideModal } from './components/HelpGuideModal';
import { ElementQuizModal } from './components/ElementQuizModal';
import { BossArenaModal } from './components/BossArenaModal';
import {
  UPDATE_NOTICE_STORAGE_KEY,
  UpdateNoticeModal,
} from './components/UpdateNoticeModal';
import { ScarySlimeAlert, ScarySlimeModal } from './components/ScarySlimeModal';
import { RemoteAuthPayload } from './components/StudyTimerCard';
import {
  claimRemoteApprovals,
  createRemoteApproval,
  fetchFamilyState,
  notifyParentEvent,
  RemoteApprovalRequest,
  RemoteChatMessage,
  sendRemoteChatMessage,
  subscribeNativePush,
  updateRemoteFamilySettings,
} from './utils/remoteApproval';
import { sound } from './utils/sound';

type TabId = 'lab' | 'shop' | 'timers' | 'dex' | 'records';

const SCREEN_GUARD_KEY = 'slime_lab_screen_guard_v2';
const SCARY_WARN_MINUTES = 5;
const SCARY_SLIME_WARNING_LINE =
  'スマホ見すぎのドパガキめ！この後1分ごとにゴールドを減らしていくぞ！';
const SCARY_SLIME_PENALTY_LINES = [
  'ギヒヒ…まだ見てるのか！ゴールドいただきだぜ！',
  'ブルーライトを浴びすぎだ！お前のゴールドを吸い取ってやる！',
  '画面から目を離さないと、どんどんスッカラカンにするぞ〜！',
  'おおっと、また1分経過！研究費はワシのオヤツにしてやる！',
  'ドパガキ発見！ゴールドをズルズル吸い込んでやるぜ！',
  'スマホを閉じないと止まらないぞ！次は何G奪ってやろうか…',
  '目が疲れてるぞ！ゴールドを守るなら今すぐ1分以上閉じろ！',
  'フハハハ！せっかく貯めたゴールドがドロドロ溶けていくぞ〜！',
  '一瞬閉じてもムダだぞ！1分以上休まないとワシは消えないぜ！',
  'まだポチポチしてるのか！ワシの腹がゴールドでいっぱいだ！',
  'そろそろ現実世界にもどる時間だぞ！ゴールド没収！',
  'グヘヘ…お前の研究費、うまいなぁ！まだ続けるか？',
];

interface ScreenGuardData {
  activeMs: number;
  lastTickAt: number;
  lastHiddenAt: number | null;
  warned: boolean;
  lastPenaltyMinute: number;
}

function formatRewardSummary(
  elements: Partial<Record<ElementId, number>>,
  goldGained: number,
  xpGained: number,
  ticketGained = 0
): string {
  const elPart = (Object.entries(elements) as [ElementId, number][])
    .filter(([, c]) => c > 0)
    .map(([id, c]) => `${ELEMENTS[id]?.symbol ?? id}×${c}`)
    .join(' ');
  const bonusParts: string[] = [];
  if (goldGained > 0) bonusParts.push(`+${goldGained.toLocaleString()}G`);
  if (xpGained > 0) bonusParts.push(`+${xpGained}XP`);
  const ticketPart = ticketGained > 0 ? ' 🎟️バトルチケット×1' : '';
  if (!elPart && bonusParts.length === 0 && !ticketPart) return 'アイテムなし';
  return `${elPart}${elPart && bonusParts.length > 0 ? ' ' : ''}${
    bonusParts.length > 0 ? `(${bonusParts.join(' / ')})` : ''
  }${ticketPart}`;
}

export default function App() {
  const {
    state,
    toggleMute,
    updateParentPin,
    setFamilyId,
    setCustomMissions,
    markRemoteClaimed,
    startStudyTimer,
    pauseStudyTimer,
    switchStudyMode,
    resetStudyTimer,
    finishStudyTimer,
    startScreenTimer,
    pauseScreenTimer,
    resetScreenTimer,
    extendScreenTimer,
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
    recordElementQuizResult,
    consumeBossBattleEntry,
    claimBossBattleReward,
    deductGold,
    claimAchievement,
    debugRefillAllElements,
    debugAddGold,
    debugToggleDusty,
    resetGame,
  } = useGameState();

  // Check URL query for ?parent=1&family=XXXX or saved parent-device PWA mode
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const initialParentMode =
    urlParams.get('parent') === '1' || localStorage.getItem('slime_lab_parent_device') === '1';
  const urlFamily = urlParams.get('family');

  const [isParentDeviceMode, setIsParentDeviceMode] = useState(
    () => localStorage.getItem('slime_lab_parent_device') === '1'
  );
  const [showParentDashboard, setShowParentDashboard] = useState(initialParentMode);

  // Set page title for PWA Add-to-Home-Screen label
  useEffect(() => {
    document.title = showParentDashboard ? '元素スライム研究所（おや）' : '元素スライム研究所';
  }, [showParentDashboard]);
  const [activeTab, setActiveTab] = useState<TabId>('lab');
  const [overrideHour, setOverrideHour] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [synthesisOutcome, setSynthesisOutcome] = useState<SynthesisOutcome | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizMode, setQuizMode] = useState<'popup' | 'dojo'>('popup');
  const [bossArenaOpen, setBossArenaOpen] = useState(false);
  const [updateNoticeOpen, setUpdateNoticeOpen] = useState(
    () => !initialParentMode && localStorage.getItem(UPDATE_NOTICE_STORAGE_KEY) !== '1'
  );
  const [scarySlimeAlert, setScarySlimeAlert] = useState<ScarySlimeAlert | null>(null);
  const lastScaryLineIdxRef = useRef(-1);
  const activeTabRef = useRef<TabId>(activeTab);
  const timerRunningRef = useRef(false);
  const goldRef = useRef(state.gold);
  activeTabRef.current = activeTab;
  timerRunningRef.current = state.studyTimer.isRunning || state.screenTimer.isRunning;
  goldRef.current = state.gold;
  const [toast, setToast] = useState<string | null>(null);
  const [parentMessageCard, setParentMessageCard] = useState<{
    approved: boolean;
    from: string;
    title: string;
    comment: string;
  } | null>(null);

  // Remote approval & family chat state
  const [pendingRemoteList, setPendingRemoteList] = useState<RemoteApprovalRequest[]>([]);
  const [remoteRequests, setRemoteRequests] = useState<RemoteApprovalRequest[]>([]);
  const [remoteMessages, setRemoteMessages] = useState<RemoteChatMessage[]>([]);
  const [childName, setChildName] = useState('こども');
  const [sendingRemote, setSendingRemote] = useState(false);
  const [childPushEnabled, setChildPushEnabled] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );
  const processingIdsRef = useRef<Set<string>>(new Set());

  // Parent PIN lock state (3-minute optional session unlock)
  const [parentUnlockedUntil, setParentUnlockedUntil] = useState<number>(0);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'verify' | 'change'>('verify');
  const [pendingAction, setPendingAction] = useState<{
    label: string;
    fn: () => void;
    remote?: RemoteAuthPayload;
  } | null>(null);

  // Sync familyId from URL if opened via parent link
  useEffect(() => {
    if (urlFamily) {
      setFamilyId(urlFamily);
    }
  }, [urlFamily, setFamilyId]);

  const isParentUnlocked = Date.now() < parentUnlockedUntil;

  useEffect(() => {
    if (parentUnlockedUntil <= Date.now()) return;
    const remaining = parentUnlockedUntil - Date.now();
    const id = window.setTimeout(() => {
      setParentUnlockedUntil(0);
    }, remaining + 50);
    return () => window.clearTimeout(id);
  }, [parentUnlockedUntil]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Poll Netlify backend for approved/rejected requests & remote screen limit
  const syncRemoteApprovals = useCallback(async () => {
    if (showParentDashboard || !state.familyId) return;
    const data = await fetchFamilyState(state.familyId);
    if (!data) return;

    // Sync remote screen limit if parent changed it and timer isn't currently running
    if (
      !state.screenTimer.isRunning &&
      data.screenLimitMinutes &&
      data.screenLimitMinutes !== state.screenTimer.limitMinutes
    ) {
      setScreenTimerMinutes(data.screenLimitMinutes);
    }

    // Sync custom daily missions edited by parent
    if (Array.isArray(data.customMissions) && data.customMissions.length > 0) {
      const currentJson = JSON.stringify(state.customMissions ?? []);
      const remoteJson = JSON.stringify(data.customMissions);
      if (currentJson !== remoteJson) {
        setCustomMissions(data.customMissions);
      }
    }

    const pending = data.requests.filter((r) => r.status === 'pending');
    setPendingRemoteList(pending);
    setRemoteRequests(data.requests);
    setRemoteMessages(data.messages ?? []);
    if (data.childName) {
      setChildName(data.childName);
    }

    const readyToProcess = data.requests.filter(
      (r) =>
        (r.status === 'approved' || r.status === 'rejected') &&
        !state.claimedRemoteIds.includes(r.id) &&
        !processingIdsRef.current.has(r.id)
    );

    if (readyToProcess.length === 0) return;

    const processedIds: string[] = [];
    const rewardSummaries: Record<string, string> = {};
    let approvedCount = 0;
    let lastApprovedTitle = '';
    let lastApprovedBy = 'おうちの人';
    let lastApprovedComment = '';

    for (const req of readyToProcess) {
      processingIdsRef.current.add(req.id);
      processedIds.push(req.id);

      if (req.status === 'approved') {
        approvedCount += 1;
        lastApprovedTitle = req.title;
        if (req.decidedBy) lastApprovedBy = req.decidedBy;
        if (req.parentComment) lastApprovedComment = req.parentComment;
        const p = req.payload ?? {};

        if (req.kind === 'mission') {
          const res = completeMission(
            String(p.missionId ?? 'remote'),
            Number(p.baseCount ?? 2),
            Number(p.xpReward ?? 25),
            Number(p.timeMultiplier ?? 1)
          );
          rewardSummaries[req.id] = formatRewardSummary(
            res.gained,
            res.goldGained,
            res.xpGained,
            res.ticketGained
          );
        } else if (req.kind === 'study') {
          if (p.mode === 'homework' || p.mode === 'extra') {
            switchStudyMode(p.mode as StudyMode);
          }
          const res = finishStudyTimer(Number(p.elapsedSec ?? 60), Number(p.timeMultiplier ?? 1));
          rewardSummaries[req.id] = formatRewardSummary(
            res.gained,
            res.goldGained,
            res.xpGained,
            res.ticketGained
          );
        } else if (req.kind === 'screen') {
          const res = finishScreenTimer(
            Boolean(p.inTime ?? true),
            Number(p.timeMultiplier ?? 1),
            Number(p.extraUsed ?? 0)
          );
          rewardSummaries[req.id] = res.success
            ? formatRewardSummary(res.gained, res.goldGained, res.xpGained, res.ticketGained)
            : '時間オーバー（アイテムなし）';
        } else if (req.kind === 'test') {
          const score = Number(p.score ?? 80);
          const res = submitTestScore(
            (p.subject as TestSubject) ?? '算数',
            score,
            Number(p.timeMultiplier ?? 1)
          );
          const testGold = score === 100 ? 2500 : score >= 90 ? 1000 : score >= 80 ? 500 : 0;
          rewardSummaries[req.id] = formatRewardSummary(
            res.elements,
            testGold,
            res.xp,
            res.ticketGained
          );
        }
      } else if (req.status === 'rejected') {
        sound.playError();
        const who = req.decidedBy || 'おうちの人';
        if (req.parentComment) {
          setParentMessageCard({
            approved: false,
            from: who,
            title: req.title,
            comment: req.parentComment,
          });
        } else {
          showToast(`📣 ${who}より：「${req.title}」はもう一度チェックしてね！`);
        }
      }
    }

    if (processedIds.length > 0) {
      markRemoteClaimed(processedIds);
      await claimRemoteApprovals(state.familyId, processedIds, rewardSummaries);
      // ローカル表示にも獲得元素サマリーを即反映
      setRemoteRequests((prev) =>
        prev.map((r) =>
          rewardSummaries[r.id]
            ? { ...r, status: 'claimed', decision: 'approved', rewardSummary: rewardSummaries[r.id] }
            : r
        )
      );
    }

    if (approvedCount > 0) {
      confetti({
        particleCount: 110,
        spread: 95,
        origin: { y: 0.55 },
        colors: ['#22d3ee', '#34d399', '#facc15', '#f472b6'],
      });
      sound.playIsotopeFanfare();
      if (lastApprovedComment) {
        setParentMessageCard({
          approved: true,
          from: lastApprovedBy,
          title: lastApprovedTitle,
          comment: lastApprovedComment,
        });
      }
      showToast(
        approvedCount === 1
          ? `🎉 ${lastApprovedBy}から承認されたよ！「${lastApprovedTitle}」のごほうびGET！`
          : `🎉 ${lastApprovedBy}から${approvedCount}件承認されたよ！ごほうびまとめてGET！`
      );
    }
  }, [
    showParentDashboard,
    state.familyId,
    state.screenTimer.isRunning,
    state.screenTimer.limitMinutes,
    state.customMissions,
    state.claimedRemoteIds,
    setScreenTimerMinutes,
    setCustomMissions,
    completeMission,
    switchStudyMode,
    finishStudyTimer,
    finishScreenTimer,
    submitTestScore,
    markRemoteClaimed,
    showToast,
  ]);

  useEffect(() => {
    if (showParentDashboard) return;
    syncRemoteApprovals();
    const id = window.setInterval(syncRemoteApprovals, 10000);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncRemoteApprovals();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [showParentDashboard, syncRemoteApprovals]);

  // Refresh clock every 30s when using real time
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  // 省バッテリー型「スマホ見すぎ監視スライム」（5分連続で警告、以降1分ごとに10〜50G没収、1分以上の離脱でリセット。タイマータブ・タイマー稼働中は計測しない）
  useEffect(() => {
    if (showParentDashboard) return;

    const createFreshGuard = (now: number): ScreenGuardData => ({
      activeMs: 0,
      lastTickAt: now,
      lastHiddenAt: null,
      warned: false,
      lastPenaltyMinute: SCARY_WARN_MINUTES,
    });

    const loadGuard = (): ScreenGuardData => {
      const now = Date.now();
      try {
        const raw = localStorage.getItem(SCREEN_GUARD_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ScreenGuardData>;
          const lastActivity = parsed.lastHiddenAt ?? parsed.lastTickAt ?? 0;
          // 1分（60秒）以上アプリを閉じていればリセット！一瞬閉じただけなら継続！
          if (typeof parsed.activeMs === 'number' && now - lastActivity < 60_000) {
            return {
              activeMs: parsed.activeMs,
              lastTickAt: now,
              lastHiddenAt: null,
              warned: Boolean(parsed.warned),
              lastPenaltyMinute: Number(parsed.lastPenaltyMinute ?? SCARY_WARN_MINUTES),
            };
          }
        }
      } catch {
        // Ignore storage errors
      }
      return createFreshGuard(now);
    };

    const saveGuard = (g: ScreenGuardData) => {
      try {
        localStorage.setItem(SCREEN_GUARD_KEY, JSON.stringify(g));
      } catch {
        // Ignore storage errors
      }
    };

    let guard = loadGuard();
    saveGuard(guard);

    const checkScreenTime = () => {
      if (document.hidden) return;
      const now = Date.now();
      const delta = Math.max(0, Math.min(60_000, now - guard.lastTickAt));
      guard.lastTickAt = now;

      // タイマータブ表示中、または宿題・ゲームタイマー起動中はドパ時間を計測しない！
      if (activeTabRef.current === 'timers' || timerRunningRef.current) {
        saveGuard(guard);
        return;
      }

      guard.activeMs += delta;
      const elapsedMin = Math.floor(guard.activeMs / 60_000);

      if (elapsedMin >= SCARY_WARN_MINUTES && !guard.warned) {
        guard.warned = true;
        guard.lastPenaltyMinute = SCARY_WARN_MINUTES;
        saveGuard(guard);
        sound.playError();
        setScarySlimeAlert({
          isWarning: true,
          penaltyGold: 0,
          minutesOpen: elapsedMin,
          message: SCARY_SLIME_WARNING_LINE,
        });
      } else if (elapsedMin >= SCARY_WARN_MINUTES + 1 && elapsedMin > guard.lastPenaltyMinute) {
        guard.lastPenaltyMinute = elapsedMin;
        saveGuard(guard);

        const pct = 1 + Math.floor(Math.random() * 20); // 所持金の 1〜20%
        const currentGold = goldRef.current;
        const stolen =
          currentGold > 0
            ? Math.min(currentGold, Math.max(1, Math.round((currentGold * pct) / 100)))
            : 0;
        if (stolen > 0) {
          deductGold(stolen);
        }
        sound.playError();

        // 前回と違うランダムセリフを選ぶ
        let idx = Math.floor(Math.random() * SCARY_SLIME_PENALTY_LINES.length);
        if (idx === lastScaryLineIdxRef.current) {
          idx = (idx + 1) % SCARY_SLIME_PENALTY_LINES.length;
        }
        lastScaryLineIdxRef.current = idx;

        setScarySlimeAlert({
          isWarning: false,
          penaltyGold: stolen,
          penaltyPercent: pct,
          minutesOpen: elapsedMin,
          message: SCARY_SLIME_PENALTY_LINES[idx],
        });
      } else {
        saveGuard(guard);
      }
    };

    const handleVisibility = () => {
      const now = Date.now();
      if (document.hidden) {
        guard.lastHiddenAt = now;
        guard.lastTickAt = now;
        saveGuard(guard);
      } else {
        const lastAway = guard.lastHiddenAt ?? guard.lastTickAt;
        if (now - lastAway >= 60_000) {
          // 1分以上離れていたのでセッションをリセット！
          guard = createFreshGuard(now);
          setScarySlimeAlert(null);
        } else {
          // 1分未満の一瞬離脱ではリセットしない！
          guard.lastHiddenAt = null;
          guard.lastTickAt = now;
        }
        saveGuard(guard);
        checkScreenTime();
      }
    };

    const handlePageHide = () => {
      const now = Date.now();
      guard.lastHiddenAt = now;
      guard.lastTickAt = now;
      saveGuard(guard);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    // 15秒ごとの低頻度チェック（画面OFF・バックグラウンド時は即スキップで省バッテリー）
    const intervalId = window.setInterval(checkScreenTime, 15_000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.clearInterval(intervalId);
    };
  }, [showParentDashboard, deductGold]);

  // Pop up a fun element quiz every ~3 minutes while playing (non-intrusive)
  useEffect(() => {
    if (showParentDashboard) return;
    const QUIZ_INTERVAL_MS = 3 * 60 * 1000;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (
        synthesisOutcome ||
        pinModalOpen ||
        helpOpen ||
        parentMessageCard ||
        quizOpen
      ) {
        return;
      }
      sound.playSelectElement();
      setQuizMode('popup');
      setQuizOpen(true);
    }, QUIZ_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [
    showParentDashboard,
    synthesisOutcome,
    pinModalOpen,
    helpOpen,
    parentMessageCard,
    quizOpen,
  ]);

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

  const requireParentAuth = (
    label: string,
    action: () => void,
    remote?: RemoteAuthPayload
  ) => {
    if (Date.now() < parentUnlockedUntil) {
      action();
      return;
    }
    sound.playTap();
    setPendingAction({ label, fn: action, remote });
    setPinModalMode('verify');
    setPinModalOpen(true);
  };

  const handleSendRemoteRequest = async () => {
    if (!pendingAction?.remote || sendingRemote) return;
    setSendingRemote(true);
    const res = await createRemoteApproval({
      familyId: state.familyId,
      initialPin: state.parentPin,
      kind: pendingAction.remote.kind,
      title: pendingAction.remote.title,
      detail: pendingAction.remote.detail,
      payload: pendingAction.remote.payload,
    });
    setSendingRemote(false);

    if (res.ok) {
      sound.playSynthesisSuccess();
      pendingAction.remote.onSent?.();
      if (res.family) {
        setPendingRemoteList(res.family.requests.filter((r) => r.status === 'pending'));
      }
      setPinModalOpen(false);
      setPendingAction(null);
      showToast(
        res.notified
          ? '📩 おうちの人のスマホに通知を送ったよ！承認を待とう！'
          : '📩 おや承認画面に送ったよ！承認されたら自動で届くぞ！'
      );
    } else {
      sound.playError();
      showToast('送信できなかったよ（Netlify公開後にリモート承認が使えます）');
    }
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

  const handleEnableChildPush = async () => {
    sound.playTap();
    const res = await subscribeNativePush({
      familyId: state.familyId,
      role: 'child',
    });
    if (res.ok) {
      setChildPushEnabled(true);
      sound.playSynthesisSuccess();
    } else {
      sound.playError();
    }
    showToast(res.message);
  };

  // Render Parent Dashboard if ?parent=1 or saved parent-device mode or opened from settings
  if (showParentDashboard) {
    return (
      <ParentDashboard
        initialFamilyId={urlFamily || state.familyId}
        localPin={state.parentPin}
        isParentDeviceMode={isParentDeviceMode}
        onToggleParentDeviceMode={(enabled, famId) => {
          setIsParentDeviceMode(enabled);
          setFamilyId(famId);
          if (enabled) {
            localStorage.setItem('slime_lab_parent_device', '1');
          } else {
            localStorage.removeItem('slime_lab_parent_device');
          }
        }}
        onSyncLocalPin={updateParentPin}
        onBackToApp={() => {
          setShowParentDashboard(false);
          if (window.location.search.includes('parent=1')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
      />
    );
  }

  const anyTimerRunning = state.studyTimer.isRunning || state.screenTimer.isRunning;

  const tabs: {
    id: TabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    liveDot?: boolean;
  }[] = [
    { id: 'lab', label: '実験室', icon: <FlaskConical className="w-5 h-5" /> },
    {
      id: 'shop',
      label: 'ショップ',
      icon: <Store className="w-5 h-5" />,
      badge: state.inventory.length > 0 ? state.inventory.length : undefined,
    },
    {
      id: 'timers',
      label: 'タイマー',
      icon: <Timer className="w-5 h-5" />,
      liveDot: anyTimerRunning,
    },
    { id: 'dex', label: '元素図鑑', icon: <BookOpen className="w-5 h-5" /> },
    {
      id: 'records',
      label: 'きろく',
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
          childPushEnabled={childPushEnabled}
          onEnableChildPush={handleEnableChildPush}
          onOpenHelp={() => {
            sound.playTap();
            setHelpOpen(true);
          }}
          onLockParent={handleLockParent}
          onOpenPinSettings={handleOpenPinSettings}
          onToggleMute={toggleMute}
        />

        {/* おや承認まちバナー */}
        {pendingRemoteList.length > 0 && (
          <div className="mx-3 mt-2 px-3 py-2 rounded-2xl bg-cyan-950/80 border border-cyan-400/50 flex items-center justify-between gap-2 text-xs text-cyan-100">
            <span className="flex items-center gap-1.5 font-bold">
              <Clock className="w-4 h-4 text-cyan-300 animate-spin" />
              おうちの人の確認まち（{pendingRemoteList.length}件）
            </span>
            <button
              onClick={syncRemoteApprovals}
              className="px-2 py-0.5 rounded-lg bg-cyan-400/20 border border-cyan-300/40 text-[10px] font-black text-cyan-200"
            >
              いま確認
            </button>
          </div>
        )}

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
              onCompleteMission={completeMission}
              onSubmitTest={submitTestScore}
              onSynthesize={synthesize}
              onSynthesisDone={(out) => setSynthesisOutcome(out)}
              onOpenBossArena={() => setBossArenaOpen(true)}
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

          {activeTab === 'timers' && (
            <TimersTab
              state={state}
              timeInfo={timeInfo}
              isParentUnlocked={isParentUnlocked}
              onRequireParentAuth={requireParentAuth}
              onStartStudy={startStudyTimer}
              onPauseStudy={pauseStudyTimer}
              onSwitchStudyMode={switchStudyMode}
              onResetStudy={resetStudyTimer}
              onFinishStudy={finishStudyTimer}
              onStartScreen={() => {
                const isFreshStart =
                  state.screenTimer.remainingSec >= state.screenTimer.limitMinutes * 60;
                startScreenTimer();
                if (isFreshStart) {
                  notifyParentEvent(
                    state.familyId,
                    '🎮 ゲーム・テレビを開始しました！',
                    `制限時間 ${state.screenTimer.limitMinutes}分 でタイマーをスタートしたよ`
                  );
                }
              }}
              onPauseScreen={pauseScreenTimer}
              onResetScreen={(resetDetail) => {
                resetScreenTimer();
                if (resetDetail) {
                  notifyParentEvent(
                    state.familyId,
                    `🔄 ${childName}がゲーム・テレビタイマーをリセット`,
                    resetDetail
                  );
                }
              }}
              onExtendScreen={(minutes) => {
                extendScreenTimer(minutes);
                notifyParentEvent(
                  state.familyId,
                  `⏳ ゲーム・テレビを＋${minutes}分延長宣言！`,
                  `キリのいいとこチケット（1回きり）で ＋${minutes}分 延長したよ`
                );
              }}
              onSetScreenMinutes={setScreenTimerMinutes}
              onFinishScreen={finishScreenTimer}
              onNotify={showToast}
            />
          )}

          {activeTab === 'dex' && (
            <EncyclopediaTab
              state={state}
              onOpenQuizDojo={() => {
                setQuizMode('dojo');
                setQuizOpen(true);
              }}
            />
          )}

          {activeTab === 'records' && (
            <RecordsTab
              state={state}
              remoteRequests={remoteRequests}
              remoteMessages={remoteMessages}
              onSendChatMessage={async (text) => {
                const res = await sendRemoteChatMessage({
                  familyId: state.familyId,
                  senderRole: 'child',
                  senderName: childName,
                  text,
                });
                if (res.ok && res.family) {
                  setRemoteRequests(res.family.requests);
                  setRemoteMessages(res.family.messages ?? []);
                  showToast('💬 おうちの人にメッセージを送ったよ！');
                  return true;
                }
                showToast(res.error || 'メッセージを送れなかったよ');
                return false;
              }}
              onRefreshRemote={syncRemoteApprovals}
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

        {/* ボトム5タブナビゲーション */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-[#070d1f]/95 backdrop-blur-md border-t border-cyan-500/25 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-5 gap-1">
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
                    <span className="absolute top-0.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black flex items-center justify-center shadow">
                      {tab.badge}
                    </span>
                  )}
                  {tab.liveDot && (
                    <span className="absolute top-1 right-2 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  )}
                  {tab.liveDot && (
                    <span className="absolute top-1 right-2 w-2.5 h-2.5 rounded-full bg-emerald-400" />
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

        {/* 子ども用ワクワクあそびかたガイド */}
        <HelpGuideModal open={helpOpen} onClose={() => setHelpOpen(false)} />

        {/* 抜き打ち＆元素問題モード（ステップアップ学習） */}
        <ElementQuizModal
          open={quizOpen}
          mode={quizMode}
          discoveredElements={state.discoveredElements}
          elementMastery={state.elementMastery ?? {}}
          quizCountToday={state.quizRewardCountToday ?? 0}
          onRecordResult={(elId, stage, isCorrect) => {
            const res = recordElementQuizResult(elId, stage, isCorrect);
            if (isCorrect && res.completedMastery) {
              showToast('👑 記号＆原子番号 完全マスター達成！ +200G ボーナス！');
            } else if (isCorrect && res.unlockedNumber) {
              showToast('🌟 記号マスター！つぎから原子番号クイズが解放されたよ！');
            }
            return res;
          }}
          onClose={() => setQuizOpen(false)}
        />

        {/* 親からのコメント付きお祝い／メッセージカード */}
        {parentMessageCard && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setParentMessageCard(null)}
          >
            <div
              className={`w-full max-w-sm rounded-3xl p-5 border-2 shadow-2xl text-center space-y-3 ${
                parentMessageCard.approved
                  ? 'bg-gradient-to-b from-slate-900 to-emerald-950/90 border-amber-300 shadow-amber-400/25'
                  : 'bg-gradient-to-b from-slate-900 to-rose-950/90 border-rose-400 shadow-rose-500/25'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-5xl">
                {parentMessageCard.approved ? '🎉' : '📣'}
              </div>
              <div>
                <div className="text-xs font-black text-amber-300">
                  {parentMessageCard.from}からのメッセージ
                </div>
                <h3 className="text-base font-black text-white mt-0.5">
                  {parentMessageCard.approved
                    ? `「${parentMessageCard.title}」承認！`
                    : `「${parentMessageCard.title}」をもういちど！`}
                </h3>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/80 border border-amber-400/40 text-base font-black text-amber-100 leading-relaxed">
                💬「{parentMessageCard.comment}」
              </div>

              <button
                onClick={() => {
                  sound.playTap();
                  setParentMessageCard(null);
                }}
                className={`w-full py-3 rounded-2xl font-black text-sm active:scale-95 transition ${
                  parentMessageCard.approved
                    ? 'bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-white border border-slate-600'
                }`}
              >
                {parentMessageCard.approved ? 'やったー！ありがとう！' : 'わかった！がんばる！'}
              </button>
            </div>
          </div>
        )}

        {/* 大型アップデートお知らせモーダル */}
        <UpdateNoticeModal
          open={updateNoticeOpen}
          onClose={(dontShowAgain) => {
            sound.playTap();
            if (dontShowAgain) {
              try {
                localStorage.setItem(UPDATE_NOTICE_STORAGE_KEY, '1');
              } catch {
                // Ignore storage errors
              }
            }
            setUpdateNoticeOpen(false);
          }}
        />

        {/* 9大ボスバトル・アリーナモーダル */}
        <BossArenaModal
          open={bossArenaOpen}
          state={state}
          onStartBattleEntry={consumeBossBattleEntry}
          onClaimBattleReward={claimBossBattleReward}
          onClose={() => setBossArenaOpen(false)}
        />

        {/* スマホ見すぎ監視スライムモーダル */}
        <ScarySlimeModal
          alert={scarySlimeAlert}
          onClose={() => {
            sound.playTap();
            setScarySlimeAlert(null);
          }}
        />

        {/* おや暗証番号ロック＆リモート送信モーダル */}
        <ParentPinModal
          open={pinModalOpen}
          mode={pinModalMode}
          actionLabel={pendingAction?.label}
          correctPin={state.parentPin}
          pinChanged={state.parentPinChanged}
          canSendRemote={Boolean(pendingAction?.remote)}
          sendingRemote={sendingRemote}
          onSendRemote={handleSendRemoteRequest}
          onOpenParentDashboard={() => {
            setPinModalOpen(false);
            setShowParentDashboard(true);
          }}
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
            const oldPin = state.parentPin;
            updateParentPin(newPin);
            updateRemoteFamilySettings({
              familyId: state.familyId,
              pin: oldPin,
              newPin,
            });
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
