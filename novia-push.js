/* NOVIA — إشعارات Web Push (novia-push.js)
 * ------------------------------------------------------------------
 * ملف مستقل. بيتحمّل في التطبيق بـ:
 *   <script src="novia-push.js"></script>
 *
 * الاستخدام:
 *   await NoviaPush.subscribe(settings)   -> { ok, permission, endpoint }
 *   await NoviaPush.sendSettings(settings)
 *   await NoviaPush.test()                -> إشعار تجريبي فوري
 *   await NoviaPush.unsubscribe()
 *   await NoviaPush.status()              -> { supported, permission, subscribed }
 *
 * شكل الإعدادات (settings):
 * {
 *   water:    { enabled: true, everyHours: 2, from: 8, to: 22 },          // كل كام ساعة من ساعة لساعة
 *   meds:     { enabled: true, times: [ { time: "08:00", name: "دوا الضغط" }, "20:00" ] },
 *   measure:  { enabled: true, weekday: 5, time: "09:00" },               // 0=الأحد … 5=الجمعة
 *   calendar: { enabled: true, mode: "daily" | "everyN" | "days",
 *               everyDays: 2, days: [1,3,5], time: "10:00",
 *               title: "تذكير", body: "عندك موعد النهاردة" }
 * }
 *
 * ملاحظة: الملف ده بيسجّل service worker صغير في مجلد push/ خاص بالإشعارات،
 * فمش بيتعارض مع sw.js بتاع التطبيق (الكاش بيفضل زي ما هو).
 */
(function (global) {
  'use strict';

  var API = 'https://novia-codes.omniasoliman086.workers.dev';
  var DEVICE_KEY = 'novia.device.id';
  var SW_URL = './push/push-sw.js';
  var SW_SCOPE = './push/';

  function uuid() {
    try { if (global.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    var s = '';
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20);
  }

  var deviceId = '';
  try { deviceId = localStorage.getItem(DEVICE_KEY) || ''; } catch (e) {}
  if (!deviceId || deviceId.length < 8) {
    deviceId = uuid();
    try { localStorage.setItem(DEVICE_KEY, deviceId); } catch (e) {}
  }

  function supported() {
    return ('serviceWorker' in navigator) && ('PushManager' in global) && ('Notification' in global);
  }

  function b64uToBytes(base64) {
    var pad = '='.repeat((4 - base64.length % 4) % 4);
    var s = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(s);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function api(path, body) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'bad_response' }; }); });
  }

  var keyCache = null;
  function publicKey() {
    if (keyCache) return Promise.resolve(keyCache);
    return fetch(API + '/api/push/key')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.publicKey) throw new Error('no_public_key');
        keyCache = b64uToBytes(j.publicKey);
        return keyCache;
      });
  }

  function ensureRegistration() {
    return navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE })
      .then(function (reg) {
        if (reg.active) return reg;
        var sw = reg.installing || reg.waiting;
        if (!sw) return reg;
        return new Promise(function (resolve) {
          var done = false;
          var finish = function () { if (!done) { done = true; resolve(reg); } };
          sw.addEventListener('statechange', function () {
            if (sw.state === 'activated') finish();
          });
          setTimeout(finish, 6000);
        });
      });
  }

  function currentSubscription() {
    return ensureRegistration().then(function (reg) {
      return reg.pushManager.getSubscription();
    });
  }

  function subscribe(settings) {
    if (!supported()) {
      return Promise.resolve({ ok: false, error: 'not_supported', message: 'المتصفح ده مش بيدعم الإشعارات. على الآيفون لازم تضيفي التطبيق للشاشة الرئيسية الأول.' });
    }
    return Notification.requestPermission().then(function (permission) {
      if (permission !== 'granted') {
        return { ok: false, error: 'permission_denied', permission: permission, message: 'لازم تسمحي بالإشعارات من إعدادات المتصفح.' };
      }
      return publicKey().then(function (key) {
        return ensureRegistration().then(function (reg) {
          return reg.pushManager.getSubscription().then(function (existing) {
            if (existing) return existing;
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
          }).then(function (sub) {
            return api('/api/subscribe', {
              deviceId: deviceId,
              subscription: sub.toJSON(),
              settings: settings || {}
            }).then(function (res) {
              if (!res || !res.ok) return { ok: false, error: (res && res.error) || 'server_error', subscription: sub.toJSON() };
              return { ok: true, permission: permission, endpoint: sub.endpoint, subscription: sub.toJSON() };
            });
          });
        });
      });
    }).catch(function (err) {
      return { ok: false, error: 'subscribe_failed', message: String((err && err.message) || err) };
    });
  }

  function sendSettings(settings) {
    return currentSubscription().then(function (sub) {
      if (!sub) return { ok: false, error: 'not_subscribed' };
      return api('/api/subscribe', {
        deviceId: deviceId,
        subscription: sub.toJSON(),
        settings: settings || {}
      });
    });
  }

  function unsubscribe() {
    return currentSubscription().then(function (sub) {
      var done = sub ? sub.unsubscribe().catch(function () { return false; }) : Promise.resolve(true);
      return done.then(function () {
        return api('/api/unsubscribe', { deviceId: deviceId });
      }).then(function () { return { ok: true }; });
    });
  }

  function test() {
    return api('/api/push/test', { deviceId: deviceId });
  }

  function status() {
    if (!supported()) return Promise.resolve({ supported: false, permission: 'unsupported', subscribed: false });
    var permission = (typeof Notification !== 'undefined') ? Notification.permission : 'default';
    return currentSubscription().then(function (sub) {
      return { supported: true, permission: permission, subscribed: !!sub, endpoint: sub ? sub.endpoint : null };
    }).catch(function () {
      return { supported: true, permission: permission, subscribed: false };
    });
  }

  global.NoviaPush = {
    API: API,
    deviceId: deviceId,
    supported: supported,
    subscribe: subscribe,
    sendSettings: sendSettings,
    unsubscribe: unsubscribe,
    test: test,
    status: status
  };
})(window);
