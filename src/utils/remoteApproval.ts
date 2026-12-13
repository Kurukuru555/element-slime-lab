export type RemoteRequestKind = 'mission' | 'study' | 'screen' | 'test';
export type RemoteRequestStatus = 'pending' | 'approved' | 'rejected' | 'claimed';

export interface RemoteApprovalRequest {
  id: string;
  kind: RemoteRequestKind;
  title: string;
  detail: string;
  status: RemoteRequestStatus;
  createdAt: number;
  decidedAt?: number;
  payload: Record<string, unknown>;
}

export interface RemoteFamilyState {
  familyId: string;
  screenLimitMinutes: number;
  parentNtfyTopic: string;
  childNtfyTopic: string;
  requests: RemoteApprovalRequest[];
  updatedAt: number;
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
  requestIds: string[]
): Promise<boolean> {
  if (requestIds.length === 0) return true;
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'claim', familyId, requestIds }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function updateRemoteFamilySettings(params: {
  familyId: string;
  pin: string;
  newPin?: string;
  screenLimitMinutes?: number;
  parentNtfyTopic?: string;
  childNtfyTopic?: string;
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
  pin: string
): Promise<{ ok: boolean; error?: string; family?: RemoteFamilyState }> {
  try {
    const res = await fetch(API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verifyPin', familyId, pin }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      family?: RemoteFamilyState;
    };
    if (!res.ok) return { ok: false, error: data.error || '暗証番号がちがいます' };
    return { ok: true, family: data.family };
  } catch {
    return { ok: false, error: '通信に失敗しました' };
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
