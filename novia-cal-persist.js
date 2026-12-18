/* NOVIA — يخلّي كارت الكاليندر موجود بعد كل رسم للصفحة.
 * cal.js بيركّب #nvcal مرة واحدة، وأي render() بيمسح محتوى main فيشيله.
 * الملف ده بيراقب الصفحة ويركّبه تاني بهدوء لو اتشال — من غير ما يلمس cal.js ولا app3.js.
 */
(function () {
  'use strict';
  function ensure() {
    if (!window.NovaCal || typeof NovaCal.mount !== 'function') return;
    if (document.getElementById('nvcal')) return;
    var main = document.querySelector('.shell main') || document.querySelector('main');
    if (!main) return;
    try { NovaCal.mount(); } catch (e) {}
  }
  var t = null;
  function schedule() {
    if (t) return;
    t = setTimeout(function () { t = null; ensure(); }, 120);
  }
  try {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () { setTimeout(ensure, 900); });
  window.addEventListener('hashchange', function () { setTimeout(ensure, 150); });
  [600, 1500, 3000].forEach(function (ms) { setTimeout(ensure, ms); });
})();
