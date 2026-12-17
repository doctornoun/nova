/* Novia — booking form + "why follow up" page */
(function(){
  const P = () => Nova.profile();
  const CONDS = () => (window.NOVIA_CONDITIONS || []).map(c => ({id:c.id, ar:c.name_ar, en:c.name_en}));
  const GOALS = [['lose',L('تخسيس','Lose weight')],['gain',L('زيادة وزن','Gain weight')],['sugar',L('تنظيم السكر','Blood sugar control')],['general',L('صحة عامة','General health')]];
  const PLANS = () => [['month', L('متابعة شهرية — ','Monthly follow-up — ')+Region.priceText()],['quarter', L('متابعة ٣ شهور — ','3-month follow-up — ')+Region.quarterText()]];

  window.Views.book = function(){
    const p = P();
    const w = Nova.latestWeight();
    return `${pageHead(L('احجزي متابعة','Book a follow-up'), L('املاكي البيانات مرة واحدة، والرسالة بتوصل لد. أمنية جاهزة.','Fill this once; the message reaches Dr. Omnia ready to read.'))}
      <form class="card" data-act="bookSubmit">
        <div class="field"><label>${L('الاسم','Name')}</label><input name="fullname" required minlength="2" maxlength="40" value="${esc(p.name||'')}"></div>
        <div class="grid g2">
          <div class="field"><label>${L('السن','Age')}</label><input name="age" type="number" min="12" max="90" required value="${p.birthYear? (new Date().getFullYear()-p.birthYear):''}"></div>
          <div class="field"><label>${L('الوزن (كجم)','Weight (kg)')}</label><input name="weight" type="number" min="25" max="300" step="0.1" required value="${w? w.kg:''}"></div>
          <div class="field"><label>${L('الطول (سم)','Height (cm)')}</label><input name="height" type="number" min="120" max="220" required value="${p.heightCm||''}"></div>
          <div class="field"><label>${L('الهدف','Goal')}</label><select name="goal">${GOALS.map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>${L('الخطة المطلوبة','Plan')}</label><select name="plan">${PLANS().map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
        <div class="field"><label>${L('عندك أي من الحالات دي؟ (اختياري)','Any of these conditions? (optional)')}</label>
          <div class="chips">${CONDS().map(c=>`<button type="button" class="chip" data-act="bookCond" data-k="${c.id}">${esc(c.ar)}</button>`).join('')}</div>
        </div>
        <div class="field"><label>${L('ملاحظات (اختياري)','Notes (optional)')}</label><textarea name="notes" rows="3" maxlength="400" placeholder="${L('مثال: بحب الأكل المصري، ومش بحب السمك','e.g. I eat Egyptian food, I do not like fish')}"></textarea></div>
        <label class="check" style="margin-top:6px"><input type="checkbox" name="consent" required>
          <span>${L('أوافق إن البيانات اللي فوق (الاسم والسن والوزن والطول والهدف والخطة والحالات اللي اخترتها والملاحظات) تتبعت على واتساب 01060713242 لد. أمنية. باقي بياناتي على جهازي ومش بتتبعت.','I agree that the details above (name, age, weight, height, goal, plan, any conditions I chose and my notes) are sent on WhatsApp to 01060713242. My other data stays on my device and is not sent.')}</span></label>
        <div class="notice info" style="margin-top:10px">${L('مفيش دفع جوه التطبيق. بعد ما تبعتي الرسالة، د. أمنية بترد عليك وتقولك طريقة الدفع والكود.','No payment inside the app. After you send the message, Dr. Omnia replies with the payment method and your code.')}</div>
        <button class="btn primary block" style="margin-top:12px" type="submit">${icon('wa')} ${L('ابعتي الحجز على واتساب','Send the booking on WhatsApp')}</button>
        <div class="row" style="margin-top:10px"><button type="button" class="btn sm ghost" data-act="nav" data-to="why">${L('ليه تتابعي معايا؟','Why follow up with me?')}</button></div>
      </form>`;
  };

  let BOOKCONDS = [];
  window.__BOOKCONDS = () => BOOKCONDS;

  window.Views.why = function(){
    const points = [
      [L('خطة على أكلك انتي','A plan on your own food'), L('مش قايمة أكل أجنبي مش هتلاقيه. الخطة بتتبني على اللي بتاكليه فعلًا: الفول، العيش البلدي، الرز، الفراخ، والخضار اللي في بيتك.','Not a foreign menu you will never find. The plan is built on what you actually eat: ful, baladi bread, rice, chicken and the vegetables in your kitchen.')],
      [L('مراجعة كل أسبوع','A weekly review'), L('بنشوف الوزن والمحيط والأكل، ونعدّل قبل ما الوزن يثبت شهر.','We look at weight, waist and food, and adjust before the scale sits still for a month.')],
      [L('تعديل لما الوزن يثبت','Adjusting when the scale stalls'), L('الثبات مش فشل. بنغيّر الكميات والحركة والتفاصيل الصغيرة بدل ما نقلل الأكل لحد الحرمان.','A plateau is not failure. We change amounts, movement and the small details instead of cutting food down to deprivation.')],
      [L('حد بيرد عليك','Someone answers you'), L('أسئلتك على واتساب طول الشهر، مش تطبيق بيسيبك تتخبطي لوحدك.','Your questions on WhatsApp all month — not an app leaving you to guess alone.')],
      [L('أكل مصري بكميات البيت','Egyptian food in household portions'), L('رغيف، كوباية، طبق — مش جرامات على ميزان.','A loaf, a cup, a plate — not grams on a scale.')],
      [L('من غير وعود','No promises'), L('مفيش وعد بكيلو معين ولا نتيجة مضمونة. الشغل بيتم بالتدريج، والنتيجة بتختلف من جسم لجسم.','No promise of a set number of kilos and no guaranteed result. It is gradual work, and it differs from one body to another.')]
    ];
    return `${pageHead(L('ليه تتابعي معايا؟','Why follow up with me?'), L('كلام واضح، من غير مبالغة.','Plain words, no hype.'))}
      ${points.map(([t,d])=>`<div class="card tone-plans" style="margin-bottom:10px"><b>${esc(t)}</b><p class="small" style="margin:6px 0 0">${esc(d)}</p></div>`).join('')}
      <div class="card" style="margin-top:6px">
        <h3>${L('المتابعة مش بديل عن دكتور','Follow-up is not a substitute for a doctor')}</h3>
        <p class="small">${L('لو عندك حالة محتاجة دواء أو تحاليل، لازم طبيب. المتابعة بتاعتنا تغذية وسلوك، مش تشخيص ولا علاج.','If your case needs medicine or tests, that needs a physician. Our follow-up is nutrition and behaviour — not diagnosis or treatment.')}</p>
      </div>
      <a class="btn primary block" style="margin-top:12px" href="#/book">${L('احجزي متابعة','Book a follow-up')}</a>`;
  };

  Object.assign(window.Actions, {
    bookCond(k, el){
      if (!el) el = document.querySelector('[data-act="bookCond"][data-k="'+k+'"]');
      const i = BOOKCONDS.indexOf(k);
      if (i>=0) BOOKCONDS.splice(i,1); else BOOKCONDS.push(k);
      el.classList.toggle('on');
    },
    bookSubmit(form){
      const name = form.fullname.value.trim();
      const age = +form.age.value, weight = +form.weight.value, height = +form.height.value;
      if (name.length < 2) return toast(L('اكتبي اسمك','Enter your name'));
      if (!age || age < 12 || age > 90) return toast(L('السن لازم يكون بين ١٢ و٩٠','Age should be between 12 and 90'));
      if (!weight || weight < 25 || weight > 300) return toast(L('الوزن مش منطقي','That weight looks off'));
      if (!height || height < 120 || height > 220) return toast(L('الطول مش منطقي','That height looks off'));
      const p = P();
      const goalLabel = (GOALS.find(g=>g[0]===form.goal.value)||[,''])[1];
      const planLabel = (PLANS().find(g=>g[0]===form.plan.value)||[,''])[1];
      const condNames = BOOKCONDS.map(id => (CONDS().find(c=>c.id===id)||{}).ar).filter(Boolean);
      const lines = [
        L('مرحبًا د. أمنية، عايزة أحجز متابعة تغذية من تطبيق Novia.','Hello Dr. Omnia, I would like to book a nutrition follow-up from the Novia app.'),
        '',
        L('الاسم: ','Name: ') + name,
        L('الكود: ','Code: ') + refCode(p),
        L('السن: ','Age: ') + num(age),
        L('الوزن: ','Weight: ') + num(weight) + L(' كجم',' kg'),
        L('الطول: ','Height: ') + num(height) + L(' سم',' cm'),
        L('الهدف: ','Goal: ') + goalLabel,
        L('الخطة: ','Plan: ') + planLabel
      ];
      if (condNames.length) lines.push(L('حالات مسجلة: ','Recorded conditions: ') + condNames.join('، '));
      const notes = form.notes.value.trim();
      if (notes) lines.push(L('ملاحظات: ','Notes: ') + notes);
      lines.push('', L('محتاجة أعرف طريقة الدفع والكود.','I would like the payment method and my code.'));
      if (!form.consent || !form.consent.checked) return toast(L('لازم توافقي على إرسال البيانات الأول','Please agree to sending the details first'));
      const summary = [
        [L('الاسم','Name'), name],
        [L('السن','Age'), num(age)],
        [L('الوزن','Weight'), num(weight) + L(' كجم',' kg')],
        [L('الطول','Height'), num(height) + L(' سم',' cm')],
        [L('الهدف','Goal'), goalLabel],
        [L('الخطة','Plan'), planLabel]
      ];
      if (condNames.length) summary.push([L('الحالات','Conditions'), condNames.join('، ')]);
      if (notes) summary.push([L('ملاحظات','Notes'), notes]);
      openModal(`<h3>${L('قبل ما تبعتي — دي البيانات اللي هتتبعت','Before you send — this is what will be sent')}</h3>
        <div class="notice warn">${L('هيتبعت على واتساب 01060713242: اسمك، سنك، وزنك، طولك، هدفك، الخطة، الحالات اللي اخترتيها، وملاحظاتك. بياناتك التانية على جهازك ومش بتتبعت.','This goes on WhatsApp to 01060713242: your name, age, weight, height, goal, plan, any conditions you chose and your notes. Your other data stays on your device and is not sent.')}</div>
        <dl class="kv" style="margin-top:10px">${summary.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="row" style="margin-top:14px"><button class="btn primary" id="confirmSend">${icon('wa')} ${L('أيوه، ابعتي على واتساب','Yes, send on WhatsApp')}</button>
        <button class="btn ghost" data-act="closeModal">${L('لأ، رجعيني','No, take me back')}</button></div>`);
      const btn = document.getElementById('confirmSend');
      if (btn) btn.onclick = () => {
        closeModal();
        window.open(waLink(lines.join('\n')), '_blank', 'noopener');
        toast(L('الرسالة جاهزة في واتساب','The message is ready in WhatsApp'));
      };
    }
  });
})();
