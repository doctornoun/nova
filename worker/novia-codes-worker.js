/**
 * NOVIA — subscription codes API (Cloudflare Worker + KV, free plan)
 * ------------------------------------------------------------------
 * 48-hour free trial per device, then a personal code per client.
 * A code locks to the first device that activates it.
 * Admin panel: https://doctornoun.github.io/nova/admin-codes.html
 *
 * Bindings:
 *   KV namespace  NOVIA_KV   (binding name: NOVIA_KV)
 *   Secret        ADMIN_KEY  (the owner's secret admin code)
 *
 * Endpoints (JSON):
 *   GET  /                      health
 *   POST /api/trial             {deviceId, deviceLabel?}
 *   POST /api/activate          {code, deviceId, deviceLabel?}
 *   POST /api/check             {deviceId, code?}
 *   POST /api/admin/ping        header x-admin-key
 *   GET  /api/admin/codes       header x-admin-key
 *   POST /api/admin/codes       {name, phone, note?}
 *   POST /api/admin/revoke      {code}
 *   POST /api/admin/unbind      {code}
 *   POST /api/admin/delete      {code}
 *
 * Push (Web Push / VAPID):
 *   GET  /api/push/key          public VAPID key
 *   POST /api/subscribe         {deviceId, subscription, settings}
 *   POST /api/unsubscribe       {deviceId}
 *   POST /api/push/test         {deviceId}  send one test notification now
 *   cron (every 5 min)          sends due reminders (Cairo time)
 */

import { sendPush, dueReminders, cairoNow, pruneSent, sanitizeSettings } from './push.js';

const VERSION = 1;
const TRIAL_MS = 48 * 60 * 60 * 1000;           // 48 hours exactly
const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0 O 1 I
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type,x-admin-key',
  'access-control-max-age': '86400'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let path = url.pathname.replace(/\/+$/, '');
    if (!path) path = '/';

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      if (request.method === 'GET' && (path === '/' || path === '/api')) {
        return ok({ service: 'novia-codes', version: VERSION, now: new Date().toISOString() });
      }
      if (request.method === 'POST' && path === '/api/trial') return await handleTrial(request, env);
      if (request.method === 'POST' && path === '/api/activate') return await handleActivate(request, env);
      if (request.method === 'POST' && path === '/api/check') return await handleCheck(request, env);

      if (request.method === 'GET' && path === '/api/push/key') {
        return ok({ publicKey: env.VAPID_PUBLIC || '', subject: env.VAPID_SUBJECT || '' });
      }
      if (request.method === 'POST' && path === '/api/subscribe') return await handleSubscribe(request, env);
      if (request.method === 'POST' && path === '/api/unsubscribe') return await handleUnsubscribe(request, env);
      if (request.method === 'POST' && path === '/api/push/test') return await handlePushTest(request, env);

      if (path.indexOf('/api/admin/') === 0) {
        const gate = adminGate(request, env);
        if (gate) return gate;
        const action = path.slice('/api/admin/'.length);
        if (request.method === 'POST' && action === 'ping') return ok({ admin: true });
        if (request.method === 'GET' && action === 'codes') return await adminList(env);
        if (request.method === 'POST' && action === 'codes') return await adminCreate(request, env);
        if (request.method === 'POST' && action === 'revoke') return await adminRevoke(request, env);
        if (request.method === 'POST' && action === 'unbind') return await adminUnbind(request, env);
        if (request.method === 'POST' && action === 'delete') return await adminDelete(request, env);
        return fail('not_found', 'Unknown admin action', 404);
      }
      return fail('not_found', 'Unknown endpoint', 404);
    } catch (err) {
      return fail('server_error', String((err && err.message) || err), 500);
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runReminders(env));
  }
};

/* ------------------------------- helpers ------------------------------- */

function ok(data) {
  return new Response(JSON.stringify(Object.assign({ ok: true }, data || {})), {
    status: 200,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, CORS)
  });
}

