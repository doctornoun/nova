/* NOVIA — عميل أكواد الاشتراك (novia-auth.js)
 * ------------------------------------------------------------------
 * ملف مستقل، مالوش أي علاقة بملفات التطبيق التانية.
 * بيتحمّل في index.html بـ:  <script src="novia-auth.js"></script>
 *
 * الاستخدام:
 *   await NoviaAuth.status()          -> { licensed, trial:{ remainingMs, expired }, record }
 *   await NoviaAuth.activate('ABCD-2345')  -> { ok:true } أو { ok:false, error:'code_used', message:'...' }
 *   NoviaAuth.remainingText()         -> "باقي ٣٤ ساعة و١٢ دقيقة" (عربي)
 *   NoviaAuth.deviceId                -> معرّف الجهاز المحفوظ
 *
 * كل الطلبات بتروح للسيرفر (Cloudflare Worker). مفيش أي بيانات طبية بتتبعت —
 * بس معرّف الجهاز، والكود وقت التفعيل.
 */
(function (global) {
  'use strict';

  var API = 'https://novia-codes.omniasoliman086.workers.dev';
  var DEVICE_KEY = 'novia.device.id';
  var CODE_KEY = 'novia.license.code';

  function uuid() {
    try {
      if (global.crypto && crypto.randomUUID) return crypto.randomUUID();
    } catch (e) {}
    var s = '';
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20);
  }

  function deviceLabel() {
    try {
      var ua = (global.navigator && navigator.userAgent) || '';
      var platform = (global.navigator && navigator.platform) || '';
      var kind = /iPhone|iPad|iPod/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : platform || 'جهاز';
      var browser = /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '';
      return (kind + ' ' + browser).trim().slice(0, 60);
    } catch (e) { return 'جهاز'; }
  }

  function readLS(key) {
    try { return global.localStorage.getItem(key) || ''; } catch (e) { return ''; }
  }
  function writeLS(key, value) {
    try { global.localStorage.setItem(key, value); } catch (e) {}
  }

  var deviceId = readLS(DEVICE_KEY);
  if (!deviceId || deviceId.length < 8) {
    deviceId = uuid();
    writeLS(DEVICE_KEY, deviceId);
  }

  function post(path, body) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'bad_response' }; });
    });
  }

  function status() {
    return post('/api/check', { deviceId: deviceId, code: readLS(CODE_KEY) || undefined })
      .then(function (r) {
        if (r && r.ok && r.licensed) writeLS(CODE_KEY, (r.record && r.record.code) || '');
        return r;
      });
  }

  function startTrial() {
    return post('/api/trial', { deviceId: deviceId, deviceLabel: deviceLabel() })
      .then(function (r) {
        if (r && r.ok && r.licensed && r.code) writeLS(CODE_KEY, r.code);
        return r;
      });
  }

  function activate(code) {
    return post('/api/activate', { code: code, deviceId: deviceId, deviceLabel: deviceLabel() })
      .then(function (r) {
        if (r && r.ok) writeLS(CODE_KEY, r.code);
        return r;
      });
  }

  /* حالة الدخول الكاملة: مفعّل بكود؟ ولا في التجربة؟ ولا خلصت؟ */
  function gate() {
    return status().then(function (r) {
      if (!r || !r.ok) {
        return { ok: false, offline: true, licensed: false, trial: null };
      }
      if (r.licensed) return { ok: true, licensed: true, record: r.record, trial: r.trial };
      if (r.trial) {
        return { ok: true, licensed: false, trial: r.trial, expired: !!r.trial.expired };
      }
      // أول مرة على الجهاز: ابدأ تجربة ٤٨ ساعة
      return startTrial().then(function (t) {
        if (!t || !t.ok) return { ok: false, offline: true, licensed: false, trial: null };
        if (t.licensed) return { ok: true, licensed: true, record: { code: t.code }, trial: null };
        if (t.trialBlocked) return { ok: true, licensed: false, trial: null, blocked: true };
        return { ok: true, licensed: false, trial: t.trial, expired: !!t.trial.expired };
      });
    });
  }

  function remainingText(ms) {
    var total = Math.max(0, Math.floor((ms || 0) / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    if (h <= 0 && m <= 0) return 'خلصت التجربة';
    if (h <= 0) return 'باقي ' + m + ' دقيقة';
    return 'باقي ' + h + ' ساعة و' + m + ' دقيقة';
  }

  var ERROR_TEXT = {
    code_not_found: 'الكود غلط أو مش موجود — راجعي الكود مع د. أمنية',
    code_revoked: 'الكود ده ملغي',
    code_used: 'الكود ده مستخدم على موبايل تاني — الكود لصاحبه بس',
    code_required: 'اكتبي الكود الأول',
    device_required: 'مش عارفة أقرا بيانات الجهاز',
    unauthorized: 'الكود غلط',
    offline: 'مفيش اتصال بالإنترنت — جرّبي تاني'
  };

  function errorText(error) {
    return ERROR_TEXT[error] || 'حصلت مشكلة — جرّبي تاني';
  }

  global.NoviaAuth = {
    API: API,
    deviceId: deviceId,
    deviceLabel: deviceLabel,
    status: status,
    startTrial: startTrial,
    activate: activate,
    gate: gate,
    remainingText: remainingText,
    errorText: errorText
  };
})(window);
