import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Bell,
  Copy,
  Check,
  Gamepad2,
  KeyRound,
  ArrowLeft,
  Send,
  ListChecks,
  Plus,
  Trash2,
  UserCheck,
  MessageCircle,
  Settings,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { MissionMaster } from '../types/game';
import { DAILY_MISSIONS } from '../data/labData';
import { APP_VERSION } from '../version';
import {
  decideRemoteApproval,
  fetchFamilyState,
  RemoteFamilyState,
  sendRemoteChatMessage,
  sendTestNotification,
  subscribeNativePush,
  updateRemoteFamilySettings,
  verifyRemotePin,
} from '../utils/remoteApproval';
import { sound } from '../utils/sound';

interface ParentDashboardProps {
  initialFamilyId: string;
  localPin: string;
  isParentDeviceMode: boolean;
  onToggleParentDeviceMode: (enabled: boolean, familyId: string) => void;
  onSyncLocalPin?: (newPin: string) => void;
  onBackToApp?: () => void;
}

const SAVED_PIN_KEY = 'slime_lab_parent_saved_pin';
const SAVED_FAMILY_KEY = 'slime_lab_parent_saved_family';
const SAVED_PARENT_NAME_KEY = 'slime_lab_parent_name';
const EMOJI_CHOICES = ['⭐', '📖', '🧹', '🎒', '🎹', '🦷', '👟', '🏃', '✏️', '🥗', '🛁', '🐶'];
const QUICK_COMMENTS = ['すごいね！', 'よくがんばった！', 'ありがとう！', 'さすが博士！'];
const PARENT_CHAT_PRESETS = ['👍 了解！', '🌟 すごいね！', '💪 あと少し！', '⏰ そろそろ終わろうね'];

