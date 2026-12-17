/* Novia — 10 local tools (calculators, timer, logs). No server, no medical claims. */
(function(){
  const P = () => Nova.profile();
  const FOODS = () => (window.NOVA_FOODS || []);
  let RES = {}; // last calculator result, per tool key

  function td(){
    const p = P(); if (!p) return { fastStart:null, meds:[], medLog:{}, symptoms:[] };
    p.data.tools = Object.assign({ fastStart:null, meds:[], medLog:{}, symptoms:[] }, p.data.tools || {});
    return p.data.tools;
  }
  function saveT(){ Nova.save(); }
  function latestKg(){
    const p = P(); const w = (p.data.weights || []).slice(-1)[0];
    return w ? w.kg : null;
  }
  function age(){ const p = P(); return p && p.birthYear ? (new Date().getFullYear() - p.birthYear) : null; }

  const TOOLS = [
    ['cal', () => L('حاسبة السعرات','Calories'), () => L('احتياجك التقديري في اليوم','Your rough daily need'), 'nutrition'],
    ['water', () => L('حاسبة المية','Water'), () => L('كام كوباية في اليوم','How many cups a day'), 'assistant'],
    ['bmi', () => L('مؤشر كتلة الجسم','BMI'), () => L('الوزن مع الطول','Weight against height'), 'health'],
    ['protein', () => L('البروتين','Protein'), () => L('كام جرام بروتين','How many grams'), 'fitness'],
    ['fast', () => L('مؤقت الصيام','Fasting timer'), () => L('سجّلي وقت الصيام','Track your fasting hours'), 'plans'],
    ['waist', () => L('محيط الوسط','Waist'), () => L('قيسي وسطك وسجّليه','Measure and save'), 'health'],
    ['meds', () => L('سجل الأدوية','Medicines'), () => L('أدويتك ومواعيدها','Your medicines and times'), 'report'],
    ['symptoms', () => L('يومية الأعراض','Symptoms diary'), () => L('اكتبي اللي حستيه','Write what you felt'), 'edu'],
    ['quick', () => L('تسجيل سريع','Quick log'), () => L('نفس أكلك السابق','Repeat what you ate'), 'nutrition'],
    ['portions', () => L('حاسبة الحصص','Portions'), () => L('الجرامات بالحصص','Grams to household portions'), 'market']
  ];

  window.Views.tools = function(){
    return `${pageHead(L('الأدوات','Tools'), L('عشر أدوات صغيرة بتشتغل على جهازك.','Ten small tools that run on your device.'))}
      <div class="grid g2">
        ${TOOLS.map(([k,name,sub,tone])=>`<a class="card tone-${tone}" href="#/tool/${k}" style="margin-bottom:10px;display:block">
          <b style="font-size:15px">${name()}</b>
          <div class="small" style="margin-top:4px;opacity:.85">${sub()}</div>
        </a>`).join('')}
      </div>
      <div class="notice info" style="margin-top:6px">${L('كل الحسابات تقديرية، ومش تشخيص ولا وصفة. لو عندك حالة صحية، الأرقام دي تتناقش مع دكتورك.','Every number here is an estimate, not a diagnosis or a prescription. If you have a health condition, discuss these numbers with your doctor.')}</div>`;
  };

  function shell(title, body){
    return `<a class="btn sm ghost" href="#/tools" style="margin-bottom:10px">‹ ${L('كل الأدوات','All tools')}</a>
      ${pageHead(title, L('تقديري — مش تشخيص','An estimate — not a diagnosis'))}${body}`;
  }
  function resultCard(html){ return html ? `<div class="notice info" style="margin-top:12px">${html}</div>` : ''; }

  window.Views.tool = function(key){
    const t = td();
    if (key === 'cal'){
      const r = RES.cal;
      return shell(L('حاسبة السعرات','Calories'), `
        <div class="card">
          <form data-act="tCal">
            <div class="grid g2">
              <div class="field"><label>${L('الوزن (كجم)','Weight (kg)')}</label><input name="w" type="number" step="0.1" min="25" max="300" required value="${latestKg()||''}"></div>
              <div class="field"><label>${L('الطول (سم)','Height (cm)')}</label><input name="h" type="number" min="120" max="220" required value="${(P()||{}).heightCm||''}"></div>
              <div class="field"><label>${L('السن','Age')}</label><input name="a" type="number" min="12" max="90" required value="${age()||''}"></div>
              <div class="field"><label>${L('النوع','Sex')}</label><select name="sex"><option value="f">${L('أنثى','Female')}</option><option value="m">${L('ذكر','Male')}</option></select></div>
              <div class="field"><label>${L('الحركة','Activity')}</label><select name="act">
                <option value="sed">${L('قليلة','Low')}</option><option value="light" selected>${L('خفيفة','Light')}</option>
                <option value="mod">${L('متوسطة','Moderate')}</option><option value="high">${L('عالية','High')}</option></select></div>
              <div class="field"><label>${L('الهدف','Goal')}</label><select name="goal">
                <option value="keep">${L('ثبات','Maintain')}</option><option value="lose">${L('تخسيس','Lose')}</option><option value="gain">${L('زيادة','Gain')}</option></select></div>
            </div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('احسبي','Calculate')}</button>
          </form>
          ${resultCard(r ? `<b>${num(r.kcal)} ${L('سعرة في اليوم','kcal a day')}</b><br><span class="small">${L('معدل الحرق التقديري (BMR)','Estimated resting burn (BMR)')}: ${num(r.bmr)} · ${L('البروتين','protein')} ${num(r.p)} ${L('جم','g')} · ${L('كارب','carbs')} ${num(r.c)} ${L('جم','g')} · ${L('دهون','fat')} ${num(r.f)} ${L('جم','g')}</span>` : '')}
          <p class="small" style="margin-top:10px">${L('الحساب بمعادلة Mifflin-St Jeor — تقدير رياضي، ومش قياس حقيقي للحرق.','Uses the Mifflin-St Jeor equation — a mathematical estimate, not a real measurement of your burn.')}</p>
        </div>`);
    }
    if (key === 'water'){
      const r = RES.water;
      return shell(L('حاسبة المية','Water'), `
        <div class="card">
          <form data-act="tWater">
            <div class="field"><label>${L('الوزن (كجم)','Weight (kg)')}</label><input name="w" type="number" step="0.1" min="25" max="300" required value="${latestKg()||''}"></div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('احسبي','Calculate')}</button>
          </form>
          ${resultCard(r ? `<b>${num(r.lo)}–${num(r.hi)} ${L('لتر في اليوم','litres a day')}</b><br><span class="small">${L('حوالي','about')} ${num(r.cupsLo)}–${num(r.cupsHi)} ${L('كوباية (٢٥٠ مل)','cups of 250 ml')}</span>` : '')}
          <p class="small" style="margin-top:10px">${L('تقدير ٣٠–٣٥ مل لكل كيلو. الجو الحار والرياضة والسوائل بتاعة الأكل بتغيّر الرقم، وأي حالة قلب أو كلى ليها كلام تاني مع دكتورك.','An estimate of 30–35 ml per kg. Heat, exercise and food fluids change it, and any heart or kidney condition is a different conversation with your doctor.')}</p>
        </div>`);
    }
    if (key === 'bmi'){
      const r = RES.bmi;
      return shell(L('مؤشر كتلة الجسم','BMI'), `
        <div class="card">
          <form data-act="tBmi">
            <div class="grid g2">
              <div class="field"><label>${L('الوزن (كجم)','Weight (kg)')}</label><input name="w" type="number" step="0.1" min="25" max="300" required value="${latestKg()||''}"></div>
              <div class="field"><label>${L('الطول (سم)','Height (cm)')}</label><input name="h" type="number" min="120" max="220" required value="${(P()||{}).heightCm||''}"></div>
            </div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('احسبي','Calculate')}</button>
          </form>
          ${resultCard(r ? `<b>${num(r.bmi)}</b> — ${r.label}<br><span class="small">${L('المدى الصحي التقليدي ١٨.٥–٢٤.٩','The usual healthy band is 18.5–24.9')}</span>` : '')}
          <p class="small" style="margin-top:10px">${L('المؤشر ده بيفرق مع العضل والحمل والسن، ومش بيقول حاجة عن تكوين الجسم.','BMI shifts with muscle, pregnancy and age, and says nothing about body composition.')}</p>
        </div>`);
    }
    if (key === 'protein'){
      const r = RES.protein;
      return shell(L('البروتين','Protein'), `
        <div class="card">
          <form data-act="tProtein">
            <div class="grid g2">
              <div class="field"><label>${L('الوزن (كجم)','Weight (kg)')}</label><input name="w" type="number" step="0.1" min="25" max="300" required value="${latestKg()||''}"></div>
              <div class="field"><label>${L('الهدف','Goal')}</label><select name="goal">
                <option value="gen">${L('صحة عامة','General')}</option><option value="muscle">${L('شد العضل','Build muscle')}</option><option value="lose">${L('تخسيس','Lose weight')}</option></select></div>
            </div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('احسبي','Calculate')}</button>
          </form>
          ${resultCard(r ? `<b>${num(r.lo)}–${num(r.hi)} ${L('جرام بروتين في اليوم','g of protein a day')}</b><br><span class="small">${L('يعني حوالي','about')} ${num(r.perMeal)} ${L('جم في كل وجبة رئيسية','g per main meal')}</span>` : '')}
          <p class="small" style="margin-top:10px">${L('المدى العام ١–١.٢ جم/كجم، وبيزيد لـ١.٤–١.٦ لو بتتمرني بانتظام. أي مرض كلى بيغيّر الرقم — لازم دكتور.','The general band is 1–1.2 g/kg, rising to 1.4–1.6 if you train regularly. Kidney disease changes that number — ask a doctor.')}</p>
        </div>`);
    }
    if (key === 'fast'){
      const start = t.fastStart;
      const el = start ? Math.max(0, Math.round((Date.now() - new Date(start).getTime())/60000)) : 0;
      const hh = Math.floor(el/60), mm = el%60;
      return shell(L('مؤقت الصيام','Fasting timer'), `
        <div class="card" style="text-align:center">
          <div style="font-size:2.4rem;font-weight:800;letter-spacing:-.02em">${start? num(hh)+':'+String(mm).padStart(2,'0') : '٠٠:٠٠'}</div>
          <div class="small">${start? L('بصيام من ','Fasting since ')+dtime(start) : L('مفيش صيام مسجّل','No fast running')}</div>
          <div class="row" style="justify-content:center;margin-top:14px;gap:8px">
            ${start? `<button class="btn primary" data-act="tFastStop">${L('خلّصت الصيام','End the fast')}</button><button class="btn ghost" data-act="tFastReset">${L('إلغاء','Cancel')}</button>`
                   : `<button class="btn primary" data-act="tFastStart">${L('ابدأي الصيام','Start fasting')}</button>`}
          </div>
          <p class="small" style="margin-top:12px">${L('المؤقت بيسجل الوقت بس — مش منبّه ولا فتوى ولا خطة صيام. الصيام مش مناسب للحمل والرضاعة ولا لمرضى السكر من غير متابعة.','The timer only records time — it is not a reminder, a religious ruling or a fasting plan. Fasting is not suitable in pregnancy or breastfeeding, or for diabetes without medical follow-up.')}</p>
        </div>
        ${(t.fastHistory||[]).length? `<div class="card" style="margin-top:12px"><h3>${L('آخر الصيامات','Recent fasts')}</h3>
          ${(t.fastHistory||[]).slice(0,8).map(f=>`<div class="item"><div class="grow"><b>${num(f.hours)} ${L('ساعة','h')}</b><small>${dstr(f.start)}</small></div></div>`).join('')}</div>`:''}`);
    }
    if (key === 'waist'){
      const p = P();
      const rows = (p.data.weights||[]).filter(w=>w.waist).slice(-8).reverse();
      return shell(L('محيط الوسط','Waist'), `
        <div class="card">
          <form data-act="tWaist">
            <div class="grid g2">
              <div class="field"><label>${L('المحيط (سم)','Waist (cm)')}</label><input name="waist" type="number" step="0.5" min="40" max="200" required></div>
              <div class="field"><label>${L('الوزن (كجم) — اختياري','Weight (kg) — optional')}</label><input name="kg" type="number" step="0.1" min="25" max="300" value="${latestKg()||''}"></div>
            </div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('سجّلي','Save')}</button>
          </form>
          <p class="small" style="margin-top:10px">${L('قيسي في نفس المكان كل مرة، فوق السرة، من غير ما تشفطي بطنك.','Measure in the same place each time, above the navel, without pulling your stomach in.')}</p>
        </div>
        ${rows.length? `<div class="card" style="margin-top:12px"><h3>${L('آخر القياسات','Recent measurements')}</h3>
          ${rows.map(w=>`<div class="item"><div class="grow"><b>${num(w.waist)} ${L('سم','cm')}</b><small>${dstr(w.ts)}${w.kg? ' · '+num(w.kg)+' '+L('كجم','kg'):''}</small></div></div>`).join('')}</div>`:''}`);
    }
    if (key === 'meds'){
      const today = new Date().toISOString().slice(0,10);
      const log = t.medLog || {};
      const list = (t.meds||[]).map((m,i)=>{
        const taken = !!(log[today] && log[today][i]);
        return `<div class="item"><div class="grow"><b>${esc(m.name)}</b><small>${esc(m.dose||'')}${m.times? ' · '+esc(m.times):''}</small></div>
          <button class="btn sm ${taken?'':'primary'}" data-act="tMedTaken" data-i="${i}">${taken? L('اتاخد ✓','Taken ✓') : L('اتاخد','Taken')}</button>
          <button class="btn sm ghost" data-act="tMedDel" data-i="${i}">✕</button></div>`;
      }).join('') || `<div class="empty">${L('مفيش أدوية مسجلة','No medicines saved')}</div>`;
      return shell(L('سجل الأدوية','Medicines'), `
        <div class="card">
          <form data-act="tMedAdd">
            <div class="field"><label>${L('اسم الدوا','Medicine name')}</label><input name="name" required maxlength="60"></div>
            <div class="grid g2">
              <div class="field"><label>${L('الجرعة','Dose')}</label><input name="dose" maxlength="30" placeholder="${L('مثال: قرص','e.g. one tablet')}"></div>
              <div class="field"><label>${L('المواعيد','Times')}</label><input name="times" maxlength="40" placeholder="${L('مثال: ٩ص و٩م','e.g. 9am, 9pm')}"></div>
            </div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('ضيفي','Add')}</button>
          </form>
          <div class="notice warn" style="margin-top:12px">${L('ده دفتر تسجيل بس. التطبيق مش بيفكرك بمنبّه، ومش بيقول لك تاخدي إيه ولا تسيبي إيه — ده شغل دكتورك.','This is a record book only. The app does not send reminders and never tells you what to take or stop — that is your doctor’s call.')}</div>
        </div>
        <div class="card" style="margin-top:12px"><h3>${L('النهاردة','Today')}</h3><div class="list" style="margin-top:8px">${list}</div></div>`);
    }
    if (key === 'symptoms'){
      const list = (t.symptoms||[]).slice(0,12).map((s,i)=>`<div class="item"><div class="grow"><b>${esc(s.text)}</b><small>${dtime(s.ts)} · ${L('شدة','severity')} ${num(s.sev)}/٣</small></div>
        <button class="btn sm ghost" data-act="tSymDel" data-i="${i}">✕</button></div>`).join('') || `<div class="empty">${L('مفيش حاجة مسجلة','Nothing saved yet')}</div>`;
      return shell(L('يومية الأعراض','Symptoms diary'), `
        <div class="card">
          <form data-act="tSymAdd">
            <div class="field"><label>${L('إيه اللي حستيه؟','What did you feel?')}</label><input name="text" required maxlength="120" placeholder="${L('مثال: صداع خفيف بعد الغدا','e.g. mild headache after lunch')}"></div>
            <div class="field"><label>${L('الشدة من ١ لـ٣','Severity 1–3')}</label><select name="sev"><option value="1">١ — خفيف</option><option value="2" selected>٢ — متوسط</option><option value="3">٣ — شديد</option></select></div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('سجّلي','Save')}</button>
          </form>
          <div class="notice bad" style="margin-top:12px">${L('لو عندك ألم صدر أو ضيق نفس أو إغماء أو تنميل مفاجئ، متسجلهاش هنا — كلمي الطوارئ ١٢٣ فورًا.','If you have chest pain, shortness of breath, fainting or sudden numbness, do not log it here — call emergency 123 now.')}</div>
        </div>
        <div class="card" style="margin-top:12px"><h3>${L('آخر اللي كتبتيه','Recent entries')}</h3><div class="list" style="margin-top:8px">${list}</div>
          <p class="small" style="margin-top:10px">${L('ده دفتر تكتبيه لدكتورك — مش تشخيص ولا بديل عن الكشف.','This is a notebook to show your doctor — not a diagnosis and not a substitute for an appointment.')}</p></div>`);
    }
    if (key === 'quick'){
      const p = P();
      const all = [];
      Object.keys(p.data.meals||{}).sort().reverse().forEach(d => (p.data.meals[d]||[]).forEach(m => all.push(m)));
      const seen = {}; const uniq = [];
      all.forEach(m=>{ const k = m.name+'|'+m.units; if (!seen[k]){ seen[k]=1; uniq.push(m); } });
      const rows = uniq.slice(0,12).map((m,i)=>`<div class="item"><div class="grow"><b>${esc(m.name)}</b><small>${num(Math.round(m.kcal))} ${L('سعرة','kcal')} · ${esc(m.portion||'')} · ${num(m.units)}×</small></div>
        <button class="btn sm primary" data-act="tQuickAdd" data-i="${i}">${L('ضيفي','Add')}</button></div>`).join('') || `<div class="empty">${L('لسه مفيش أكل مسجل','No meals logged yet')}</div>`;
      window.__QUICK = uniq;
      return shell(L('تسجيل سريع','Quick log'), `
        <div class="card"><h3 style="margin:0 0 6px">${L('نفس اللي أكلتيه قبل كده','Same as before')}</h3>
          <div class="list" style="margin-top:8px">${rows}</div>
          <p class="small" style="margin-top:10px">${L('الزرار بيضيف نفس الحصة لليوم بنفس الأرقام اللي اتسجلت قبل كده.','The button adds the same portion to today with the same numbers you logged before.')}</p>
        </div>`);
    }
    if (key === 'portions'){
      const r = RES.portions;
      return shell(L('حاسبة الحصص','Portions'), `
        <div class="card">
          <form data-act="tPortion">
            <div class="field"><label>${L('الأكل','Food')}</label><select name="food">${FOODS().map((f,i)=>`<option value="${i}">${esc(L(f.ar,f.en))} — ${num(f.kcal)} ${L('سعرة','kcal')}</option>`).join('')}</select></div>
            <div class="field"><label>${L('الوزن بالجرام','Weight in grams')}</label><input name="g" type="number" min="5" max="2000" step="5" required placeholder="150"></div>
            <button class="btn primary block" style="margin-top:10px" type="submit">${L('احسبي','Calculate')}</button>
          </form>
          ${resultCard(r ? `<b>${num(r.units)}× ${L('حصة','portion')}</b> (${esc(r.portion)})<br><span class="small">${num(r.kcal)} ${L('سعرة','kcal')} · ${L('بروتين','protein')} ${num(r.p)} ${L('جم','g')} · ${L('كارب','carbs')} ${num(r.c)} ${L('جم','g')} · ${L('دهون','fat')} ${num(r.f)} ${L('جم','g')}</span>` : '')}
          <p class="small" style="margin-top:10px">${L('الحصة الأصلية في الجدول هي ','The table’s own portion is ')}${FOODS()[0]? '' : ''}${L('الوحدة اللي جنب كل أكل — الحساب بيحوّل الجرامات لنفس الحصة.','the unit next to each food — this converts your grams into that same portion.')}</p>
        </div>`);
    }
    return shell(L('مش موجودة','Not found'), `<a class="btn" href="#/tools">${L('كل الأدوات','All tools')}</a>`);
  };

  const BI = [
    [18.5, () => L('أقل من الطبيعي','Below the usual band')],
    [25, () => L('داخل المدى التقليدي','Inside the usual band')],
    [30, () => L('أعلى من المدى التقليدي','Above the usual band')],
    [999, () => L('أعلى بكتير من المدى','Well above the usual band')]
  ];

  Object.assign(window.Actions, {
    tCal(form){
      const w = +form.w.value, h = +form.h.value, a = +form.a.value, sex = form.sex.value;
      if (!w || !h || !a) return toast(L('كملي الأرقام','Fill the numbers'));
      const bmr = 10*w + 6.25*h - 5*a + (sex === 'm' ? 5 : -161);
      const act = {sed:1.2, light:1.375, mod:1.55, high:1.725}[form.act.value] || 1.375;
      let kcal = bmr * act;
      if (form.goal.value === 'lose') kcal -= 400;
      if (form.goal.value === 'gain') kcal += 300;
      kcal = Math.round(kcal/10)*10;
      RES.cal = { bmr:Math.round(bmr), kcal, p:Math.round(w*1.2), f:Math.round(kcal*0.28/9), c:Math.max(60, Math.round((kcal - w*1.2*4 - kcal*0.28/9*9)/4)) };
      render();
    },
    tWater(form){
      const w = +form.w.value; if (!w) return toast(L('اكتبي الوزن','Enter your weight'));
      const lo = +(w*0.030).toFixed(1), hi = +(w*0.035).toFixed(1);
      RES.water = { lo, hi, cupsLo: Math.round(lo*4), cupsHi: Math.round(hi*4) };
      render();
    },
    tBmi(form){
      const w = +form.w.value, h = +form.h.value;
      if (!w || !h) return toast(L('كملي الأرقام','Fill the numbers'));
      const bmi = +(w/Math.pow(h/100,2)).toFixed(1);
      const band = BI.find(b => bmi < b[0]);
      RES.bmi = { bmi, label: band[1]() };
      render();
    },
    tProtein(form){
      const w = +form.w.value; if (!w) return toast(L('اكتبي الوزن','Enter your weight'));
      const g = form.goal.value;
      const lo = g === 'muscle' ? 1.4 : 1.0, hi = g === 'muscle' ? 1.6 : (g === 'lose' ? 1.3 : 1.2);
      RES.protein = { lo: Math.round(w*lo), hi: Math.round(w*hi), perMeal: Math.round(w*hi/3) };
      render();
    },
    tFastStart(){ const t = td(); t.fastStart = new Date().toISOString(); saveT(); toast(L('بدأ المؤقت','Timer started')); render(); },
    tFastStop(){
      const t = td(); if (!t.fastStart) return;
      const mins = Math.max(0, Math.round((Date.now() - new Date(t.fastStart).getTime())/60000));
      t.fastHistory = t.fastHistory || [];
      t.fastHistory.unshift({ start: t.fastStart, mins, hours: +(mins/60).toFixed(1) });
      t.fastStart = null; saveT(); toast(L('اتسجل '+Math.floor(mins/60)+':'+String(mins%60).padStart(2,'0'),'Saved '+Math.floor(mins/60)+'h')); render();
    },
    tFastReset(){ const t = td(); t.fastStart = null; saveT(); render(); },
    tWaist(form){
      const p = P(); const waist = +form.waist.value, kg = +form.kg.value || latestKg();
      if (!waist) return toast(L('اكتبي المحيط','Enter the waist'));
      p.data.weights.push({ ts:new Date().toISOString(), kg: kg || 0, waist });
      saveT(); toast(L('اتسجل','Saved')); render();
    },
    tMedAdd(form){
      const t = td();
      t.meds.push({ name: form.name.value.trim(), dose: form.dose.value.trim(), times: form.times.value.trim() });
      saveT(); render();
    },
    tMedDel(i){ const t = td(); t.meds.splice(+i,1); saveT(); render(); },
    tMedTaken(i){
      const t = td(); const day = new Date().toISOString().slice(0,10);
      t.medLog[day] = t.medLog[day] || {};
      t.medLog[day][i] = !t.medLog[day][i]; saveT(); render();
    },
    tSymAdd(form){
      const t = td();
      t.symptoms.unshift({ ts:new Date().toISOString(), text:form.text.value.trim(), sev:+form.sev.value||1 });
      saveT(); render();
    },
    tSymDel(i){ const t = td(); t.symptoms.splice(+i,1); saveT(); render(); },
    tQuickAdd(i){
      const m = (window.__QUICK||[])[+i]; if (!m) return;
      Nova.addMeal({ ts:todayISO(), meal:m.meal||L('غدا','Lunch'), name:m.name, portion:m.portion, units:m.units, kcal:m.kcal, p:m.p, c:m.c, f:m.f });
      toast(L('اتسجل','Logged')); render();
    },
    tPortion(form){
      const f = FOODS()[+form.food.value]; const g = +form.g.value;
      if (!f || !g) return;
      const units = g / (f.g || 100);
      RES.portions = { units:+units.toFixed(2), portion:L(f.uAr,f.uEn), kcal:Math.round(f.kcal*units), p:+(f.p*units).toFixed(1), c:+(f.c*units).toFixed(1), f:+(f.f*units).toFixed(1) };
      render();
    }
  });
})();
