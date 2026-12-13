import {
  generateVapidKeyPair,
  sendWebPushNotification,
  StoredPushSubscription,
  VapidKeyPairJwk,
} from '../lib/webpush';

interface KVNamespaceLike {
  get(key: string, type: 'json'): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}

interface Env {
  SLIME_LAB_KV?: KVNamespaceLike;
}

type RequestKind = 'mission' | 'study' | 'screen' | 'test';
type RequestStatus = 'pending' | 'approved' | 'rejected' | 'claimed';

interface CustomMissionItem {
  id: string;
  title: string;
  emoji: string;
  description: string;
  baseCount: number;
  xpReward: number;
}

interface ApprovalRequest {
  id: string;
  kind: RequestKind;
  title: string;
  detail: string;
  status: RequestStatus;
  decision?: 'approved' | 'rejected';
  createdAt: number;
  decidedAt?: number;
  decidedBy?: string;
  parentComment?: string;
  rewardSummary?: string;
  payload: Record<string, unknown>;
}

interface FamilyChatMessage {
  id: string;
  senderRole: 'parent' | 'child' | 'system';
  senderName: string;
  text: string;
  createdAt: number;
}

interface FamilyData {
  familyId: string;
  childName?: string;
  parentPin: string;
  screenLimitMinutes: number;
  parentNtfyTopic: string;
  childNtfyTopic: string;
  parentPushSubs: StoredPushSubscription[];
  childPushSubs: StoredPushSubscription[];
  customMissions?: CustomMissionItem[];
  requests: ApprovalRequest[];
  messages?: FamilyChatMessage[];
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

async function getOrCreateVapidKeys(kv: KVNamespaceLike): Promise<VapidKeyPairJwk> {
  const key = 'system:vapid-keys';
  const existing = (await kv.get(key, 'json')) as VapidKeyPairJwk | null;
  if (existing?.publicKey && existing?.privateJwk) {
    return existing;
  }
  const generated = await generateVapidKeyPair();
  await kv.put(key, JSON.stringify(generated));
  return generated;
}

async function sendPushList(
  subs: StoredPushSubscription[],
  payload: { title: string; body: string; url: string },
  vapid: VapidKeyPairJwk
): Promise<{ sentCount: number; validSubs: StoredPushSubscription[] }> {
  if (!Array.isArray(subs) || subs.length === 0) {
    return { sentCount: 0, validSubs: [] };
  }

  let sentCount = 0;
  const validSubs: StoredPushSubscription[] = [];

  for (const sub of subs) {
    try {
      const res = await sendWebPushNotification(sub, payload, vapid);
      if (res.ok) {
        sentCount += 1;
        validSubs.push(sub);
      } else if (res.status !== 404 && res.status !== 410) {
        validSubs.push(sub);
      }
    } catch {
      validSubs.push(sub);
    }
  }

  return { sentCount, validSubs };
}

function defaultFamilyData(familyId: string): FamilyData {
  return {
    familyId,
    childName: 'こども',
    parentPin: '1234',
    screenLimitMinutes: 30,
    parentNtfyTopic: '',
    childNtfyTopic: '',
    parentPushSubs: [],
    childPushSubs: [],
    requests: [],
    messages: [],
    updatedAt: Date.now(),
  };
}

function toPublicFamilyResponse(data: FamilyData, vapidPublicKey: string) {
  return {
    familyId: data.familyId,
    childName: data.childName || 'こども',
    screenLimitMinutes: data.screenLimitMinutes,
    parentNtfyTopic: data.parentNtfyTopic,
    childNtfyTopic: data.childNtfyTopic,
    parentPushCount: (data.parentPushSubs ?? []).length,
    childPushCount: (data.childPushSubs ?? []).length,
    customMissions: data.customMissions ?? null,
    vapidPublicKey,
    requests: data.requests,
    messages: (data.messages ?? []).slice(-20),
    updatedAt: data.updatedAt,
  };
}

export async function onRequest(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const { request, env } = context;
  const kv = env.SLIME_LAB_KV;

  if (!kv) {
    return Response.json(
      {
        error:
          'Cloudflare Pages の設定で KV Namespace「SLIME_LAB_KV」をバインドしてください（Settings → Functions → KV namespace bindings）',
      },
      { status: 503 }
    );
  }

  const vapid = await getOrCreateVapidKeys(kv);
  const url = new URL(request.url);
  const siteOrigin = url.origin;

  if (request.method === 'GET') {
    const familyId = sanitizeFamilyId(url.searchParams.get('family'));
    if (!familyId) {
      return Response.json({ error: 'family parameter is required' }, { status: 400 });
    }
    const existing = (await kv.get(`family:${familyId}`, 'json')) as FamilyData | null;
    const data = existing ?? defaultFamilyData(familyId);
    return Response.json(toPublicFamilyResponse(data, vapid.publicKey), {
      headers: { 'cache-control': 'no-store' },
    });
  }

  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const action = String(body.action ?? '');
  const familyId = sanitizeFamilyId(String(body.familyId ?? ''));
  if (!familyId) {
    return Response.json({ error: 'Invalid familyId' }, { status: 400 });
  }

  const key = `family:${familyId}`;
  const existing = (await kv.get(key, 'json')) as FamilyData | null;
  const data: FamilyData = existing ?? defaultFamilyData(familyId);
  if (!data.parentPushSubs) data.parentPushSubs = [];
  if (!data.childPushSubs) data.childPushSubs = [];

  // 1. Subscribe device to native Web Push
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
      keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    });
    const trimmed = filtered.slice(-5);

    if (role === 'parent') {
      data.parentPushSubs = trimmed;
    } else {
      data.childPushSubs = trimmed;
    }

    data.updatedAt = Date.now();
    await kv.put(key, JSON.stringify(data));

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
    const childName = data.childName || 'こども';
    const prevMsgs = Array.isArray(data.messages) ? data.messages : [];
    data.messages = [
      ...prevMsgs,
      {
        id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderRole: 'system',
        senderName: 'きろく',
        text: `📩 ${childName}が「${title}」の承認をいらいしました`,
        createdAt: Date.now(),
      },
    ].slice(-20);
    data.updatedAt = Date.now();

    const parentUrl = `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`;
    const pushRes = await sendPushList(
      data.parentPushSubs,
      {
        title: `🧪 元素スライム研究所：${title}`,
        body: `${detail}\nタップして承認画面を開けます`,
        url: parentUrl,
      },
      vapid
    );
    data.parentPushSubs = pushRes.validSubs;
    await kv.put(key, JSON.stringify(data));

    return Response.json({
      ok: true,
      request: newReq,
      notified: pushRes.sentCount > 0,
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
    const decidedBy = String(body.decidedBy ?? 'おうちの人').trim().slice(0, 20) || 'おうちの人';
    const parentComment = String(body.comment ?? '').trim().slice(0, 100);

    const target = data.requests.find((r) => r.id === requestId);
    if (!target) {
      return Response.json({ error: 'リクエストが見つかりません' }, { status: 404 });
    }
    if (target.status !== 'pending') {
      return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
    }

    target.status = decision;
    target.decision = decision;
    target.decidedAt = Date.now();
    target.decidedBy = decidedBy;
    if (parentComment) {
      target.parentComment = parentComment;
    }
    const prevMsgs = Array.isArray(data.messages) ? data.messages : [];
    const decisionText =
      decision === 'approved'
        ? `✅ ${decidedBy}が「${target.title}」を承認しました${parentComment ? `（💬${parentComment}）` : ''}`
        : `❌ ${decidedBy}が「${target.title}」を却下しました${parentComment ? `（💬${parentComment}）` : ''}`;
    data.messages = [
      ...prevMsgs,
      {
        id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderRole: 'system',
        senderName: 'きろく',
        text: decisionText,
        createdAt: Date.now(),
      },
    ].slice(-20);
    data.updatedAt = Date.now();

    const childUrl = `${siteOrigin}/`;
    const commentLine = parentComment ? `\n💬「${parentComment}」` : '';
    const pushRes = await sendPushList(
      data.childPushSubs,
      {
        title:
          decision === 'approved'
            ? `🎉 ${decidedBy}から承認されたよ！`
            : `📣 ${decidedBy}からメッセージ！`,
        body:
          decision === 'approved'
            ? `「${target.title}」のごほうびが届いたよ！${commentLine}`
            : `「${target.title}」をもう一度確認してみてね${commentLine}`,
        url: childUrl,
      },
      vapid
    );
    data.childPushSubs = pushRes.validSubs;
    await kv.put(key, JSON.stringify(data));

    return Response.json({
      ok: true,
      notifiedChild: pushRes.sentCount > 0,
      family: toPublicFamilyResponse(data, vapid.publicKey),
    });
  }

  // 4. Child marks approved/rejected requests as claimed
  if (action === 'claim') {
    const ids = Array.isArray(body.requestIds) ? body.requestIds.map(String) : [];
    const rewardSummaries =
      body.rewardSummaries && typeof body.rewardSummaries === 'object'
        ? (body.rewardSummaries as Record<string, unknown>)
        : {};
    let changed = false;
    data.requests.forEach((r) => {
      if (ids.includes(r.id) && (r.status === 'approved' || r.status === 'rejected')) {
        r.decision = r.decision ?? (r.status === 'rejected' ? 'rejected' : 'approved');
        if (typeof rewardSummaries[r.id] === 'string' && String(rewardSummaries[r.id]).trim()) {
          r.rewardSummary = String(rewardSummaries[r.id]).trim().slice(0, 120);
        }
        r.status = 'claimed';
        changed = true;
      }
    });
    if (changed) {
      data.updatedAt = Date.now();
      await kv.put(key, JSON.stringify(data));
    }
    return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
  }

  // 5. Parent updates settings
  if (action === 'updateSettings') {
    const pin = String(body.pin ?? '');
    if (existing && pin !== data.parentPin) {
      return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
    }

    if (typeof body.childName === 'string') {
      const cleanName = body.childName.trim().slice(0, 16);
      data.childName = cleanName || 'こども';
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
    if (Array.isArray(body.customMissions)) {
      data.customMissions = (body.customMissions as Record<string, unknown>[])
        .slice(0, 20)
        .map((m, idx) => ({
          id: String(m.id ?? `custom_${Date.now()}_${idx}`).slice(0, 40),
          title: String(m.title ?? 'ミッション').trim().slice(0, 30) || 'ミッション',
          emoji: String(m.emoji ?? '⭐').slice(0, 8) || '⭐',
          description: String(m.description ?? '').trim().slice(0, 60),
          baseCount: Math.min(5, Math.max(1, Math.round(Number(m.baseCount) || 2))),
          xpReward: Math.min(100, Math.max(10, Math.round(Number(m.xpReward) || 25))),
        }));
    }

    data.updatedAt = Date.now();
    await kv.put(key, JSON.stringify(data));

    return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
  }

  // 6. Verify PIN
  if (action === 'verifyPin') {
    const pin = String(body.pin ?? '');
    if (
      !existing &&
      typeof body.initialPin === 'string' &&
      /^\d{4}$/.test(body.initialPin) &&
      pin === body.initialPin
    ) {
      data.parentPin = body.initialPin;
      data.updatedAt = Date.now();
      await kv.put(key, JSON.stringify(data));
      return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
    }
    if (pin !== data.parentPin) {
      return Response.json({ ok: false, error: '暗証番号がちがいます' }, { status: 401 });
    }
    return Response.json({ ok: true, family: toPublicFamilyResponse(data, vapid.publicKey) });
  }

  // 7. Send info notification to parent (e.g. game/TV timer started)
  if (action === 'notifyParent') {
    const title = String(body.title ?? '元素スライム研究所のお知らせ').slice(0, 80);
    const msgBody = String(body.body ?? '').slice(0, 160);
    const parentUrl = `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`;
    const pushRes = await sendPushList(
      data.parentPushSubs,
      {
        title,
        body: msgBody,
        url: parentUrl,
      },
      vapid
    );
    data.parentPushSubs = pushRes.validSubs;
    if (existing) {
      await kv.put(key, JSON.stringify(data));
    }
    return Response.json({ ok: pushRes.sentCount > 0, sentPush: pushRes.sentCount });
  }

  // 8. Send test notification
  if (action === 'testNotify') {
    const target = body.target === 'child' ? 'child' : 'parent';
    if (target === 'parent') {
      const pin = String(body.pin ?? '');
      if (existing && pin !== data.parentPin) {
        return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
      }
    }

    const pushRes = await sendPushList(
      target === 'child' ? data.childPushSubs : data.parentPushSubs,
      {
        title: '🧪 元素スライム研究所 テスト通知',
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

    return Response.json({ ok: pushRes.sentCount > 0, sentPush: pushRes.sentCount });
  }

  // 9. Family mini chat message (parent <-> child)
  if (action === 'sendMessage') {
    const senderRole = body.senderRole === 'parent' ? 'parent' : 'child';
    if (senderRole === 'parent') {
      const pin = String(body.pin ?? '');
      if (existing && pin !== data.parentPin) {
        return Response.json({ error: '暗証番号がちがいます' }, { status: 401 });
      }
    }

    const text = String(body.text ?? '').trim().slice(0, 140);
    if (!text) {
      return Response.json({ error: 'メッセージを入力してください' }, { status: 400 });
    }
    const defaultName = senderRole === 'parent' ? 'おうちの人' : 'こども';
    const senderName = String(body.senderName ?? defaultName).trim().slice(0, 20) || defaultName;

    const newMsg: FamilyChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      senderRole,
      senderName,
      text,
      createdAt: Date.now(),
    };

    const prevMessages = Array.isArray(data.messages) ? data.messages : [];
    data.messages = [...prevMessages, newMsg].slice(-20);
    data.updatedAt = Date.now();

    const targetSubs = senderRole === 'parent' ? data.childPushSubs : data.parentPushSubs;
    const targetUrl =
      senderRole === 'parent'
        ? `${siteOrigin}/`
        : `${siteOrigin}/?parent=1&family=${encodeURIComponent(familyId)}`;
    const pushRes = await sendPushList(
      targetSubs,
      {
        title: `💬 ${senderName}からメッセージ！`,
        body: text,
        url: targetUrl,
      },
      vapid
    );
    if (senderRole === 'parent') {
      data.childPushSubs = pushRes.validSubs;
    } else {
      data.parentPushSubs = pushRes.validSubs;
    }

    await kv.put(key, JSON.stringify(data));
    return Response.json({
      ok: true,
      message: newMsg,
      notified: pushRes.sentCount > 0,
      family: toPublicFamilyResponse(data, vapid.publicKey),
    });
  }

  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
