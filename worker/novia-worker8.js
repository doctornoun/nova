/**
 * NOON ADMIN + NOVIA — codes, apps and web push (Cloudflare Worker + KV, free plan)
 * ------------------------------------------------------------------------------
 * One worker, many apps. Every app has its own codes, devices and trials:
 *   app:<appId>:code:<CODE>      code + client + device
 *   app:<appId>:device:<id>      device -> code
 *   app:<appId>:trial:<id>       48h trial per device
 *   app:<appId>:meta             {id, name, createdAt}
 *
 * Legacy (pre-multi-app) keys keep working and are migrated to app:novia:*:
 *   code:<CODE> · device:<id> · trial:<id>
 *
 * Client endpoints:
 *   POST /api/trial | /api/activate | /api/check          (defaults to novia)
 *   POST /api/<app>/trial | /api/<app>/activate | /api/<app>/check
 *
 * Admin endpoints (header x-admin-key):
 *   GET  /api/admin/apps
 *   POST /api/admin/apps            {name, id?}
 *   GET  /api/admin/codes?app=<id>
 *   POST /api/admin/codes           {app, name, phone, note?}
 *   POST /api/admin/revoke|unbind|delete   {app, code}
 *   POST /api/admin/ping
 *
 * Push: /api/push/key · /api/subscribe · /api/unsubscribe · /api/push/test
 * Cron: every 5 minutes, Cairo time.
 */

import { sendPush, dueReminders, cairoNow, pruneSent, sanitizeSettings } from './push.js';

