/* NOVIA — يقفل «املأ من خطة المتابعة» لو بوابة followup مش مفتوحة.
 * بيشتغل جنب cal.js من غير ما يلمسه: بيبدّل الزرار بـ«عندك كود؟» اللي يودّي على قسم متابعتي.
 * «إضافة دوا أو وجبة» بيفضل شغال عادي لأنه سجل شخصي مش تابع للخطة.
 */
(function () {
  'use strict';
  function locked() {
    return !!(window.NoviaGates && typeof NoviaGates.has === 'function' && !NoviaGates.has('followup'));
  }
  function fix() {
    var seed = document.getElementById('nvcalSeed');
    if (!seed) return;
    if (!locked()) {
      if (seed.getAttribute('data-nv-locked') === '1') {
        seed.textContent = 'املأ من خطة المتابعة';
        seed.removeAttribute('data-nv-locked');
        seed.onclick = function () { if (window.NovaCal && NovaCal.seedFromPlan) NovaCal.seedFromPlan(); };
      }
      return;
    }
    if (seed.getAttribute('data-nv-locked') === '1') return;
    seed.setAttribute('data-nv-locked', '1');
    seed.textContent = 'عندك كود؟';
    seed.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); location.hash = '#/follow'; };
  }
  var t = null;
  function schedule() { clearTimeout(t); t = setTimeout(fix, 60); }
  try {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', schedule);
  [300, 900, 2000, 4000, 7000].forEach(function (ms) { setTimeout(fix, ms); });
})();
