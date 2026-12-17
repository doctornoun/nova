/* Novia — nutrition by condition (general education only, no treatment claims) */
(function(){
  const C = () => (window.NOVIA_CONDITIONS || []);
  const FOODS = () => (window.NOVA_FOODS || []);
  const TONES = ['health','nutrition','fitness','edu','market','assistant','report','plans','tools'];

  function norm(s){
    return (s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
  }
  function core(s){
    return norm(s).replace(/(مطبوخه|مطبوخ|مشويه|مشوي|مسلوقه|مسلوق|خضراء|خضرا|بالفرن)/g,'').replace(/\s+/g,' ').trim();
  }
  function findIdx(name){
    const F = FOODS(); if (!F.length) return -1;
    const n = core(name);
    let i = F.findIndex(f => core(f.ar) === n);
    if (i >= 0) return i;
    i = F.findIndex(f => { const c = core(f.ar); return c && (c.indexOf(n) >= 0 || n.indexOf(c) >= 0); });
    return i;
  }
  function addBtn(name){
    const i = findIdx(name);
    if (i >= 0) return `<button class="btn sm" data-act="pickFood" data-i="${i}">${icon('plus')} ${L('ضيفي لليوم','Add')}</button>`;
    return `<span class="small" style="opacity:.7">${L('مش في جدول الأكل — تتسجل يدوي','not in the food table — log it by hand')}</span>`;
  }
  function listCard(title, items, note){
    if (!items || !items.length) return '';
    return `<div class="card" style="margin-bottom:12px">
      <h3 style="margin:0 0 4px">${title}</h3>
      ${note? `<p class="small" style="margin:0 0 10px">${note}</p>`:''}
      ${items.map(n=>`<div class="item"><div class="grow"><b>${esc(n)}</b></div>${addBtn(n)}</div>`).join('')}
    </div>`;
  }
  function sampleDay(sd){
    if (!sd) return '';
    const names = [['breakfast',L('فطار','Breakfast')],['lunch',L('غدا','Lunch')],['dinner',L('عشا','Dinner')],['snack',L('سناك','Snack')]];
    let kcal = 0, matched = 0, total = 0;
    const rows = names.filter(([k])=>sd[k] && sd[k].length).map(([k,label])=>{
      const chips = sd[k].map(n=>{
        total++;
        const i = findIdx(n);
        const ok = i >= 0;
        if (ok){ matched++; kcal += FOODS()[i].kcal; }
        return `<span class="pill mute">${esc(n)}${ok? '': ' ·'}</span>`;
      }).join(' ');
      return `<div style="margin-bottom:10px"><b>${label}</b><div class="row wrap" style="gap:6px;margin-top:6px">${chips}</div></div>`;
    }).join('');
    const full = matched === total && total > 0;
    const sumLine = total === 0 ? '' : (full
      ? L(`المجموع التقديري لليوم: حوالي ${num(kcal)} سعرة — ده تقدير من جدول الأكل، وبيتغير حسب الزيت والملح والكمية.`,
          `Rough day total: about ${num(kcal)} kcal — an estimate from the food table; oil, salt and portion size change it.`)
      : L(`المجموع مش كامل: ${num(matched)} من ${num(total)} أصناف موجودة في جدول الأكل، فالمجموع الحقيقي أعلى من ${num(kcal)} سعرة. الأرقام تقديرية.`,
          `Partial total: ${num(matched)} of ${num(total)} items are in the food table, so the real total is above ${num(kcal)} kcal. Numbers are estimates.`));
    return `<div class="card" style="margin-bottom:12px">
      <h3 style="margin:0 0 8px">${L('يوم نموذجي','A sample day')}</h3>
      ${rows}
      ${sumLine? `<div class="notice info" style="margin-top:4px">${sumLine}</div>`:''}
      <p class="small" style="margin:8px 0 0">${L('ده مثال للشكل العام، مش وصفة ثابتة. الكميات بتتظبط على وزنك وحالتك مع دكتورك.','This is an example of the general shape, not a fixed prescription. Amounts are set for your weight and case with your doctor.')}</p>
    </div>`;
  }

  window.Views.conditions = function(){
    const list = C();
    return `${pageHead(L('تغذية حسب الحالة','Nutrition by condition'), L('أكل بيساعد في كل حالة — توعية عامة بس.','Food that helps with each condition — general education only.'))}
      <div class="notice warn">${L('الصفحات دي توعية عامة، مش تشخيص ولا خطة علاج. خطتك بتتحدد مع دكتورك.','These pages are general education, not diagnosis or a treatment plan. Your plan is set with your doctor.')}</div>
      <div class="field" style="margin-top:12px"><input id="condSearch" placeholder="${L('دوّري على حالة… مثال: سكري، ضغط، تكيس','Search a condition… e.g. sugar, pressure, PCOS')}" data-act="condSearch"></div>
      <div id="condGrid" class="grid g2">
        ${list.map((c,i)=>`<a class="card tone-${TONES[i%TONES.length]} cond-card" href="#/cond/${c.id}" style="margin-bottom:10px;display:block">
          <b style="font-size:16px">${esc(L(c.name_ar,c.name_en))}</b>
          <p class="small" style="margin:6px 0 0;opacity:.85">${esc((c.summary_ar||'').split('\n')[0])}</p>
        </a>`).join('')}
      </div>
      <div id="condEmpty" class="empty" hidden>${L('مفيش حالة بالاسم ده.','No condition by that name.')}</div>
      <div class="card" style="margin-top:4px">
        <h3 style="margin:0 0 6px">${L('حالتك مش في القايمة؟','Your case not listed?')}</h3>
        <p class="small">${L('اكتبي حالتك في ملاحظات الحجز، ونتكلم عليها في المتابعة.','Write it in the booking notes and we will talk about it in the follow-up.')}</p>
        <a class="btn primary block" style="margin-top:8px" href="#/book">${L('احجزي متابعة','Book a follow-up')}</a>
      </div>`;
  };

  window.Views.cond = function(id){
    const c = C().find(x => x.id === id);
    if (!c) return `${pageHead(L('الحالة مش موجودة','Condition not found'), L('يمكن اللينك قديم.','The link may be old.'))}<a class="btn" href="#/conditions">${L('رجوعي للقايمة','Back to the list')}</a>`;
    const isKidney = c.id === 'ckd' || c.id === 'kidney_stones';
    const en = Nova.state.lang === 'en';
    return `<a class="btn sm ghost" href="#/conditions" style="margin-bottom:10px">‹ ${L('كل الحالات','All conditions')}</a>
      ${pageHead(esc(en && c.name_en? c.name_en : c.name_ar), L('توعية عامة — مش خطة علاج','General education — not a treatment plan'))}
      ${en? `<div class="notice info">${L('','This page is written in Arabic only for now.')}</div>`:''}
      <div class="card tone-${TONES[(C().findIndex(x=>x.id===c.id))%TONES.length]}" style="margin-bottom:12px">
        ${(c.summary_ar||'').split('\n').filter(Boolean).map(p=>`<p style="margin:0 0 8px">${esc(p)}</p>`).join('')}
      </div>
      <div class="notice warn">${L('ده توعية عامة، مش خطة علاج، وخطتك بتتحدد مع دكتورك.','This is general education, not a treatment plan; your plan is set with your doctor.')}</div>
      ${isKidney? `<div class="notice bad" style="margin-top:10px"><b style="color:inherit">${L('انتباه: ','Careful: ')}</b>${L('في أمراض الكلى البوتاسيوم والفوسفور والسوائل ممكن تكون خطيرة. ممنوع تعملي دايت لوحدك — لازم دكتور كلى يحدد الكميات.','With kidney disease, potassium, phosphorus and fluids can be dangerous. Never diet on your own — a kidney doctor must set the amounts.')}</div>`:''}
      <div style="margin-top:12px">
        ${listCard(L('كلي أكتر','Eat more'), c.eat_more_ar)}
        ${listCard(L('باعتدال — مش كل يوم','In moderation'), c.moderate_ar, L('دي مش ممنوعة، بس الكمية والتكرار بيفرقوا.','Not banned, but amount and frequency matter.'))}
        ${listCard(L('قللي منها','Cut down'), c.avoid_ar)}
      </div>
      ${sampleDay(c.sample_day_ar)}
      ${(c.tips_ar||[]).length? `<div class="card" style="margin-bottom:12px"><h3 style="margin:0 0 8px">${L('نصايح عملية','Practical tips')}</h3>
        <ul style="margin:0;padding-inline-start:18px">${c.tips_ar.map(t=>`<li class="small" style="margin-bottom:6px">${esc(t)}</li>`).join('')}</ul></div>`:''}
      ${(c.red_flags_ar||[]).length? `<div class="card tone-health" style="margin-bottom:12px"><h3 style="margin:0 0 8px">${L('علامات محتاجة دكتور','Signs that need a doctor')}</h3>
        <ul style="margin:0;padding-inline-start:18px">${c.red_flags_ar.map(t=>`<li class="small" style="margin-bottom:6px">${esc(t)}</li>`).join('')}</ul>
        <p class="small" style="margin:10px 0 0">${L('لو حصلت حاجة من دي، كلمي دكتورك. وفي خطر على الحياة اتكلمي ١٢٣ فورًا.','If any of these happens, call your doctor. In a life-threatening emergency call 123 now.')}</p></div>`:''}
      ${(c.sources||[]).length? `<div class="row wrap" style="gap:6px;margin-bottom:12px"><span class="small">${L('المصادر:','Sources:')}</span>${c.sources.map(s=>`<span class="pill mute">${esc(s)}</span>`).join('')}</div>`:''}
      <div class="card">
        <h3 style="margin:0 0 6px">${L('عايزة خطة على حالتك؟','Want a plan for your case?')}</h3>
        <p class="small" style="margin:0 0 10px">${L('٢٥٠ جنيه بدل ٣٥٠ — خطة على أكلك ومتابعة أسبوعية.','250 instead of 350 EGP — a plan on your own food and a weekly follow-up.')}</p>
        <a class="btn primary block" href="#/book">${L('احجزي متابعة','Book a follow-up')}</a>
      </div>`;
  };

  Object.assign(window.Actions, {
    condSearch(el){
      const q = norm(el.value);
      const cards = [...document.querySelectorAll('#condGrid .cond-card')];
      let shown = 0;
      cards.forEach(c=>{
        const hit = !q || norm(c.textContent).indexOf(q) >= 0;
        c.hidden = !hit; if (hit) shown++;
      });
      const empty = document.getElementById('condEmpty');
      if (empty) empty.hidden = shown > 0;
    }
  });
})();