function fail(error, message, status) {
  return new Response(JSON.stringify({ ok: false, error: error, message: message || '' }), {
    status: status || 400,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, CORS)
  });
}

async function readBody(request) {
  try { return await request.json(); } catch (e) { return {}; }
}

async function getJSON(env, key) {
  const raw = await env.NOVIA_KV.get(key);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function putJSON(env, key, value, opts) {
  await env.NOVIA_KV.put(key, JSON.stringify(value), opts || {});
}

function randomCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += ALPHA[bytes[i] % ALPHA.length];
    if (i === 3) out += '-';
  }
  return out;
}

function normalizeCode(input) {
  const clean = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length === 8) return clean.slice(0, 4) + '-' + clean.slice(4);
  return clean;
}

function normalizePhone(input) {
  return String(input || '').replace(/[^0-9+]/g, '').slice(0, 20);
}

async function addLog(env, entry) {
  const at = new Date().toISOString();
  const key = 'log:' + at + ':' + Math.random().toString(36).slice(2, 8);
  try {
    await putJSON(env, key, Object.assign({ at: at }, entry), { expirationTtl: 60 * 60 * 24 * 180 });
  } catch (e) { /* logging must never break the request */ }
}

function adminGate(request, env) {
  const given = request.headers.get('x-admin-key') || '';
  const expected = env.ADMIN_KEY || '';
  if (!expected) return fail('admin_not_configured', 'ADMIN_KEY secret is not set on the worker', 500);
  if (!safeEqual(given, expected)) return fail('unauthorized', 'كود الإدارة غلط', 401);
  return null;
}

function safeEqual(a, b) {
  const sa = String(a), sb = String(b);
  let diff = sa.length === sb.length ? 0 : 1;
  const len = Math.max(sa.length, sb.length);
  for (let i = 0; i < len; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function clientIP(request) {
  return request.headers.get('cf-connecting-ip') || '';
}

/* -------------------------------- trial -------------------------------- */

async function handleTrial(request, env) {
  const body = await readBody(request);
  const deviceId = String(body.deviceId || '').trim();
  const deviceLabel = String(body.deviceLabel || '').slice(0, 120);
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);

  // already licensed on this device?
  const dev = await getJSON(env, 'device:' + deviceId);
  if (dev && dev.code) {
    const c = await getJSON(env, 'code:' + dev.code);
    if (c && c.status === 'active') {
      return ok({ licensed: true, code: c.code, name: c.name || '', trial: null });
    }
  }

  let trial = await getJSON(env, 'trial:' + deviceId);
  if (!trial) {
    const ip = clientIP(request);
    let ipCount = 0;
    if (ip) ipCount = Number((await env.NOVIA_KV.get('trialip:' + ip)) || '0');
    if (ip && ipCount >= 8) {
      return ok({ licensed: false, trialBlocked: true, trial: null });
    }
    const now = Date.now();
    trial = {
      deviceId: deviceId,
      deviceLabel: deviceLabel,
      startedAt: new Date(now).toISOString(),
      endsAt: new Date(now + TRIAL_MS).toISOString()
    };
    await putJSON(env, 'trial:' + deviceId, trial);
    if (ip) {
      await env.NOVIA_KV.put('trialip:' + ip, String(ipCount + 1), { expirationTtl: 60 * 60 * 24 * 60 });
    }
    await addLog(env, { type: 'trial_started', deviceId: deviceId, deviceLabel: deviceLabel });
  }

  const now = Date.now();
  const ends = Date.parse(trial.endsAt);
  return ok({
    licensed: false,
    trial: {
      startedAt: trial.startedAt,
      endsAt: trial.endsAt,
      remainingMs: Math.max(0, ends - now),
      expired: now >= ends
    }
  });
}

/* ------------------------------ activation ----------------------------- */

async function handleActivate(request, env) {
  const body = await readBody(request);
  const code = normalizeCode(body.code);
  const deviceId = String(body.deviceId || '').trim();
  const deviceLabel = String(body.deviceLabel || '').slice(0, 120);
  if (!code) return fail('code_required', 'اكتبي الكود', 400);
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);

  const key = 'code:' + code;
  const rec = await getJSON(env, key);
  if (!rec) return fail('code_not_found', 'الكود غلط أو مش موجود', 404);
  if (rec.status === 'revoked') return fail('code_revoked', 'الكود ده ملغي', 403);

  if (rec.deviceId && rec.deviceId !== deviceId) {
    return fail('code_used', 'الكود ده اتنشط على جهاز تاني', 409);
  }

  const now = new Date().toISOString();
  if (!rec.deviceId) {
    rec.deviceId = deviceId;
    rec.deviceLabel = deviceLabel;
    rec.status = 'active';
    rec.activatedAt = now;
    rec.lastSeenAt = now;
    await putJSON(env, key, rec);
    await putJSON(env, 'device:' + deviceId, { code: rec.code, at: now });
    await addLog(env, { type: 'code_activated', code: rec.code, name: rec.name || '', deviceLabel: deviceLabel });
  } else {
    rec.lastSeenAt = now;
    if (deviceLabel && !rec.deviceLabel) rec.deviceLabel = deviceLabel;
    await putJSON(env, key, rec);
  }

  return ok({
    licensed: true,
    code: rec.code,
    name: rec.name || '',
    status: rec.status,
    activatedAt: rec.activatedAt || null
  });
}

