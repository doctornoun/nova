/* NOVA WELLNESS — Nutrition module */
(function(){
  const P = () => Nova.profile();
  let TAB = 'today', Q = '';

  /* --- target estimate (Mifflin-St Jeor) --- */
  function target(){
    const p = P(); const w = Nova.latestWeight();
    if (!p || !w || !p.heightCm || !p.birthYear) return null;
    const age = new Date().getFullYear() - p.birthYear;
    const bmr = 10*w.kg + 6.25*p.heightCm - 5*age + (p.sex === 'male' ? 5 : -161);
    const act = {sed:1.2, light:1.375, mod:1.55, high:1.725}[p.activityLevel || 'light'] || 1.375;
    let kcal = bmr * act;
    const goal = (p.goals || [])[0];
    if (goal === 'lose') kcal -= 400;
    if (goal === 'gain' || goal === 'muscle') kcal += 300;
    kcal = Math.round(kcal/10)*10;
    const protein = Math.round(w.kg * (goal === 'muscle' ? 1.6 : 1.2));
    const fat = Math.round(kcal*0.28/9);
    const carbs = Math.max(60, Math.round((kcal - protein*4 - fat*9)/4));
    return {bmr:Math.round(bmr), kcal, protein, fat, carbs, age, act};
  }

  function todayView(){
    const t = Nova.dayTotals(); const tg = target();
    const meals = Nova.todayMeals();
    const goalK = tg ? tg.kcal : 2000;
    const pct = Math.min(100, Math.round(t.kcal/goalK*100));
    const macro = (label, val, goal, unit) => `
      <div><div class="row between small"><span>${label}</span><span>${num(Math.round(val))}${goal? ' / '+num(goal):''} ${unit}</span></div>
      <div class="bar" style="margin-top:5px"><i style="width:${goal? Math.min(100, Math.round(val/goal*100)) : 0}%"></i></div></div>`;
    return `
      <div class="card grad">
        <div class="row between"><div><div class="small">${L('النهاردة','Today')}</div>
          <div style="font-size:1.9rem;font-weight:800;letter-spacing:-.02em">${num(Math.round(t.kcal))} <small style="font-size:.8rem;color:var(--silver-dim)">${L('سعرة','kcal')}</small></div>
          <div class="small">${tg? L('الهدف التقديري '+num(tg.kcal)+' سعرة','Estimated target '+num(tg.kcal)+' kcal') : L('حددي هدفك من «هدفي»','Set your target in “My target”')}</div></div>
          <div class="ring" style="--p:${pct}"><div>${num(pct)}%</div></div></div>
        <div class="macro" style="margin-top:14px">
          ${macro(L('بروتين','Protein'), t.p, tg? tg.protein:null, 'g')}
          ${macro(L('كارب','Carbs'), t.c, tg? tg.carbs:null, 'g')}
          ${macro(L('دهون','Fat'), t.f, tg? tg.fat:null, 'g')}
        </div>
      </div>
      <div class="row" style="margin:12px 0"><button class="btn primary" data-act="modal" data-m="meal">${L('سجّلي أكل','Log a meal')}</button>
        <button class="btn" data-act="nav" data-to="report">${L('تقريري','My report')}</button></div>
      <div class="card">
        <h3>${L('أكل النهاردة','Today’s food')}</h3>
        <div class="list" style="margin-top:10px">
          ${meals.length? meals.map((m,i)=>`<div class="item"><div class="grow"><b>${esc(m.name)}</b><small>${esc(m.meal)} · ${num(m.units)} × ${esc(m.portion)}</small></div>
            <span class="num">${num(Math.round(m.kcal))}</span>
            <button class="icon-btn" data-act="delMeal" data-i="${i}">${icon('trash')}</button></div>`).join('') : `<div class="empty"><b>${L('مفيش أكل مسجل','Nothing logged')}</b>${L('ابدئي بوجبة الفطار.','Start with breakfast.')}</div>`}
        </div>
      </div>
      <div class="local-note">${icon('lock')}<span>${L('كل اللي بتسجليه بيتخزن على جهازك، ومش بيتبعت لحد.','Everything you log stays on your device and is not sent anywhere.')}</span></div>`;
  }

  const CATS = [['all',L('الكل','All')],['legumes',L('بقوليات','Legumes')],['grains_bread',L('نشويات وخبز','Grains & bread')],['vegetables',L('خضار','Vegetables')],['protein',L('بروتين','Protein')],['dairy',L('ألبان','Dairy')],['fruits',L('فواكه','Fruits')],['nuts_fats',L('مكسرات ودهون','Nuts & fats')],['sweets',L('حلويات','Sweets')],['drinks',L('مشروبات','Drinks')],['street_food',L('أكل الشارع','Street food')],['soups',L('شوربات','Soups')]];
  let FC = 'all', AQ = '';

  function foodList(){
    const list = NOVA_FOODS.map((f,i)=>({f,i})).filter(x=>{
      if (FC !== 'all' && x.f.cat !== FC) return false;
      if (!Q) return true;
      const q = Q.toLowerCase();
      return x.f.ar.toLowerCase().includes(q) || x.f.en.toLowerCase().includes(q);
    }).slice(0, 60);
    return `<div class="card">
      <div class="field"><input id="foodSearch" value="${esc(Q)}" placeholder="${L('دوّري على أكل… (فول، رز، فراخ)','Search food… (ful, rice, chicken)')}" data-act="foodSearch"></div>
      <div class="chips" style="margin-bottom:10px">${CATS.map(([k,v])=>`<button class="chip ${FC===k?'on':''}" data-act="fCat" data-k="${k}">${v}</button>`).join('')}</div>
      <div class="list">
        ${list.map(x=>`<div class="item"><div class="thumb tone-${catTone(x.f.cat)}">${foodIcon(x.f.cat)}</div><div class="grow"><b>${esc(L(x.f.ar,x.f.en))}</b>
          <small>${esc(L(x.f.uAr,x.f.uEn))}${x.f.g? ' · '+num(x.f.g)+' '+L('جم','g'):''} · ${num(x.f.kcal)} ${L('سعرة','kcal')} · ${L('بروتين','P')} ${num(x.f.p)}g · ${L('ألياف','Fibre')} ${num(x.f.fib)}g${x.f.na!=null? ' · '+L('صوديوم','Na')+' '+num(x.f.na)+'mg':''}</small></div>
          <button class="btn sm primary" data-act="pickFood" data-i="${x.i}">${L('إضافة','Add')}</button></div>`).join('') || `<div class="empty">${L('مفيش نتيجة — جرّبي كلمة تانية أو سجّلي يدوي.','No match — try another word or add it manually.')}</div>`}
      </div>
      <p class="small" style="margin-top:10px">${L('الأرقام تقديرية للحصة المذكورة، وبتتغير حسب الطبخ والزيت والملح.','Values are estimates for the portion shown and vary with cooking, oil and salt.')}</p>
      <div class="row" style="margin-top:8px"><button class="btn" data-act="modal" data-m="custom">${L('أكلة مش موجودة؟ سجّليها يدوي','Not listed? Add it manually')}</button></div>
    </div>`;
  }

  function targetView(){
    const p = P(); const tg = target();
    const levels = [['sed',L('قاعدة أغلب اليوم','Mostly sitting')],['light',L('حركة خفيفة','Light activity')],['mod',L('حركة متوسطة','Moderate')],['high',L('حركة عالية','Very active')]];
    const goals = [['lose',L('خسارة وزن','Lose weight')],['keep',L('الحفاظ على الوزن','Maintain')],['gain',L('زيادة وزن','Gain weight')],['muscle',L('بناء عضل','Build muscle')]];
    return `<div class="card">
      <h3>${L('بياناتك','Your details')}</h3>
      <div class="grid g2">
        <div class="field"><label>${L('الطول (سم)','Height (cm)')}</label><input type="number" id="hHeight" value="${p.heightCm||''}" min="120" max="220"></div>
        <div class="field"><label>${L('سنة الميلاد','Birth year')}</label><input type="number" id="hBirth" value="${p.birthYear||''}" min="1930" max="2020"></div>
      </div>
      <div class="field"><label>${L('مستوى الحركة','Activity level')}</label>
        <select id="hAct">${levels.map(([k,v])=>`<option value="${k}" ${p.activityLevel===k?'selected':''}>${v}</option>`).join('')}</select></div>
      <div class="field"><label>${L('هدفك','Your goal')}</label>
        <div class="chips">${goals.map(([k,v])=>`<button class="chip ${(p.goals||[])[0]===k?'on':''}" data-act="setGoal" data-k="${k}">${v}</button>`).join('')}</div></div>
      <button class="btn primary" data-act="saveTarget">${L('احسبي هدفي','Calculate my target')}</button>
      ${tg? `<hr class="sep"><div class="grid g4">
        ${statCard(L('الهدف اليومي','Daily target'), num(tg.kcal), L('سعرة تقديرية','estimated kcal'), 'info')}
        ${statCard(L('بروتين','Protein'), num(tg.protein)+'g', L('يوميًا','per day'), 'ok')}
        ${statCard(L('كارب','Carbs'), num(tg.carbs)+'g', L('يوميًا','per day'), 'ok')}
        ${statCard(L('دهون','Fat'), num(tg.fat)+'g', L('يوميًا','per day'), 'ok')}
      </div>
      <p class="small" style="margin-top:10px">${L('دي أرقام تقديرية محسوبة من بياناتك (معادلة Mifflin-St Jeor) — مش وصفة ولا خطة علاجية. لو عندك حالة صحية، الهدف بيتحدد مع دكتور.','These are estimates from your data (Mifflin-St Jeor equation) — not a prescription or a treatment plan. With a health condition, the target is set with a doctor.')}</p>`
      : `<p class="small" style="margin-top:10px">${L('محتاجة الطول والوزن وسنة الميلاد عشان نحسب.','Height, weight and birth year are needed.')}</p>`}
    </div>`;
  }

  function swapsView(){
    const chosen = AQ ? NOVA_FOODS.find(f=>f.id===AQ) : null;
    const pool = NOVA_FOODS.filter(f=>{
      if (!Q) return true;
      const q = Q.toLowerCase();
      return f.ar.toLowerCase().includes(q) || f.en.toLowerCase().includes(q);
    }).slice(0, 12);
    if (chosen){
      const alt = NOVA_ALT[chosen.id] || {items:[]};
      return `<button class="btn sm" data-act="altBack" style="margin-bottom:10px">← ${L('بدائل تانية','Other foods')}</button>
        <div class="card"><h3>${esc(L(chosen.ar,chosen.en))}</h3>
          <p class="small">${esc(chosen.uAr)} · ${num(chosen.kcal)} ${L('سعرة','kcal')}</p>
          ${alt.items.length? `<div class="list" style="margin-top:10px">${alt.items.map(i=>`<div class="item"><div class="grow"><b>${esc(i.ar)}</b><small>${esc(i.portion)} · ${num(i.kcal)} ${L('سعرة','kcal')}</small></div>
            <span class="pill ${i.diff<=0?'ok':'warn'}">${i.diff>0?'+':''}${num(i.diff)}</span></div>`).join('')}</div>`
            : `<div class="empty">${L('مفيش بدائل مسجلة للأكلة دي','No alternatives recorded for this food')}</div>`}
          <p class="small" style="margin-top:10px">${L('البدائل مرتبة بالأقرب في السعرات للحصة. الفرق بالسالب يعني أقل سعرات.','Alternatives are the closest in calories per portion; a negative difference means fewer calories.')}</p>
        </div>`;
    }
    return `<div class="card">
      <div class="field"><input id="foodSearch" value="${esc(Q)}" placeholder="${L('دوّري على أكلة تشوفي بدائلها','Search a food to see alternatives')}" data-act="foodSearch"></div>
      <div class="list">${pool.map(f=>`<div class="item"><div class="grow"><b>${esc(L(f.ar,f.en))}</b><small>${esc(f.uAr)} · ${num(f.kcal)} ${L('سعرة','kcal')}</small></div>
        <button class="btn sm" data-act="altPick" data-id="${f.id}">${L('بدائل','Alternatives')}</button></div>`).join('')}</div>
      <p class="small" style="margin-top:10px">${L('البدائل اقتراحات تعليمية. لو عندك حساسية أو حالة معينة، راجعي دكتور التغذية.','Alternatives are educational suggestions. With an allergy or a condition, check with a dietitian.')}</p>
    </div>`;
  }

  const DAYS_AR = ['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
  const DAYS_EN = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
  const MEALS = [['breakfast',L('فطار','Breakfast')],['lunch',L('غدا','Lunch')],['dinner',L('عشا','Dinner')],['snack',L('سناك','Snack')]];
  function planFor(day){
    return MEALS.map(([key,label],mi)=>{
      const pool = NOVA_FOODS.filter(f=>(f.meals||[]).includes(key));
      const f = pool.length ? pool[(day*3 + mi*5) % pool.length] : NOVA_FOODS[0];
      return {key, label, f};
    });
  }

  function weekPlan(){
    return `<div class="card"><div class="row between"><h3>${L('خطة أسبوعية نموذجية','A sample week')}</h3><span class="pill info">${L('تقديرية','Estimate')}</span></div>
      <p class="small">${L('خطة عامة للتعليم، مبنية على أكل مصري بكميات البيت. مش خطة علاجية ومش مخصوصة لحالتك.','A general educational plan built on Egyptian food in household portions. Not a treatment plan and not tailored to your condition.')}</p>
      ${DAYS_AR.map((d,i)=>{
        const meals = planFor(i);
        const tot = meals.reduce((a,m)=>a + m.f.kcal, 0);
        return `<details class="accordion" style="margin-bottom:8px"><summary><span>${L(d, DAYS_EN[i])} · ${num(Math.round(tot))} ${L('سعرة','kcal')}</span></summary>
          <div class="acc-body"><div class="list">${meals.map(m=>`<div class="item"><div class="grow"><b>${m.label}</b><small>${esc(L(m.f.ar,m.f.en))} — ${esc(m.f.uAr)}</small></div><span class="num">${num(m.f.kcal)}</span></div>`).join('')}</div></div></details>`;
      }).join('')}
      <p class="small" style="margin-top:8px">${L('كل الأرقام تقديرية وبتتغير حسب الطبخ والزيت.','Every number is an estimate and changes with cooking and oil.')}</p>
    </div>`;
  }

  function shoppingList(){
    const items = {};
    for (let d=0; d<7; d++){
      planFor(d).forEach(m=>{ const k = L(m.f.ar, m.f.en); items[k] = (items[k]||0) + 1; });
    }
    const p = P(); const checked = p.data.shopping || {};
    const keys = Object.keys(items);
    return `<div class="card"><div class="row between"><h3>${L('قايمة الشرآ','Shopping list')}</h3>
      <button class="btn sm" data-act="clearShop">${L('مسح','Clear')}</button></div>
      <p class="small">${L('من الخطة الأسبوعية — علّمي اللي اشتريتيه.','From the week plan — tick what you bought.')}</p>
      <div class="list" style="margin-top:10px">${keys.map(k=>`<label class="item" style="cursor:pointer"><input type="checkbox" data-act="shopToggle" data-k="${esc(k)}" ${checked[k]?'checked':''}>
        <div class="grow"><b style="${checked[k]?'opacity:.5;text-decoration:line-through':''}">${esc(k)}</b><small>${L('لـ '+num(items[k])+' وجبات','for '+num(items[k])+' meals')}</small></div></label>`).join('')}</div>
    </div>`;
  }

  const tabsBar = () => `<div class="tabs">
    ${[['today',L('النهاردة','Today')],['foods',L('قاعدة الأكل','Food table')],['target',L('هدفي','My target')],['week',L('خطة الأسبوع','Week plan')],['swaps',L('بدائل','Swaps')],['shop',L('قايمة الشرآ','Shopping')]].map(([k,v])=>`<button data-act="tab" data-t="${'nut:'+k}" class="${TAB===k?'on':''}">${v}</button>`).join('')}
  </div>`;

  window.Views.nutrition = function(){
    const body = TAB==='today'? todayView() : TAB==='foods'? foodList() : TAB==='target'? targetView() : TAB==='week'? weekPlan() : TAB==='swaps'? swapsView() : shoppingList();
    return `${pageHead(L('تغذية','Nutrition'), L('سجّلي أكلك، شوفي أرقامك، واختاري أحسن.','Log what you eat, see your numbers, choose better.'))}${tabsBar()}${body}
      <div class="card" style="margin-top:14px">
        <div class="row between"><div><b>${L('تغذية حسب الحالة','Nutrition by condition')}</b>
          <div class="small">${L('سكري، ضغط، كوليسترول، تكيس، قولون… توعية عامة.','Diabetes, pressure, cholesterol, PCOS, IBS… general education.')}</div></div></div>
        <a class="btn sm block" style="margin-top:10px" href="#/conditions">${L('افتحي القايمة','Open the list')}</a>
      </div>`;
  };
  window.setNutTab = (t)=>{ TAB = t; };

  window.modals = window.modals || {};
  window.modals.meal = function(){
    const rows = NOVA_FOODS.map((f,i)=>`<option value="${i}">${esc(L(f.ar,f.en))} — ${num(f.kcal)} ${L('سعرة','kcal')}</option>`).join('');
    return `<h3>${L('سجّلي أكلة','Log a meal')}</h3>
      <form data-act="addMeal">
        <div class="field"><label>${L('الوجبة','Meal')}</label><select name="meal"><option>${L('فطار','Breakfast')}</option><option>${L('غدا','Lunch')}</option><option>${L('عشا','Dinner')}</option><option>${L('سناك','Snack')}</option></select></div>
        <div class="field"><label>${L('الأكل','Food')}</label><select name="food">${rows}</select>
          <span class="hint">${L('١٦٣ أكلة مصرية وعربية بكميات البيت — والقايمة كاملة في تاب «قاعدة الأكل».','163 Egyptian and Arabic foods in household portions — the full list is in the “Food table” tab.')}</span></div>
        <div class="field"><label>${L('عدد الحصص','Portions')}</label><input name="units" type="number" min="0.25" step="0.25" value="1"></div>
        <div class="row"><button class="btn primary" type="submit">${L('إضافة','Add')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
      </form>`;
  };
  window.modals.custom = function(){
    return `<h3>${L('سجّلي أكلة يدوي','Add a food manually')}</h3>
      <form data-act="addCustom">
        <div class="field"><label>${L('اسم الأكلة','Food name')}</label><input name="name" required placeholder="${L('مثال: كبسة','e.g. kabsa')}"></div>
        <div class="grid g2">
          <div class="field"><label>${L('سعرات','Calories')}</label><input name="kcal" type="number" min="0" max="3000" required></div>
          <div class="field"><label>${L('بروتين (جم)','Protein (g)')}</label><input name="p" type="number" min="0" max="300" value="0"></div>
          <div class="field"><label>${L('كارب (جم)','Carbs (g)')}</label><input name="c" type="number" min="0" max="400" value="0"></div>
          <div class="field"><label>${L('دهون (جم)','Fat (g)')}</label><input name="f" type="number" min="0" max="200" value="0"></div>
        </div>
        <div class="field"><label>${L('الوجبة','Meal')}</label><select name="meal"><option>${L('فطار','Breakfast')}</option><option>${L('غدا','Lunch')}</option><option>${L('عشا','Dinner')}</option><option>${L('سناك','Snack')}</option></select></div>
        <div class="row"><button class="btn primary" type="submit">${L('إضافة','Add')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
      </form>`;
  };

  Object.assign(window.Actions, {
    foodSearch(el){ Q = el.value; const box = document.getElementById('app'); render(); const i = document.getElementById('foodSearch'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length);} },
    fCat(k){ FC = k; render(); },
    altPick(id){ AQ = id; render(); },
    altBack(){ AQ = ''; render(); },
    pickFood(i){
      const f = NOVA_FOODS[+i];
      openModal(`<h3>${esc(L(f.ar,f.en))}</h3><p class="small">${esc(L(f.uAr,f.uEn))} — ${num(f.kcal)} ${L('سعرة','kcal')} · ${L('بروتين','protein')} ${num(f.p)}g · ${L('ألياف','fibre')} ${num(f.fib)}g</p>
        <form data-act="addPicked"><input type="hidden" name="idx" value="${i}">
          <div class="field"><label>${L('الوجبة','Meal')}</label><select name="meal"><option>${L('فطار','Breakfast')}</option><option>${L('غدا','Lunch')}</option><option>${L('عشا','Dinner')}</option><option>${L('سناك','Snack')}</option></select></div>
          <div class="field"><label>${L('عدد الحصص','Portions')}</label><input name="units" type="number" min="0.25" step="0.25" value="1"></div>
          <div class="row"><button class="btn primary" type="submit">${L('إضافة','Add')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div></form>`);
    },
    addMeal(form){
      const f = NOVA_FOODS[+form.food.value]; const u = Math.max(0.25, +form.units.value || 1);
      Nova.addMeal({ts:todayISO(), meal:form.meal.value, name:L(f.ar,f.en), portion:L(f.uAr,f.uEn), units:u,
        kcal:f.kcal*u, p:f.p*u, c:f.c*u, f:f.f*u});
      closeModal(); toast(L('اتسجل','Logged')); render();
    },
    addPicked(form){
      const f = NOVA_FOODS[+form.idx.value]; const u = Math.max(0.25, +form.units.value || 1);
      Nova.addMeal({ts:todayISO(), meal:form.meal.value, name:L(f.ar,f.en), portion:L(f.uAr,f.uEn), units:u,
        kcal:f.kcal*u, p:f.p*u, c:f.c*u, f:f.f*u});
      closeModal(); toast(L('اتسجل','Logged')); render();
    },
    addCustom(form){
      const g = k => Math.max(0, +form[k].value || 0);
      Nova.addMeal({ts:todayISO(), meal:form.meal.value, name:form.name.value.trim(), portion:L('حصة','portion'), units:1,
        kcal:g('kcal'), p:g('p'), c:g('c'), f:g('f')});
      closeModal(); toast(L('اتسجل','Logged')); render();
    },
    delMeal(i){ Nova.removeMeal(+i); render(); },
    setGoal(k){ Nova.update({goals:[k]}); render(); },
    saveTarget(){
      const h = +document.getElementById('hHeight').value; const b = +document.getElementById('hBirth').value;
      if (h && (h < 120 || h > 220)) return toast(L('الطول مش منطقي — راجعيه.','That height looks off — please check.'));
      if (b && (b < 1930 || b > 2020)) return toast(L('سنة الميلاد مش منطقية.','That birth year looks off.'));
      Nova.update({heightCm:h||null, birthYear:b||null, activityLevel:document.getElementById('hAct').value});
      toast(L('اتحسب','Calculated')); render();
    },
    shopToggle(el){ const p = P(); p.data.shopping = p.data.shopping || {}; p.data.shopping[el.dataset.k] = el.checked; Nova.save(); render(); },
    clearShop(){ const p = P(); p.data.shopping = {}; Nova.save(); render(); }
  });
})();
