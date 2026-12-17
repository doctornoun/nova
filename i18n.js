/* NOVA WELLNESS — i18n helpers + formatting */
(function(){
  const lang = () => (window.Nova && Nova.state && Nova.state.lang) || 'ar';
  window.L = function(ar, en){ return lang() === 'en' ? en : ar; };
  window.dir = () => (lang() === 'en' ? 'ltr' : 'rtl');
  window.num = function(n, digits){
    if (n === null || n === undefined || n === '' || isNaN(n)) return '—';
    const v = Number(n);
    const s = digits === undefined ? (Number.isInteger(v) ? String(v) : v.toFixed(1)) : v.toFixed(digits);
    return lang() === 'en' ? s : s.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  };
  window.dstr = function(iso){
    if (!iso) return '—';
    try{
      const d = new Date(iso);
      return d.toLocaleDateString(lang() === 'en' ? 'en-GB' : 'ar-EG', {day:'numeric', month:'short', year:'numeric'});
    }catch(e){ return iso; }
  };
  window.dtime = function(iso){
    if (!iso) return '—';
    try{ return new Date(iso).toLocaleString(lang()==='en'?'en-GB':'ar-EG',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); }
    catch(e){ return iso; }
  };
  window.todayISO = () => new Date().toISOString();
  window.dayKey = (d) => (d ? new Date(d) : new Date()).toISOString().slice(0,10);
  window.daysAgo = function(n){
    const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString();
  };
})();
