import type { Config, Context } from '@netlify/functions';
import { getStore } from '@netlify/blobs';
import { createRequire } from 'node:module';
import type * as WebPushType from 'web-push';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushType;

type RequestKind = 'mission' | 'study' | 'screen' | 'test';
type RequestStatus = 'pending' | 'approved' | 'rejected' | 'claimed';

interface StoredPushSubscription {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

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
  parentPushSubs?: StoredPushSubscription[];
  childPushSubs?: StoredPushSubscription[];
  requests: ApprovalRequest[];
  updatedAt: number;
}

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

function sanitizeFamilyId(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
}

function sanitizeTopic(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

async function getOrCreateVapidKeys(
  store: ReturnType<typeof getStore>
): Promise<VapidKeys> {
  const key = 'system/vapid-keys';
  const existing = (await store.get(key, {
    type: 'json',
    consistency: 'strong',
  })) as VapidKeys | null;

  if (existing?.publicKey && existing?.privateKey) {
    return existing;
  }

  const generated = webpush.generateVAPIDKeys();
  const keys: VapidKeys = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
  };
  await store.setJSON(key, keys);
  return keys;
}

async function sendWebPush(
  subs: StoredPushSubscription[] | undefined,
  payload: { title: string; body: string; url: string },
  vapid: VapidKeys
): Promise<{ sentCount: number; validSubs: StoredPushSubscription[] }> {
  const list = Array.isArray(subs) ? subs : [];
  if (list.length === 0) return { sentCount: 0, validSubs: [] };

  webpush.setVapidDetails('mailto:slime-lab@example.com', vapid.publicKey, vapid.privateKey);

  let sentCount = 0;
  const validSubs: StoredPushSubscription[] = [];
  const bodyStr = JSON.stringify(payload);

  for (const sub of list) {
    try {
      await webpush.sendNotification(sub, bodyStr);
      sentCount += 1;
      validSubs.push(sub);
    } catch (err: unknown) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      // Remove expired/unsubscribed endpoints (404/410)
      if (statusCode !== 404 && statusCode !== 410) {
        validSubs.push(sub);
      }
    }
  }

  return { sentCount, validSubs };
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
    if (clickUrl) headers.Click = clickUrl;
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
    parentPushSubs: [],
    childPushSubs: [],
    requests: [],
    updatedAt: Date.now(),
  };
}

function toPublicFamilyResponse(data: FamilyData, vapidPublicKey: string) {
  return {
    familyId: data.familyId,
    screenLimitMinutes: data.screenLimitMinutes,
    parentNtfyTopic: data.parentNtfyTopic,
    childNtfyTopic: data.childNtfyTopic,
    parentPushCount: (data.parentPushSubs ?? []).length,
    childPushCount: (data.childPushSubs ?? []).length,
    vapidPublicKey,
    requests: data.requests,
    updatedAt: data.updatedAt,
  };
}

