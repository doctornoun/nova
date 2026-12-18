/* NOVA WELLNESS — app core: helpers, router, shell, home */
(function(){
  const WA = '201060713242';
  window.CONTACT = {wa:WA, local:'01060713242'};
  window.waLink = (text) => 'https://wa.me/'+WA+'?text='+encodeURIComponent(text||'');
  window.esc = (s) => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const PATHS = {
    home:'M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z',
    health:'M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z',
    nutrition:'M5 21c0-8 5-14 14-16 0 9-6 14-14 16zM5 21c2-6 5-9 9-11',
    fitness:'M4 9v6M20 9v6M7 7v10M17 7v10M7 12h10',
    market:'M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0',
    education:'M4 5h7a3 3 0 0 1 3 3v11a3 3 0 0 0-3-3H4zM20 5h-7a3 3 0 0 0-3 3v11a3 3 0 0 1 3-3h7z',
    assistant:'M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z',
    profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    more:'M4 6h16M4 12h16M4 18h16',
    plus:'M12 5v14M5 12h14',
    trash:'M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13',
    scale:'M4 8h16v11H4zM8 12h8M12 8V5',
    heart:'M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z',
    drop:'M12 3s6 6.5 6 10.5A6 6 0 0 1 6 13.5C6 9.5 12 3 12 3z',
    moon:'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z',
    water:'M6 3h12l-1.5 15A2 2 0 0 1 14.5 20h-5A2 2 0 0 1 7.5 18z',
    steps:'M8 20c-2 0-3-1.5-3-3.5S7 13 7 10s-1-4 1.5-4S11 8 11 11s-1 9-3 9zM17 20c-2 0-3-1.5-3-3.5S16 13 16 10s-1-4 1.5-4S20 8 20 11s-1 9-3 9z',
    lab:'M9 3h6v5l4 9a2 2 0 0 1-1.8 3H6.8A2 2 0 0 1 5 17l4-9zM9 8h6',
    doc:'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
    lock:'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
    wa:'M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3zM8.5 9.5c0 3 3 6 6 6 .8 0 1.5-.7 1.5-1.5l-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2c-.8 0-1.5.7-1.5 1.5z',
    check:'M4 12l5 5L20 6',
    print:'M7 8V4h10v4M7 17H5v-6h14v6h-2M7 13h10v7H7z'
  };
  window.icon = function(name, cls){
    const d = PATHS[name] || PATHS.check;
    return `<svg viewBox="0 0 24 24" class="${cls||''}" aria-hidden="true"><path d="${d}"/></svg>`;
  };

  window.toast = function(msg){
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(window.__tt); window.__tt = setTimeout(()=>el.classList.remove('show'), 2600);
  };
  window.openModal = function(html){
    const w = document.getElementById('modal');
    w.querySelector('.modal-card').innerHTML = html;
    w.hidden = false;
    const first = w.querySelector('input,select,textarea,button');
    if (first) setTimeout(()=>first.focus(), 60);
  };
  window.closeModal = function(){ document.getElementById('modal').hidden = true; };

  window.copyText = function(t){
    const done = ()=>toast(L('اتنسخ','Copied'));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(()=>fallback());
    else fallback();
    function fallback(){
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try{ document.execCommand('copy'); done(); }catch(e){ toast(t); }
      document.body.removeChild(ta);
    }
  };
  window.download = function(name, content){
    const blob = new Blob([content], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  };
  window.refCode = function(p){
    if (!p) return 'NOVA-0000';
    if (!p.code){
      let h = 0; const s = (p.id||'nova') + (p.name||'');
      for (let i=0;i<s.length;i++) h = (h*31 + s.charCodeAt(i)) % 1679616;
      p.code = 'NOVA-' + h.toString(36).toUpperCase().padStart(4,'0');
      Nova.save();
    }
    return p.code;
  };
  window.roleLabel = function(r){
    return r==='dietitian'?L('أخصائية تغذية','Dietitian'):r==='trainer'?L('مدربة','Trainer'):r==='admin'?L('مديرة','Admin'):L('مستخدمة','Member');
  };

  /* ---------- layout helpers ---------- */
  window.pageHead = function(title, sub){
    return `<div class="page-head"><h1>${esc(title)}</h1>${sub? `<p>${esc(sub)}</p>`:''}</div>`;
  };
  window.statCard = function(label, value, sub, tone){
    return `<div class="stat"><div class="k">${esc(label)}</div><div class="v">${value}</div>
      <div class="d"><span class="pill ${tone||'mute'}">${esc(sub||'')}</span></div></div>`;
  };
  window.lineChart = function(points, opts){
    opts = opts||{};
    const W = 320, H = 110, pad = 8;
    const ys = points.map(p=>p.y); const min = Math.min(...ys), max = Math.max(...ys);
    const span = (max-min) || 1;
    const x = i => pad + i*(W-2*pad)/Math.max(1, points.length-1);
    const y = v => H-pad - ((v-min)/span)*(H-2*pad);
    const line = points.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
    const area = line + ` L${x(points.length-1).toFixed(1)},${H-pad} L${x(0).toFixed(1)},${H-pad} Z`;
    const dots = points.map((p,i)=>`<circle class="dot" cx="${x(i).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="3"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
      <defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2DD4BF" stop-opacity=".38"/><stop offset="1" stop-color="#2DD4BF" stop-opacity="0"/></linearGradient></defs>
      <line class="axis" x1="${pad}" y1="${H-pad}" x2="${W-pad}" y2="${H-pad}"/>
      <path class="area" d="${area}"/><path class="line" d="${line}"/>${dots}
      <text class="lbl" x="${pad}" y="12">${num(max)} ${opts.unit||''}</text>
      <text class="lbl" x="${pad}" y="${H-1}">${num(min)} ${opts.unit||''}</text>
    </svg>`;
  };
  window.barChart = function(buckets, opts){
    opts = opts||{};
    const W = 320, H = 110, pad = 6, bw = (W-2*pad)/buckets.length;
    const max = Math.max(1, ...buckets.map(b=>b.value));
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
      <defs><linearGradient id="barGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#10B981"/><stop offset="1" stop-color="#2DD4BF"/></linearGradient></defs>
      ${buckets.map((b,i)=>{
        const h = Math.max(2, (b.value/max)*(H-24));
        return `<rect x="${(pad+i*bw+2).toFixed(1)}" y="${(H-16-h).toFixed(1)}" width="${(bw-6).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="url(#barGrad)"/>
          <text class="lbl" x="${(pad+i*bw+bw/2-4).toFixed(1)}" y="${H-4}" text-anchor="middle">${num(b.value)}</text>`;
      }).join('')}
    </svg>`;
  };


  const FOOD_ICONS = {
    legumes:'M6 12c0-3 2.5-5 6-5s6 2 6 5-2.5 5-6 5-6-2-6-5z',
    grains_bread:'M5 10c0-2 2-4 7-4s7 2 7 4v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z',
    vegetables:'M5 20c0-7 5-13 14-15 0 8-6 14-14 15z',
    protein:'M4 12c3-4 8-4 11 0-3 4-8 4-11 0zM15 12h5',
    dairy:'M8 4h8l-1 5v11H9V9z',
    fruits:'M12 8c-3 0-5 2-5 5s2 6 5 6 5-3 5-6-2-5-5-5zM12 8V5',
    nuts_fats:'M12 5c3 0 5 3 5 7s-2 7-5 7-5-3-5-7 2-7 5-7z',
    sweets:'M6 12h12v6H6zM9 12V8h6v4',
    drinks:'M7 5h10l-1 14H8z',
    street_food:'M4 9h16l-2 10H6zM4 9l2-4h12l2 4',
    soups:'M4 12h16a8 8 0 0 1-16 0zM8 7h8'
  };
  window.foodIcon = function(cat){
    const d = FOOD_ICONS[cat] || FOOD_ICONS.legumes;
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  };
  window.catTone = function(cat){
    return ({legumes:'nutrition', grains_bread:'tools', vegetables:'nutrition', protein:'health', dairy:'assistant',
      fruits:'edu', nuts_fats:'tools', sweets:'plans', drinks:'assistant', street_food:'market', soups:'fitness'})[cat] || 'nutrition';
  };
  window.animateNumbers = function(){
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = parseFloat(el.getAttribute('data-count'));
      if (isNaN(target)) return;
      const suffix = el.getAttribute('data-suffix') || '';
      const dur = 520; const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const v = Math.round(target * (1 - Math.pow(1 - k, 3)));
        el.textContent = num(v) + suffix;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };

  /* ---------- navigation ---------- */
  const NAV = [
    ['home', L('الرئيسية','Home'), 'home'],
    ['health', L('صحتي','My Health'), 'health'],
    ['nutrition', L('تغذية','Nutrition'), 'nutrition'],
    ['fitness', L('رياضة','Fitness'), 'fitness'],
    ['market', L('السوق','Market'), 'market'],
    ['education', L('تثقيف','Education'), 'education'],
    ['assistant', L('المساعد','Assistant'), 'assistant'],
    ['profile', L('حسابي','Profile'), 'profile']
  ];
  const MOBILE_NAV = ['home','health','nutrition','fitness','more'];

  function navDesktop(active){
    return `<aside class="nav-desktop">
      <div class="brand">${brandMark()}<div>Novia<span class="sub">${L('صحتك على طريقتك','YOUR HEALTH, YOUR WAY')}</span></div></div>
      ${NAV.map(([r,label,ic])=>`<a href="#/${r}" class="${active===r?'active':''}">${icon(ic)}<span>${label}</span></a>`).join('')}
      <a href="#/plans" class="${active==='plans'?'active':''}">${icon('heart')}<span>${L('خطط المتابعة','Follow-up plans')}</span></a>
      <div class="navfoot">${L('نسخة مجانية · البيانات الصحية على جهازك · مفيش دفع داخل التطبيق','Free build · health data on your device · no in-app payment')}</div>
    </aside>`;
  }
  function navMobile(active){
    return `<nav class="nav-mobile">${MOBILE_NAV.map(r=>{
      const item = r==='more'? ['more', L('المزيد','More'), 'more'] : NAV.find(n=>n[0]===r);
      const on = active===r || (r==='more' && ['more','market','education','assistant','profile','plans','report','codes','admin'].includes(active));
      return `<a href="#/${r}" class="${on?'active':''}">${icon(item[2])}<span>${item[1]}</span></a>`;
    }).join('')}</nav>`;
  }
  function brandMark(){
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 58h14l8-18 10 34 8-16h12" fill="none" stroke="var(--accent-strong)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 54c14-2 22-12 22-24-13 1-22 10-22 24z" fill="#FF7A59"/></svg>`;
  }

  /* ---------- home ---------- */
  function home(){
    const p = Nova.profile(); const b = Nova.bmi(); const cls = Nova.bmiClass(b);
    const w = Nova.latestWeight(); const t = Nova.dayTotals(); const water = Nova.todayWater();
    const act = Nova.todayActivity(); const flags = Nova.flags();
    const hour = new Date().getHours();
    const greet = hour < 12 ? L('صباح الخير','Good morning') : hour < 18 ? L('مساء الخير','Good afternoon') : L('مساء الخير','Good evening');
    const tiles = [
      ['health', L('صحتي','My Health'), L('قياساتك وتحاليلك','Measurements & labs'), 'health', 'health'],
      ['nutrition', L('تغذية','Nutrition'), L('سجّلي أكلك وشوفي أرقامك','Log your food'), 'nutrition', 'nutrition'],
      ['fitness', L('رياضة','Fitness'), L('تمرين النهاردة وتقدمك','Today’s session'), 'fitness', 'fitness'],
      ['education', L('تثقيف','Education'), L('محتوى موثوق بمصادر','Trusted reading'), 'education', 'edu'],
      ['assistant', L('المساعد','Assistant'), L('اسألي عن أرقامك','Ask about your data'), 'assistant', 'assistant'],
      ['report', L('تقريري','My report'), L('ملخص مجاني','Free summary'), 'doc', 'report'],
      ['tools', L('الأدوات','Tools'), L('حاسبات ومؤقتات ودفاتر','Calculators & logs'), 'plus', 'tools'],
      ['myplan', L('خطتي الشاملة','My plan'), L('٤ أسابيع أكل وحركة','4 weeks of food & movement'), 'doc', 'nutrition'],
      ['conditions', L('حسب الحالة','By condition'), L('سكري، ضغط، تكيس','Diabetes, BP, PCOS'), 'nutrition', 'health'],
      ['follow', L('متابعتي','My follow-up'), L('كودك وحالة متابعتك','Your code & status'), 'heart', 'plans'],
      ['notify', L('التنبيهات','Reminders'), L('مية، دوا، قياس أسبوعي','Water, meds, weekly check'), 'assistant', 'plans'],
      ['market', L('السوق','Market'), L('منتجات د. أمنية','Dr. Omnia’s products'), 'market', 'market'],
      ['more', L('كل الأقسام','All sections'), L('القايمة الكاملة والبحث','Full menu & search'), 'more', 'tools']
    ];
    return `
      <div class="row between" style="margin-bottom:14px">
        <div><div class="small">${greet}</div><h1 style="margin:0">${esc(p.name||L('أهلًا بيكي','Welcome'))}</h1></div>
        <a href="#/profile" class="icon-btn avatar">${esc((p.name||'N').slice(0,1).toUpperCase())}</a>
      </div>

      <div class="tv-hero">
        <div class="row between hero-top" style="align-items:flex-start">
          <div><div class="small">${L('النهاردة','Today')}</div>
            <div style="font-size:1.55rem;font-weight:800;letter-spacing:-.02em;margin:2px 0">${num(Math.round(t.kcal))} <span style="font-size:.75rem;color:var(--silver-dim)">${L('سعرة','kcal')}</span></div>
            <div class="small">${w? L('وزنك '+num(w.kg)+' كجم','Weight '+num(w.kg)+' kg'):L('سجّلي وزنك','Log your weight')}${b? ' · BMI '+num(b):''}</div>
          </div>
          <div class="ring" style="--p:${Math.min(100, Math.round(water/8*100))}"><div>${num(water)}/${num(8)}</div></div>
        </div>
        <div class="grid g3" style="margin-top:14px">
          <div class="stat" style="background:rgba(255,255,255,.05)"><div class="k">${L('مية','Water')}</div><div class="v">${num(water)} <small>${L('كوب','cups')}</small></div></div>
          <div class="stat" style="background:rgba(255,255,255,.05)"><div class="k">${L('خطوات','Steps')}</div><div class="v">${num(act.steps||0)}</div></div>
          <div class="stat" style="background:rgba(255,255,255,.05)"><div class="k">${L('حالتك','BMI')}</div><div class="v" style="font-size:1rem">${cls.label}</div></div>
        </div>
        <div class="row wrap" style="margin-top:12px">
          <button class="btn sm" data-act="modal" data-m="water">+ ${L('كوب مية','Add water')}</button>
          <button class="btn sm" data-act="modal" data-m="weight">+ ${L('وزن','Weight')}</button>
          <button class="btn sm" data-act="modal" data-m="activity">+ ${L('نشاط','Activity')}</button>
        </div>
      </div>

      <div class="tv-row-head">
        <h2>${L('الأقسام','Sections')}</h2>
        <span class="tv-hint">${L('اضغطي على أي كارت يفتح','Tap any card to open')}</span>
      </div>
      <div class="tv-grid" id="tvGrid">
        ${tiles.map(([to,title,sub,ic,tone],i)=>`<article class="tv-card tone-${tone}" tabindex="0" role="button" data-act="nav" data-to="${to}" aria-label="${esc(title)}">
          <div class="tv-cover"><span class="tv-ic">${icon(ic)}</span><span class="tv-num">${String(i+1).padStart(2,'0')}</span></div>
          <div class="tv-body"><b>${title}</b><small>${sub}</small>
            <span class="tv-go">${L('افتحي','Open')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></span>
          </div>
        </article>`).join('')}
      </div>

      ${flags.length? `<div class="section-head"><h2>${L('محتاج انتباه','Worth a look')}</h2><a class="small" href="#/health">${L('كل الأعلام','All flags')}</a></div>
        <div class="card">${flags.slice(0,2).map(f=>`<div class="notice ${f.tone==='bad'?'bad':f.tone==='warn'?'warn':'info'}" style="margin-bottom:8px">${esc(f.text)}</div>`).join('')}</div>`:''}

      <div class="card grad" style="margin-top:14px">
        <div class="row between"><div><h3 style="margin:0">${L('متابعة شهر مع د. أمنية','A month with Dr. Omnia')}</h3>
          <div class="small">${Region.priceText()} — ${L('خطة على حالتك ومتابعة أسبوعية','a plan for your case, weekly follow-up')}</div></div></div>
        <a class="btn primary block" style="margin-top:12px" href="#/book">${L('احجزي متابعة','Book a follow-up')}</a>
        <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="nav" data-to="plans">${L('تفاصيل الخطة','What is included')}</button></div>
      </div>

      <div class="local-note">${icon('lock')}<span>${L('بياناتك الصحية على جهازك. اللي بيروح للسيرفر: حالة الاشتراك (كود التفعيل ووقت التجربة)، ونوع التذكير ووقته لو شغّلتي الإشعارات — من غير أسماء أدوية ولا تفاصيل صحية.','Your health data stays on this device. What goes to the server: subscription state (activation code and trial time) and, if you turn on notifications, the reminder type and time — no medicine names and no health details.')}</span></div>`;
  }

  /* ---------- full menu (drawer) ---------- */
  let MQ = '';
  const MENU = [
    ['اليوم','Today',[
      ['home','الرئيسية','كل حاجة من هنا','home','assistant'],
      ['report','تقريري','ملخص مجاني + دعوة للمتابعة','doc','report']
    ]],
    ['صحتي','My health',[
      ['health','صحتي','قياسات، ضغط، سكر، تحاليل','health','health'],
      ['tools','الأدوات','حاسبات ومؤقتات ودفاتر','plus','tools']
    ]],
    ['تغذية','Nutrition',[
      ['nutrition','تغذية','سجّلي أكلك وشوفي أرقامك','nutrition','nutrition'],
      ['market','السوق','منتجات د. أمنية','market','market']
    ]],
    ['حركة','Movement',[
      ['fitness','رياضة','برامج وتمارين وتقدّم','fitness','fitness']
    ]],
    ['تعلّم','Learn',[
      ['education','تثقيف صحي','مقالات قصيرة بمصادر','education','edu'],
      ['assistant','المساعد','أسئلة وأجوبة محلية','assistant','assistant'],
      ['conditions','تغذية حسب الحالة','سكري، ضغط، كوليسترول، تكيس','nutrition','nutrition']
    ]],
    ['المتابعة','Follow-up',[
      ['myplan','خطتي الشاملة','٤ أسابيع أكل وحركة','doc','nutrition'],
      ['notify','التنبيهات','تذكير المية والدوا','assistant','assistant'],
      ['follow','متابعتي','كودك وحالة متابعتك','heart','plans'],
      ['plans','خطط المتابعة', L('السعر تحدده د. أمنية','Price set by Dr. Omnia'),'heart','plans']
    ]],
    ['حسابي','Account',[
      ['profile','حسابي','الثيم واللغة والبيانات','profile','assistant']
    ]]
  ];
  function more(){
    const flat = MENU.flatMap(([g,gen,items]) => items.map(it => ({g,gen,it})));
    const q = MQ.trim().toLowerCase();
    const hits = q ? flat.filter(x => (x.it[1]+' '+x.it[2]).toLowerCase().includes(q)) : null;
    const itemHtml = (it) => {
      const [to,label,sub,ic,tone] = it;
      return `<div class="menu-item tone-${tone}" data-act="nav" data-to="${to}">
        <div class="mi">${icon(ic)}</div><div><b>${label}</b><small>${sub}</small></div><div class="chev">›</div></div>`;
    };
    return `${pageHead(L('القايمة','Menu'), L('كل الأقسام والأدوات في مكان واحد.','Every section and tool in one place.'))}
      <div class="field menu-search"><input id="menuSearch" value="${esc(MQ)}" placeholder="${L('دوّري على قسم أو أداة…','Search a section or tool…')}" data-act="menuSearch"></div>
      ${hits ? `<div class="menu-group"><h3>${L('نتيجة البحث','Results')}</h3>${hits.map(x=>itemHtml(x.it)).join('') || `<div class="empty">${L('مفيش نتيجة — جرّبي كلمة تانية.','No match — try another word.')}</div>`}</div>`
        : MENU.map(([g,gen,items]) => `<div class="menu-group"><h3>${L(g,gen)}</h3>${items.map(itemHtml).join('')}</div>`).join('')}`;
  }

  /* ---------- on-demand data packs ---------- */
  const PACKS = { foods:'pack-foods.js', content:'pack-content.js' };
  const ROUTE_PACK = { nutrition:'foods', market:'foods', education:'content', article:'content', assistant:'content' };
  window.__loaded = window.__loaded || {};
  window.__loading = window.__loading || {};
  function needPack(name){
    if (!name || window.__loaded[name]) return true;
    if (!window.__loading[name]){
      window.__loading[name] = true;
      const sc = document.createElement('script');
      sc.src = PACKS[name];
      sc.onload = () => { window.__loaded[name] = true; render(); };
      sc.onerror = () => { window.__loading[name] = false; toast(L('البيانات مش راضية تحمّل — جرّبي تحديث الصفحة.','The data would not load — try refreshing.')); };
      document.head.appendChild(sc);
    }
    return false;
  }
  function loadingCard(){
    return `<div class="card"><div class="empty"><b>${L('بيجهّز البيانات…','Loading data…')}</b>${L('ثانية واحدة.','One moment.')}</div></div>`;
  }

  /* ---------- router ---------- */
  const ROUTES = {
    home, more, plans:()=>Views.plans(), report:()=>Views.report(), codes:()=>Views.codes(),
    book:()=>Views.book(), why:()=>Views.why(), conditions:()=>Views.conditions(), follow:()=>Views.follow(), tools:()=>Views.tools(), myplan:()=>Views.myplan(), notify:()=>Views.notify(),
    admin:()=>Views.admin(), profile:()=>Views.profile(), health:()=>Views.health(),
    nutrition:()=>Views.nutrition(), fitness:()=>Views.fitness(), market:()=>Views.market(),
    education:()=>Views.education(), assistant:()=>Views.assistant(), telehealth:()=>Views.telehealth(),
    community:()=>Views.community()
  };

  window.applyTheme = function(t){
    document.documentElement.dataset.theme = t || 'light';
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta){ const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); if (bg) meta.setAttribute('content', bg); }
  };
  window.Actions = window.Actions || {};
  window.Actions.menuSearch = function(el){ MQ = el.value; render(); const i=document.getElementById('menuSearch'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } };
  window.go = function(hash){ location.hash = hash; };
  window.render = function(){
    if (!Nova.state.onboarded){ renderOnboarding(); return; }
    if (window.Lock && Lock.needed()){ renderLock(); return; }
    const raw = (location.hash||'#/home').replace(/^#\/?/,'');
    const [route, param] = raw.split('/');
    const app = document.getElementById('app');
    let body;
    if (route === 'article') body = Views.article(param);
    else if (route === 'cond') body = Views.cond(param);
    else if (route === 'tool') body = Views.tool(param);
    else if (route === 'program') body = Views.program(param);
    else body = (ROUTES[route] || home)();
    const active = route || 'home';
    app.innerHTML = `<div class="shell">${navDesktop(active)}
      <div>
        <header class="topbar">
          <div class="brand">${brandMark()}<div>Novia<span class="sub">${L('صحتك على طريقتك','YOUR HEALTH, YOUR WAY')}</span></div></div>
          <div class="spacer"></div>
          <button class="icon-btn" data-act="setLang" data-k="${Nova.state.lang==='en'?'ar':'en'}">${Nova.state.lang==='en'?'ع':'EN'}</button>
          <a href="#/profile" class="icon-btn avatar">${esc(((Nova.profile()||{}).name||'N').slice(0,1).toUpperCase())}</a>
        </header>
        <main>${body}</main>
        ${navMobile(active)}
      </div></div>`;
    app.hidden = false;
    if (window.animateNumbers) animateNumbers();
    if (window.__restoreScroll){ window.scrollTo(0, window.__restoreScroll); window.__restoreScroll = 0; }
  };

  /* ---------- events ---------- */
  document.addEventListener('click', function(e){
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'nav'){ e.preventDefault(); window.scrollTo(0,0); go('#/'+el.dataset.to); return; }
    if (act === 'closeModal'){ closeModal(); return; }
    if (act === 'modal'){ const m = (window.modals||{})[el.dataset.m]; if (m) openModal(m()); return; }
    if (el.tagName === 'FORM') return; // handled on submit
    const fn = window.Actions[act];
    if (fn){ e.preventDefault(); fn(el.dataset.k || el.dataset.t || el.dataset.i, el, e); }
  });
  document.addEventListener('submit', function(e){
    const form = e.target.closest('form[data-act]');
    if (!form) return;
    e.preventDefault();
    const fn = window.Actions[form.dataset.act];
    if (fn) fn(form, e);
  });
  document.addEventListener('change', function(e){
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'FORM') return;
    if (['shopToggle'].includes(el.dataset.act)) {
      const fn = window.Actions[el.dataset.act]; if (fn) fn(el, e);
    }
  });
  document.addEventListener('input', function(e){
    if (e.target.dataset.act === 'foodSearch'){ window.Actions.foodSearch(e.target); }
  });
  window.addEventListener('hashchange', ()=>{ window.scrollTo(0,0); render(); });

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', function(){
    Nova.load();
    if (window.Region) Region.applyFoods();
    applyTheme(Nova.state.theme || 'light');
    const lang = Nova.state.lang || 'ar';
    document.documentElement.lang = lang==='en'?'en':'ar';
    document.documentElement.dir = lang==='en'?'ltr':'rtl';
    setTimeout(()=>{ const s = document.getElementById('splash'); if (s) s.classList.add('hide'); }, 500);
    if (window.Notif){ Notif.tick(); setInterval(()=>Notif.tick(), 60000); }
    render();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
  });
})();
