import type { Config, Context } from '@netlify/functions';
import { getStore } from '@netlify/blobs';

type RequestKind = 'mission' | 'study' | 'screen' | 'test';
type RequestStatus = 'pending' | 'approved' | 'rejected' | 'claimed';

interface ApprovalRequest {
  id: string;
  kind: RequestKind;
  title: string;
  detail: string;
  status: RequestStatus;
  createdAt: number;
  decidedAt?: number;
  payload: Record<string, unknown>;
}

interface FamilyData {
  familyId: string;
  parentPin: string;
  screenLimitMinutes: number;
  parentNtfyTopic: string;
  childNtfyTopic: string;
  requests: ApprovalRequest[];
  updatedAt: number;
}

function sanitizeFamilyId(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
}

function sanitizeTopic(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

async function sendNtfy(
  topic: string,
  asciiTitle: string,
  body: string,
  clickUrl?: string
): Promise<boolean> {
  const cleanTopic = sanitizeTopic(topic);
  if (!cleanTopic) return false;
  try {
    const headers: Record<string, string> = {
      Title: asciiTitle,
      Priority: 'high',
      Tags: 'test_tube',
    };
    if (clickUrl) {
      headers.Click = clickUrl;
    }
    const res = await fetch(`https://ntfy.sh/${encodeURIComponent(cleanTopic)}`, {
      method: 'POST',
      headers,
      body,
    });
    return res.ok;
  } catch {
    return false;
  }
}

function defaultFamilyData(familyId: string): FamilyData {
  return {
    familyId,
    parentPin: '1234',
    screenLimitMinutes: 30,
    parentNtfyTopic: '',
    childNtfyTopic: '',
    requests: [],
    updatedAt: Date.now(),
  };
}

function toPublicFamilyResponse(data: FamilyData) {
  return {
    familyId: data.familyId,
    screenLimitMinutes: data.screenLimitMinutes,
    parentNtfyTopic: data.parentNtfyTopic,
    childNtfyTopic: data.childNtfyTopic,
    requests: data.requests,
    updatedAt: data.updatedAt,
  };
}

export default async (req: Request, context: Context) => {
  const store = getStore({ name: 'slime-lab-approvals', consistency: 'strong' });
  const url = new URL(req.url);
  const siteOrigin = context.site?.url || url.origin;

  if (req.method === 'GET') {
    const familyId = sanitizeFamilyId(url.searchParams.get('family'));
    if (!familyId) {
      return Response.json({ error: 'family parameter is required' }, { status: 400 });
    }
    const existing = (await store.get(`family/${familyId}`, {
      type: 'json',
      consistency: 'strong',
    })) as FamilyData | null;

    const data = existing ?? defaultFamilyData(familyId);
    return Response.json(toPublicFamilyResponse(data), {
      headers: { 'cache-control': 'no-store' },
    });
  }

  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const action = String(body.action ?? '');
  const familyId = sanitizeFamilyId(String(body.familyId ?? ''));
  if (!familyId) {
    return Response.json({ error: 'Invalid familyId' }, { status: 400 });
  }

  const key = `family/${familyId}`;
  const existing = (await store.get(key, {
    type: 'json',
    consistency: 'strong',
  })) as FamilyData | null;
  const data: FamilyData = existing ?? defaultFamilyData(familyId);

  // 1. Child creates a new approval request
  if (action === 'create') {
    const kind = String(body.kind ?? 'mission') as RequestKind;
    const title = String(body.title ?? '承認リクエスト').slice(0, 80);
    const detail = String(body.detail ?? '').slice(0, 160);
    const payload =
      body.payload && typeof body.payload === 'object'
        ? (body.payload as Record<string, unknown>)
        : {};

    // Sync parentPin on first initialization if provided and untouched
    if (!existing && typeof body.initialPin === 'string' && /^\d{4}$/.test(body.initialPin)) {
      data.parentPin = body.initialPin;
    }

    const newReq: ApprovalRequest = {
      id: `req_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind,
      title,
      detail,
      status: 'pending',
      createdAt: Date.now(),
      payload,
    };

    data.requests = [newReq, ...data.requests].slice(0, 40);
    data.updatedAt = Date.now();
    await store.setJSON(key, data);

    // Push notification to parent's smartphone via ntfy
    const parentUrl = `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`;
    const notified = await sendNtfy(
      data.parentNtfyTopic,
      'Slime Lab: Approval Needed',
      `【スライム研究所】\n${title}\n${detail}\nタップして承認画面を開けます`,
      parentUrl
    );

    return Response.json({
      ok: true,
      request: newReq,
      notified,
      family: toPublicFamilyResponse(data),
    });
  }

  // 2. Parent approves or rejects a request
  if (action === 'decide') {
    const pin = String(body.pin ?? '');
    if (pin !== data.parentPin) {
      return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
    }
    const requestId = String(body.requestId ?? '');
    const decision = body.decision === 'approved' ? 'approved' : 'rejected';

    const target = data.requests.find((r) => r.id === requestId);
    if (!target) {
      return Response.json({ error: 'リクエストが見つかりません' }, { status: 404 });
    }
    if (target.status !== 'pending') {
      return Response.json({ ok: true, family: toPublicFamilyResponse(data) });
    }

    target.status = decision;
    target.decidedAt = Date.now();
    data.updatedAt = Date.now();
    await store.setJSON(key, data);

    // Push notification to child's smartphone via ntfy
    const childUrl = `${siteOrigin}/`;
    const notifiedChild = await sendNtfy(
      data.childNtfyTopic,
      decision === 'approved' ? 'Slime Lab: Approved!' : 'Slime Lab: Try Again',
      decision === 'approved'
        ? `🎉 おうちの人から承認されたよ！\n「${target.title}」\nスライム研究所を開いてごほうびを受け取ろう！`
        : `📣 「${target.title}」はもう一度チェックしてね！`,
      childUrl
    );

    return Response.json({
      ok: true,
      notifiedChild,
      family: toPublicFamilyResponse(data),
    });
  }

  // 3. Child marks approved/rejected requests as claimed/acknowledged
  if (action === 'claim') {
    const ids = Array.isArray(body.requestIds) ? body.requestIds.map(String) : [];
    let changed = false;
    data.requests.forEach((r) => {
      if (ids.includes(r.id) && (r.status === 'approved' || r.status === 'rejected')) {
        r.status = 'claimed';
        changed = true;
      }
    });
    if (changed) {
      data.updatedAt = Date.now();
      await store.setJSON(key, data);
    }
    return Response.json({ ok: true, family: toPublicFamilyResponse(data) });
  }

  // 4. Parent updates settings (screen limit, ntfy topics, PIN)
  if (action === 'updateSettings') {
    const pin = String(body.pin ?? '');
    // Allow initial setup if family doesn't exist yet
    if (existing && pin !== data.parentPin) {
      return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
    }

    if (typeof body.newPin === 'string' && /^\d{4}$/.test(body.newPin)) {
      data.parentPin = body.newPin;
    }
    if (typeof body.screenLimitMinutes === 'number') {
      data.screenLimitMinutes = Math.min(180, Math.max(5, Math.round(body.screenLimitMinutes)));
    }
    if (typeof body.parentNtfyTopic === 'string') {
      data.parentNtfyTopic = sanitizeTopic(body.parentNtfyTopic);
    }
    if (typeof body.childNtfyTopic === 'string') {
      data.childNtfyTopic = sanitizeTopic(body.childNtfyTopic);
    }

    data.updatedAt = Date.now();
    await store.setJSON(key, data);

    return Response.json({ ok: true, family: toPublicFamilyResponse(data) });
  }

  // 5. Verify PIN (for Parent Dashboard login)
  if (action === 'verifyPin') {
    const pin = String(body.pin ?? '');
    if (pin !== data.parentPin) {
      return Response.json({ ok: false, error: '暗証番号がちがいます' }, { status: 401 });
    }
    return Response.json({ ok: true, family: toPublicFamilyResponse(data) });
  }

  // 6. Send test notification
  if (action === 'testNotify') {
    const pin = String(body.pin ?? '');
    if (existing && pin !== data.parentPin) {
      return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
    }
    const target = body.target === 'child' ? 'child' : 'parent';
    const topic = target === 'child' ? data.childNtfyTopic : data.parentNtfyTopic;
    const sent = await sendNtfy(
      topic,
      'Slime Lab: Test Notification',
      target === 'child'
        ? '🧪 スライム研究所：子どもスマホへのテスト通知成功！'
        : '🧪 スライム研究所：親スマホへのテスト通知成功！',
      target === 'parent'
        ? `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`
        : `${siteOrigin}/`
    );
    return Response.json({ ok: sent });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
};

export const config: Config = {
  path: '/api/approvals',
};
