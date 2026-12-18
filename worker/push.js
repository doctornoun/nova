/**
 * NOVIA — Web Push (VAPID) for Cloudflare Workers, no dependencies.
 * RFC 8291 (aes128gcm) + RFC 8292 (VAPID) implemented with Web Crypto.
 *
 * Privacy: settings carry reminder TYPE + TIME only. No medicine names,
 * no free text, nothing medical ever reaches the server.
 */

/* ------------------------------ base64url ------------------------------ */

export function b64uToBytes(s) {
  s = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToB64u(bytes) {
  const b = new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function concat(...arrays) {
  let len = 0;
  for (const a of arrays) len += a.length;
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrays) { out.set(a, off); off += a.length; }
  return out;
}

const utf8 = (s) => new TextEncoder().encode(s);

/* -------------------------------- hkdf -------------------------------- */

async function hmac(keyBytes, data) {
  const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

async function hkdfExtract(salt, ikm) {
  return hmac(salt, ikm);
}

async function hkdfExpand(prk, info, length) {
  let out = new Uint8Array(0);
  let block = new Uint8Array(0);
  let counter = 1;
  while (out.length < length) {
    block = await hmac(prk, concat(block, info, new Uint8Array([counter])));
    out = concat(out, block);
    counter++;
  }
  return out.slice(0, length);
}

/* --------------------------- payload encryption ------------------------ */

/** Encrypt a JSON payload for one subscription (RFC 8291, single record). */
export async function encryptPayload(payloadObject, subscription, testOpts) {
  const uaPublic = b64uToBytes(subscription.keys.p256dh);   // 65 bytes
  const authSecret = b64uToBytes(subscription.keys.auth);   // 16 bytes

  const ephemeral = (testOpts && testOpts.ephemeralKey) || await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', ephemeral.publicKey));

  const uaKey = await crypto.subtle.importKey(
    'raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, ephemeral.privateKey, 256)
  );

  const ikm = await hkdfExpand(
    await hkdfExtract(authSecret, ecdhSecret),
    concat(utf8('WebPush: info'), new Uint8Array([0]), uaPublic, asPublic),
    32
  );

  const salt = (testOpts && testOpts.salt) || crypto.getRandomValues(new Uint8Array(16));
  const prk = await hkdfExtract(salt, ikm);
  const cek = await hkdfExpand(prk, concat(utf8('Content-Encoding: aes128gcm'), new Uint8Array([0])), 16);
  const nonce = await hkdfExpand(prk, concat(utf8('Content-Encoding: nonce'), new Uint8Array([0])), 12);

  const bodyText = (typeof payloadObject === 'string') ? payloadObject : JSON.stringify(payloadObject);
  const plaintext = concat(utf8(bodyText), new Uint8Array([2])); // 0x02 = last record

  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, aesKey, plaintext)
  );

  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);

  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, ciphertext);
}

/* --------------------------------- VAPID ------------------------------- */

async function vapidAuthHeader(endpoint, env) {
  const jwk = JSON.parse(env.VAPID_PRIVATE);
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const header = bytesToB64u(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = bytesToB64u(utf8(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUBJECT || 'mailto:omniasoliman086@gmail.com'
  })));

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, key, utf8(header + '.' + payload)
  );

  return 'vapid t=' + header + '.' + payload + '.' + bytesToB64u(signature) +
    ', k=' + (env.VAPID_PUBLIC || '');
}

/** Send one push message. Returns { ok, status, gone }. */
export async function sendPush(env, subscription, payloadObject, opts) {
  const options = opts || {};
  const body = await encryptPayload(payloadObject, subscription);
  const auth = await vapidAuthHeader(subscription.endpoint, env);

  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      'authorization': auth,
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      'ttl': String(options.ttl || 3600),
      'urgency': options.urgency || 'normal',
      'topic': (options.topic || 'novia').slice(0, 32)
    },
    body: body
  });

  return {
    ok: res.ok,
    status: res.status,
    gone: res.status === 404 || res.status === 410,
    text: res.ok ? '' : (await res.text().catch(() => '')).slice(0, 200)
  };
}

/* ------------------------------ Cairo time ----------------------------- */

const CAIRO = 'Africa/Cairo';

export function cairoNow(date) {
  const d = date ? new Date(date) : new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CAIRO, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', weekday: 'short'
  }).formatToParts(d);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute'));
  const y = get('year'), m = get('month'), day = get('day');
  return {
    date: y + '-' + m + '-' + day,
    hour: hour,
    minute: minute,
    weekday: days[get('weekday')],
    minutes: hour * 60 + minute,
    stamp: y + m + day
  };
}