export default async (req: Request, context: Context) => {
  const store = getStore({ name: 'slime-lab-approvals', consistency: 'strong' });
  const vapid = await getOrCreateVapidKeys(store);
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
    return Response.json(toPublicFamilyResponse(data, vapid.publicKey), {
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
  if (!data.parentPushSubs) data.parentPushSubs = [];
  if (!data.childPushSubs) data.childPushSubs = [];

  // 1. Subscribe device to native Web Push (no external app required!)
  if (action === 'subscribePush') {
    const role = body.role === 'parent' ? 'parent' : 'child';
    if (role === 'parent') {
      const pin = String(body.pin ?? '');
      if (existing && pin !== data.parentPin) {
        return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
      }
    }

    const sub = body.subscription as StoredPushSubscription | undefined;
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
      return Response.json({ error: 'Invalid push subscription' }, { status: 400 });
    }

    const list = role === 'parent' ? data.parentPushSubs : data.childPushSubs;
    const filtered = list.filter((s) => s.endpoint !== sub.endpoint);
    filtered.push({
      endpoint: sub.endpoint,
      expirationTime: sub.expirationTime ?? null,
      keys: {
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      },
    });
    const trimmed = filtered.slice(-5); // keep up to 5 devices per role

    if (role === 'parent') {
      data.parentPushSubs = trimmed;
    } else {
      data.childPushSubs = trimmed;
    }

    data.updatedAt = Date.now();
    await store.setJSON(key, data);

    return Response.json({
      ok: true,
      family: toPublicFamilyResponse(data, vapid.publicKey),
    });
  }

  // 2. Child creates a new approval request
  if (action === 'create') {
    const kind = String(body.kind ?? 'mission') as RequestKind;
    const title = String(body.title ?? '承認リクエスト').slice(0, 80);
    const detail = String(body.detail ?? '').slice(0, 160);
    const payload =
      body.payload && typeof body.payload === 'object'
        ? (body.payload as Record<string, unknown>)
        : {};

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

    const parentUrl = `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`;
    const pushRes = await sendWebPush(
      data.parentPushSubs,
      {
        title: `🧪 スライム研究所：${title}`,
        body: `${detail}\nタップして承認画面を開けます`,
        url: parentUrl,
      },
      vapid
    );
    data.parentPushSubs = pushRes.validSubs;
    await store.setJSON(key, data);

    const ntfyOk = await sendNtfy(
      data.parentNtfyTopic,
      'Slime Lab: Approval Needed',
      `【スライム研究所】\n${title}\n${detail}\nタップして承認画面を開けます`,
      parentUrl
    );

    return Response.json({
      ok: true,
      request: newReq,
      notified: pushRes.sentCount > 0 || ntfyOk,
      family: toPublicFamilyResponse(data, vapid.publicKey),
    });
  }

  // 3. Parent approves or rejects a request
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
      return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
    }

    target.status = decision;
    target.decidedAt = Date.now();
    data.updatedAt = Date.now();

    const childUrl = `${siteOrigin}/`;
    const pushRes = await sendWebPush(
      data.childPushSubs,
      {
        title:
          decision === 'approved'
            ? '🎉 おうちの人から承認されたよ！'
            : '📣 もう一度チェックしてね！',
        body:
          decision === 'approved'
            ? `「${target.title}」のごほうびが届いたよ！タップして受け取ろう！`
            : `「${target.title}」を確認してみてね`,
        url: childUrl,
      },
      vapid
    );
    data.childPushSubs = pushRes.validSubs;
    await store.setJSON(key, data);

    const ntfyOk = await sendNtfy(
      data.childNtfyTopic,
      decision === 'approved' ? 'Slime Lab: Approved!' : 'Slime Lab: Try Again',
      decision === 'approved'
        ? `🎉 おうちの人から承認されたよ！\n「${target.title}」\nスライム研究所を開いてごほうびを受け取ろう！`
        : `📣 「${target.title}」はもう一度チェックしてね！`,
      childUrl
    );

    return Response.json({
      ok: true,
      notifiedChild: pushRes.sentCount > 0 || ntfyOk,
      family: toPublicFamilyResponse(data, vapid.publicKey),
    });
  }

  // 4. Child marks approved/rejected requests as claimed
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
    return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
  }

  // 5. Parent updates settings
  if (action === 'updateSettings') {
    const pin = String(body.pin ?? '');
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

    return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
  }

  // 6. Verify PIN
  if (action === 'verifyPin') {
    const pin = String(body.pin ?? '');
    // If family does not exist yet on server and caller supplies their local initialPin, initialize it!
    if (!existing && typeof body.initialPin === 'string' && /^\d{4}$/.test(body.initialPin) && pin === body.initialPin) {
      data.parentPin = body.initialPin;
      data.updatedAt = Date.now();
      await store.setJSON(key, data);
      return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
    }
    if (pin !== data.parentPin) {
      return Response.json({ ok: false, error: '暗証番号がちがいます' }, { status: 401 });
    }
    return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
  }

  // 7. Send test notification (Web Push + ntfy)
  if (action === 'testNotify') {
    const target = body.target === 'child' ? 'child' : 'parent';
    if (target === 'parent') {
      const pin = String(body.pin ?? '');
      if (existing && pin !== data.parentPin) {
        return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
      }
    }

    const pushRes = await sendWebPush(
      target === 'child' ? data.childPushSubs : data.parentPushSubs,
      {
        title: '🧪 スライム研究所 テスト通知',
        body:
          target === 'child'
            ? '子どもスマホへのプッシュ通知が届いたよ！'
            : '親スマホへのプッシュ通知が届きました！',
        url:
          target === 'parent'
            ? `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`
            : `${siteOrigin}/`,
      },
      vapid
    );

    const ntfyOk = await sendNtfy(
      target === 'child' ? data.childNtfyTopic : data.parentNtfyTopic,
      'Slime Lab: Test Notification',
      target === 'child'
        ? '🧪 スライム研究所：子どもスマホへのテスト通知成功！'
        : '🧪 スライム研究所：親スマホへのテスト通知成功！',
      target === 'parent'
        ? `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`
        : `${siteOrigin}/`
    );

    return Response.json({ ok: pushRes.sentCount > 0 || ntfyOk, sentPush: pushRes.sentCount });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
};

export const config: Config = {
  path: '/api/approvals',
};
