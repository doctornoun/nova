/* NOVIA — تحسين تجربة زر «ثبّت التطبيق»
 * بيشتغل جنب tv.js من غير ما يلمسه:
 *  - جوه متصفح تليجرام/فيسبوك/انستجرام: يقولها تفتح اللينك في كروم أو سفاري، ويوريها اللينك وتنسخه.
 *  - آيفون: الخطوات من زر المشاركة ← إضافة إلى الشاشة الرئيسية.
 *  - أندرويد من غير beforeinstallprompt: تعليمات قايمة كروم ← «تثبيت التطبيق».
 *  - متثبت بالفعل: الزرار يقول «التطبيق متثبت».
 * للتجربة فقط: ?install=inapp|ios|android|installed
 */
(function () {
  'use strict';
  var APP_URL = 'https://doctornoun.github.io/nova/';
  var forced = null;
  try { var m = /[?&]install=([a-z]+)/.exec(location.search || ''); if (m) forced = m[1]; } catch (e) {}

  function ua() { return navigator.userAgent || ''; }
  function standalone() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function isIOS() { return /iPad|iPhone|iPod/.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isAndroid() { return /Android/i.test(ua()); }
  function inApp() {
    return /(FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|LinkedInApp|Twitter|Telegram|TgBrowser|Pinterest|Viber)/i.test(ua());
  }
  function state() {
    if (forced) return forced;
    if (standalone()) return 'installed';
    if (inApp()) return 'inapp';
    if (isIOS()) return 'ios';
    if (isAndroid()) return 'android';
    return 'desktop';
  }

  var LBL = {
    installed: ['التطبيق متثبت', 'The app is installed', 'افتحيه من الأيقونة على شاشتك', 'Open it from the icon on your home screen'],
    inapp: ['افتحي في كروم أو سفاري', 'Open in Chrome or Safari', 'متصفح التطبيق مش بيثبت التطبيقات', 'This in-app browser cannot install apps'],
    ios: ['ثبتي على الآيفون', 'Install on iPhone', 'مشاركة ← إضافة إلى الشاشة الرئيسية', 'Share → Add to Home Screen'],
    android: ['ثبّت دلوقتي', 'Install now', 'دوسي الزرار وهو بيثبت لوحده', 'Tap the button and it installs by itself'],
    desktop: ['ثبّت دلوقتي', 'Install now', 'من أيقونة التثبيت في شريط العنوان', 'Use the install icon in the address bar']
  };

  function overlay(html) {
    var old = document.getElementById('nvInstallSheet');
    if (old) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.id = 'nvInstallSheet';
    d.setAttribute('dir', 'rtl');
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(4,12,24,.72);display:flex;align-items:flex-end;justify-content:center;padding:16px;';
    d.innerHTML = '<div style="background:#0e1d33;color:#eaf2ff;border:1px solid rgba(150,200,255,.25);border-radius:18px;padding:18px;max-width:520px;width:100%;font-family:inherit;line-height:1.9;font-size:15px">'
      + html
      + '<button type="button" id="nvInstallClose" style="margin-top:14px;width:100%;padding:12px;border-radius:12px;border:0;background:#e0b552;color:#10203a;font:inherit;font-weight:800">تمام</button>'
      + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { if (e.target === d) d.parentNode.removeChild(d); });
    var c = d.querySelector('#nvInstallClose');
    if (c) c.addEventListener('click', function () { d.parentNode.removeChild(d); });
    return d;
  }

  function copyLink(btn) {
    try {
      navigator.clipboard.writeText(APP_URL).then(function () {
        if (btn) btn.textContent = 'اتنسخ ✓';
      }, function () {});
    } catch (e) {}
  }

  function sheetFor(st) {
    var link = '<div style="direction:ltr;background:#0a1729;border:1px solid rgba(150,200,255,.25);border-radius:10px;padding:10px;margin:10px 0;font-size:13px;word-break:break-all">' + APP_URL + '</div>';
    var copyBtn = '<button type="button" id="nvCopyLink" style="width:100%;padding:10px;border-radius:10px;border:1px solid rgba(150,200,255,.4);background:transparent;color:#eaf2ff;font:inherit;font-weight:700">انسخي اللينك</button>';

    if (st === 'inapp') {
      var d = overlay('<b style="font-size:17px">افتحي اللينك في كروم أو سفاري</b>'
        + '<p style="margin:8px 0 0">إنتي فاتحة اللينك جوه متصفح تطبيق (تليجرام/فيسبوك/انستجرام)، والمتصفحات دي مش بتسمح بتثبيت التطبيقات.</p>'
        + '<ol style="margin:10px 0 0;padding-inline-start:20px"><li>انسخي اللينك من تحت.</li><li>افتحيه في كروم (أندرويد) أو سفاري (آيفون).</li><li>دوسي «ثبّت التطبيق».</li></ol>'
        + link + copyBtn);
      var cb = d.querySelector('#nvCopyLink');
      if (cb) cb.addEventListener('click', function () { copyLink(cb); });
      return;
    }
    if (st === 'ios') {
      overlay('<b style="font-size:17px">تثبيت نوفيا على الآيفون</b>'
        + '<ol style="margin:10px 0 0;padding-inline-start:20px">'
        + '<li>افتحي اللينك في <b>سفاري</b> (مش جوه إنستجرام أو فيسبوك).</li>'
        + '<li>دوسي زر المشاركة (المربع اللي فيه سهم لفوق) تحت.</li>'
        + '<li>اختاري «إضافة إلى الشاشة الرئيسية».</li>'
        + '<li>دوسي «إضافة» — الأيقونة هتنزل على شاشتك.</li></ol>'
        + '<p style="margin:10px 0 0;opacity:.85">آيفون مش بيثبت التطبيقات من زر جوه الصفحة، الخطوات دي أسهل طريقة.</p>'
        + link + copyBtn);
      var cb2 = document.querySelector('#nvCopyLink');
      if (cb2) cb2.addEventListener('click', function () { copyLink(cb2); });
      return;
    }
    if (st === 'android') {
      overlay('<b style="font-size:17px">تثبيت نوفيا على أندرويد</b>'
        + '<ol style="margin:10px 0 0;padding-inline-start:20px">'
        + '<li>افتحي اللينك في <b>كروم</b>.</li>'
        + '<li>دوسي على النقط التلاتة ⋮ فوق.</li>'
        + '<li>اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li></ol>'
        + link + copyBtn);
      var cb3 = document.querySelector('#nvCopyLink');
      if (cb3) cb3.addEventListener('click', function () { copyLink(cb3); });
      return;
    }
    if (st === 'installed') {
      overlay('<b style="font-size:17px">التطبيق متثبت ✓</b><p style="margin:8px 0 0">افتحيه من الأيقونة اللي على شاشتك — بيفتح أسرع وبيشتغل من غير نت.</p>');
      return;
    }
    overlay('<b style="font-size:17px">تثبيت نوفيا</b><p style="margin:8px 0 0">من كروم أو إيدج: أيقونة التثبيت في شريط العنوان، أو من القايمة «تثبيت التطبيق».</p>' + link + copyBtn);
    var cb4 = document.querySelector('#nvCopyLink');
    if (cb4) cb4.addEventListener('click', function () { copyLink(cb4); });
  }

  function paint() {
    var st = state();
    var btn = document.getElementById('ibBtn');
    var sub = document.querySelector('#installBar .ib-sub');
    var lab = LBL[st] || LBL.android;
    if (btn) {
      var want = (window.L && typeof L === 'function') ? L(lab[0], lab[1]) : lab[0];
      if (btn.textContent.trim() !== want) btn.textContent = want;
      btn.setAttribute('data-nv-state', st);
    }
    if (sub) {
      var wantSub = (window.L && typeof L === 'function') ? L(lab[2], lab[3]) : lab[2];
      if (sub.textContent.trim() !== wantSub) sub.textContent = wantSub;
    }
  }

  function hook() {
    var btn = document.getElementById('ibBtn');
    if (!btn || btn.getAttribute('data-nv-hooked') === '1') { paint(); return; }
    btn.setAttribute('data-nv-hooked', '1');
    btn.addEventListener('click', function (e) {
      var st = state();
      if (st === 'installed' || st === 'inapp' || st === 'ios') {
        e.preventDefault();
        e.stopImmediatePropagation();
        sheetFor(st);
      }
    }, true);
    paint();
  }

  var t = null;
  function schedule() { if (t) return; t = setTimeout(function () { t = null; hook(); }, 120); }
  try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () { setTimeout(hook, 300); });
  [500, 1200, 2500, 5000].forEach(function (ms) { setTimeout(hook, ms); });
  window.addEventListener('appinstalled', function () { setTimeout(paint, 300); });

  window.NoviaInstallUX = { state: state, show: sheetFor, refresh: paint };
})();