function dayNumber(stamp) {
  const y = Number(stamp.slice(0, 4)), m = Number(stamp.slice(4, 6)), d = Number(stamp.slice(6, 8));
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm || '09:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function pad(n) { return String(n).padStart(2, '0'); }

/* ------------------------- settings whitelist -------------------------- */

/**
 * Keep reminder TYPE + TIME only. Any medicine name, custom title or free
 * text is dropped here and never stored.
 */
export function sanitizeSettings(input) {
  const s = (input && typeof input === 'object') ? input : {};
  const out = {};
  const isOn = (v) => v === true;
  const hhmm = (v) => {
    const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(v || '').trim());
    if (!m) return null;
    return (m[1].length === 1 ? '0' + m[1] : m[1]) + ':' + m[2];
  };
  const int = (v, lo, hi, dflt) => {
    const n = Number(v);
    if (!isFinite(n)) return dflt;
    return Math.min(hi, Math.max(lo, Math.round(n)));
  };

  if (s.water && isOn(s.water.enabled)) {
    out.water = {
      enabled: true,
      everyHours: int(s.water.everyHours, 1, 12, 2),
      from: int(s.water.from, 0, 23, 8),
      to: int(s.water.to, 0, 23, 22)
    };
  }

  if (s.meds && isOn(s.meds.enabled) && Array.isArray(s.meds.times)) {
    const times = [];
    for (const t of s.meds.times.slice(0, 6)) {
      const time = hhmm(typeof t === 'string' ? t : (t && t.time));
      if (time && times.indexOf(time) < 0) times.push(time);
    }
    if (times.length) out.meds = { enabled: true, times: times };
  }

  if (s.measure && isOn(s.measure.enabled)) {
    out.measure = {
      enabled: true,
      weekday: int(s.measure.weekday, 0, 6, 5),
      time: hhmm(s.measure.time) || '09:00'
    };
  }

  if (s.calendar && isOn(s.calendar.enabled)) {
    const mode = ['daily', 'everyN', 'days'].indexOf(s.calendar.mode) >= 0 ? s.calendar.mode : 'daily';
    const cal = { enabled: true, mode: mode, time: hhmm(s.calendar.time) || '10:00' };
    if (mode === 'everyN') cal.everyDays = int(s.calendar.everyDays, 1, 60, 2);
    if (mode === 'days') {
      const days = Array.isArray(s.calendar.days)
        ? s.calendar.days.map(Number).filter((d) => d >= 0 && d <= 6)
        : [];
      cal.days = days.length ? days.slice(0, 7) : [1, 3, 5];
    }
    out.calendar = cal;
  }

  return out;
}

/* ----------------------------- scheduling ------------------------------ */

/**
 * Reminders due right now. Carries TYPE and TIME only — the text that is
 * actually sent is fixed inside the worker.
 */
export function dueReminders(settings, now, graceMinutes) {
  const s = settings || {};
  const grace = graceMinutes || 12;
  const out = [];
  const push = (type, time) => {
    const diff = now.minutes - toMinutes(time);
    if (diff < 0 || diff > grace) return;
    out.push({ type: type, label: type + ':' + now.date + ':' + time, time: time, tag: type });
  };

  if (s.water && s.water.enabled) {
    const every = Math.max(1, Math.min(12, Number(s.water.everyHours) || 2));
    const from = Number(s.water.from != null ? s.water.from : 8);
    const to = Number(s.water.to != null ? s.water.to : 22);
    for (let h = from; h <= to; h += every) push('water', pad(h) + ':00');
  }

  if (s.meds && s.meds.enabled && Array.isArray(s.meds.times)) {
    for (const t of s.meds.times) {
      const time = typeof t === 'string' ? t : (t && t.time);
      if (time) push('meds', time);
    }
  }

  if (s.measure && s.measure.enabled) {
    const weekday = Number(s.measure.weekday != null ? s.measure.weekday : 5);
    if (now.weekday === weekday) push('measure', s.measure.time || '09:00');
  }

  if (s.calendar && s.calendar.enabled) {
    const mode = s.calendar.mode || 'daily';
    const time = s.calendar.time || '10:00';
    let hit = false;
    if (mode === 'daily') hit = true;
    else if (mode === 'everyN') {
      const n = Math.max(1, Number(s.calendar.everyDays) || 2);
      const anchor = Number(s.calendar.anchorStamp || 0) || dayNumber(now.stamp);
      hit = ((dayNumber(now.stamp) - anchor) % n + n) % n === 0;
    } else if (mode === 'days') {
      const list = Array.isArray(s.calendar.days) ? s.calendar.days.map(Number) : [1, 3, 5];
      hit = list.indexOf(now.weekday) >= 0;
    }
    if (hit) push('calendar', time);
  }

  return out;
}

/** Drop yesterday's dedupe keys so the map stays small. */
export function pruneSent(lastSent, today) {
  const out = {};
  for (const k in (lastSent || {})) {
    if (k.indexOf(':' + today + ':') >= 0) out[k] = lastSent[k];
  }
  return out;
}
