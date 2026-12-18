/* NOVA WELLNESS — plans, report, owner codes, profile, admin */
(function(){
  const P = () => Nova.profile();

  /* ---------------- Follow-up plans ---------------- */
  const PRICES = { month:250, monthBefore:350, quarter:650, gulf:49, iraq:25000, usdNote:true };
  const fmt = (n) => num(n);
  function rp(){
    const R = window.Region;
    const t = R ? R.priceText() : L('السعر النهائي تحدده د. أمنية','The final price is set by Dr. Omnia');
    return { month: t, before: null, quarter: R ? R.quarterText() : t };
  }

  window.Views.plans = function(){
    const p = P();
    const RP = rp();
    const tiers = [
      {id:'free', tone:'assistant', name:L('مجاني','Free'), price:L('٠ جنيه','0 EGP'), note:L('كل التتبع والأدوات والمقالات','All tracking, tools and articles'),
       items:[L('تسجيل أكل وقياسات ونوم ومية','Food, measurements, sleep and water'),L('برامج تمارين ومكتبة كاملة','Workout programs and the full library'),L('٤٠ مقال تثقيفي والأدوات كلها','40 education articles and every tool'),L('تقرير مجاني ومساعد محلي','A free report and the local assistant')]},
      {id:'month', tone:'plans', name:L('متابعة شهرية','Monthly follow-up'), price:RP.month, note:L('شهر كامل مع د. أمنية','A full month with Dr. Omnia'),
       items:[L('خطة أكل مخصوصة لحالتك','A meal plan built for your case'),L('مراجعة وزن ومحيط كل أسبوع','Weekly weight and waist review'),L('أسئلة على واتساب طول الشهر','Questions on WhatsApp all month'),L('كود يفتح قسم «متابعتي»','A code that opens the “My follow-up” area')]},
      {id:'quarter', tone:'report', name:L('متابعة ٣ شهور','3-month follow-up'), price:RP.quarter, note:L('متابعة أطول','A longer run'),
       items:[L('كل اللي في الشهري','Everything in the monthly plan'),L('مراجعة أسبوعية موسّعة','An extended weekly review'),L('تعديل الخطة مع كل مرحلة','The plan adjusted at every stage'),L('متابعة أطول = نتايج أوضح','A longer run for a clearer picture')]}
    ];
    return `${pageHead(L('خطط المتابعة','Follow-up plans'), L('مجاني للاستخدام، والمتابعة بتتفعّل بكود من صاحبة التطبيق.','Free to use; follow-up is activated with a code from the app owner.'))}
      <div class="grid g3" style="margin-bottom:14px">
        ${tiers.map(t=>`<div class="card tone-${t.tone}" style="margin-bottom:10px">
          <div class="row between"><b>${t.name}</b><span class="pill info">${t.note}</span></div>
          <div style="font-size:1.05rem;font-weight:800;margin:8px 0 2px;line-height:1.5">${t.price}</div>
          <ul class="prose" style="padding-inline-start:18px;margin:6px 0 0;font-size:.86rem">${t.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>
          ${t.id==='free'? `<div class="row" style="margin-top:10px"><span class="pill ok">${L('متاح دلوقتي','Available now')}</span></div>`
            : `<a class="btn primary block" style="margin-top:10px" href="#/book">${L('احجزي متابعة','Book a follow-up')}</a>`}
        </div>`).join('')}
      </div>

      <div class="card">
        <h3>${L('الدفع والاشتراك','Payment and subscription')}</h3>
        <p class="small">${L('مفيش أي دفع جوه التطبيق. اختاري الخطة وطريقة الدفع، واضغطي «اشتركي على واتساب» — رسالة واتساب بتفتح بالكلام جاهز، ود. أمنية تكمّل معاك.','No payment inside the app. Pick a plan and a payment method, then tap “Subscribe on WhatsApp” — a ready-made WhatsApp message opens and Dr. Omnia takes it from there.')}</p>
        <div class="small" style="margin-top:12px;font-weight:800">${L('الخطة','Plan')}</div>
        <div class="chips" style="margin-top:6px">
          <label class="chip"><input type="radio" name="nvplanPick" value="month" checked style="margin-inline-end:6px">${L('متابعة شهرية','Monthly')}</label>
          <label class="chip"><input type="radio" name="nvplanPick" value="quarter" style="margin-inline-end:6px">${L('متابعة ٣ شهور','3 months')}</label>
        </div>
        <div class="small" style="margin-top:12px;font-weight:800">${L('طريقة الدفع','Payment method')}</div>
        <div class="chips" style="margin-top:6px">
          ${[['vodafone',L('فودافون كاش','Vodafone Cash')],['instapay',L('إنستاباي','InstaPay')],['bank',L('تحويل بنكي','Bank transfer')],['cash',L('كاش عند الاستلام','Cash on delivery')]].map((m,i)=>`<label class="chip"><input type="radio" name="nvpayPlan" value="${m[0]}" ${i===0?'checked':''} style="margin-inline-end:6px">${m[1]}</label>`).join('')}
        </div>
        <div class="notice info" style="margin-top:10px" data-nvsteps>${L('حوّلي المبلغ على فودافون كاش 01008615980، وابعتي صورة التحويل على واتساب مع كودك، والتفعيل بيتم بعد التأكيد.','Send the amount to Vodafone Cash 01008615980, then send the transfer screenshot on WhatsApp with your code — activation happens after confirmation.')}</div>
        <div class="notice info" style="margin-top:14px;text-align:start">
          <div style="font-weight:800;font-size:1rem;margin-bottom:8px">الدفع من خارج مصر</div>
          <ul style="margin:0;padding-inline-start:20px;font-size:.92rem;line-height:2">
            <li>السعودية: من تطبيق تحويل الراجحي أو إنجاز (بنك البلاد) ← «تحويل إلى مصر» ← الاستلام على محفظة فودافون كاش. رقم المحفظة 01008615980، والاسم زي ما هو مسجل: Omnia Yasser Ibrahim Soliman.</li>
            <li>الإمارات: من تطبيق أو فروع الأنصاري للصرافة ← Vodafone Cash Egypt. الرسوم حوالي 17.38 درهم لحد 1500 درهم.</li>
            <li>الكويت: من تطبيق أو فروع الملا للصيرفة ← «التحويل إلى المحافظ الإلكترونية» ← رقم المحفظة. الرسوم 1.5 دينار وتوصل فورًا.</li>
            <li>قطر: من تطبيق أو فروع الفردان للصرافة ← فودافون كاش مصر، والرسوم حسب المبلغ.</li>
            <li>الأردن: من العلاونة للصرافة ← فودافون كاش، وتسأل الفرع عن الرسوم.</li>
            <li>العراق: مفيش تحويل مباشر على المحفظة — ويسترن يونيون من زين كاش والاستلام كاش من فرع في مصر.</li>
          </ul>
          <p style="margin:10px 0 0;font-size:.9rem;opacity:.92">في كل الحالات: المحفظة مفعّلة، والاسم في الحوالة مطابق لاسم صاحب المحفظة.</p>
        </div>
        <button class="btn primary block" style="margin-top:14px" data-nvsub="1">${L('اشتركي على واتساب','Subscribe on WhatsApp')}</button>
        <p class="small" style="margin-top:8px">${L('كودك بيمشي مع الرسالة، ود. أمنية بتحدد الخصم وتبعتلك كود التفعيل بعد الدفع.','Your code travels with the message; Dr. Omnia sets the discount and sends your activation code after payment.')}</p>
      </div>

      <div class="card" style="margin-top:12px">
        <h3>${L('للعملاء بره مصر','For clients outside Egypt')}</h3>
        <div class="notice warn">${window.Region ? Region.payNote() : L('التحصيل الدولي قيد التفعيل.','International collection is being activated.')}</div>
        <p class="small" style="margin-top:8px">${L('العملة بتتغير حسب المنطقة، والسعر النهائي بتحدده د. أمنية وقت الحجز.','The currency follows your region; the final price is set by Dr. Omnia at booking.')}</p>
      </div>

      <div class="card" style="margin-top:12px">
        <h3>${L('كودك','Your code')}</h3>
        <div class="row between" style="margin-top:8px"><code style="font-size:1.2rem;font-weight:800;color:var(--accent-strong)">${esc(refCode(p))}</code>
        <button class="btn sm" data-act="copyCode">${L('نسخ','Copy')}</button></div>
        <p class="small" style="margin-top:8px">${L('الكود بيمشي مع رسالة الواتساب، ود. أمنية بتحدد الخصم وقت الحجز.','The code travels with the WhatsApp message; Dr. Omnia decides the discount at booking.')}</p>
      </div>
      <div class="notice warn" style="margin-top:12px">${L('المتابعة مش علاج طبي ومش بديل عن دكتور.','Follow-up is not medical treatment and not a substitute for a doctor.')}</div>`;
  };

  function bookingMessage(){
    const p = P(); const b = Nova.bmi(); const w = Nova.latestWeight();
    const lines = [L('مرحبًا د. أمنية، عايزة أحجز متابعة تغذية من تطبيق Novia.','Hello Dr. Omnia, I would like to book a nutrition follow-up from the Novia app.')];
    if (p && p.name) lines.push(L('الاسم: ','Name: ')+p.name);
    lines.push(L('الكود: ','Code: ')+refCode(p));
    if (w) lines.push(L('آخر وزن: ','Last weight: ')+num(w.kg)+L(' كجم',' kg'));
    if (b) lines.push(L('مؤشر كتلة الجسم: ','BMI: ')+num(b));
    if (p && p.goals && p.goals.length) lines.push(L('هدفي: ','My goal: ')+(p.goals[0]==='lose'?L('خسارة وزن','lose weight'):p.goals[0]==='gain'?L('زيادة وزن','gain weight'):p.goals[0]==='muscle'?L('بناء عضل','build muscle'):L('الحفاظ على الوزن','maintain')));
    lines.push(L('محتاجة أعرف تفاصيل المتابعة والدفع.','I would like the details of the follow-up and payment.'));

    return lines.join('\n');
  }

  /* ---------------- Free report ---------------- */
  window.Views.report = function(){
    const p = P(); const b = Nova.bmi(); const w = Nova.latestWeight();
    const bp = p.data.bp.slice(-1)[0]; const gl = p.data.glucose.slice(-1)[0];
    const meals = Nova.dayTotals(); const ws = p.data.workouts;
    const weekW = p.data.weights.filter(x=>new Date(x.ts) > new Date(Date.now()-7*864e5));
    const trend = (weekW.length>=2)? (weekW[weekW.length-1].kg - weekW[0].kg) : null;
    const recs = [];
    if (b && b >= 30) recs.push(L('وزنك في نطاق السمنة. أنسب بداية: عجز سعرات بسيط (٣٠٠–٥٠٠ سعرة) + مشي يومي، مش حمية قاسية.','Your weight is in the obesity range. The soundest start is a modest calorie deficit (300–500 kcal) plus daily walking, not a crash diet.'));
    if (b && b < 18.5) recs.push(L('وزنك أقل من الطبيعي. محتاجة سعرات وبروتين أعلى، وتقييم طبي للأسباب.','Your weight is below the healthy range. You need more calories and protein, plus a medical check of the causes.'));
    if (bp && (bp.sys>=130||bp.dia>=85)) recs.push(L('آخر ضغط سجلتيه أعلى من المثالي — قللي الملح، وامشي، وقيسي بانتظام، واعرضي القياس على دكتور.','Your last blood pressure is above the ideal — cut salt, walk, keep measuring, and show the readings to a doctor.'));
    if (gl && gl.mgdl >= 100) recs.push(L('سكرك الصايم في نطاق محتاج متابعة — قللي المشروبات السكرية والعصاير، وزوّدي الخضار والبروتين والمشي بعد الأكل.','Your fasting glucose is in a range worth following — cut sugary drinks and juices, and add vegetables, protein and a walk after meals.'));
    const water = Nova.todayWater();
    if (water < 8) recs.push(L('مية النهاردة '+num(water)+' كوب من ٨. ابدئي بكوب قبل كل وجبة.','Water today is '+num(water)+' of 8 cups. Start with a glass before each meal.'));
    if (meals.kcal === 0) recs.push(L('مسجلتيش أكل النهاردة — التسجيل هو اللي بيخلي الأرقام مفيدة.','Nothing logged today — logging is what makes the numbers useful.'));
    if (!ws.length) recs.push(L('مفيش تمارين مسجلة. ٣ جلسات في الأسبوع، ٢٠ دقيقة، بداية كويسة.','No sessions logged. Three 20-minute sessions a week is a good start.'));
    if (!recs.length) recs.push(L('بياناتك في نطاق كويس — كمّلي التسجيل أسبوع كامل عشان الصورة تبقى أوضح.','Your numbers look fine — keep logging for a full week so the picture is clearer.'));

    return `<div class="no-print"><button class="btn sm" data-act="nav" data-to="home" style="margin-bottom:12px">← ${L('رجوع','Back')}</button></div>
      <div class="card">
        <div class="row between"><div><div class="small">${L('تقرير مجاني','Free report')}</div><h2 style="margin:2px 0">${esc(p.name||L('بدون اسم','No name'))}</h2>
          <div class="small">${dstr(todayISO())} · ${L('كود','Code')}: ${esc(refCode(p))}</div></div>
          <div class="no-print"><button class="btn sm" data-act="print">${icon('doc')} ${L('طباعة / PDF','Print / PDF')}</button></div></div>
        <hr class="sep">
        <dl class="kv">
          <dt>${L('الوزن','Weight')}</dt><dd>${w? num(w.kg)+' '+L('كجم','kg'):'—'}</dd>
          <dt>${L('مؤشر كتلة الجسم','BMI')}</dt><dd>${b? num(b)+' — '+Nova.bmiClass(b).label:'—'}</dd>
          <dt>${L('اتجاه الأسبوع','This week')}</dt><dd>${trend===null? L('محتاج قياسين','Needs two readings') : (trend>0?'+':'')+num(trend.toFixed(1))+' '+L('كجم','kg')}</dd>
          <dt>${L('آخر ضغط','Last BP')}</dt><dd>${bp? num(bp.sys)+'/'+num(bp.dia):'—'}</dd>
          <dt>${L('آخر سكر صايم','Last fasting glucose')}</dt><dd>${gl? num(gl.mgdl)+' mg/dL':'—'}</dd>
          <dt>${L('أكل النهاردة','Food today')}</dt><dd>${num(Math.round(meals.kcal))} ${L('سعرة','kcal')}</dd>
          <dt>${L('تمارين مسجلة','Sessions')}</dt><dd>${num(ws.length)}</dd>
        </dl>
        <hr class="sep">
        <h3>${L('نصايح عامة من بياناتك','General advice from your data')}</h3>
        <ul class="prose" style="padding-inline-start:20px">${recs.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>
        <div class="notice warn" style="margin-top:12px">${L('التقرير ده تعليمي وملخص لتسجيلاتك انتي. مش تشخيص ولا خطة علاج، ومش بديل عن طبيب.','This report is educational and summarises your own entries. It is not a diagnosis or a treatment plan, and not a substitute for a doctor.')}</div>
      </div>
      <div class="card grad no-print" style="margin-top:12px">
        <h3>${L('عايزة خطة مخصوصة ليكي؟','Want a plan built for you?')}</h3>
        <p class="small">${L('متابعة شهر كامل مع د. أمنية — خطة أكل على حالتك، مراجعة أسبوعية، وأسئلة على واتساب. السعر النهائي بتحدده د. أمنية.','A full month with Dr. Omnia — a plan for your case, weekly review, and questions on WhatsApp. The final price is set by Dr. Omnia.')}</p>
        <a class="btn primary block" href="${waLink(bookingMessage())}" target="_blank" rel="noopener">${icon('wa')} ${L('احجزي متابعة','Book a follow-up')}</a>
        <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="nav" data-to="plans">${L('تفاصيل الخطط','Plan details')}</button></div>
      </div>`;
  };

  /* ---------------- Owner: codes ---------------- */
  function ownerGate(what){
    const st = Nova.state;
    if (st.adminUnlocked) return null;
    return `${pageHead(L('إعدادات صاحبة التطبيق على هذا الجهاز','Owner settings on this device'), L('الشاشة دي مش للعميلات. اللي بيروح للسيرفر من التطبيق حالة الاشتراك ونوع التذكير ووقته بس — من غير أي بيانات صحية.','Not for clients. The only things the app sends to the server are the subscription state and, if notifications are on, the reminder type and time — no health data.'))}
      <div class="card">
        ${st.adminPin? `<p class="small">${L('ادخلي كود الإدارة.','Enter the admin code.')}</p>
        <form data-act="unlockAdmin"><div class="field"><input name="pin" type="password" inputmode="numeric" maxlength="6" required placeholder="••••"></div>
        <button class="btn primary" type="submit">${L('دخول','Unlock')}</button></form>`
        : `<p class="small">${L('أول مرة: حددي كود إدارة (٤–٦ أرقام) بيتحفظ على الجهاز ده.','First time: set an admin code (4–6 digits). It is saved on this device.')}</p>
        <form data-act="setAdminPin"><div class="field"><input name="pin" type="password" inputmode="numeric" maxlength="6" required placeholder="••••"></div>
        <button class="btn primary" type="submit">${L('حفظ الكود','Save code')}</button></form>`}
        <div class="notice info" style="margin-top:10px">${L('ده كود على الجهاز مش حساب مالك. أي حد بيفتح التطبيق على جهاز جديد بيبدأ من الأول، ومفيش أي بيانات بتنتقل بين الأجهزة.','This is a device code, not an owner account. Anyone opening the app on a new device starts fresh, and nothing moves between devices.')}</div>
      </div>`;
  }

  window.Views.codes = function(){
    const gated = ownerGate(); if (gated) return gated;
    const rows = Nova.state.profiles.map(p=>{
      const w = (p.data.weights||[]).slice(-1)[0];
      return `<div class="item"><div class="grow"><b>${esc(p.name||L('بدون اسم','No name'))}</b>
        <small>${esc(refCode(p))} · ${w? num(w.kg)+' '+L('كجم','kg'):L('مفيش وزن','no weight')} · ${dstr(p.createdAt)}</small></div>
        <button class="btn sm" data-act="copyText" data-t="${esc(refCode(p))}">${L('نسخ','Copy')}</button></div>`;
    }).join('') || `<div class="empty">${L('مفيش بروفايلات لسه','No profiles yet')}</div>`;
    return `${pageHead(L('أكواد المتابعة','Follow-up codes'), L('كل بروفايل على الجهاز ده واخد كود — ده اللي بتوصلك بيه الطلبات.','Every profile on this device has a code — that is how requests reach you.'))}
      <div class="notice info">${L('الصفحة دي محلية على الجهاز ده. الأكواد بتتولد أول ما البروفايل يتعمل، وبتتبعت لك جوه رسالة الواتساب. لو عايزة تجمعي أكواد كل المستخدمين، خلي كل واحدة تبعت الكود في رسالتها.','This page is local to this device. Codes are created when a profile is made and travel inside the WhatsApp message. To collect every user’s code, ask them to send it with their message.')}</div>
      <div class="card" style="margin-top:12px"><h3>${L('الأكواد','Codes')}</h3><div class="list" style="margin-top:10px">${rows}</div></div>
      <div class="card" style="margin-top:12px"><h3>${L('أكواد التفعيل النهاردة','Activation codes for today')}</h3>
        <p class="small">${L('كل كود بيشتغل على الجهاز بتاع صاحبة البروفايل بس، وبيتحسب من كودها. ابعتيه لها بعد الدفع.','Each code only works on that profile’s device and is derived from its own code. Send it after payment.')}</p>
        <div style="margin-top:10px">${Nova.state.profiles.map(p=>{
          const pc = refCode(p);
          const m = Follow.makeCode(pc, 'M', Follow.today());
          const q = Follow.makeCode(pc, 'Q', Follow.today());
          const st = p.follow && p.follow.end ? p.follow.end : null;
          return `<div class="item" style="display:block">
            <div class="row between"><b>${esc(p.name||L('بدون اسم','No name'))}</b><small>${esc(pc)}${st? ' · '+L('مفعّلة لحد ','active to ')+dstr(st):''}</small></div>
            <div class="row between" style="margin-top:8px;gap:10px;flex-wrap:wrap"><code style="direction:ltr;display:inline-block;font-size:.95rem">${esc(m)}</code><button class="btn sm" data-act="copyText" data-t="${esc(m)}">${L('نسخ شهر','Copy month')}</button></div>
            <div class="row between" style="margin-top:8px;gap:10px;flex-wrap:wrap"><code style="direction:ltr;display:inline-block;font-size:.95rem">${esc(q)}</code><button class="btn sm" data-act="copyText" data-t="${esc(q)}">${L('نسخ ٣ شهور','Copy 3 months')}</button></div>
          </div>`;
        }).join('') || `<div class="empty">${L('مفيش بروفايلات','No profiles')}</div>`}</div>
      </div>
      <div class="card" style="margin-top:12px"><h3>${L('إزاي الكود يشتغل؟','How a code works')}</h3>
        <ol class="prose" style="padding-inline-start:20px">
          <li>${L('المستخدمة تفتح التطبيق وتعمل بروفايل، فيطلع لها كود زي NOVA-7K2P.','A user opens the app, creates a profile, and gets a code like NOVA-7K2P.')}</li>
          <li>${L('لما تضغط «احجزي متابعة»، الكود بيتبعت جوه رسالة الواتساب مع بياناتها.','When she taps “Book a follow-up”, the code travels inside the WhatsApp message with her details.')}</li>
          <li>${L('انتي بتحددي الخصم وقت الرد. التطبيق مش بيحسب خصم أوتوماتيك.','You decide the discount when you reply. The app never applies a discount automatically.')}</li>
          <li>${L('بعد الدفع، ابعتي لها كود التفعيل من الكارت اللي فوق. هي بتكتبه في «متابعتي» فيتفعّل على جهازها.','After payment, send her an activation code from the card above. She types it in “My follow-up” and it activates on her device.')}</li>
        </ol></div>`;
  };

  /* ---------------- Profile ---------------- */
  window.Views.profile = function(){
    const p = P();
    return `${pageHead(L('حسابي','Profile'), L('بياناتك الصحية وإعداداتك على جهازك — واللي بيروح للسيرفر حالة الاشتراك ونوع التذكير ووقته بس.','Your health data and settings stay on your device — only the subscription state and the reminder type and time go to the server.'))}
      <div class="card">
        <div class="row" style="gap:14px"><div class="icon-btn avatar" style="width:52px;height:52px;font-size:1.2rem">${esc((p.name||'N').slice(0,1).toUpperCase())}</div>
          <div class="grow"><b style="font-size:1.05rem">${esc(p.name||L('بدون اسم','No name'))}</b>
            <div class="small">${roleLabel(p.role)} · ${esc(refCode(p))}</div></div>
          <button class="btn sm" data-act="modal" data-m="editProfile">${L('تعديل','Edit')}</button></div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${L('الثيم','Theme')}</h3>
        <p class="small">${L('ستة ثيمات، ونفس التخطيط في كلهم. بيتحفظ ويبقى عليه.','Six themes, same layout in all of them. Your choice is saved.')}</p>
        <div class="row between" style="margin-top:8px;gap:10px;flex-wrap:wrap">
          <span class="small">${L('الثيم الحالي:','Current theme:')} <b style="color:var(--accent-strong)">${{light:L('حديقة','Garden'),sea:L('بحر','Sea'),night:L('ليلي','Night'),sunny:L('شمس','Sunny'),mint:L('نعنع','Mint'),rose:L('وردي','Rose')}[Nova.state.theme]||L('حديقة','Garden')}</b></span>
          <button class="btn sm" data-act="tvThemeSheet">${L('غيّري الثيم','Change theme')}</button>
        </div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${L('المنطقة','Region')}</h3>
        <p class="small">${L('بتغيّر العملة والأسعار، وقاعدة الأكل (مصري ولا خليجي)، وبعض الكلام في التطبيق.','Changes the currency and prices, the food table (Egyptian or Gulf) and some of the wording.')}</p>
        <div class="chips" style="margin-top:8px">
          ${[['egypt',L('مصر','Egypt')],['gulf',L('الخليج','Gulf')],['iraq',L('العراق','Iraq')]].map(([k,v])=>`<button class="chip ${(Nova.state.region||'egypt')===k?'on':''}" data-act="setRegion" data-k="${k}">${v}</button>`).join('')}
        </div>
        <p class="small" style="margin-top:8px">${L('العملة:','Currency:')} ${window.Region? Region.currencyLabel() : ''} · ${window.Region? Region.priceText() : ''}</p>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${L('اللغة','Language')}</h3>
        <div class="chips" style="margin-top:8px">
          <button class="chip ${Nova.state.lang!=='en'?'on':''}" data-act="setLang" data-k="ar">العربية</button>
          <button class="chip ${Nova.state.lang==='en'?'on':''}" data-act="setLang" data-k="en">English</button>
        </div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${L('الأجهزة','Devices')}</h3>
        <p class="small">${L('ربط الساعات والأجهزة الذكية محتاج حساب وتطبيق من الشركة المصنعة — مش متاح في النسخة المجانية.','Connecting watches and wearables needs an account and the maker’s app — not available in the free version.')}</p>
        <span class="badge-soon">${L('قريبًا','Coming soon')}</span>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${L('قفل التطبيق بكود','App lock')}</h3>
        <p class="small">${L('كود ٤ أرقام على الجهاز ده بس، بيتطلب كل مرة تفتحي التطبيق. لو نسيته مفيش استرجاع.','A 4-digit code on this device only, asked each time you open the app. If you forget it there is no recovery.')}</p>
        ${p.pin
          ? `<div class="row" style="margin-top:8px"><button class="btn" data-act="clearPin">${L('شيل الكود','Remove the code')}</button></div>`
          : `<form data-act="setPin" style="margin-top:8px"><div class="field"><input name="pin" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]*" placeholder="${L('٤ أرقام','4 digits')}" required></div>
             <button class="btn" type="submit">${L('حفظ الكود','Save the code')}</button></form>`}
      </div>
      ${Nova.state.profiles.length>1? `<div class="card" style="margin-top:12px">
        <h3>${L('البروفايلات على الجهاز','Profiles on this device')}</h3>
        <p class="small">${L('كل بروفايل بياناته لوحده على نفس الجهاز.','Each profile keeps its own data on the same device.')}</p>
        <div style="margin-top:8px">${Nova.state.profiles.map(x=>`<button class="btn sm block" style="margin-bottom:6px" data-act="lockSwitch" data-k="${x.id}">${x.id===p.id? '✓ ':''}${esc(x.name||L('بدون اسم','No name'))}${x.pin? ' 🔒':''}</button>`).join('')}</div>
      </div>`:''}
      <div class="card" style="margin-top:12px">
        <h3>${L('شاركي كودك','Share your code')}</h3>
        <p class="small">${L('لو صاحبتك جربت التطبيق وقالت كودك، د. أمنية بتشوف الكود في رسالتها. مفيش خصم أوتوماتيك — هي اللي بتقرر.','If a friend tries the app and mentions your code, Dr. Omnia sees it in her message. Nothing is discounted automatically — she decides.')}</p>
        <div class="row between" style="margin-top:8px"><code style="font-size:1.1rem;font-weight:800;color:var(--accent-strong)">${esc(refCode(p))}</code>
          <a class="btn sm" href="https://wa.me/?text=${encodeURIComponent(L('جربي تطبيق Novia — صحتك على طريقتك: https://doctornoun.github.io/nova/ — كودي: ','Try the Novia app: https://doctornoun.github.io/nova/ — my code: ')+refCode(p))}" target="_blank" rel="noopener">${L('شاركي على واتساب','Share on WhatsApp')}</a></div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${L('بياناتك','Your data')}</h3>
        <div class="btn-row" style="margin-top:8px">
          <button class="btn" data-act="exportData">${L('تصدير نسخة','Export a copy')}</button>
          <button class="btn" data-act="nav" data-to="admin">${L('لوحة المتابعة','Dashboard')}</button>
          <button class="btn danger" data-act="wipe">${L('مسح كل البيانات','Delete all data')}</button>
        </div>
        <p class="small" style="margin-top:10px">${L('بياناتك الصحية (القياسات والأكل والأدوية والتقارير) متخزنة في المتصفح على الجهاز ده. اللي بيروح للسيرفر بس: حالة الاشتراك (كود التفعيل ووقت التجربة) ونوع التذكير ووقته لو شغّلتي الإشعارات — من غير أسماء أدوية ولا أي تفاصيل صحية. مفيش حساب أونلاين ومفيش مزامنة بين الأجهزة، ولو مسحتي بيانات المتصفح البيانات بتروح.','Your health data (measurements, food, medicines, reports) is stored in this browser on this device. The only things that go to the server are the subscription state (activation code and trial time) and, if you turn notifications on, the reminder type and time — never medicine names or any health detail. There is no online account and no syncing between devices, and clearing browser data deletes it.')}</p>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${L('عن التطبيق','About')}</h3>
        <p class="small">${L('Novia — نسخة مجانية بالكامل، بيانات محلية، بدون أي دفع إلكتروني. المحتوى تعليمي ومش تشخيص أو وصفة.','Novia — a completely free build with local data and no online payment. Content is educational, not a diagnosis or prescription.')}</p>
        <p class="small" style="margin-top:6px;opacity:.85">${L('التطبيق ده مستقل عن موقع Be Fit Nova Wellness (befit-habits-eg.github.io/nova-wellness-omnia) — الاتنين لنفس الشخص، وكل واحد ليه غرضه: ده منظومة صحية، وده موقع الكورسات والمتابعة.','This app is separate from the Be Fit Nova Wellness site (befit-habits-eg.github.io/nova-wellness-omnia). Both belong to the same person and serve different purposes: this one is a health system, that one is the courses and follow-up site.')}</p>
        <div class="row" style="margin-top:8px"><button class="btn sm" data-act="nav" data-to="plans">${L('خطط المتابعة','Follow-up plans')}</button>
          <button class="btn sm ghost" data-act="nav" data-to="admin">${L('إدارة (لصاحبة التطبيق)','Admin (owner)')}</button></div>
      </div>`;
  };


  /* steps text per payment method (only Vodafone Cash shows a number) */
  function nvStepsText(method){
    if (method === 'vodafone') return L('حوّلي المبلغ على فودافون كاش 01008615980، وابعتي صورة التحويل على واتساب مع كودك، والتفعيل بيتم بعد التأكيد.','Send the amount to Vodafone Cash 01008615980, then send the transfer screenshot on WhatsApp with your code — activation happens after confirmation.');
    if (method === 'instapay') return L('إنستاباي: د. أمنية تبعتلك بيانات التحويل على واتساب، وابعتي صورة التحويل مع كودك، والتفعيل بيتم بعد التأكيد.','InstaPay: Dr. Omnia sends the transfer details on WhatsApp; send the transfer screenshot with your code — activation happens after confirmation.');
    if (method === 'bank') return L('التحويل البنكي: د. أمنية تبعتلك بيانات الحساب على واتساب، وابعتي صورة التحويل مع كودك، والتفعيل بيتم بعد التأكيد.','Bank transfer: Dr. Omnia sends the account details on WhatsApp; send the transfer screenshot with your code — activation happens after confirmation.');
    return L('كاش عند الاستلام: التفاصيل بتتفق عليها مع د. أمنية على واتساب.','Cash on delivery: you agree the details with Dr. Omnia on WhatsApp.');
  }
  document.addEventListener('change', function(e){
    var r = e.target;
    if (!r || r.name !== 'nvpayPlan') return;
    var card = r.closest ? r.closest('.card') : null;
    if (!card) return;
    var box = card.querySelector('[data-nvsteps]');
    if (box) box.textContent = nvStepsText(r.value);
  });

  /* subscribe-from-plans: build a WhatsApp message from the plan + payment pick */
  if (!window.__nvPlanWaBound) {
    window.__nvPlanWaBound = true;
    document.addEventListener('click', function(e){
      var btn = e.target && e.target.closest ? e.target.closest('[data-nvsub]') : null;
      if (!btn) return;
      var card = btn.closest('.card'); if (!card) return;
      var planEl = card.querySelector('input[name="nvplanPick"]:checked');
      var payEl = card.querySelector('input[name="nvpayPlan"]:checked');
      var plan = planEl && planEl.parentNode ? planEl.parentNode.textContent.trim() : '';
      var method = payEl && payEl.parentNode ? payEl.parentNode.textContent.trim() : '';
      var name = '';
      try { name = (Nova.state.profiles.find(function(p){ return p.id === Nova.state.activeId; }) || {}).name || ''; } catch (err) {}
      var code = '';
      try { code = refCode(Nova.profile()); } catch (err) {}
      var text = L('أنا ','Hi, I am ') + name
        + L(' وعايزة أشترك في متابعة نوفا. الخطة: ',' and I want to subscribe to a Novia follow-up. Plan: ') + plan
        + L(' — طريقة الدفع: ',' — payment method: ') + method
        + L('. كودي: ','. My code: ') + code;
      window.open('https://wa.me/201060713242?text=' + encodeURIComponent(text), '_blank');
    });
  }

  window.modals = window.modals || {};
  window.modals.editProfile = function(){
    const p = P();
    return `<h3>${L('تعديل البروفايل','Edit profile')}</h3>
      <form data-act="saveProfile">
        <div class="field"><label>${L('الاسم','Name')}</label><input name="name" value="${esc(p.name)}" required></div>
        <div class="grid g2">
          <div class="field"><label>${L('النوع','Sex')}</label><select name="sex"><option value="female" ${p.sex==='female'?'selected':''}>${L('أنثى','Female')}</option><option value="male" ${p.sex==='male'?'selected':''}>${L('ذكر','Male')}</option></select></div>
          <div class="field"><label>${L('سنة الميلاد','Birth year')}</label><input name="birthYear" type="number" min="1930" max="2020" value="${p.birthYear||''}"></div>
          <div class="field"><label>${L('الطول (سم)','Height (cm)')}</label><input name="heightCm" type="number" min="120" max="220" value="${p.heightCm||''}"></div>
          <div class="field"><label>${L('الدور','Role')}</label><select name="role">
            ${[['member',L('مستخدمة','Member')],['dietitian',L('أخصائية تغذية','Dietitian')],['trainer',L('مدربة','Trainer')],['admin',L('مديرة','Admin')]].map(([k,v])=>`<option value="${k}" ${p.role===k?'selected':''}>${v}</option>`).join('')}
          </select></div>
        </div>
        <div class="row"><button class="btn primary" type="submit">${L('حفظ','Save')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
      </form>`;
  };

  /* ---------------- Admin / professional dashboard ---------------- */
  function last7(){
    const out = [];
    for (let i=6; i>=0; i--){ const d = new Date(); d.setDate(d.getDate()-i); out.push(d.toISOString().slice(0,10)); }
    return out;
  }
  function weekStats(p){
    const days = last7();
    const meals = p.data.meals || {};
    const mealsDays = days.filter(d => (meals[d]||[]).length).length;
    const mealsCount = days.reduce((a,d)=>a + (meals[d]||[]).length, 0);
    const ws = (p.data.workouts||[]).filter(w => days.indexOf(String(w.ts||'').slice(0,10)) >= 0).length;
    const waterDays = days.filter(d => (p.data.water||{})[d] > 0).length;
    const weights = (p.data.weights||[]);
    const first = weights.find(w => String(w.ts||'').slice(0,10) >= days[0]);
    const last = weights.slice(-1)[0];
    const dw = (first && last && first !== last) ? +(last.kg - first.kg).toFixed(1) : null;
    return { days, mealsDays, mealsCount, sessions: ws, waterDays, dw, lastWeight: last? last.kg : null };
  }

  window.Views.admin = function(){
    const gated = ownerGate(); if (gated) return gated;
    const profiles = Nova.state.profiles;
    const wk = profiles.map(p => ({ p, s: weekStats(p) }));
    const totMeals = wk.reduce((a,x)=>a + x.s.mealsCount, 0);
    const totSess = wk.reduce((a,x)=>a + x.s.sessions, 0);
    const activeFollow = profiles.filter(p => p.follow && p.follow.end && new Date(p.follow.end) >= new Date(new Date().toISOString().slice(0,10))).length;
    const maxMeals = Math.max(1, ...last7().map(d => profiles.reduce((a,p)=>a + (((p.data.meals||{})[d])||[]).length, 0)));
    const chart = last7().map(d => {
      const n = profiles.reduce((a,p)=>a + (((p.data.meals||{})[d])||[]).length, 0);
      const h = Math.round(n / maxMeals * 100);
      return `<div style="flex:1;text-align:center"><div style="height:70px;display:flex;align-items:flex-end"><i style="display:block;width:100%;height:${h}%;min-height:3px;border-radius:6px 6px 0 0;background:var(--accent)"></i></div><div class="small" style="margin-top:4px">${d.slice(8)}</div></div>`;
    }).join('');
    const cards = profiles.map(p=>{
      const w = (p.data.weights||[]).slice(-1)[0];
      const b = p.heightCm && w ? +(w.kg/Math.pow(p.heightCm/100,2)).toFixed(1) : null;
      const bp = (p.data.bp||[]).slice(-1)[0];
      return `<div class="card" style="margin-bottom:10px">
        <div class="row between"><div><b>${esc(p.name||L('بدون اسم','No name'))}</b>
          <div class="small">${roleLabel(p.role)} · ${esc(refCode(p))} · ${dstr(p.createdAt)}</div></div>
          <div class="row"><button class="btn sm ghost" data-act="weekCard" data-k="${p.id}">${L('كارت الأسبوع','Week card')}</button>
            <button class="btn sm" data-act="switchProfile" data-id="${p.id}">${L('فتح','Open')}</button></div></div>
        <div class="row wrap" style="margin-top:10px;gap:6px">
          <span class="pill mute">${L('آخر نشاط','Last activity')} ${p.data.weights.length? dstr(p.data.weights[p.data.weights.length-1].ts) : L('مفيش','none')}</span>
          <span class="pill mute">${L('أكل مسجل','Meals logged')} ${num(Object.keys(p.data.meals||{}).length)} ${L('يوم','days')}</span>
          <span class="pill mute">${L('تمارين','Sessions')} ${num((p.data.workouts||[]).length)}</span>
        </div>
      </div>`;
    }).join('') || `<div class="empty">${L('مفيش بروفايلات','No profiles')}</div>`;

    const audit = (Nova.state.audit||[]).slice(0,20).map(a=>`<div class="item"><div class="grow"><b>${esc(a.action)}</b><small>${esc(a.who)} · ${dtime(a.ts)}${a.detail? ' · '+esc(a.detail):''}</small></div></div>`).join('') || `<div class="empty">${L('مفيش سجل','No log yet')}</div>`;

    return `${pageHead(L('لوحة المتابعة','Dashboard'), L('متابعة محلية: البروفايلات، الأعلام، التقرير، والسجل.','Local dashboard: profiles, flags, reports and the audit log.'))}
      <div class="grid g4" style="margin-bottom:12px">
        ${statCard(L('بروفايلات','Profiles'), num(profiles.length), L('على الجهاز','on this device'), 'info')}
        ${statCard(L('أعلام خطر','Flags'), num(Nova.flags().length), L('للبروفايل المفتوح','for open profile'), Nova.flags().length? 'warn':'ok')}
        ${statCard(L('جلسات مسجلة','Sessions'), num((P().data.workouts||[]).length), '', 'ok')}
        ${statCard(L('أكواد','Codes'), num(profiles.length), L('جاهزة للإرسال','ready to send'), 'mute')}
      </div>
      <div class="card" style="margin-bottom:12px">
        <div class="row between"><h3 style="margin:0">${L('آخر ٧ أيام','Last 7 days')}</h3><span class="pill mute">${L('من بيانات الجهاز','from this device')}</span></div>
        <div class="row" style="gap:6px;margin-top:12px;align-items:flex-end">${chart}</div>
        <div class="row wrap" style="gap:8px;margin-top:12px">
          <span class="pill mute">${L('وجبات مسجلة','meals logged')}: ${num(totMeals)}</span>
          <span class="pill mute">${L('جلسات','sessions')}: ${num(totSess)}</span>
          <span class="pill mute">${L('متابعات مفعّلة','active follow-ups')}: ${num(activeFollow)}</span>
        </div>
        <p class="small" style="margin-top:10px">${L('الأرقام دي من البروفايلات الموجودة على الجهاز ده بس — مفيش بيانات بتيجي من أجهزة تانية.','These numbers come only from the profiles on this device — nothing arrives from other devices.')}</p>
      </div>
      <div class="card"><div class="row between"><h3>${L('ملخص البروفايل المفتوح','Summary for the open profile')}</h3>
        <div class="row"><button class="btn sm" data-act="nav" data-to="report">${L('فتح التقرير','Open report')}</button></div></div>
        <p class="small">${L('التقرير بيطلع من تسجيلات البروفايل المفتوح، وبيتطبع من المتصفح كـ PDF.','The report is built from the open profile’s entries and prints from the browser as a PDF.')}</p></div>
      <div class="section-head"><h2>${L('البروفايلات','Profiles')}</h2></div>${cards}
      <div class="card"><div class="row between"><h3>${L('سجل النشاط','Audit log')}</h3><span class="small">${L('آخر ٢٠','last 20')}</span></div>
        <div class="list" style="margin-top:10px">${audit}</div></div>
      <div class="notice info" style="margin-top:12px">${L('كل حاجة هنا محلية على الجهاز ده. مفيش سجلات مرضى ولا بيانات طبية بتتخزن لأي حد غير صاحبة الجهاز، ومفيش أي مزامنة بين الأجهزة.','Everything here is local to this device. There are no patient records or medical files beyond what the device owner entered, and nothing syncs between devices.')}</div>`;
  };

  Object.assign(window.Actions, {
    setAdminPin(form){
      const pin = (form.pin.value||'').trim();
      if (!/^[0-9]{4,6}$/.test(pin)) return toast(L('الكود لازم ٤–٦ أرقام','The code must be 4–6 digits'));
      Nova.state.adminPin = pin; Nova.state.adminUnlocked = true; Nova.save();
      toast(L('اتحفظ — القسم اتفتح','Saved — unlocked')); render();
    },
    unlockAdmin(form){
      if ((form.pin.value||'').trim() !== Nova.state.adminPin) return toast(L('الكود غلط','Wrong code'));
      Nova.state.adminUnlocked = true; Nova.save(); render();
    },
    lockAdmin(){ Nova.state.adminUnlocked = false; Nova.save(); toast(L('اتقفل','Locked')); render(); },
    print(){ window.print(); },
    copyCode(){ copyText(refCode(P())); },
    copyText(t){ copyText(t); },
    switchProfile(id){ Nova.setActive(id); toast(L('اتفتح','Opened')); go('#/admin'); },
    weekCard(id){
      const p = Nova.state.profiles.find(x => x.id === id); if (!p) return;
      const s = weekStats(p);
      const flagText = (function(){
        const out = [];
        if (!s.mealsDays) out.push(L('مفيش أكل مسجل الأسبوع ده','No meals logged this week'));
        if (s.dw !== null && Math.abs(s.dw) >= 1) out.push(L('تغيّر وزن ','Weight change ')+num(Math.abs(s.dw))+L(' كجم',' kg'));
        if (!s.sessions) out.push(L('مفيش جلسات تمرين','No workout sessions'));
        return out.length ? out : [L('مفيش حاجة ملفتة','Nothing stands out')];
      })();
      openModal(`<h3>${L('كارت أسبوع','Week card')} — ${esc(p.name||L('بدون اسم','No name'))}</h3>
        <div class="small">${esc(refCode(p))} · ${L('آخر ٧ أيام','last 7 days')}</div>
        <dl class="kv" style="margin-top:12px">
          <dt>${L('أيام فيها أكل','Days with food')}</dt><dd>${num(s.mealsDays)}/7</dd>
          <dt>${L('وجبات مسجلة','Meals logged')}</dt><dd>${num(s.mealsCount)}</dd>
          <dt>${L('جلسات تمرين','Workout sessions')}</dt><dd>${num(s.sessions)}</dd>
          <dt>${L('أيام مية','Water days')}</dt><dd>${num(s.waterDays)}/7</dd>
          <dt>${L('آخر وزن','Latest weight')}</dt><dd>${s.lastWeight? num(s.lastWeight)+L(' كجم',' kg') : L('مفيش','none')}</dd>
          <dt>${L('تغيّر الوزن','Weight change')}</dt><dd>${s.dw === null ? L('مش كفاية قياسات','not enough data') : (s.dw > 0? '+'+num(s.dw) : num(s.dw))+L(' كجم',' kg')}</dd>
        </dl>
        <div class="notice info" style="margin-top:12px">${flagText.map(t=>esc(t)).join(' · ')}</div>
        <p class="small" style="margin-top:10px">${L('الكارت ده ملخص أرقام مسجلة، مش تقييم طبي ولا تشخيص.','This card summarises logged numbers; it is not a medical assessment or a diagnosis.')}</p>
        <div class="row" style="margin-top:12px"><button class="btn" onclick="window.print()">${L('طباعة','Print')}</button><button class="btn ghost" data-act="closeModal">${L('إغلاق','Close')}</button></div>`);
    },
    saveProfile(form){
      const h = +form.heightCm.value;
      if (h && (h<120||h>220)) return toast(L('الطول مش منطقي','Height looks off'));
      Nova.update({name:form.name.value.trim(), sex:form.sex.value, birthYear:+form.birthYear.value||null, heightCm:h||null, role:form.role.value});
      closeModal(); toast(L('اتحفظ','Saved')); render();
    },
    setTheme(k){ Nova.state.theme = k; Nova.save(); applyTheme(k); render(); toast(L('الثيم اتغيّر','Theme changed')); },
    setLang(k){ Nova.state.lang = k; Nova.save(); document.documentElement.lang = k==='en'?'en':'ar'; document.documentElement.dir = k==='en'?'ltr':'rtl'; render(); },
    exportData(){ download('nova-wellness-data.json', JSON.stringify(Nova.state, null, 2)); },
    wipe(){
      if(!confirm(L('ده هيمسح كل البيانات على الجهاز ده نهائي. متأكدة؟','This deletes every record on this device for good. Are you sure?'))) return;
      Nova.reset(); location.hash = ''; location.reload();
    }
  });
})();
