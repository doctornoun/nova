/* NOVIA — بوابات التفعيل (novia-gates.js)
 * ------------------------------------------------------------------
 * السيرفر بيرجّع مع /api/check و /api/activate قايمة gates زي ["followup","courses"].
 * الملف ده بياخد القايمة من رد NoviaAuth ويخزنها على الجهاز، وبعدين الأقسام تسأل:
 *   NoviaGates.has('followup')  -> true/false
 *   NoviaGates.has('courses')
 * لو مفيش قايمة متخزنة (كود قديم أو أول تشغيل)، بنفترض ["followup","courses"]
 * عشان كل حاجة تفتح زي الأول — السيرفر هو اللي بيحدد غير كده.
 */
(function (g) {
  'use strict';
  var KEY = 'novia.gates';
  var LEGACY = ['followup', 'courses'];

  function read() {
    try {
      var v = JSON.parse(g.localStorage.getItem(KEY) || 'null');
      return Array.isArray(v) ? v.map(String) : null;
    } catch (e) { return null; }
  }
  function save(list) {
    if (!Array.isArray(list)) return false;
    try { g.localStorage.setItem(KEY, JSON.stringify(list.map(String))); return true; }
    catch (e) { return false; }
  }
  function capture(resp) {
    if (!resp || typeof resp !== 'object') return false;
    var found = resp.gates
      || (resp.record && resp.record.gates)
      || (resp.license && resp.license.gates)
      || (resp.trial && resp.trial.gates);
    if (!Array.isArray(found)) return false;
    var before = JSON.stringify(read());
    var ok = save(found);
    if (JSON.stringify(read()) !== before && location.hash.indexOf('/follow') === 0 && typeof window.render === 'function') {
      try { window.render(); } catch (e) {}
    }
    return ok;
  }
  function list() { return read() || LEGACY.slice(); }
  function has(name) { return list().indexOf(String(name)) > -1; }

  /* نلف دوال NoviaAuth عشان نلقط gates من أي رد */
  function wrap() {
    var A = g.NoviaAuth;
    if (!A || A.__gatesWrapped) return !!A;
    ['status', 'activate', 'gate', 'startTrial'].forEach(function (fn) {
      var orig = A[fn];
      if (typeof orig !== 'function') return;
      A[fn] = function () {
        var out = orig.apply(A, arguments);
        try {
          if (out && typeof out.then === 'function') {
            return out.then(function (r) { capture(r); return r; });
          }
        } catch (e) {}
        return out;
      };
    });
    A.__gatesWrapped = true;
    return true;
  }

  g.NoviaGates = {
    list: list,
    has: has,
    save: save,
    capture: capture,
    refresh: function () {
      var A = g.NoviaAuth;
      if (A && typeof A.status === 'function') {
        return A.status().then(function (r) { capture(r); return list(); });
      }
      return Promise.resolve(list());
    }
  };

  /* نجيب gates من السيرفر مرة كل جلسة (أو أول مرة على الجهاز) */
  function boot() {
    if (!wrap()) return setTimeout(boot, 500);
    var A = g.NoviaAuth;
    if (!A || typeof A.status !== 'function') return;
    var seen = false;
    try { seen = g.sessionStorage.getItem('novia.gates.fetched') === '1'; } catch (e) {}
    if (seen && read()) return;
    try { g.sessionStorage.setItem('novia.gates.fetched', '1'); } catch (e) {}
    A.status().then(function (r) { capture(r); }).catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else {
    setTimeout(boot, 0);
  }
})(window);