const VERSION = 3;
const TRIAL_MS = 48 * 60 * 60 * 1000;
const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const DEFAULT_APP = 'novia';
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

      // --- client endpoints: /api/<action> (novia) or /api/<app>/<action> ---
      const plain = /^\/api\/(trial|activate|check)$/.exec(path);
      if (plain && request.method === 'POST') {
        return await clientAction(request, env, DEFAULT_APP, plain[1]);
      }
      const scoped = /^\/api\/([a-z0-9-]{2,40})\/(trial|activate|check)$/.exec(path);
      if (scoped && request.method === 'POST') {
        const app = scoped[1];
        if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
        return await clientAction(request, env, app, scoped[2]);
      }

      // --- push ---
      if (request.method === 'GET' && path === '/api/push/key') {
        return ok({ publicKey: env.VAPID_PUBLIC || '', subject: env.VAPID_SUBJECT || '' });
      }
      if (request.method === 'POST' && path === '/api/subscribe') return await handleSubscribe(request, env);
      if (request.method === 'POST' && path === '/api/unsubscribe') return await handleUnsubscribe(request, env);
      if (request.method === 'POST' && path === '/api/push/test') return await handlePushTest(request, env);

      // --- admin ---
      if (path.indexOf('/api/admin/') === 0) {
        const gate = adminGate(request, env);
        if (gate) return gate;
        const action = path.slice('/api/admin/'.length);
        if (request.method === 'POST' && action === 'ping') return ok({ admin: true });
        if (request.method === 'GET' && action === 'apps') return await adminListApps(env);
        if (request.method === 'POST' && action === 'apps') return await adminCreateApp(request, env);
        if (request.method === 'POST' && action === 'apps/delete') return await adminDeleteApp(request, env);
        if (request.method === 'GET' && action === 'github/repos') return await adminGithubRepos(env);
        if (request.method === 'POST' && action === 'sync-apps') return await adminSyncApps(request, env);
        if (request.method === 'POST' && action === 'apk-scan') return await adminApkScan(request, env);
        if (request.method === 'GET' && action === 'summary') return await adminSummary(env);
        if (request.method === 'GET' && action === 'expiring') return await adminExpiring(request, env, url);
        if (request.method === 'GET' && action === 'search') return await adminSearch(request, env, url);
        if (request.method === 'GET' && action === 'export') return await adminExport(env);
        if (request.method === 'GET' && action === 'gates') return await adminGetGates(request, env, url);
        if (request.method === 'POST' && action === 'gates') return await adminSetGates(request, env);
        if (request.method === 'GET' && action === 'settings') return await adminGetSettings(request, env, url);
        if (request.method === 'POST' && action === 'settings') return await adminSetSettings(request, env);
        if (request.method === 'GET' && action === 'codes') return await adminListCodes(request, env, url);
        if (request.method === 'POST' && action === 'codes') return await adminCreateCode(request, env);
        if (request.method === 'POST' && action === 'revoke') return await adminRevoke(request, env);
        if (request.method === 'POST' && action === 'extend') return await adminExtend(request, env);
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

function appSlug(input) {
  return String(input || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
}

async function addLog(env, entry) {
  const at = new Date().toISOString();
  const key = 'log:' + at + ':' + Math.random().toString(36).slice(2, 8);
  try {
    await putJSON(env, key, Object.assign({ at: at }, entry), { expirationTtl: 60 * 60 * 24 * 180 });
    await addToIdx(env, IDX_LOGS, key, 200);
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

/* ------------------------------ app storage ---------------------------- */

const kMeta = (app) => 'app:' + app + ':meta';
const kCode = (app, code) => 'app:' + app + ':code:' + code;
const kDevice = (app, deviceId) => 'app:' + app + ':device:' + deviceId;
const kTrial = (app, deviceId) => 'app:' + app + ':trial:' + deviceId;

/* --- KV list() is capped per day on the free plan, so we keep our own indexes --- */
const IDX_APPS = 'idx:apps';
const IDX_LOGS = 'idx:logs';
const idxCodes = (app) => 'idx:codes:' + app;
const idxLegacyCodes = 'idx:codes:legacy';
const cntTrials = (app) => 'cnt:trials:' + app;

async function readIdx(env, key) {
  const v = await getJSON(env, key);
  return Array.isArray(v) ? v : null;
}

async function writeIdx(env, key, arr, cap) {
  const out = cap ? arr.slice(-cap) : arr;
  await putJSON(env, key, out);
}

async function addToIdx(env, key, value, cap) {
  const arr = (await readIdx(env, key)) || [];
  if (arr.indexOf(value) >= 0) return;
  arr.push(value);
  await writeIdx(env, key, arr, cap);
}

async function removeFromIdx(env, key, value) {
  const arr = (await readIdx(env, key)) || [];
  const at = arr.indexOf(value);
  if (at < 0) return;
  arr.splice(at, 1);
  await writeIdx(env, key, arr);
}

/** 'CODE' for an app-wide code, 'g:<gate>:CODE' for a gate code. */
function codeEntry(rec) {
  return rec && rec.gate ? ('g:' + rec.gate + ':' + rec.code) : (rec ? rec.code : '');
}

function parseEntry(entry) {
  const m = /^g:([a-z0-9-]+):(.+)$/.exec(String(entry || ''));
  return m ? { gate: m[1], code: m[2] } : { gate: null, code: String(entry || '') };
}

async function appIds(env) {
  let ids = await readIdx(env, IDX_APPS);
  if (!ids) {
    ids = [];
    let listed = false;
    try {
      const names = await listKeys(env, 'app:');
      for (const n of names) {
        const m = /^app:([a-z0-9-]+):meta$/.exec(n);
        if (m) ids.push(m[1]);
      }
      listed = true;
    } catch (e) { /* list quota: do not persist a half-built index */ }
    if (!listed) {
      if (ids.indexOf(DEFAULT_APP) < 0) ids.unshift(DEFAULT_APP);
      return ids;
    }
    if (!ids.length) ids = [DEFAULT_APP];
    await writeIdx(env, IDX_APPS, ids);
  }
  if (ids.indexOf(DEFAULT_APP) < 0) {
    ids.unshift(DEFAULT_APP);
    await writeIdx(env, IDX_APPS, ids);
  }
  return ids;
}

async function appExists(env, app) {
  if (app === DEFAULT_APP) return true;
  return !!(await getJSON(env, kMeta(app)));
}

async function ensureAppMeta(env, app) {
  let meta = await getJSON(env, kMeta(app));
  if (!meta) {
    meta = { id: app, name: app === DEFAULT_APP ? 'نوفيا' : app, createdAt: new Date().toISOString() };
    await putJSON(env, kMeta(app), meta);
  }
  return meta;
}

function activity(rec) {
  return Date.parse((rec && (rec.activatedAt || rec.lastSeenAt || rec.createdAt)) || 0) || 0;
}

/** Read a code record, falling back to the legacy key for the default app. */
async function getCodeRec(env, app, code) {
  const rec = await getJSON(env, kCode(app, code));
  if (app !== DEFAULT_APP) return rec;
  const legacy = await getJSON(env, 'code:' + code);
  if (!legacy) return rec;
  if (!rec || activity(legacy) > activity(rec)) {
    try { await putJSON(env, kCode(app, code), legacy); } catch (e) {}
    return legacy;
  }
  return rec;
}

function kGateCode(app, gate, code) { return 'app:' + app + ':gate:' + gate + ':code:' + code; }

async function putCodeRec(env, app, rec) {
  if (rec && rec.gate) return putJSON(env, kGateCode(app, rec.gate, rec.code), rec);
  await putJSON(env, kCode(app, rec.code), rec);
}

/** Gates (paid sections) configured for an app: [{key, name}] */
async function getGates(env, app) {
  const list = await getJSON(env, 'app:' + app + ':gates');
  return Array.isArray(list) ? list.filter(function (g) { return g && g.key; }) : [];
}

/** Look a code up app-wide first, then inside every gate. */
async function findCodeRec(env, app, code) {
  const wide = await getCodeRec(env, app, code);
  if (wide) return { rec: wide, gate: wide.gate || null };
  const gates = await getGates(env, app);
  for (const g of gates) {
    const r = await getJSON(env, kGateCode(app, g.key, code));
    if (r) return { rec: r, gate: g.key };
  }
  return { rec: null, gate: null };
}

/** Which gates a licensed code opens: one gate, or every gate for an app-wide code. */
async function gatesFor(env, app, rec) {
  const gates = await getGates(env, app);
  if (rec && rec.gate) return [rec.gate];
  return gates.map(function (g) { return g.key; });
}

async function getDeviceRec(env, app, deviceId) {
  const rec = await getJSON(env, kDevice(app, deviceId));
  if (rec) return rec;
  if (app === DEFAULT_APP) {
    const legacy = await getJSON(env, 'device:' + deviceId);
    if (legacy) {
      try { await putJSON(env, kDevice(app, deviceId), legacy); } catch (e) {}
      return legacy;
    }
  }
  return null;
}

async function getTrialRec(env, app, deviceId) {
  const rec = await getJSON(env, kTrial(app, deviceId));
  if (rec) return rec;
  if (app === DEFAULT_APP) {
    const legacy = await getJSON(env, 'trial:' + deviceId);
    if (legacy) {
      try { await putJSON(env, kTrial(app, deviceId), legacy); } catch (e) {}
      return legacy;
    }
  }
  return null;
}

/* --------------------------- client actions ---------------------------- */

async function clientAction(request, env, app, action) {
  if (action === 'trial') return await handleTrial(request, env, app);
  if (action === 'activate') return await handleActivate(request, env, app);
  return await handleCheck(request, env, app);
}

async function handleTrial(request, env, app) {
  const body = await readBody(request);
  const deviceId = String(body.deviceId || '').trim();
  const deviceLabel = String(body.deviceLabel || '').slice(0, 120);
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);

  const dev = await getDeviceRec(env, app, deviceId);
  if (dev && dev.code) {
    const c = await getCodeRec(env, app, dev.code);
    if (c && c.status === 'active') {
      return ok({ licensed: true, code: c.code, name: c.name || '', trial: null });
    }
  }

  let trial = await getTrialRec(env, app, deviceId);
  if (!trial) {
    const ip = clientIP(request);
    let ipCount = 0;
    if (ip) ipCount = Number((await env.NOVIA_KV.get('trialip:' + app + ':' + ip)) || '0');
    if (ip && ipCount >= 8) return ok({ licensed: false, trialBlocked: true, trial: null });

    const now = Date.now();
    trial = {
      deviceId: deviceId,
      deviceLabel: deviceLabel,
      startedAt: new Date(now).toISOString(),
      endsAt: new Date(now + TRIAL_MS).toISOString()
    };
    await putJSON(env, kTrial(app, deviceId), trial);
    const seen = Number((await env.NOVIA_KV.get(cntTrials(app))) || '0');
    await env.NOVIA_KV.put(cntTrials(app), String(seen + 1));
    if (ip) {
      await env.NOVIA_KV.put('trialip:' + app + ':' + ip, String(ipCount + 1), { expirationTtl: 60 * 60 * 24 * 60 });
    }
    await addLog(env, { type: 'trial_started', app: app, deviceId: deviceId, deviceLabel: deviceLabel });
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

async function handleActivate(request, env, app) {
  const body = await readBody(request);
  const code = normalizeCode(body.code);
  const deviceId = String(body.deviceId || '').trim();
  const deviceLabel = String(body.deviceLabel || '').slice(0, 120);
  if (!code) return fail('code_required', 'اكتبي الكود', 400);
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);

  const found = await findCodeRec(env, app, code);
  const rec = found.rec;
  if (!rec) return fail('code_not_found', 'الكود غلط أو مش موجود', 404);
  if (rec.gate) rec.gate = rec.gate || found.gate;
  if (rec.status === 'revoked') return fail('code_revoked', 'الكود ده ملغي', 403);
  if (rec.expiresAt && Date.now() > Date.parse(rec.expiresAt)) {
    return fail('code_expired', 'الكود انتهت صلاحيته', 403);
  }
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
    rec.app = app;
    if (rec.durationDays && rec.durationDays > 0) {
      rec.expiresAt = new Date(Date.now() + rec.durationDays * 86400000).toISOString();
    } else if (!rec.expiresAt) {
      rec.expiresAt = null;
    }
    await putCodeRec(env, app, rec);
    await putJSON(env, kDevice(app, deviceId), { code: rec.code, at: now });
    await addLog(env, { type: 'code_activated', app: app, code: rec.code, name: rec.name || '', deviceLabel: deviceLabel });
  } else {
    rec.lastSeenAt = now;
    if (deviceLabel && !rec.deviceLabel) rec.deviceLabel = deviceLabel;
    await putCodeRec(env, app, rec);
  }

  return ok({
    licensed: true,
    code: rec.code,
    name: rec.name || '',
    status: rec.status,
    activatedAt: rec.activatedAt || null,
    gate: rec.gate || null,
    gates: await gatesFor(env, app, rec)
  });
}

async function handleCheck(request, env, app) {
  const body = await readBody(request);
  const deviceId = String(body.deviceId || '').trim();
  let code = normalizeCode(body.code);
  if (deviceId.length < 8) return fail('device_required', 'deviceId مطلوب', 400);

  if (!code) {
    const dev = await getDeviceRec(env, app, deviceId);
    if (dev && dev.code) code = dev.code;
  }

  let licensed = false;
  let record = null;
  let expired = false;
  let openGates = [];
  if (code) {
    const found = await findCodeRec(env, app, code);
    const rec = found.rec;
    if (rec && !rec.gate && found.gate) rec.gate = found.gate;
    const isExpired = !!(rec && rec.expiresAt && Date.now() > Date.parse(rec.expiresAt));
    if (rec && rec.status === 'active' && rec.deviceId === deviceId && !isExpired) {
      licensed = true;
      openGates = await gatesFor(env, app, rec);
      record = {
        code: rec.code,
        name: rec.name || '',
        gate: rec.gate || null,
        activatedAt: rec.activatedAt || null,
        expiresAt: rec.expiresAt || null,
        remainingDays: rec.expiresAt ? Math.max(0, Math.ceil((Date.parse(rec.expiresAt) - Date.now()) / 86400000)) : null
      };
      if (Date.now() - Date.parse(rec.lastSeenAt || rec.activatedAt || 0) > 12 * 60 * 60 * 1000) {
        rec.lastSeenAt = new Date().toISOString();
        await putCodeRec(env, app, rec);
      }
    } else if (rec && isExpired) {
      expired = true;
      record = { code: rec.code, name: rec.name || '', expiresAt: rec.expiresAt };
    }
  }

  const trial = await getTrialRec(env, app, deviceId);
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

  return ok({ licensed: licensed, expired: expired, record: record, trial: trialOut, gate: (record && record.gate) || null, gates: openGates });
}

/* -------------------------------- admin -------------------------------- */

async function listKeys(env, prefix) {
  const out = [];
  let cursor = undefined;
  do {
    const page = await env.NOVIA_KV.list({ prefix: prefix, cursor: cursor });
    for (const k of page.keys) out.push(k.name);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out;
}

async function codesForApp(env, app) {
  let entries = await readIdx(env, idxCodes(app));
  if (!entries) {
    entries = [];
    let listed = true;
    try {
      const names = await listKeys(env, 'app:' + app + ':code:');
      for (const n of names) entries.push(n.slice(('app:' + app + ':code:').length));
    } catch (e) { listed = false; }
    try {
      const gateKeys = await listKeys(env, 'app:' + app + ':gate:');
      for (const n of gateKeys) {
        const m = /^app:[a-z0-9-]+:gate:([a-z0-9-]+):code:(.+)$/.exec(n);
        if (m) entries.push('g:' + m[1] + ':' + m[2]);
      }
    } catch (e) { listed = false; }
    if (!listed) entries = [];            // unknown, rebuild after the list quota resets
    else await writeIdx(env, idxCodes(app), entries);
  }
  const out = [];
  for (const entry of entries) {
    const p = parseEntry(entry);
    const key = p.gate ? kGateCode(app, p.gate, p.code) : kCode(app, p.code);
    const v = await getJSON(env, key);
    if (!v) continue;
    if (!v.gate && p.gate) v.gate = p.gate;
    out.push(v);
  }
  if (app === DEFAULT_APP) {
    // legacy codes: merge, keeping whichever copy has the newer activity
    let legacyNames = await readIdx(env, idxLegacyCodes);
    if (!legacyNames) {
      legacyNames = [];
      let listed = true;
      try { legacyNames = (await listKeys(env, 'code:')).map((n) => n.slice('code:'.length)); } catch (e) { listed = false; }
      if (listed) await writeIdx(env, idxLegacyCodes, legacyNames);
    }
    for (const code of legacyNames) {
      const v = await getJSON(env, 'code:' + code);
      if (!v || !v.code) continue;
      const at = out.findIndex((x) => x.code === v.code);
      if (at < 0) out.push(v);
      else if (activity(v) > activity(out[at])) out[at] = v;
    }
  }
  out.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
  return out;
}

function statsFor(codes) {
  const stats = { total: codes.length, unused: 0, active: 0, revoked: 0 };
  for (const c of codes) {
    if (c.status === 'active') stats.active++;
    else if (c.status === 'revoked') stats.revoked++;
    else stats.unused++;
  }
  return stats;
}

async function adminListApps(env) {
  await ensureAppMeta(env, DEFAULT_APP);
  const ids = {};
  for (const id of await appIds(env)) ids[id] = true;
  ids[DEFAULT_APP] = true;

  const apps = [];
  for (const id of Object.keys(ids)) {
    const meta = await ensureAppMeta(env, id);
    const codes = await codesForApp(env, id);
    const trials = Number((await env.NOVIA_KV.get(cntTrials(id))) || '0');
    const repo = meta.repo || (id === DEFAULT_APP ? 'doctornoun/nova' : null);
    const appUrl = meta.url || (repo ? ('https://' + repo.split('/')[0] + '.github.io/' + repo.split('/')[1] + '/') : null);
    apps.push({ id: id, name: meta.name || id, createdAt: meta.createdAt || null, repo: repo, url: appUrl, apkUrl: meta.apkUrl || null, apkPath: meta.apkPath || null, apkCheckedAt: meta.apkCheckedAt || null, stats: statsFor(codes), trials: trials });
  }
  apps.sort(function (a, b) { return String(a.createdAt || '').localeCompare(String(b.createdAt || '')); });
  return ok({ apps: apps });
}

async function adminCreateApp(request, env) {
  const body = await readBody(request);
  const rawName = String(body.name || '').trim().slice(0, 60);
  const repoName = rawName;
  const name = APP_NAMES[repoName] || rawName;
  let id = APP_ID_MAP[repoName] || appSlug(body.id || repoName);
  if (!name) return fail('name_required', 'اكتبي اسم التطبيق', 400);
  if (!id || id.length < 2) id = 'app-' + Math.random().toString(36).slice(2, 8);
  const existing = await getJSON(env, kMeta(id));
  if (existing) return fail('app_exists', 'فيه تطبيق بالاسم ده', 409);
  const meta = { id: id, name: name, createdAt: new Date().toISOString() };
  const repo = String(body.repo || '').trim().slice(0, 100);
  if (repo) {
    meta.repo = repo;
    meta.url = 'https://' + repo.split('/')[0] + '.github.io/' + repo.split('/')[1] + '/';
  }
  await putJSON(env, kMeta(id), meta);
  await addToIdx(env, IDX_APPS, id);
  await addLog(env, { type: 'app_created', app: id, name: name });
  return ok({ app: meta });
}

function appFrom(request, url, body) {
  const raw = (body && body.app) || (url && url.searchParams.get('app')) || DEFAULT_APP;
  return appSlug(raw) || DEFAULT_APP;
}

async function adminListCodes(request, env, url) {
  const app = appFrom(request, url, null);
  if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
  const codes = await codesForApp(env, app);
  const trials = (await listKeys(env, 'app:' + app + ':trial:')).length;
  let logs = [];
  try {
    const names = (await readIdx(env, IDX_LOGS)) || [];
    for (const name of names.slice(-40).reverse()) {
      const v = await getJSON(env, name);
      if (v) logs.push(v);
    }
  } catch (e) { /* ignore */ }
  return ok({
    app: app,
    codes: codes,
    stats: statsFor(codes),
    trials: trials,
    logs: logs,
    serverTime: new Date().toISOString()
  });
}

async function adminCreateCode(request, env) {
  const body = await readBody(request);
  const app = appFrom(request, null, body);
  if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
  const name = String(body.name || '').trim().slice(0, 80);
  const phone = normalizePhone(body.phone);
  const note = String(body.note || '').trim().slice(0, 200);
  const durationDays = Math.max(0, Math.min(3650, Number(body.days) || 0));
  if (!name) return fail('name_required', 'اكتبي اسم العميلة', 400);
  if (phone.length < 8) return fail('phone_required', 'رقم التليفون ناقص', 400);

  const gate = appSlug(body.gate || '') || '';
  if (gate) {
    const gates = await getGates(env, app);
    if (!gates.some(function (g) { return g.key === gate; })) return fail('gate_not_found', 'البوابة مش موجودة', 404);
  }

  let code = randomCode();
  for (let i = 0; i < 5; i++) {
    const exists = gate ? await env.NOVIA_KV.get(kGateCode(app, gate, code)) : await env.NOVIA_KV.get(kCode(app, code));
    if (!exists) break;
    code = randomCode();
  }

  const rec = {
    code: code,
    app: app,
    name: name,
    phone: phone,
    note: note,
    status: 'unused',
    durationDays: durationDays,
    expiresAt: null,
    createdAt: new Date().toISOString(),
    activatedAt: null,
    deviceId: null,
    deviceLabel: '',
    lastSeenAt: null,
    gate: gate || null
  };
  await putCodeRec(env, app, rec);
  await addToIdx(env, idxCodes(app), codeEntry(rec));
  await addLog(env, { type: 'code_created', app: app, code: code, name: name });
  return ok({ code: rec, app: app });
}

async function codeForAdmin(request, env) {
  const body = await readBody(request);
  const app = appFrom(request, null, body);
  if (!(await appExists(env, app))) return { error: fail('app_not_found', 'التطبيق مش موجود', 404) };
  const code = normalizeCode(body.code);
  const found = await findCodeRec(env, app, code);
  const rec = found.rec;
  if (!rec) return { error: fail('code_not_found', 'الكود مش موجود', 404) };
  if (!rec.gate && found.gate) rec.gate = found.gate;
  return { app: app, code: code, rec: rec };
}

async function adminRevoke(request, env) {
  const ctx = await codeForAdmin(request, env);
  if (ctx.error) return ctx.error;
  const rec = ctx.rec;
  rec.status = 'revoked';
  rec.revokedAt = new Date().toISOString();
  await putCodeRec(env, ctx.app, rec);
  await addLog(env, { type: 'code_revoked', app: ctx.app, code: rec.code, name: rec.name || '' });
  return ok({ code: rec, app: ctx.app });
}

async function adminUnbind(request, env) {
  const ctx = await codeForAdmin(request, env);
  if (ctx.error) return ctx.error;
  const rec = ctx.rec;
  const oldDevice = rec.deviceId;
  if (oldDevice) {
    try { await env.NOVIA_KV.delete(kDevice(ctx.app, oldDevice)); } catch (e) { /* ignore */ }
  }
  rec.deviceId = null;
  rec.deviceLabel = '';
  rec.activatedAt = null;
  rec.lastSeenAt = null;
  if (rec.status !== 'revoked') rec.status = 'unused';
  await putCodeRec(env, ctx.app, rec);
  await addLog(env, { type: 'code_unbound', app: ctx.app, code: rec.code, name: rec.name || '' });
  return ok({ code: rec, app: ctx.app });
}

async function adminDelete(request, env) {
  const ctx = await codeForAdmin(request, env);
  if (ctx.error) return ctx.error;
  const rec = ctx.rec;
  if (rec.deviceId) {
    try { await env.NOVIA_KV.delete(kDevice(ctx.app, rec.deviceId)); } catch (e) { /* ignore */ }
  }
  if (rec.gate) await env.NOVIA_KV.delete(kGateCode(ctx.app, rec.gate, ctx.code));
  await env.NOVIA_KV.delete(kCode(ctx.app, ctx.code));
  await removeFromIdx(env, idxCodes(ctx.app), codeEntry(rec));
  await removeFromIdx(env, idxLegacyCodes, ctx.code);
  try { await env.NOVIA_KV.delete('code:' + ctx.code); } catch (e) { /* legacy cleanup */ }
  await addLog(env, { type: 'code_deleted', app: ctx.app, code: ctx.code, name: rec.name || '' });
  return ok({ deleted: true, code: ctx.code, app: ctx.app });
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
    title: 'نوفيا',
    body: 'وقت تذكيرك',
    tag: 'novia-test',
    url: './'
  }, { ttl: 600, urgency: 'high', topic: 'test' });
  if (res.gone) {
    await env.NOVIA_KV.delete('push:' + deviceId);
    return fail('subscription_gone', 'الاشتراك انتهى — اشتركي تاني', 410);
  }
  return ok({ sent: res.ok, status: res.status, detail: res.text || '' });
}

// النص اللي بيتبعت ثابت هنا — مفيش أي نص جاي من العميل
const PUSH_TITLE = 'نوفيا';
const PUSH_BODY = 'وقت تذكيرك';

async function runReminders(env) {
  await purgeLegacyPush(env);
  await migrateLegacyKeys(env);
  const now = cairoNow();
  const keys = await listKeys(env, 'push:');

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

    if (dead) { await env.NOVIA_KV.delete(key); continue; }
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
  const names = await listKeys(env, 'push:');
  for (const name of names) await env.NOVIA_KV.delete(name);
  await env.NOVIA_KV.put('maint:purge-push-v1', new Date().toISOString());
}

/**
 * One-time migration: copy legacy code/device/trial keys to app:novia:*.
 * Legacy keys stay in place as a safety net.
 */
async function migrateLegacyKeys(env) {
  const done = await env.NOVIA_KV.get('maint:migrate-apps-v1');
  if (done) return;
  await ensureAppMeta(env, DEFAULT_APP);

  const codeNames = await listKeys(env, 'code:');
  for (const name of codeNames) {
    const rec = await getJSON(env, name);
    if (rec && rec.code) {
      const existing = await getJSON(env, kCode(DEFAULT_APP, rec.code));
      if (!existing) {
        rec.app = DEFAULT_APP;
        await putJSON(env, kCode(DEFAULT_APP, rec.code), rec);
      }
    }
  }

  const deviceNames = await listKeys(env, 'device:');
  for (const name of deviceNames) {
    const rec = await getJSON(env, name);
    if (rec && rec.code) {
      await putJSON(env, kDevice(DEFAULT_APP, name.slice('device:'.length)), rec);
    }
  }

  const trialNames = await listKeys(env, 'trial:');
  for (const name of trialNames) {
    const rec = await getJSON(env, name);
    if (rec && rec.endsAt) {
      await putJSON(env, kTrial(DEFAULT_APP, name.slice('trial:'.length)), rec);
    }
  }

  await env.NOVIA_KV.put('maint:migrate-apps-v1', new Date().toISOString());
}

/* --------------------------- github + settings -------------------------- */

/* --------------------- github accounts -> apps ------------------------- */

const APP_NAMES = {
  nova: 'نوفيا',
  'nova-wellness': 'نوفا ويلنس',
  'nova-wellness-omnia': 'نوفا ويلنس أومنيا',
  balsam: 'بلسم',
  'bini-wa-baynak': 'بيني وبينك',
  'noon-studio': 'نون ستوديو',
  'nova-studio': 'نوفا ستوديو',
  hanin: 'حنين',
  'nour-al-itra': 'نور العترة',
  basair: 'بصائر',
  aurora: 'أورورا',
  'bab-al-hawaij': 'باب الحوائج',
  mishkat: 'مشكاة',
  'mishkat-al-arefin': 'مشكاة العارفين',
  'daftar-noon': 'دفتر نون',
  'sakoon': 'سكون',
  'sitr': 'سِتر',
  'noon-diary': 'مذكرات نون',
  noun: 'نون',
  'nova-clinic': 'نوفا كلينيك',
  nabra: 'نبرة',
  'nova-followup': 'متابعة نوفا',
  hikayati: 'حكايتي',
  'biology-reviews': 'مراجعات بيولوجي',
  'be-healthy-clinic-demo': 'بي هيلثي (ديمو)',
  'daftar-noon': 'دفتر نون',
  'novia-codes': 'نوفيا'
};

const APP_ID_MAP = { nova: 'novia' };

function accountsList(env) {
  const raw = env.GITHUB_USERS || 'doctornoun,befit-habits-eg,nova-wellness';
  return raw.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
}

function prettyName(repo) {
  return APP_NAMES[repo] || repo.replace(/[-_]+/g, ' ').trim();
}

async function fetchRepos(env) {
  const out = [];
  for (const user of accountsList(env)) {
    let res;
    try {
      res = await fetch('https://api.github.com/users/' + user + '/repos?per_page=100&sort=updated', {
        headers: { 'user-agent': 'noon-admin', 'accept': 'application/vnd.github+json' }
      });
    } catch (e) { continue; }
    if (!res.ok) continue;
    let list;
    try { list = await res.json(); } catch (e) { continue; }
    for (const r of (Array.isArray(list) ? list : [])) {
      out.push({
        owner: user,
        name: r.name,
        full_name: r.full_name,
        private: !!r.private,
        has_pages: !!r.has_pages,
        description: r.description || '',
        updated_at: r.updated_at,
        url: 'https://' + user + '.github.io/' + r.name + '/'
      });
    }
  }
  return out;
}

async function allAppMetas(env) {
  const metas = [];
  for (const id of await appIds(env)) {
    const m = await getJSON(env, kMeta(id));
    if (m && m.id) metas.push(m);
  }
  return metas;
}

/** Her GitHub repos (all her accounts). */
async function adminGithubRepos(env) {
  const repos = await fetchRepos(env);
  if (!repos.length) return fail('github_error', 'مش عارفة أجيب الرييوز من جيتهاب', 502);
  return ok({ repos: repos, accounts: accountsList(env) });
}

/**
 * Sync: every repo with GitHub Pages becomes an app, once.
 * Duplicates across accounts keep the first account's copy.
 */
async function adminSyncApps(request, env) {
  const body = await readBody(request);
  let repos = null;
  if (Array.isArray(body.repos) && body.repos.length) {
    // the panel already read GitHub (its own IP); accept a clean, minimal list
    repos = body.repos
      .filter(function (r) { return r && r.name && r.has_pages; })
      .map(function (r) {
        const name = String(r.name).slice(0, 60);
        const owner = String(r.owner || '').slice(0, 60) || 'doctornoun';
        return {
          owner: owner,
          name: name,
          full_name: owner + '/' + name,
          has_pages: true,
          url: 'https://' + owner + '.github.io/' + name + '/'
        };
      });
  } else {
    repos = await fetchRepos(env);
  }
  if (!repos.length) return fail('github_error', 'مش عارفة أجيب الرييوز من جيتهاب', 502);

  const metas = await allAppMetas(env);
  const byId = {};
  const byRepo = {};
  for (const m of metas) {
    byId[m.id] = m;
    if (m.repo) byRepo[m.repo] = m;
  }

  const seenNames = {};
  const created = [];
  let linked = 0;

  for (const r of repos) {
    if (!r.has_pages) continue;
    if (seenNames[r.name]) continue;   // same repo name in another account
    seenNames[r.name] = true;

    const id = APP_ID_MAP[r.name] || appSlug(r.name);
    const nice = APP_NAMES[r.name];
    if (nice) {
      const m0 = byRepo[r.full_name] || byId[id];
      if (m0 && m0.name !== nice) { m0.name = nice; await putJSON(env, kMeta(m0.id), m0); }
    }
    if (byRepo[r.full_name]) continue;
    if (byId[id]) {
      if (!byId[id].repo) {
        byId[id].repo = r.full_name;
        byId[id].url = r.url;
        await putJSON(env, kMeta(id), byId[id]);
        linked++;
      }
      continue;
    }

    const meta = {
      id: id,
      name: prettyName(r.name),
      repo: r.full_name,
      url: r.url,
      createdAt: new Date().toISOString(),
      auto: true
    };
    await putJSON(env, kMeta(id), meta);
    await addToIdx(env, IDX_APPS, id);
    byId[id] = meta;
    byRepo[r.full_name] = meta;
    created.push({ id: id, name: meta.name, url: meta.url });
  }

  await ensureAppMeta(env, DEFAULT_APP);
  await addLog(env, { type: 'apps_synced', added: created.length, linked: linked });
  return ok({ added: created.length, linked: linked, created: created, accounts: accountsList(env) });
}

/** Per-app settings blob (content control lives here later). */
async function adminGetSettings(request, env, url) {
  const app = appFrom(request, url, null);
  if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
  const settings = await getJSON(env, 'app:' + app + ':settings');
  return ok({ app: app, settings: settings || {} });
}

async function adminSetSettings(request, env) {
  const body = await readBody(request);
  const app = appFrom(request, null, body);
  if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
  const settings = body.settings;
  if (settings == null || typeof settings !== 'object' || Array.isArray(settings)) {
    return fail('settings_invalid', 'الإعدادات لازم تكون JSON object', 400);
  }
  if (JSON.stringify(settings).length > 20000) return fail('settings_too_big', 'الإعدادات كبيرة', 413);
  await putJSON(env, 'app:' + app + ':settings', settings);
  await addLog(env, { type: 'app_settings_saved', app: app });
  return ok({ app: app, settings: settings });
}

/** Extend a code's subscription by N days (from its current expiry, or from now). */
async function adminExtend(request, env) {
  const body = await readBody(request);
  const app = appFrom(request, null, body);
  if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
  const code = normalizeCode(body.code);
  const rec = await getCodeRec(env, app, code);
  if (!rec) return fail('code_not_found', 'الكود مش موجود', 404);

  const days = Math.max(1, Math.min(3650, Number(body.days) || 30));
  const current = rec.expiresAt ? Date.parse(rec.expiresAt) : 0;
  const base = current > Date.now() ? current : Date.now();
  rec.expiresAt = new Date(base + days * 86400000).toISOString();
  if (!rec.durationDays) rec.durationDays = days;
  await putCodeRec(env, app, rec);
  await addLog(env, { type: 'code_extended', app: app, code: rec.code, days: days });
  return ok({ code: rec, app: app, addedDays: days });
}


/** Remove an app from the panel (its codes stay in KV). */
async function adminDeleteApp(request, env) {
  const body = await readBody(request);
  const id = appSlug(body.id || '');
  if (!id) return fail('app_required', 'app مطلوب', 400);
  if (id === DEFAULT_APP) return fail('app_default', 'التطبيق الأساسي مش بيتحذف', 400);
  await env.NOVIA_KV.delete(kMeta(id));
  await removeFromIdx(env, IDX_APPS, id);
  await env.NOVIA_KV.delete('app:' + id + ':settings');
  await addLog(env, { type: 'app_deleted', app: id });
  return ok({ deleted: true, app: id });
}


/** Save the .apk found in each app's repo (scanned from the panel's browser). */
async function adminApkScan(request, env) {
  const body = await readBody(request);
  const items = Array.isArray(body.items) ? body.items : [];
  let saved = 0;
  const now = new Date().toISOString();
  for (const it of items) {
    const id = appSlug(it && it.id);
    if (!id) continue;
    const meta = await getJSON(env, kMeta(id));
    if (!meta) continue;
    const path = it.path ? String(it.path).slice(0, 200) : null;
    if (path) {
      meta.apkPath = path;
      meta.apkUrl = it.url ? String(it.url).slice(0, 300) : ('https://' + String(meta.repo || '').replace('/', '.github.io/') + '/' + path);
    } else {
      meta.apkPath = null;
      meta.apkUrl = null;
    }
    meta.apkCheckedAt = now;
    await putJSON(env, kMeta(id), meta);
    saved++;
  }
  return ok({ saved: saved });
}


/* ------------------------------ gates (admin) ------------------------------ */

async function adminGetGates(request, env, url) {
  const app = appFrom(request, url, null);
  if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
  return ok({ app: app, gates: await getGates(env, app) });
}

async function adminSetGates(request, env) {
  const body = await readBody(request);
  const app = appSlug(body.app || DEFAULT_APP);
  if (!(await appExists(env, app))) return fail('app_not_found', 'التطبيق مش موجود', 404);
  const list = Array.isArray(body.gates) ? body.gates : [];
  const out = [];
  const seen = {};
  for (const g of list) {
    const key = appSlug(g && g.key);
    if (!key || key.length < 2 || seen[key]) continue;
    seen[key] = true;
    out.push({ key: key, name: String((g && g.name) || key).slice(0, 60) });
  }
  await putJSON(env, 'app:' + app + ':gates', out);
  await addLog(env, { type: 'gates_saved', app: app, count: out.length });
  return ok({ app: app, gates: out });
}


/* ---------------------- business view (all apps at once) ---------------------- */

function daysLeft(iso) {
  if (!iso) return null;
  return Math.ceil((Date.parse(iso) - Date.now()) / 86400000);
}

async function allCodes(env) {
  const ids = await appIds(env);
  const out = [];
  for (const id of ids) {
    const meta = await getJSON(env, kMeta(id));
    const codes = await codesForApp(env, id);
    for (const c of codes) {
      out.push({
        app: id,
        appName: (meta && meta.name) || id,
        code: c.code,
        name: c.name || '',
        phone: c.phone || '',
        note: c.note || '',
        status: c.status || 'unused',
        gate: c.gate || null,
        expiresAt: c.expiresAt || null,
        activatedAt: c.activatedAt || null,
        deviceLabel: c.deviceLabel || '',
        createdAt: c.createdAt || null,
        daysLeft: daysLeft(c.expiresAt)
      });
    }
  }
  return out;
}

async function adminSummary(env) {
  const all = await allCodes(env);
  const active = all.filter(function (c) { return c.status === 'active'; });
  const soon = active.filter(function (c) { return c.daysLeft !== null && c.daysLeft >= 0 && c.daysLeft <= 7; });
  const expired = all.filter(function (c) { return c.daysLeft !== null && c.daysLeft < 0; });
  return ok({
    total: all.length,
    active: active.length,
    soon: soon.length,
    expired: expired.length,
    unused: all.filter(function (c) { return c.status === 'unused'; }).length
  });
}

async function adminExpiring(request, env, url) {
  const days = Math.max(1, Math.min(120, Number(url.searchParams.get('days') || 7)));
  const all = await allCodes(env);
  const items = all
    .filter(function (c) { return c.status === 'active' && c.daysLeft !== null && c.daysLeft <= days; })
    .sort(function (a, b) { return a.daysLeft - b.daysLeft; });
  return ok({ days: days, count: items.length, items: items });
}

async function adminSearch(request, env, url) {
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
  if (q.length < 2) return ok({ q: q, count: 0, items: [] });
  const all = await allCodes(env);
  const items = all.filter(function (c) {
    return String(c.name).toLowerCase().indexOf(q) >= 0
      || String(c.phone).indexOf(q) >= 0
      || String(c.code).toLowerCase().indexOf(q) >= 0
      || String(c.note).toLowerCase().indexOf(q) >= 0
      || String(c.appName).toLowerCase().indexOf(q) >= 0;
  }).slice(0, 60);
  return ok({ q: q, count: items.length, items: items });
}

async function adminExport(env) {
  const all = await allCodes(env);
  return ok({ exportedAt: new Date().toISOString(), count: all.length, codes: all });
}
