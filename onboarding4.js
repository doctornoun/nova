/* NOVA WELLNESS — onboarding (8 steps) */
(function(){
  const OB = {step:0, role:'member', lang:'ar', name:'', sex:'female', birthYear:1996, heightCm:'', weight:'', waist:'', goals:[], conditions:[], meds:'', allergies:'', consent:false};
  window.__OB = OB;

  const dots = () => `<div class="ob-dots">${Array.from({length:8},(_,i)=>`<i class="${i<=OB.step?'on':''}"></i>`).join('')}</div>`;
  const hero = () => `<div class="ob-hero">
      <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 58h14l8-18 10 34 8-16h12" fill="none" stroke="var(--accent-strong)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 54c14-2 22-12 22-24-13 1-22 10-22 24z" fill="#FF7A59"/></svg>
      <div class="wm">Novia</div>
      <div class="tag">${L('صحتك على طريقتك','Your health, your way')}</div>
    </div>`;

  const TYPES = () => [
    ['member', L('فرد أو عائلة','Individual or family'), L('صحتك وتغذيتك ورياضتك','Your health, food and training'), 'profile'],
    ['dietitian', L('أخصائية تغذية','Dietitian'), L('متابعة بروفايلات المرضى على الجهاز','Review patient profiles on this device'), 'health'],
    ['trainer', L('مدربة رياضية','Trainer'), L('برامج ومتابعة تمرين','Programs and training follow-up'), 'fitness'],
    ['admin', L('مديرة النظام','Administrator'), L('كل البروفايلات والأكواد','All profiles and codes'), 'doc']
  ];

  function body(){
    switch(OB.step){
      case 0: return `${hero()}
        <div class="notice info">${L('بياناتك الصحية (قياساتك وتعاليلك وأكلك) بتتخزن على جهازك ومش على سيرفر. اللي بيتبعت للسيرفر بس: حالة الاشتراك (كود التفعيل ووقت التجربة) ونوع التذكير ووقته لو شغّلتي الإشعارات — من غير أسماء أدوية ولا أي تفاصيل صحية. وأي حاجة بتكتبيها في فورم الحجز بتبعت بموافقتك.','Your health data (measurements, labs, food) stays on your device, not on a server. The only things sent are your subscription state (activation code and trial time) and, if you turn on notifications, the reminder type and time — never medicine names or health details. Anything you type in the booking form is sent with your consent.')}</div>`;
      case 1: return `<h2>${L('مين اللي هيستخدم التطبيق؟','Who is using the app?')}</h2>
        <p class="small">${L('كل الحسابات محلية على الجهاز ده — مفيش تسجيل أونلاين.','Every account here is local to this device — no online sign-up.')}</p>
        ${TYPES().map(([k,t,s,ic])=>`<div class="choice ${OB.role===k?'on':''}" data-act="obType" data-k="${k}"><div class="ic">${icon(ic)}</div><div><b>${t}</b><small>${s}</small></div><div class="mark"></div></div>`).join('')}`;
      case 2: return `<h2>${L('اختاري اللغة','Choose your language')}</h2>
        <p class="small">${L('تقدري تغيريها في أي وقت من «حسابي».','You can change it any time in Profile.')}</p>
        <div class="choice ${OB.lang==='ar'?'on':''}" data-act="obLang" data-k="ar"><div class="ic">${icon('check')}</div><div><b>العربية</b><small>واجهة من اليمين للشمال</small></div><div class="mark"></div></div>
        <div class="choice ${OB.lang==='en'?'on':''}" data-act="obLang" data-k="en"><div class="ic">${icon('check')}</div><div><b>English</b><small>Left-to-right interface</small></div><div class="mark"></div></div>`;
      case 3: return `<h2>${L('عرّفينا بنفسك','Tell us about you')}</h2>
        <form data-act="obNext">
          <div class="field"><label>${L('الاسم','Name')}</label><input name="name" value="${esc(OB.name)}" required placeholder="${L('اسمك الأول','Your first name')}"></div>
          <div class="field"><label>${L('النوع','Sex')}</label>
            <select name="sex"><option value="female" ${OB.sex==='female'?'selected':''}>${L('أنثى','Female')}</option><option value="male" ${OB.sex==='male'?'selected':''}>${L('ذكر','Male')}</option></select></div>
          <div class="field"><label>${L('سنة الميلاد','Birth year')}</label><input name="birthYear" type="number" min="1930" max="2020" value="${OB.birthYear}"></div>
          <button class="btn primary block" type="submit">${L('التالي','Next')}</button>
        </form>`;
      case 4: return `<h2>${L('قياساتك','Your measurements')}</h2>
        <p class="small">${L('محتاجينها لحساب مؤشر كتلة الجسم والهدف اليومي. تقدري تعدليها بعدين.','Needed for BMI and your daily target. You can change them later.')}</p>
        <form data-act="obNext">
          <div class="field"><label>${L('الطول (سم)','Height (cm)')}</label><input name="heightCm" type="number" min="120" max="220" value="${OB.heightCm}" required placeholder="165"></div>
          <div class="field"><label>${L('الوزن الحالي (كجم)','Current weight (kg)')}</label><input name="weight" type="number" min="25" max="300" step="0.1" value="${OB.weight}" required placeholder="70"></div>
          <div class="field"><label>${L('محيط الوسط (سم) — اختياري','Waist (cm) — optional')}</label><input name="waist" type="number" min="40" max="200" value="${OB.waist}"></div>
          <button class="btn primary block" type="submit">${L('التالي','Next')}</button>
        </form>`;
      case 5: {
        const goals = [['lose',L('خسارة وزن','Lose weight')],['gain',L('زيادة وزن','Gain weight')],['keep',L('الحفاظ على الوزن','Maintain')],['muscle',L('بناء عضل','Build muscle')],['sleep',L('نوم أفضل','Better sleep')],['cond',L('إدارة حالة مزمنة','Manage a condition')],['habit',L('عادات صحية','Healthier habits')]];
        return `<h2>${L('هدفك إيه؟','What is your goal?')}</h2>
          <p class="small">${L('اختاري واحد أو أكتر.','Pick one or more.')}</p>
          <div class="chips">${goals.map(([k,v])=>`<button class="chip ${OB.goals.includes(k)?'on':''}" data-act="obGoal" data-k="${k}">${v}</button>`).join('')}</div>
          <button class="btn primary block" style="margin-top:18px" data-act="obStep" data-k="6">${L('التالي','Next')}</button>`;
      }
      case 6: {
        const conds = [['pcos',L('تكيس المبايض','PCOS')],['ir',L('مقاومة أنسولين','Insulin resistance')],['thyroid',L('الغدة الدرقية','Thyroid')],['diabetes',L('سكري','Diabetes')],['htn',L('ضغط عالي','High blood pressure')],['chol',L('كوليسترول','High cholesterol')],['fatty',L('كبد دهني','Fatty liver')],['anemia',L('أنيميا','Anaemia')],['fibro',L('فيبروميالجيا','Fibromyalgia')]];
        return `<h2>${L('معلومات صحية (اختيارية)','Health information (optional)')}</h2>
          <p class="small">${L('لو حبيتي، سجّلي حالتك عشان التطبيق ينبهك للأرقام المهمة. تقدري تسيبيها فاضية.','If you like, record your condition so the app can flag relevant numbers. You can skip it.')}</p>
          <div class="chips" style="margin-bottom:14px">${conds.map(([k,v])=>`<button class="chip ${OB.conditions.includes(k)?'on':''}" data-act="obCond" data-k="${k}">${v}</button>`).join('')}</div>
          <form data-act="obNext">
            <div class="field"><label>${L('أدوية أو مكملات','Medicines or supplements')}</label><input name="meds" value="${esc(OB.meds)}" placeholder="${L('اختياري','Optional')}"></div>
            <div class="field"><label>${L('حساسية','Allergies')}</label><input name="allergies" value="${esc(OB.allergies)}" placeholder="${L('اختياري','Optional')}"></div>
            <label class="check" style="margin:14px 0"><input type="checkbox" name="consent" ${OB.consent?'checked':''}>
              <span>${L('أوافق إن بياناتي تتخزن على الجهاز ده، وأفهم إن التطبيق تعليمي ومش تشخيص ولا بديل عن دكتور.','I agree that my data is stored on this device, and I understand the app is educational — not a diagnosis and not a substitute for a doctor.')}</span></label>
            <button class="btn primary block" type="submit">${L('التالي','Next')}</button>
          </form>`;
      }
      default: return `<h2>${L('آخر خطوة','One last step')}</h2>
        <div class="card">
          <h3>${L('ربط الأجهزة والساعات','Wearables')}</h3>
          <p class="small">${L('ربط الساعات والأجهزة محتاج حساب وتطبيق من الشركة المصنعة، ومش متاح في النسخة المجانية. تقدري تسجّلي خطواتك ونومك يدوي — دقيقتين في اليوم.','Connecting a watch needs the maker’s account and app, and is not part of the free build. You can log steps and sleep by hand — two minutes a day.')}</p>
          <span class="badge-soon">${L('قريبًا','Coming soon')}</span>
        </div>
        <div class="card" style="margin-top:12px">
          <h3>${L('إيه اللي جاهز دلوقتي؟','What is ready now')}</h3>
          <ul class="prose" style="padding-inline-start:18px;margin:8px 0 0">
            <li>${L('صحتي: قياسات، ضغط، سكر، نوم، تحاليل بالصور','My Health: measurements, blood pressure, glucose, sleep, lab images')}</li>
            <li>${L('تغذية: تسجيل أكل، سعرات، خطة أسبوع، قايمة شرآ','Nutrition: food log, calories, a week plan, shopping list')}</li>
            <li>${L('رياضة: برامج وتمارين وتسجيل وتقدم','Fitness: programs, exercises, logging and progress')}</li>
            <li>${L('تثقيف ومساعد بقواعد محلية وتقرير مجاني','Education, a local-rules assistant, and a free report')}</li>
          </ul>
        </div>`;
    }
  }

  window.renderOnboarding = function(){
    const app = document.getElementById('app');
    const isLast = OB.step >= 7;
    app.innerHTML = `<div class="ob">
      <div class="ob-top">
        ${OB.step>0 && !isLast? `<button class="btn sm ghost" data-act="obStep" data-k="${OB.step-1}">← ${L('رجوع','Back')}</button>`:'<span></span>'}
        ${dots()}
        <span class="small">${num(OB.step+1)}/${num(8)}</span>
      </div>
      <div class="ob-body">${body()}</div>
      <div class="ob-foot">
        ${OB.step===0? `<button class="btn primary block" data-act="obStep" data-k="1">${L('يلا نبدأ','Get started')}</button>`:''}
        ${OB.step===1? `<button class="btn primary block" data-act="obStep" data-k="2">${L('التالي','Next')}</button>`:''}
        ${OB.step===2? `<button class="btn primary block" data-act="obStep" data-k="3">${L('التالي','Next')}</button>`:''}
        ${isLast? `<button class="btn primary block" data-act="obFinish">${L('افتحي التطبيق','Open the app')}</button>`:''}
        ${OB.step===0? `<button class="btn ghost block" data-act="obImport">${L('عندي نسخة محفوظة؟ استيراد','Have a backup? Import')}</button>`:''}
      </div>
    </div>`;
    app.hidden = false;
  };

  function applyLang(l){
    OB.lang = l;
    document.documentElement.lang = l==='en'?'en':'ar';
    document.documentElement.dir = l==='en'?'ltr':'rtl';
    renderOnboarding();
  }

  Object.assign(window.Actions, {
    obStep(k){ OB.step = Math.max(0, Math.min(7, +k)); renderOnboarding(); },
    obType(k){ OB.role = k; renderOnboarding(); },
    obLang(k){ applyLang(k); },
    obGoal(k){ const i = OB.goals.indexOf(k); if(i>=0) OB.goals.splice(i,1); else OB.goals.push(k); renderOnboarding(); },
    obCond(k){ const i = OB.conditions.indexOf(k); if(i>=0) OB.conditions.splice(i,1); else OB.conditions.push(k); renderOnboarding(); },
    obNext(form){
      if (OB.step===3){
        const n = form.name.value.trim();
        if (n.length < 2) return toast(L('اكتبي اسمك','Please enter your name'));
        OB.name = n; OB.sex = form.sex.value;
        const y = +form.birthYear.value;
        if (y && (y < 1930 || y > 2020)) return toast(L('سنة الميلاد مش منطقية','That birth year looks off'));
        OB.birthYear = y || 1996;
      }
      if (OB.step===4){
        const h = +form.heightCm.value, w = +form.weight.value;
        if (!h || h < 120 || h > 220) return toast(L('الطول لازم يكون بين ١٢٠ و٢٢٠ سم','Height should be between 120 and 220 cm'));
        if (!w || w < 25 || w > 300) return toast(L('الوزن لازم يكون بين ٢٥ و٣٠٠ كجم','Weight should be between 25 and 300 kg'));
        OB.heightCm = h; OB.weight = w; OB.waist = +form.waist.value || '';
      }
      if (OB.step===6){
        OB.meds = form.meds.value.trim(); OB.allergies = form.allergies.value.trim();
        OB.consent = form.consent.checked;
        if (!OB.consent) return toast(L('محتاجين موافقتك على تخزين البيانات','We need your consent to store the data'));
      }
      OB.step = Math.min(7, OB.step+1); renderOnboarding();
    },
    obFinish(){
      const s = Nova.state;
      s.lang = OB.lang;
      const p = Nova.addProfile({
        role: OB.role, name: OB.name, sex: OB.sex, birthYear: OB.birthYear,
        heightCm: OB.heightCm, goals: OB.goals, conditions: OB.conditions,
        meds: OB.meds, allergies: OB.allergies, consent: OB.consent
      });
      if (OB.weight){
        p.data.weights.push({ts:todayISO(), kg:+OB.weight, waist:OB.waist? +OB.waist : null});
      }
      s.onboarded = true;
      Nova.save();
      if (OB.role === 'admin') { location.href = 'admin-codes.html'; return; }
      refCode(p);
      document.documentElement.lang = OB.lang==='en'?'en':'ar';
      document.documentElement.dir = OB.lang==='en'?'ltr':'rtl';
      location.hash = '#/home';
      render();
      toast(L('أهلًا بيكي في NOVA WELLNESS','Welcome to NOVA WELLNESS'));
    },
    obImport(){
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'application/json';
      inp.onchange = () => {
        const f = inp.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try{
            const data = JSON.parse(r.result);
            if (!data.profiles || !Array.isArray(data.profiles)) throw new Error('bad');
            Nova.state = data; Nova.save(); location.reload();
          }catch(e){ toast(L('الملف مش صالح','That file is not valid')); }
        };
        r.readAsText(f);
      };
      inp.click();
    }
  });
})();
