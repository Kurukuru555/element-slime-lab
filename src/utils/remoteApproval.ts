import { MissionMaster } from '../types/game';

export type RemoteRequestKind = 'mission' | 'study' | 'screen' | 'test';
export type RemoteRequestStatus = 'pending' | 'approved' | 'rejected' | 'claimed';

export interface RemoteApprovalRequest {
  id: string;
  kind: RemoteRequestKind;
  title: string;
  detail: string;
  status: RemoteRequestStatus;
  decision?: 'approved' | 'rejected';
  createdAt: number;
  decidedAt?: number;
  decidedBy?: string;
  parentComment?: string;
  rewardSummary?: string;
  payload: Record<string, unknown>;
}

export interface RemoteChatMessage {
  id: string;
  senderRole: 'parent' | 'child' | 'system';
  senderName: string;
  text: string;
  createdAt: number;
}

export interface RemoteFamilyState {
  familyId: string;
  childName?: string;
  screenLimitMinutes: number;
  parentNtfyTopic: string;
  childNtfyTopic: string;
  parentPushCount?: number;
  childPushCount?: number;
  customMissions?: MissionMaster[] | null;
  vapidPublicKey?: string;
  requests: RemoteApprovalRequest[];
  messages?: RemoteChatMessage[];
  updatedAt: number;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeNativePush(params: {
  familyId: string;
  role: 'parent' | 'child';
  pin?: string;
  vapidPublicKey?: string;
}): Promise<{ ok: boolean; message: string; family?: RemoteFamilyState }> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return {
      ok: false,
      message:
        'このブラウザではプッシュ通知が使えません。iPhoneの場合はSafariの共有ボタン→「ホーム画面に追加」してから開いてお試しください！',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      message: '通知が許可されませんでした。スマホの設定から通知をオンにしてね！',
    };
  }

  let publicKey = params.vapidPublicKey;
  if (!publicKey) {
    const family = await fetchFamilyState(params.familyId);
    publicKey = family?.vapidPublicKey;
  }
  if (!publicKey) {
    return { ok: false, message: 'サーバーから通知キーを取得できませんでした' };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
      });
    }

    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'subscribePush',
        familyId: params.familyId,
        role: params.role,
        pin: params.pin,
        subscription: sub.toJSON(),
      }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      family?: RemoteFamilyState;
    };

    if (!res.ok || !data.ok) {
      return { ok: false, message: data.error || '通知の登録に失敗しました' };
    }

    return {
      ok: true,
      message: '🔔 プッシュ通知をONにしたよ！アプリを閉じていても通知が届くぞ！',
      family: data.family,
    };
  } catch {
    return {
      ok: false,
      message: '通知登録に失敗しました。ページを再読み込みしてもう一度お試しください。',
    };
  }
}

const API_PATH = '/api/approvals';

export function generateFamilyCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `LAB-${num}`;
}

export async function fetchFamilyState(familyId: string): Promise<RemoteFamilyState | null> {
  try {
    const res = await fetch(`${API_PATH}?family=${encodeURIComponent(familyId)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as RemoteFamilyState;
  } catch {
    return null;
  }
}

export async function createRemoteApproval(params: {
  familyId: string;
  initialPin: string;
  kind: RemoteRequestKind;
  title: string;
  detail: string;
  payload: Record<string, unknown>;
}): Promise<{ ok: boolean; notified?: boolean; family?: RemoteFamilyState }> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', ...params }),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as { ok: boolean; notified?: boolean; family?: RemoteFamilyState };
  } catch {
    return { ok: false };
  }
}

export async function decideRemoteApproval(params: {
  familyId: string;
  pin: string;
  requestId: string;
  decision: 'approved' | 'rejected';
  decidedBy?: string;
  comment?: string;
}): Promise<{ ok: boolean; error?: string; notifiedChild?: boolean; family?: RemoteFamilyState }> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'decide', ...params }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      notifiedChild?: boolean;
      family?: RemoteFamilyState;
    };
    if (!res.ok) return { ok: false, error: data.error || 'エラーが発生しました' };
    return { ok: true, notifiedChild: data.notifiedChild, family: data.family };
  } catch {
    return { ok: false, error: '通信に失敗しました' };
  }
}

export async function claimRemoteApprovals(
  familyId: string,
  requestIds: string[],
  rewardSummaries?: Record<string, string>
): Promise<boolean> {
  if (requestIds.length === 0) return true;
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'claim',
        familyId,
        requestIds,
        rewardSummaries: rewardSummaries ?? {},
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function updateRemoteFamilySettings(params: {
  familyId: string;
  pin: string;
  childName?: string;
  newPin?: string;
  screenLimitMinutes?: number;
  parentNtfyTopic?: string;
  childNtfyTopic?: string;
  customMissions?: MissionMaster[];
}): Promise<{ ok: boolean; error?: string; family?: RemoteFamilyState }> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'updateSettings', ...params }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      family?: RemoteFamilyState;
    };
    if (!res.ok) return { ok: false, error: data.error || '保存に失敗しました' };
    return { ok: true, family: data.family };
  } catch {
    return { ok: false, error: '通信に失敗しました' };
  }
}

export async function verifyRemotePin(
  familyId: string,
  pin: string,
  initialPin?: string
): Promise<{ ok: boolean; error?: string; family?: RemoteFamilyState }> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verifyPin', familyId, pin, initialPin }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      family?: RemoteFamilyState;
    };
    if (!res.ok) {
      return {
        ok: false,
        error:
          data.error ||
          (res.status === 401
            ? '暗証番号がちがいます'
            : `サーバーエラー (${res.status})`),
      };
    }
    return { ok: true, family: data.family };
  } catch {
    return { ok: false, error: '通信に失敗しました' };
  }
}

export async function notifyParentEvent(
  familyId: string,
  title: string,
  body: string
): Promise<boolean> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'notifyParent', familyId, title, body }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function sendTestNotification(
  familyId: string,
  pin: string,
  target: 'parent' | 'child'
): Promise<boolean> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'testNotify', familyId, pin, target }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function sendRemoteChatMessage(params: {
  familyId: string;
  senderRole: 'parent' | 'child';
  senderName: string;
  text: string;
  pin?: string;
}): Promise<{ ok: boolean; error?: string; family?: RemoteFamilyState }> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sendMessage', ...params }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      family?: RemoteFamilyState;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || '送信に失敗しました' };
    }
    return { ok: true, family: data.family };
  } catch {
    return { ok: false, error: '通信に失敗しました' };
  }
}