/* -------------------------------- check -------------------------------- */

async function handleCheck(request, env) {
  const body = await readBody(request);
  const deviceId = String(body.deviceId || '').trim();
  let code = normalizeCode(body.code);
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);

  if (!code) {
    const dev = await getJSON(env, 'device:' + deviceId);
    if (dev && dev.code) code = dev.code;
  }

  let licensed = false;
  let record = null;
  if (code) {
    const rec = await getJSON(env, 'code:' + code);
    if (rec && rec.status === 'active' && rec.deviceId === deviceId) {
      licensed = true;
      record = { code: rec.code, name: rec.name || '', activatedAt: rec.activatedAt || null };
      if (Date.now() - Date.parse(rec.lastSeenAt || rec.activatedAt || 0) > 12 * 60 * 60 * 1000) {
        rec.lastSeenAt = new Date().toISOString();
        await putJSON(env, 'code:' + rec.code, rec);
      }
    }
  }

  let trial = await getJSON(env, 'trial:' + deviceId);
  let trialOut = null;
  if (trial) {
    const ends = Date.parse(trial.endsAt);
    trialOut = {
      startedAt: trial.startedAt,
      endsAt: trial.endsAt,
      remainingMs: Math.max(0, ends - Date.now()),
      expired: Date.now() >= ends
    };
  }

  return ok({ licensed: licensed, record: record, trial: trialOut });
}

/* -------------------------------- admin -------------------------------- */