export const ParentDashboard: React.FC<ParentDashboardProps> = ({
  initialFamilyId,
  localPin,
  isParentDeviceMode,
  onToggleParentDeviceMode,
  onSyncLocalPin,
  onBackToApp,
}) => {
  const [familyId, setFamilyId] = useState(
    () => localStorage.getItem(SAVED_FAMILY_KEY) || initialFamilyId
  );
  const [parentName, setParentName] = useState(() => {
    const saved = localStorage.getItem(SAVED_PARENT_NAME_KEY);
    if (saved === 'ママ') return '母';
    if (saved === 'パパ') return '父';
    return saved || '母';
  });
  const [missionsDraft, setMissionsDraft] = useState<MissionMaster[]>(() => [...DAILY_MISSIONS]);
  const [missionsLoaded, setMissionsLoaded] = useState(false);
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionDesc, setNewMissionDesc] = useState('');
  const [newMissionEmoji, setNewMissionEmoji] = useState('⭐');
  const [newMissionCount, setNewMissionCount] = useState(2);
  const [commentByReqId, setCommentByReqId] = useState<Record<string, string>>({});
  const [pinInput, setPinInput] = useState('');
  const [rememberLogin, setRememberLogin] = useState(true);
  const [autoLoggingIn, setAutoLoggingIn] = useState(
    () => Boolean(localStorage.getItem(SAVED_PIN_KEY))
  );
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [familyData, setFamilyData] = useState<RemoteFamilyState | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Settings form
  const [parentTopic, setParentTopic] = useState('');
  const [childTopic, setChildTopic] = useState('');
  const [screenMin, setScreenMin] = useState('30');
  const [newPin, setNewPin] = useState('');
  const [childNameInput, setChildNameInput] = useState('こども');
  const [childNameLoaded, setChildNameLoaded] = useState(false);
  const [subscribingPush, setSubscribingPush] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'manage'>('home');
  const [showAllHistory, setShowAllHistory] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const lastChatMsgId =
    familyData?.messages && familyData.messages.length > 0
      ? familyData.messages[familyData.messages.length - 1].id
      : '';

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [lastChatMsgId, verifiedPin, activeTab]);

  const handleSendChat = async (textOverride?: string) => {
    if (!verifiedPin || sendingChat) return;
    const text = (textOverride ?? chatInput).trim();
    if (!text) return;
    setSendingChat(true);
    const res = await sendRemoteChatMessage({
      familyId,
      senderRole: 'parent',
      senderName: parentName.trim() || 'おうちの人',
      text,
      pin: verifiedPin,
    });
    setSendingChat(false);
    if (res.ok && res.family) {
      sound.playTap();
      setFamilyData(res.family);
      if (!textOverride) setChatInput('');
    } else {
      sound.playError();
      setStatusMsg(res.error || 'メッセージ送信に失敗しました');
    }
  };

  const handleEnableParentPush = async () => {
    if (!verifiedPin) return;
    setSubscribingPush(true);
    const res = await subscribeNativePush({
      familyId,
      role: 'parent',
      pin: verifiedPin,
      vapidPublicKey: familyData?.vapidPublicKey,
    });
    setSubscribingPush(false);
    if (res.family) setFamilyData(res.family);
    if (res.ok) {
      sound.playSynthesisSuccess();
    } else {
      sound.playError();
    }
    setStatusMsg(res.message);
  };

  const parentShareUrl = `${window.location.origin}${window.location.pathname}?parent=1&family=${encodeURIComponent(
    familyId
  )}`;

  const loadData = useCallback(async () => {
    if (!familyId) return;
    setLoading(true);
    const data = await fetchFamilyState(familyId);
    setLoading(false);
    if (data) {
      setFamilyData(data);
      setParentTopic((prev) => (prev === '' ? data.parentNtfyTopic : prev));
      setChildTopic((prev) => (prev === '' ? data.childNtfyTopic : prev));
      setScreenMin(String(data.screenLimitMinutes));
      if (!childNameLoaded) {
        setChildNameInput(data.childName || 'こども');
        setChildNameLoaded(true);
      }
      if (!missionsLoaded) {
        setMissionsDraft(
          data.customMissions && data.customMissions.length > 0
            ? data.customMissions
            : [...DAILY_MISSIONS]
        );
        setMissionsLoaded(true);
      }
    }
  }, [familyId, missionsLoaded, childNameLoaded]);

  // Auto-login on parent's own smartphone if saved PIN exists
  useEffect(() => {
    const savedPin = localStorage.getItem(SAVED_PIN_KEY);
    const savedFam = localStorage.getItem(SAVED_FAMILY_KEY) || initialFamilyId;
    if (!savedPin || !savedFam) {
      setAutoLoggingIn(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const res = await verifyRemotePin(savedFam, savedPin, localPin);
      if (cancelled) return;
      if (res.ok && res.family) {
        setFamilyId(savedFam);
        setVerifiedPin(savedPin);
        setFamilyData(res.family);
        setParentTopic(res.family.parentNtfyTopic);
        setChildTopic(res.family.childNtfyTopic);
        setScreenMin(String(res.family.screenLimitMinutes));
      } else {
        localStorage.removeItem(SAVED_PIN_KEY);
      }
      setAutoLoggingIn(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [initialFamilyId, localPin]);

  useEffect(() => {
    if (!verifiedPin) return;
    loadData();
    const id = window.setInterval(loadData, 8000);
    return () => window.clearInterval(id);
  }, [verifiedPin, loadData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanFamily = familyId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanFamily) {
      setAuthError('家族コードを入力してください');
      return;
    }
    setFamilyId(cleanFamily);

    const res = await verifyRemotePin(cleanFamily, pinInput, localPin);
    if (res.ok && res.family) {
      sound.playSynthesisSuccess();
      setVerifiedPin(pinInput);
      setFamilyData(res.family);
      setParentTopic(res.family.parentNtfyTopic);
      setChildTopic(res.family.childNtfyTopic);
      setScreenMin(String(res.family.screenLimitMinutes));
      if (rememberLogin) {
        localStorage.setItem(SAVED_PIN_KEY, pinInput);
        localStorage.setItem(SAVED_FAMILY_KEY, cleanFamily);
      }
      return;
    }

    sound.playError();
    setAuthError(res.error || '暗証番号がちがいます');
  };

  const handleChangeParentName = (name: string) => {
    setParentName(name);
    localStorage.setItem(SAVED_PARENT_NAME_KEY, name);
  };

  const handleDecision = async (requestId: string, decision: 'approved' | 'rejected') => {
    if (!verifiedPin) return;
    const approver = parentName.trim() || 'おうちの人';
    const comment = (commentByReqId[requestId] ?? '').trim();
    const res = await decideRemoteApproval({
      familyId,
      pin: verifiedPin,
      requestId,
      decision,
      decidedBy: approver,
      comment: comment || undefined,
    });
    if (res.ok && res.family) {
      setFamilyData(res.family);
      setCommentByReqId((prev) => {
        const next = { ...prev };
        delete next[requestId];
        return next;
      });
      if (decision === 'approved') {
        sound.playSynthesisSuccess();
        setStatusMsg(
          res.notifiedChild
            ? `✅ ${approver}として承認しました！子どものスマホに通知＆ごほうびを送ったよ！`
            : `✅ ${approver}として承認しました！子どものアプリに自動で届きます！`
        );
      } else {
        sound.playTap();
        setStatusMsg(`❌ ${approver}が「やりなおし」にしました`);
      }
    } else {
      sound.playError();
      setStatusMsg(res.error || '処理に失敗しました');
    }
  };

  const handleSaveMissions = async () => {
    if (!verifiedPin) return;
    const valid = missionsDraft.filter((m) => m.title.trim().length > 0);
    if (valid.length === 0) {
      setStatusMsg('ミッションを1つ以上残してください');
      return;
    }
    const res = await updateRemoteFamilySettings({
      familyId,
      pin: verifiedPin,
      customMissions: valid,
    });
    if (res.ok && res.family) {
      setFamilyData(res.family);
      sound.playUpgrade();
      setStatusMsg('📝 まいにちミッションを保存しました！子どものスマホに自動反映されます！');
    } else {
      sound.playError();
      setStatusMsg(res.error || 'ミッションの保存に失敗しました');
    }
  };

  const handleAddMission = () => {
    const title = newMissionTitle.trim();
    if (!title) {
      setStatusMsg('新しいミッションの名前を入力してください');
      return;
    }
    const added: MissionMaster = {
      id: `custom_${Date.now()}`,
      title,
      emoji: newMissionEmoji,
      description: newMissionDesc.trim() || 'がんばってやりきった！',
      baseCount: newMissionCount,
      xpReward: 15 + newMissionCount * 5,
    };
    setMissionsDraft((prev) => [...prev, added]);
    setNewMissionTitle('');
    setNewMissionDesc('');
    sound.playTap();
  };

  const handleSaveChildName = async () => {
    if (!verifiedPin) return;
    const clean = childNameInput.trim().slice(0, 16) || 'こども';
    const res = await updateRemoteFamilySettings({
      familyId,
      pin: verifiedPin,
      childName: clean,
    });
    if (res.ok && res.family) {
      setFamilyData(res.family);
      setChildNameInput(res.family.childName || clean);
      sound.playUpgrade();
      setStatusMsg(`👦 こどもの名前を「${res.family.childName || clean}」に保存しました！`);
    } else {
      sound.playError();
      setStatusMsg(res.error || '名前の保存に失敗しました');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedPin) return;
    const mins = Math.min(180, Math.max(5, Number(screenMin) || 30));
    const trimmedNewPin = newPin.trim();
    if (trimmedNewPin && !/^\d{4}$/.test(trimmedNewPin)) {
      setStatusMsg('新しい暗証番号は4ケタの数字で入力してください');
      return;
    }

    const res = await updateRemoteFamilySettings({
      familyId,
      pin: verifiedPin,
      newPin: trimmedNewPin || undefined,
      screenLimitMinutes: mins,
      parentNtfyTopic: parentTopic.trim(),
      childNtfyTopic: childTopic.trim(),
    });

    if (res.ok && res.family) {
      setFamilyData(res.family);
      if (trimmedNewPin) {
        setVerifiedPin(trimmedNewPin);
        setNewPin('');
        onSyncLocalPin?.(trimmedNewPin);
        if (localStorage.getItem(SAVED_PIN_KEY)) {
          localStorage.setItem(SAVED_PIN_KEY, trimmedNewPin);
        }
      }
      sound.playUpgrade();
      setStatusMsg('💾 おや設定を保存しました！子どものスマホにも自動反映されます');
    } else {
      sound.playError();
      setStatusMsg(res.error || '保存に失敗しました');
    }
  };

  const handleTestNotify = async (target: 'parent' | 'child') => {
    if (!verifiedPin) return;
    // Save current topics first
    await updateRemoteFamilySettings({
      familyId,
      pin: verifiedPin,
      parentNtfyTopic: parentTopic.trim(),
      childNtfyTopic: childTopic.trim(),
    });
    const ok = await sendTestNotification(familyId, verifiedPin, target);
    setStatusMsg(
      ok
        ? `📩 ${target === 'parent' ? '親' : '子ども'}スマホへテスト通知を送りました！`
        : '通知を送れませんでした。トピック名を確認してください。'
    );
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(parentShareUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setStatusMsg('URLを長押しでコピーしてください');
    }
  };

  const pendingRequests = familyData?.requests.filter((r) => r.status === 'pending') ?? [];
  const pastRequests = familyData?.requests.filter((r) => r.status !== 'pending') ?? [];
  const visiblePastRequests = showAllHistory ? pastRequests : pastRequests.slice(0, 5);

  return (
    <div className="min-h-screen cyber-grid-bg flex justify-center p-3">
      <div className="w-full max-w-md space-y-4 pb-10">
        {/* ヘッダー */}
        <header className="rounded-3xl p-4 bg-slate-900/95 border border-amber-400/40 shadow-xl flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/50 flex items-center justify-center text-amber-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base font-black text-white flex items-center gap-1.5">
                元素スライム研究所・おや画面
                <span className="text-[10px] font-mono text-slate-400 font-normal">
                  {APP_VERSION}
                </span>
              </h1>
              <p className="text-[11px] text-amber-200/80 font-mono">
                家族コード：{familyId} ・ {parentName}
              </p>
            </div>
          </div>
          {onBackToApp && (
            <div className="flex items-center gap-1.5">
              {verifiedPin && (
                <button
                  onClick={() => {
                    localStorage.removeItem(SAVED_PIN_KEY);
                    setVerifiedPin(null);
                    setPinInput('');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300"
                >
                  ロック
                </button>
              )}
              <button
                onClick={onBackToApp}
                className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                戻る
              </button>
            </div>
          )}
        </header>

        {!verifiedPin ? (
          autoLoggingIn ? (
            <div className="rounded-3xl p-8 bg-slate-900/95 border border-slate-700 text-center text-xs text-cyan-200 font-bold shadow-xl">
              🔄 おや画面を自動でひらいています…
            </div>
          ) : (
          /* ログイン画面 */
          <form
            onSubmit={handleLogin}
            className="rounded-3xl p-5 bg-slate-900/95 border border-slate-700 space-y-4 shadow-xl"
          >
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">家族コード</label>
              <input
                type="text"
                value={familyId}
                onChange={(e) => setFamilyId(e.target.value.toUpperCase())}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono font-black text-cyan-300 outline-none focus:border-cyan-400"
                placeholder="LAB-1234"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                おや暗証番号（4ケタ・初期値 1234）
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full px-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-center text-2xl font-mono font-black tracking-[0.5em] text-white outline-none focus:border-amber-400"
                placeholder="••••"
              />
            </div>

            <label className="px-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberLogin}
                onChange={(e) => setRememberLogin(e.target.checked)}
                className="accent-amber-400 w-4 h-4"
              />
              <span>次回からこのスマホはパスコードなしで自動ログインする（親のスマホ用）</span>
            </label>

            {authError && (
              <p className="text-xs font-bold text-rose-400 text-center">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition"
            >
              おや承認画面をひらく
            </button>
          </form>
          )
        ) : (
          <>
            {/* タブ切替（承認・チャット / 管理） */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setActiveTab('home');
                }}
                className={`py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-95 ${
                  activeTab === 'home'
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                承認・チャット
                {pendingRequests.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      activeTab === 'home'
                        ? 'bg-slate-950 text-amber-300'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {pendingRequests.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setActiveTab('manage');
                }}
                className={`py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-95 ${
                  activeTab === 'manage'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Settings className="w-4 h-4" />
                管理
              </button>
            </div>

            {statusMsg && (
              <div className="p-3 rounded-2xl bg-cyan-950/90 border border-cyan-400/60 text-xs font-bold text-cyan-100 text-center">
                {statusMsg}
              </div>
            )}

            {activeTab === 'home' && (
              <>
                {/* 承認待ちリクエスト一覧 */}
                <section className="rounded-3xl p-4 bg-slate-900/95 border border-cyan-500/40 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-cyan-200">
                      📩 承認まちリクエスト（{pendingRequests.length}件）
                    </h2>
                    <button
                      onClick={loadData}
                      className="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center gap-1 active:scale-95"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                      更新
                    </button>
                  </div>

                  {pendingRequests.length === 0 ? (
                    <div className="py-5 text-center text-xs text-slate-400 bg-slate-950/60 rounded-2xl border border-slate-800">
                      いま承認まちのリクエストはありません 👍
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="p-3.5 rounded-2xl bg-slate-950/90 border border-amber-400/50 space-y-2.5"
                        >
                          <div>
                            <div className="text-sm font-black text-white">{req.title}</div>
                            <p className="text-xs text-slate-300 mt-0.5">{req.detail}</p>
                            <p className="text-[10px] text-slate-500 mt-1">
                              {new Date(req.createdAt).toLocaleTimeString('ja-JP', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          {/* 任意のひとことコメント欄 */}
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              value={commentByReqId[req.id] ?? ''}
                              onChange={(e) =>
                                setCommentByReqId((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              maxLength={100}
                              placeholder="💬 ひとことコメント（任意：空欄でもOK）"
                              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus:border-amber-400"
                            />
                            <div className="flex flex-wrap gap-1">
                              {QUICK_COMMENTS.map((qc) => (
                                <button
                                  key={qc}
                                  type="button"
                                  onClick={() => {
                                    sound.playTap();
                                    setCommentByReqId((prev) => ({ ...prev, [req.id]: qc }));
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-amber-200 active:scale-95 transition"
                                >
                                  {qc}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleDecision(req.id, 'approved')}
                              className="py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1 shadow active:scale-95 transition"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              承認する👍
                            </button>
                            <button
                              onClick={() => handleDecision(req.id, 'rejected')}
                              className="py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-300 font-black text-xs flex items-center justify-center gap-1 active:scale-95 transition"
                            >
                              <XCircle className="w-4 h-4" />
                              やりなおし
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 家族ミニチャット */}
                <section className="rounded-3xl p-4 bg-slate-900/95 border border-slate-700/80 space-y-2.5 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-100 flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4 text-cyan-300" />
                      家族ミニチャット
                    </h3>
                    <button
                      type="button"
                      onClick={loadData}
                      className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 flex items-center gap-1 active:scale-95"
                    >
                      <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                      更新
                    </button>
                  </div>

                  <div className="rounded-2xl bg-slate-950/85 border border-slate-800 p-2.5 space-y-2">
                    <div ref={chatScrollRef} className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                      {(familyData?.messages ?? []).length === 0 ? (
                        <p className="text-[11px] text-slate-500 text-center py-3">
                          まだメッセージはありません。子どもとひとこと会話できるよ💬
                        </p>
                      ) : (
                        (familyData?.messages ?? []).slice(-20).map((m) => {
                          if (m.senderRole === 'system') {
                            const isApprovedLog = m.text.startsWith('✅');
                            const isRejectedLog = m.text.startsWith('❌');
                            return (
                              <div key={m.id} className="flex justify-center py-0.5">
                                <div
                                  className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold text-center max-w-[95%] leading-snug ${
                                    isApprovedLog
                                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                                      : isRejectedLog
                                      ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                                      : 'bg-slate-900/90 border-cyan-500/35 text-cyan-200'
                                  }`}
                                >
                                  <span>{m.text}</span>
                                  <span className="ml-1.5 text-[9px] opacity-65 font-mono">
                                    {new Date(m.createdAt).toLocaleTimeString('ja-JP', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                              </div>
                            );
                          }
                          const isParentMsg = m.senderRole === 'parent';
                          return (
                            <div
                              key={m.id}
                              className={`flex flex-col ${isParentMsg ? 'items-end' : 'items-start'}`}
                            >
                              <div className="text-[9px] text-slate-500 px-1 mb-0.5">
                                {m.senderName} ・{' '}
                                {new Date(m.createdAt).toLocaleTimeString('ja-JP', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                              <div
                                className={`max-w-[85%] px-3 py-1.5 rounded-2xl text-xs font-bold leading-snug break-words ${
                                  isParentMsg
                                    ? 'bg-amber-400/20 border border-amber-400/50 text-amber-100 rounded-tr-sm'
                                    : 'bg-cyan-500/20 border border-cyan-400/45 text-cyan-100 rounded-tl-sm'
                                }`}
                              >
                                {m.text}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/80">
                      {PARENT_CHAT_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          disabled={sendingChat}
                          onClick={() => handleSendChat(preset)}
                          className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-amber-200 active:scale-95 transition"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendChat();
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        maxLength={140}
                        placeholder="子どもへメッセージを送る…"
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus:border-amber-400"
                      />
                      <button
                        type="submit"
                        disabled={sendingChat || !chatInput.trim()}
                        className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1 shrink-0 active:scale-95 transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        送信
                      </button>
                    </form>
                  </div>
                </section>

                {/* 承認・却下のきろく（直近5件＋さらにみる） */}
                <section className="rounded-3xl p-4 bg-slate-900/95 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-300">
                      📜 承認・却下のきろく（{pastRequests.length}件）
                    </h3>
                  </div>

                  {pastRequests.length === 0 ? (
                    <p className="text-[11px] text-slate-500 text-center py-3">
                      まだ承認・却下の記録はありません
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {visiblePastRequests.map((r) => {
                        const isRejected = r.decision === 'rejected' || r.status === 'rejected';
                        return (
                          <div
                            key={r.id}
                            className={`px-3 py-2 rounded-xl border space-y-1 text-xs ${
                              isRejected
                                ? 'bg-rose-950/25 border-rose-500/35'
                                : 'bg-slate-950/75 border-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-200 truncate">{r.title}</span>
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                                  isRejected
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                                }`}
                              >
                                {isRejected ? '却下' : '承認済'}
                                {r.decidedBy ? `（${r.decidedBy}）` : ''}
                              </span>
                            </div>
                            {r.rewardSummary && !isRejected && (
                              <div className="text-[11px] font-bold text-cyan-300/95">
                                🎁 {r.rewardSummary}
                              </div>
                            )}
                            {r.parentComment && (
                              <div className="text-[11px] text-amber-200/90">
                                💬「{r.parentComment}」
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {pastRequests.length > 5 && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            setShowAllHistory((v) => !v);
                          }}
                          className="w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-[11px] font-black text-cyan-200 flex items-center justify-center gap-1 active:scale-95 transition"
                        >
                          {showAllHistory ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" />
                              直近5件にもどす
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5" />
                              さらにみる（あと {pastRequests.length - 5} 件）
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </section>
              </>
            )}

            {activeTab === 'manage' && (
              <>
                {/* このスマホはだれ？（父・母切替） */}
                <section className="rounded-3xl p-3.5 bg-slate-900/95 border border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4" />
                      このスマホの承認者（どちらが承認したか記録）
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {['母', '父'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          handleChangeParentName(preset);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black border transition active:scale-95 ${
                          parentName === preset
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-950 text-slate-300 border-slate-700'
                        }`}
                      >
                        {preset === '母' ? '👩 母' : '👨 父'}
                      </button>
                    ))}
                    <input
                      type="text"
                      value={parentName}
                      onChange={(e) => handleChangeParentName(e.target.value)}
                      maxLength={12}
                      placeholder="自由入力"
                      className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* こどもの名前設定 */}
                  <div className="pt-2.5 mt-1 border-t border-slate-800 space-y-1.5">
                    <div className="text-xs font-black text-cyan-300">
                      👦 こどもの名前（チャットや承認ログに表示）
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={childNameInput}
                        onChange={(e) => setChildNameInput(e.target.value)}
                        maxLength={16}
                        placeholder="例：ゆうた"
                        className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={handleSaveChildName}
                        className="px-3.5 py-1.5 rounded-xl bg-cyan-400 text-slate-950 text-xs font-black shrink-0 active:scale-95 transition"
                      >
                        保存
                      </button>
                    </div>
                  </div>
                </section>

            {/* 親スマホのアプリ化（PWAホーム画面固定）＆共有URL */}
            <section className="rounded-3xl p-4 bg-slate-900/95 border border-slate-700 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-amber-300">
                    📱 親のスマホで「おや専用アプリ」化する
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    ONにしてから「ホーム画面に追加」すると、次からアイコンをタップするだけで直接おや画面が開きます！
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isParentDeviceMode;
                    onToggleParentDeviceMode(next, familyId);
                    setStatusMsg(
                      next
                        ? '📱 このスマホをおや専用アプリモードにしました！このまま「ホーム画面に追加」してね！'
                        : '通常モードに戻しました'
                    );
                  }}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-black border transition active:scale-95 ${
                    isParentDeviceMode
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                      : 'bg-slate-800 text-slate-200 border-slate-600'
                  }`}
                >
                  {isParentDeviceMode ? '固定ON' : '固定OFF'}
                </button>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-300">
                  親のスマホに送る専用URL：
                </div>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={parentShareUrl}
                    className="flex-1 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300"
                  />
                  <button
                    onClick={handleCopyUrl}
                    className="px-3 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 shrink-0 active:scale-95"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUrl ? 'コピー済' : 'コピー'}
                  </button>
                </div>
              </div>
            </section>

            {/* アプリ不要・ワンタップ標準プッシュ通知設定 */}
            <section className="rounded-3xl p-4 bg-gradient-to-b from-fuchsia-950/50 to-slate-900/95 border border-fuchsia-400/50 space-y-2.5 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-fuchsia-300" />
                  親スマホへプッシュ通知（アプリ不要！）
                </h2>
                {(familyData?.parentPushCount ?? 0) > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black text-emerald-300">
                    ON（{familyData?.parentPushCount}台）
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                別アプリ不要で、子どもが宿題やミッションを報告するとこのスマホに直接通知が届きます！（※iPhoneはSafariの共有→「ホーム画面に追加」してから開いて押してください）
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleEnableParentPush}
                  disabled={subscribingPush}
                  className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-400 to-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow active:scale-95 transition disabled:opacity-60"
                >
                  <Bell className="w-4 h-4" />
                  {subscribingPush ? '登録中…' : '🔔 このスマホの通知をONにする'}
                </button>
                <button
                  type="button"
                  onClick={() => handleTestNotify('parent')}
                  className="px-3 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-xs font-black text-cyan-300 flex items-center gap-1 active:scale-95 transition shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  テスト
                </button>
              </div>
            </section>

            {/* 遠隔設定・暗証番号変更 */}
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl p-4 bg-slate-900/95 border border-slate-700 space-y-3.5"
            >
              <h2 className="text-sm font-black text-white flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4 text-indigo-400" />
                遠隔ゲーム時間・暗証番号の設定
              </h2>

              {/* 遠隔ゲーム制限時間 */}
              <div>
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1 mb-1">
                  今日のゲーム・テレビ制限時間（遠隔反映）
                </label>
                <div className="grid grid-cols-5 gap-1 mb-1.5">
                  {[15, 20, 30, 45, 60].map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setScreenMin(String(m))}
                      className={`py-1.5 rounded-xl text-xs font-black border ${
                        Number(screenMin) === m
                          ? 'bg-indigo-400 text-slate-950 border-indigo-300'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      {m}分
                    </button>
                  ))}
                </div>
              </div>

              {/* PIN変更 */}
              <div>
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1 mb-1">
                  <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                  暗証番号を変更する場合のみ入力（4ケタ）
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="変更しない場合は空欄"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-black text-sm shadow active:scale-95 transition"
              >
                設定を保存する
              </button>
            </form>

            {/* まいにちミッションの編集・追加 */}
            <section className="rounded-3xl p-4 bg-slate-900/95 border border-emerald-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-emerald-300 flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4" />
                  まいにちミッションの編集・追加
                </h2>
                <span className="text-[10px] text-slate-400">子どもの画面に自動反映</span>
              </div>

              <div className="space-y-2">
                {missionsDraft.map((m, idx) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <select
                        value={m.emoji}
                        onChange={(e) =>
                          setMissionsDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, emoji: e.target.value } : item
                            )
                          )
                        }
                        className="w-11 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-center text-base"
                      >
                        {Array.from(new Set([m.emoji, ...EMOJI_CHOICES])).map((em) => (
                          <option key={em} value={em}>
                            {em}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) =>
                          setMissionsDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white outline-none focus:border-emerald-400"
                        placeholder="ミッション名"
                      />
                      <select
                        value={m.baseCount}
                        onChange={(e) =>
                          setMissionsDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    baseCount: Number(e.target.value),
                                    xpReward: 15 + Number(e.target.value) * 5,
                                  }
                                : item
                            )
                          )
                        }
                        className="px-2 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-cyan-300"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            元素×{n}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setMissionsDraft((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="削除"
                        className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0 active:scale-95"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={m.description}
                      onChange={(e) =>
                        setMissionsDraft((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, description: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-2.5 py-1 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] text-slate-300 outline-none focus:border-emerald-400"
                      placeholder="ひとこと説明（例：ピカピカにできた！）"
                    />
                  </div>
                ))}
              </div>

              {/* 新しいミッションを追加 */}
              <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 space-y-2">
                <div className="text-[11px] font-black text-emerald-300">＋ 新しいミッションを追加</div>
                <div className="flex items-center gap-1.5">
                  <select
                    value={newMissionEmoji}
                    onChange={(e) => setNewMissionEmoji(e.target.value)}
                    className="w-11 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-center text-base"
                  >
                    {EMOJI_CHOICES.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newMissionTitle}
                    onChange={(e) => setNewMissionTitle(e.target.value)}
                    placeholder="例：はみがき、ピアノ練習"
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none"
                  />
                  <select
                    value={newMissionCount}
                    onChange={(e) => setNewMissionCount(Number(e.target.value))}
                    className="px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-[11px] font-bold text-cyan-300"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        元素×{n}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newMissionDesc}
                    onChange={(e) => setNewMissionDesc(e.target.value)}
                    placeholder="ひとこと説明（省略OK）"
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddMission}
                    className="px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1 shrink-0 active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    追加
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveMissions}
                className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black text-xs shadow active:scale-95 transition"
              >
                ミッション一覧を保存して子どもに反映する
              </button>
            </section>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
