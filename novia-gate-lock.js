/* NOVIA — يخفي «املأ من خطة المتابعة» لو بوابة followup مش مفتوحة.
 * بيشتغل جنب cal.js من غير ما يلمسه: الزرار بيتشال من الشاشة (الكارت المقفول فوق فيه «عندك كود؟»)،
 * و«إضافة دوا أو وجبة» بيفضل شغال عادي لأنه سجل شخصي مش تابع للخطة.
 */
(function () {
  'use strict';
  function locked() {
    return !!(window.NoviaGates && typeof NoviaGates.has === 'function' && !NoviaGates.has('followup'));
  }
  function fix() {
    var seed = document.getElementById('nvcalSeed');
    if (!seed) return;
    if (locked()) {
      if (seed.style.display !== 'none') seed.style.display = 'none';
      seed.setAttribute('aria-hidden', 'true');
      return;
    }
    if (seed.style.display === 'none') seed.style.display = '';
    seed.removeAttribute('aria-hidden');
  }
  var t = null;
  function schedule() { clearTimeout(t); t = setTimeout(fix, 60); }
  try {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', schedule);
  [300, 900, 2000, 4000, 7000].forEach(function (ms) { setTimeout(fix, ms); });
})();