async function allCodes(env) {
  const out = [];
  let cursor = undefined;
  do {
    const page = await env.NOVIA_KV.list({ prefix: 'code:', cursor: cursor });
    for (const k of page.keys) {
      const v = await getJSON(env, k.name);
      if (v) out.push(v);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  out.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
  return out;
}

async function adminCreate(request, env) {
  const body = await readBody(request);
  const name = String(body.name || '').trim().slice(0, 80);
  const phone = normalizePhone(body.phone);
  const note = String(body.note || '').trim().slice(0, 200);
  if (!name) return fail('name_required', 'اكتبي اسم العميلة', 400);
  if (phone.length < 8) return fail('phone_required', 'رقم التليفون ناقص', 400);

  let code = randomCode();
  for (let i = 0; i < 5; i++) {
    const exists = await env.NOVIA_KV.get('code:' + code);
    if (!exists) break;
    code = randomCode();
  }

  const rec = {
    code: code,
    name: name,
    phone: phone,
    note: note,
    status: 'unused',
    createdAt: new Date().toISOString(),
    activatedAt: null,
    deviceId: null,
    deviceLabel: '',
    lastSeenAt: null
  };
  await putJSON(env, 'code:' + code, rec);
  await addLog(env, { type: 'code_created', code: code, name: name });
  return ok({ code: rec });
}

async function adminList(env) {
  const codes = await allCodes(env);
  const stats = { total: codes.length, unused: 0, active: 0, revoked: 0 };
  for (const c of codes) {
    if (c.status === 'active') stats.active++;
    else if (c.status === 'revoked') stats.revoked++;
    else stats.unused++;
  }

  let trials = 0;
  try {
    let cursor = undefined;
    do {
      const page = await env.NOVIA_KV.list({ prefix: 'trial:', cursor: cursor });
      trials += page.keys.length;
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  } catch (e) { /* ignore */ }

  let logs = [];
  try {
    const page = await env.NOVIA_KV.list({ prefix: 'log:', cursor: undefined });
    const keys = page.keys.slice(-40).reverse();
    for (const k of keys) {
      const v = await getJSON(env, k.name);
      if (v) logs.push(v);
    }
  } catch (e) { /* ignore */ }

  return ok({ codes: codes, stats: stats, trials: trials, logs: logs, serverTime: new Date().toISOString() });
}

async function adminRevoke(request, env) {
  const body = await readBody(request);
  const code = normalizeCode(body.code);
  const rec = await getJSON(env, 'code:' + code);
  if (!rec) return fail('code_not_found', 'الكود مش موجود', 404);
  rec.status = 'revoked';
  rec.revokedAt = new Date().toISOString();
  await putJSON(env, 'code:' + code, rec);
  await addLog(env, { type: 'code_revoked', code: rec.code, name: rec.name || '' });
  return ok({ code: rec });
}

async function adminUnbind(request, env) {
  const body = await readBody(request);
  const code = normalizeCode(body.code);
  const rec = await getJSON(env, 'code:' + code);
  if (!rec) return fail('code_not_found', 'الكود مش موجود', 404);
  const oldDevice = rec.deviceId;
  if (oldDevice) {
    try { await env.NOVIA_KV.delete('device:' + oldDevice); } catch (e) { /* ignore */ }
  }
  rec.deviceId = null;
  rec.deviceLabel = '';
  rec.activatedAt = null;
  rec.lastSeenAt = null;
  if (rec.status !== 'revoked') rec.status = 'unused';
  await putJSON(env, 'code:' + code, rec);
  await addLog(env, { type: 'code_unbound', code: rec.code, name: rec.name || '' });
  return ok({ code: rec });
}

async function adminDelete(request, env) {
  const body = await readBody(request);
  const code = normalizeCode(body.code);
  const rec = await getJSON(env, 'code:' + code);
  if (!rec) return fail('code_not_found', 'الكود مش موجود', 404);
  if (rec.deviceId) {
    try { await env.NOVIA_KV.delete('device:' + rec.deviceId); } catch (e) { /* ignore */ }
  }
  await env.NOVIA_KV.delete('code:' + code);
  await addLog(env, { type: 'code_deleted', code: code, name: rec.name || '' });
  return ok({ deleted: true, code: code });
}


/* -------------------------------- push --------------------------------- */

async function handleSubscribe(request, env) {
  const body = await readBody(request);
  const deviceId = String(body.deviceId || '').trim();
  const sub = body.subscription || {};
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);
  if (!sub.endpoint || String(sub.endpoint).indexOf('https://') !== 0) {
    return fail('subscription_required', 'subscription ناقصة', 400);
  }
  if (!sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    return fail('keys_required', 'مفاتيح الاشتراك ناقصة', 400);
  }

  const key = 'push:' + deviceId;
  const old = await getJSON(env, key);
  const now = new Date().toISOString();
  const rec = {
    deviceId: deviceId,
    subscription: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
    settings: sanitizeSettings(body.settings != null ? body.settings : (old && old.settings)),
    settingsVersion: 2,
    createdAt: (old && old.createdAt) || now,
    updatedAt: now,
    lastSent: (old && old.lastSent) || {},
    failCount: 0
  };
  await putJSON(env, key, rec);
  return ok({ id: deviceId, settings: rec.settings });
}

async function handleUnsubscribe(request, env) {
  const body = await readBody(request);
  const deviceId = String(body.deviceId || '').trim();
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);
  await env.NOVIA_KV.delete('push:' + deviceId);
  return ok({ removed: true });
}

async function handlePushTest(request, env) {
  const body = await readBody(request);
  const deviceId = String(body.deviceId || '').trim();
  const rec = await getJSON(env, 'push:' + deviceId);
  if (!rec) return fail('not_subscribed', 'الجهاز مش مشترك في الإشعارات', 404);
  const res = await sendPush(env, rec.subscription, {
    title: 'نوفيا — إشعار تجريبي 🔔',
    body: 'لو وصلك الإشعار ده، يبقى الإشعارات شغالة تمام.',
    tag: 'novia-test',
    url: './'
  }, { ttl: 600, urgency: 'high', topic: 'test' });
  if (res.gone) {
    await env.NOVIA_KV.delete('push:' + deviceId);
    return fail('subscription_gone', 'الاشتراك انتهى — اشتركي تاني', 410);
  }
  return ok({ sent: res.ok, status: res.status, detail: res.text || '' });
}

// نص الإشعار ثابت هنا — مفيش أي نص جاي من العميل
const PUSH_TITLE = 'نوفيا';
const PUSH_BODY = 'وقت تذكيرك';

async function runReminders(env) {
  await purgeLegacyPush(env);
  const now = cairoNow();
  const keys = [];
  let cursor = undefined;
  do {
    const page = await env.NOVIA_KV.list({ prefix: 'push:', cursor: cursor });
    for (const k of page.keys) keys.push(k.name);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  for (const key of keys) {
    const rec = await getJSON(env, key);
    if (!rec || !rec.subscription) continue;
    const due = dueReminders(rec.settings, now, 12);
    if (!due.length) continue;

    const sent = pruneSent(rec.lastSent, now.date);
    let changed = false;
    let dead = false;

    for (const reminder of due) {
      if (sent[reminder.label]) continue;
      const res = await sendPush(env, rec.subscription, {
        title: PUSH_TITLE,
        body: PUSH_BODY,
        tag: reminder.tag,
        url: './'
      }, { ttl: 3600, urgency: 'normal', topic: reminder.tag });
      if (res.gone) { dead = true; break; }
      if (res.ok) { sent[reminder.label] = new Date().toISOString(); changed = true; }
    }

    if (dead) {
      await env.NOVIA_KV.delete(key);
      continue;
    }
    if (changed) {
      rec.lastSent = sent;
      rec.updatedAt = new Date().toISOString();
      rec.failCount = 0;
      await putJSON(env, key, rec);
    }
  }
}

/**
 * One-time cleanup: removes subscriptions saved before the settings
 * whitelist existed. Keys are deleted without reading their content.
 */
async function purgeLegacyPush(env) {
  const done = await env.NOVIA_KV.get('maint:purge-push-v1');
  if (done) return;
  const names = [];
  let cursor = undefined;
  do {
    const page = await env.NOVIA_KV.list({ prefix: 'push:', cursor: cursor });
    for (const k of page.keys) names.push(k.name);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  for (const name of names) {
    await env.NOVIA_KV.delete(name);
  }
  await env.NOVIA_KV.put('maint:purge-push-v1', new Date().toISOString());
}
