/* Novia — "My whole plan": 4 weeks from the food table + programs. Week 1 free, rest need an active follow-up. */
(function(){
  const P = () => Nova.profile();
  const FOODS = () => (window.NOVA_FOODS || []);
  const PROGS = () => (window.NOVA_PROGRAMS || []);
  const DAYS_AR = ['السبت','الحد','الاتنين','التلات','الأربع','الجمعة','السبت'];
  const DAYS_EN = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
  const MEALS = [['breakfast', () => L('فطار','Breakfast')],['lunch', () => L('غدا','Lunch')],['dinner', () => L('عشا','Dinner')],['snack', () => L('سناك','Snack')]];

  function idxFor(week, day, mi, pool){
    if (!pool.length) return null;
    return pool[(week*17 + day*7 + mi*5) % pool.length];
  }
  function dayMeals(week, day){
    const F = FOODS();
    const tg = target() || 2000;
    const share = { breakfast:0.25, lunch:0.35, dinner:0.25, snack:0.15 };
    return MEALS.map(([key, label], mi) => {
      const pool = F.map((f,i)=>({f,i})).filter(x => (x.f.meals||[]).includes(key));
      if (!pool.length) return { key, label:label(), f:F[0], i:0 };
      const want = tg * share[key];
      const near = pool.slice().sort((a,b)=>Math.abs(a.f.kcal-want)-Math.abs(b.f.kcal-want)).slice(0,4);
      const pick = near[(week*7 + day + mi) % near.length];
      return { key, label:label(), f:pick.f, i:pick.i };
    });
  }
  function dayWorkout(week, day){
    const progs = PROGS(); if (!progs.length) return null;
    const prog = progs[0];
    if (day === 6) return null; // rest day
    return prog.days[(week + day) % prog.days.length];
  }
  function target(){
    const p = P(); const w = (p.data.weights||[]).slice(-1)[0];
    if (!p || !w || !p.heightCm || !p.birthYear) return null;
    const age = new Date().getFullYear() - p.birthYear;
    const bmr = 10*w.kg + 6.25*p.heightCm - 5*age + (p.sex === 'male' ? 5 : -161);
    const act = {sed:1.2, light:1.375, mod:1.55, high:1.725}[p.activityLevel || 'light'] || 1.375;
    let kcal = bmr * act;
    const goal = (p.goals||[])[0];
    if (goal === 'lose') kcal -= 400;
    if (goal === 'gain' || goal === 'muscle') kcal += 300;
    return Math.round(kcal/10)*10;
  }
  function active(){ const s = window.Follow && Follow.status(); return !!(s && s.active); }

  function weekCard(wk, unlocked){
    const tg = target();
    const days = [];
    for (let d=0; d<7; d++){
      const meals = dayMeals(wk, d);
      const tot = meals.reduce((a,m)=>a + m.f.kcal, 0);
      const wo = dayWorkout(wk, d);
      days.push(`<details class="accordion" style="margin-bottom:8px">
        <summary><span>${L(DAYS_AR[d], DAYS_EN[d])} · ${num(Math.round(tot))} ${L('سعرة','kcal')}${wo? ' · '+L('تمرين','workout'):''}</span></summary>
        <div class="acc-body">
          <div class="list">${meals.map(m=>`<div class="item"><div class="grow"><b>${m.label}</b><small>${esc(L(m.f.ar,m.f.en))} — ${esc(L(m.f.uAr,m.f.uEn))}</small></div>
            <button class="btn sm" data-act="pickFood" data-i="${m.i}">${icon('plus')} ${L('ضيفي','Add')}</button></div>`).join('')}</div>
          ${wo? `<div class="notice info" style="margin-top:10px">${L('تمرين النهاردة','Today’s workout')}: <b style="color:inherit">${esc(L(wo.ar,wo.en))}</b> — ${esc((wo.ex||[]).length)} ${L('تمرين','exercises')} · <a href="#/fitness">${L('افتحي الرياضة','Open fitness')}</a></div>` : `<div class="small" style="margin-top:8px">${L('يوم راحة أو مشي خفيف.','Rest day or a light walk.')}</div>`}
        </div></details>`);
    }
    return `<div class="card" style="margin-bottom:12px">
      <div class="row between"><h3 style="margin:0">${L('الأسبوع ','Week ')+num(wk+1)}</h3>
        ${wk===0? `<span class="pill info">${L('مفتوح للكل','Open for everyone')}</span>` : (unlocked? `<span class="pill ok">${L('مفتوح','Unlocked')}</span>` : `<span class="pill mute">${L('مقفول','Locked')}</span>`)}</div>
      ${unlocked? days.join('') : `<div class="empty">${L('الأسبوع ده بيفتح لما متابعتك تتفعّل بكود من صاحبة التطبيق.','This week opens when your follow-up is activated with a code from the app owner.')}
        <div style="margin-top:10px"><a class="btn primary" href="#/follow">${L('عندي كود تفعيل','I have a code')}</a></div></div>`}
      ${unlocked && tg? `<p class="small" style="margin-top:6px">${L('هدفك التقديري في اليوم','Your estimated daily target')}: ${num(tg)} ${L('سعرة','kcal')} — ${L('الأرقام تقديرية','estimates')}</p>`:''}
    </div>`;
  }

  window.Views.myplan = function(){
    const ok = active();
    const weeks = [0,1,2,3].map(w => weekCard(w, w === 0 || ok));
    return `${pageHead(L('خطتي الشاملة','My whole plan'), L('٤ أسابيع: أكل وحركة، على أرقامك انتي.','Four weeks of food and movement, built on your own numbers.'))}
      <div class="notice info">${L('أول أسبوع مفتوح للكل — تجربة محلية. الأسابيع ٢ و٣ و٤ بتفتح لما متابعتك تتفعّل بكود من د. أمنية.','Week 1 is open to everyone — a local trial. Weeks 2, 3 and 4 open when your follow-up is activated with a code from Dr. Omnia.')}</div>
      <div class="notice warn" style="margin-top:10px">${L('الخطة دي مقترح تعليمي مبني على أرقامك المسجلة وعلى تقديرات جدول الأكل. مش خطة علاج، ومش مخصوصة لحالة مرضية.','This plan is an educational suggestion built on your logged numbers and estimates from the food table. It is not a treatment plan and not tailored to a medical condition.')}</div>
      ${!ok? `<div class="card" style="margin-top:12px"><div class="row between"><div><b>${L('متابعتك مش مفعّلة','Your follow-up is not active')}</b>
        <div class="small">${L('٢٥٠ جنيه بدل ٣٥٠ للشهر — والتفعيل بكود بعد الاتفاق على واتساب.','250 instead of 350 EGP a month — activated with a code after agreeing on WhatsApp.')}</div></div></div>
        <div class="row" style="margin-top:10px;gap:8px"><a class="btn primary" href="#/book">${L('احجزي متابعة','Book a follow-up')}</a><a class="btn" href="#/follow">${L('عندي كود','I have a code')}</a></div></div>`:''}
      <div style="margin-top:12px">${weeks.join('')}</div>
      <div class="card"><h3 style="margin:0 0 6px">${L('مراجعة نهاية كل أسبوع','End-of-week review')}</h3>
        <p class="small">${L('شوفي الوزن والمحيط والأكل المسجل في «صحتي» و«تغذية»، وعدّلي الأسبوع اللي بعده على أساسهم.','Check weight, waist and logged food in My Health and Nutrition, then adjust the next week from them.')}</p>
        <div class="row" style="margin-top:10px;gap:8px"><a class="btn sm" href="#/health">${L('صحتي','My Health')}</a><a class="btn sm" href="#/nutrition">${L('تغذية','Nutrition')}</a><a class="btn sm" href="#/report">${L('تقريري','My report')}</a></div>
      </div>`;
  };
})();
