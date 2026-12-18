/* NOVA — TV skin extras: install banner, theme sheet, remote-style grid navigation */
(function(){
  const THEMES = [
    ['light', ['#0FA47C','#2DD4BF','#FACC15']],
    ['sea',   ['#0E9CB8','#38BDF8','#2563EB']],
    ['night', ['#061725','#22D3A5','#60A5FA']],
    ['sunny', ['#FACC15','#0FA47C','#FFFCEF']],
    ['mint',  ['#0E9E70','#34D399','#E9F9EF']],
    ['rose',  ['#E0538A','#F472B6','#B25CD6']]
  ];
  const themeName = k => ({
    light:L('حديقة','Garden'), sea:L('بحر','Sea'), night:L('ليلي','Night'),
    sunny:L('شمس','Sunny'), mint:L('نعنع','Mint'), rose:L('وردي','Rose')
  })[k] || k;

  const ICON_DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 11l5 5 5-5M5 20h14"/></svg>';
  const ICON_SW = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/></svg>';

  /* ---------- install ---------- */
  let deferred = null;
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = () => /Android/i.test(navigator.userAgent);

  function stepsHtml(){
    const box = (t) => `<div class="notice info" style="margin-top:12px">${t}</div>`;
    if (isIOS()) return `
      <p class="small">${L('آيفون مش بيثبت التطبيقات من زر جوه الصفحة. الخطوات من Safari:','iPhone cannot install from a button inside the page. From Safari:')}</p>
      <ol class="ib-steps">
        <li>${L('افتحي اللينك في <b>Safari</b> (مش من داخل إنستجرام أو فيسبوك).','Open the link in <b>Safari</b> (not inside Instagram or Facebook).')}</li>
        <li>${L('دوسي على زر المشاركة ⬆️ تحت.','Tap the Share button at the bottom.')}</li>
        <li>${L('اختاري «إضافة إلى الشاشة الرئيسية».','Choose “Add to Home Screen”.')}</li>
        <li>${L('دوسي «إضافة» — الأيقونة هتنزل على شاشتك.','Tap “Add” and the icon lands on your home screen.')}</li>
      </ol>`;
    if (isAndroid()) return `
      <p class="small">${L('المتصفح لسه ماخلّاش الزر يشتغل لوحده. أسهل طريقة:','The browser has not offered the automatic prompt yet. Easiest way:')}</p>
      <ol class="ib-steps">
        <li>${L('افتحي اللينك في <b>Chrome</b>.','Open the link in <b>Chrome</b>.')}</li>
        <li>${L('دوسي على النقط التلاتة ⋮ فوق.','Tap the three dots ⋮ at the top.')}</li>
        <li>${L('اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».','Choose “Install app” or “Add to Home screen”.')}</li>
      </ol>` + box(L('لو الزر ظهر تاني في الشريط، دوسي عليه وهو بيثبت لوحده.','If the banner button appears again, tap it and it installs by itself.'));
    return `
      <p class="small">${L('التثبيت متاح من متصفح الكمبيوتر أو الموبايل. لو الزر مش شغال:','Installing works from a desktop or mobile browser. If the button is not active:')}</p>
      <ol class="ib-steps">
        <li>${L('افتحي اللينك في Chrome أو Edge.','Open the link in Chrome or Edge.')}</li>
        <li>${L('في شريط العنوان فيه أيقونة تثبيت ⊕ أو من القايمة «تثبيت التطبيق».','Look for the install icon in the address bar, or “Install app” in the menu.')}</li>
      </ol>`;
  }

  function helpModal(){
    openModal(`<div class="row between"><h3 style="margin:0">${L('تثبيت التطبيق','Install the app')}</h3>
        <button class="icon-btn" data-act="closeModal" aria-label="close">✕</button></div>
      ${stepsHtml()}
      <button class="btn block" style="margin-top:14px" data-act="closeModal">${L('تمام','Got it')}</button>`);
  }

  async function doInstall(){
    if (standalone()){ toast(L('التطبيق متثبت بالفعل — افتحيه من الأيقونة.','Already installed — open it from the icon.')); return; }
    if (deferred){
      try{
        deferred.prompt();
        const res = await deferred.userChoice;
        deferred = null;
        if (res && res.outcome === 'accepted'){ hideBar(); toast(L('بيتثبت دلوقتي…','Installing…')); }
        else { toast(L('لو غيّرتي رأيك، الزر موجود فوق.','Changed your mind? The button stays at the top.')); }
      }catch(e){ helpModal(); }
      return;
    }
    helpModal();
  }

  function bar(){
    if (document.getElementById('installBar')) return;
    const d = document.createElement('div');
    d.id = 'installBar'; d.className = 'install-bar'; d.hidden = true;
    d.innerHTML = `<span class="ib-ic">${ICON_DL}</span>
      <div class="ib-txt"><b>${L('ثبّت التطبيق','Install the app')}</b>
        <small id="ibSub">${L('أيقونة على شاشتك · يفتح أسرع · ويشتغل من غير نت','An icon on your screen · opens faster · works offline')}</small></div>
      <button class="ib-btn" id="ibBtn" type="button">${L('ثبّت دلوقتي','Install now')}</button>
      <button class="ib-x" id="ibX" type="button" aria-label="${L('إغلاق','Close')}">✕</button>`;
    document.body.insertBefore(d, document.body.firstChild);
    d.querySelector('#ibBtn').addEventListener('click', doInstall);
    d.querySelector('#ibX').addEventListener('click', () => {
      try{ sessionStorage.setItem('nova.ib.hide','1'); }catch(e){}
      d.hidden = true;
    });
  }
  function hideBar(){ const d = document.getElementById('installBar'); if (d) d.hidden = true; }
  function syncBar(){
    const d = document.getElementById('installBar'); if (!d) return;
    let hid = false; try{ hid = sessionStorage.getItem('nova.ib.hide') === '1'; }catch(e){}
    d.hidden = hid || standalone();
  }

  /* ---------- theme sheet ---------- */
  function themeSheet(){
    const cur = (window.Nova && Nova.state && Nova.state.theme) || 'light';
    openModal(`<div class="row between"><h3 style="margin:0">${L('الثيم','Theme')}</h3>
        <button class="icon-btn" data-act="closeModal" aria-label="close">✕</button></div>
      <p class="small" style="margin-top:6px">${L('ستة ثيمات — نفس الشكل ونفس الأقسام، الألوان بس هي اللي بتتغير. اختيارك بيتحفظ على الجهاز.','Six themes — same layout and sections, only the colours change. Your pick is saved on this device.')}</p>
      <div class="theme-grid">
        ${THEMES.map(([k, sw]) => `<button type="button" class="theme-opt ${cur===k?'on':''}" data-act="tvTheme" data-k="${k}">
          <span class="sw">${sw.map(c=>`<i style="background:${c}"></i>`).join('')}</span>
          <span><b>${themeName(k)}</b><small>${cur===k?L('مختار','Selected'):L('دوسي للتغيير','Tap to switch')}</small></span>
        </button>`).join('')}
      </div>
      <button class="btn block" style="margin-top:14px" data-act="closeModal">${L('تمام','Done')}</button>`);
  }

  window.Actions = window.Actions || {};
  window.Actions.tvTheme = function(k){
    Nova.state.theme = k; Nova.save(); applyTheme(k); closeModal(); render();
    toast(L('الثيم اتغيّر','Theme changed'));
  };
  window.Actions.tvInstall = function(){ doInstall(); };
  window.Actions.tvThemeSheet = function(){ themeSheet(); };

  /* ---------- decorate the shell after every render ---------- */
  function decorate(){
    const top = document.querySelector('.topbar');
    if (top && !top.querySelector('[data-act="tvThemeSheet"]')){
      const theme = document.createElement('button');
      theme.className = 'icon-btn'; theme.type = 'button';
      theme.setAttribute('data-act','tvThemeSheet');
      theme.setAttribute('aria-label', L('الثيم','Theme'));
      theme.title = L('الثيم','Theme');
      theme.innerHTML = ICON_SW;
      const install = document.createElement('button');
      install.className = 'icon-btn install-mini'; install.type = 'button';
      install.setAttribute('data-act','tvInstall');
      install.setAttribute('aria-label', L('تثبيت','Install'));
      install.title = L('تثبيت التطبيق','Install the app');
      install.innerHTML = ICON_DL;
      const langBtn = top.querySelector('[data-act="setLang"]');
      top.insertBefore(install, langBtn || null);
      top.insertBefore(theme, install);
    }
    syncBar();
  }

  /* ---------- remote-style navigation on the card grid ---------- */
  function nearest(cards, cur, key){
    const r = cur.getBoundingClientRect();
    const cx = r.left + r.width/2, cy = r.top + r.height/2;
    let best = null, bestD = Infinity;
    cards.forEach(c => {
      if (c === cur) return;
      const b = c.getBoundingClientRect();
      const x = b.left + b.width/2, y = b.top + b.height/2;
      const dx = x - cx, dy = y - cy;
      const ok = key==='ArrowRight' ? dx > 12 : key==='ArrowLeft' ? dx < -12 : key==='ArrowDown' ? dy > 12 : dy < -12;
      if (!ok) return;
      const primary = (key==='ArrowRight'||key==='ArrowLeft') ? Math.abs(dx) : Math.abs(dy);
      const secondary = (key==='ArrowRight'||key==='ArrowLeft') ? Math.abs(dy) : Math.abs(dx);
      const d = primary + secondary * 2.2;
      if (d < bestD){ bestD = d; best = c; }
    });
    return best;
  }

  document.addEventListener('keydown', function(e){
    const grid = document.getElementById('tvGrid'); if (!grid) return;
    const cards = Array.prototype.slice.call(grid.querySelectorAll('.tv-card'));
    if (!cards.length) return;
    const a = document.activeElement;
    const cur = a && a.classList && a.classList.contains('tv-card') ? a : null;
    if (['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].indexOf(e.key) >= 0){
      e.preventDefault();
      if (!cur){ cards[0].focus(); return; }
      const n = nearest(cards, cur, e.key);
      if (n){ n.focus(); n.scrollIntoView({block:'nearest', inline:'nearest', behavior:'smooth'}); }
      return;
    }
    if (cur && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); cur.click(); }
  });

  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault(); deferred = e; syncBar();
    const sub = document.getElementById('ibSub');
    if (sub) sub.textContent = L('دوسي الزرار وهو بيثبت لوحده','Tap the button and it installs by itself');
  });
  window.addEventListener('appinstalled', function(){
    deferred = null; hideBar();
    toast(L('التطبيق اتثبت — افتحيه من الأيقونة','Installed — open it from the icon'));
  });

  document.addEventListener('DOMContentLoaded', function(){
    bar(); syncBar();
    const orig = window.render;
    if (typeof orig === 'function' && !window.__tvHooked){
      window.__tvHooked = true;
      window.render = function(){ const out = orig.apply(this, arguments); try{ decorate(); }catch(e){} return out; };
    }
    decorate();
  });
})();
