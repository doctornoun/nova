/* NOVA WELLNESS — Education, Assistant, Market, Community, Telehealth */
(function(){
  const P = () => Nova.profile();
  let CAT = 'all';

  const ART_TAGS = (window.NOVA_PACK && NOVA_PACK.artTags) || {};
  const CATS = [['all',L('الكل','All')]].concat(Object.keys(ART_TAGS).map(k=>[k, ART_TAGS[k]]));

  window.Views.education = function(){
    const list = NOVA_ARTICLES.filter(a=>CAT==='all'||a.cat===CAT);
    return `${pageHead(L('تثقيف صحي','Health education'), L('محتوى قصير ومبني على مصادر — تعليم مش تشخيص.','Short, source-based reading — education, not diagnosis.'))}
      <div class="tabs" style="flex-wrap:wrap">${CATS.map(([k,v])=>`<button data-act="eduCat" data-k="${k}" class="${CAT===k?'on':''}">${v}</button>`).join('')}</div>
      <div class="grid g2">${list.map(a=>`<div class="card" style="cursor:pointer" data-act="nav" data-to="article/${a.id}">
        <div class="row between"><span class="pill info">${esc(a.catAr||'')}</span><span class="small">${L('دقيقتين قراية','2 min read')}</span></div>
        <h3 style="margin:8px 0 4px">${esc(a.ar)}</h3>
        <p class="small" style="margin:0">${esc(a.sum)}</p></div>`).join('')}</div>
      <p class="small" style="margin-top:14px">${L('المحتوى مبني على مراجع عامة: '+(NOVA_PACK.sources||[]).slice(0,6).join(' · ')+' — ومحتوى تعليمي بس.','Built on general references: '+(NOVA_PACK.sources||[]).slice(0,6).join(' · ')+' — educational only.')}</p>`;
  };

  window.Views.article = function(id){
    const a = NOVA_ARTICLES.find(x=>x.id===id);
    if (!a) return `<div class="empty">${L('المقال مش موجود','Article not found')}</div>`;
    const paras = String(a.body||'').split(/\n\n+/).filter(Boolean);
    return `<button class="btn sm" data-act="nav" data-to="education" style="margin-bottom:12px">← ${L('رجوع','Back')}</button>
      <div class="card"><h1 style="font-size:1.4rem">${esc(a.ar)}</h1>
        <p class="small">${esc(a.catAr||'')}</p>
        <div class="prose">${paras.map(p=>`<p>${esc(p)}</p>`).join('')}
          <div class="src">${L('مصادر عامة: '+(NOVA_PACK.sources||[]).join(' · '),'General sources: '+(NOVA_PACK.sources||[]).join(' · '))}<br>${esc(NOVA_PACK.disclaimer||'')}</div></div>
        <div class="notice info" style="margin-top:12px">${L('المحتوى ده تعليمي عام. مش تشخيص ولا خطة علاج. لو عندك أعراض، ارجعي لدكتور.','This is general education. It is not a diagnosis or a treatment plan. With symptoms, see a doctor.')}</div>
        <div class="row wrap" style="margin-top:12px"><button class="btn" data-act="nav" data-to="plans">${L('متابعة مع د. أمنية','Follow-up with Dr. Omnia')}</button>
        <button class="btn ghost" data-act="nav" data-to="assistant">${L('اسألي المساعد','Ask the assistant')}</button></div>
      </div>`;
  };

  /* ---------------- Assistant: local rules, no model ---------------- */
  const CHAT_KEY = 'nova.chat';
  function chatLog(){ try{ return JSON.parse(localStorage.getItem(CHAT_KEY)||'[]'); }catch(e){ return []; } }
  function saveChat(l){ try{ localStorage.setItem(CHAT_KEY, JSON.stringify(l.slice(-40))); }catch(e){} }

  function answer(q){
    const text = (q||'').toLowerCase();
    const emg = NOVA_EMERGENCY.keys.some(k=>text.includes(k.toLowerCase()));
    if (emg) return {type:'emergency', text:L(NOVA_EMERGENCY.ar.body, NOVA_EMERGENCY.en.body), title:L(NOVA_EMERGENCY.ar.title, NOVA_EMERGENCY.en.title)};
    const p = P();
    if (/وزن|bmi|كتلة|weight/.test(text)){
      const w = Nova.latestWeight(); const b = Nova.bmi();
      if (!w) return {type:'data', text:L('مسجلتيش وزن لسه. سجّليه من «صحتي» → تسجيل سريع، وبعدها أقدر أقولك مؤشر كتلة الجسم.','You have not logged a weight yet. Add it in My Health → Quick log and I can show your BMI.')};
      return {type:'data', text:L('آخر وزن سجلتيه: '+num(w.kg)+' كجم بتاريخ '+dstr(w.ts)+(b? '، ومؤشر كتلة الجسم '+num(b)+' ('+Nova.bmiClass(b).label+').':'')+' ده رقم من تسجيلاتك انتي، مش تقييم طبي.','Your last logged weight is '+num(w.kg)+' kg on '+dstr(w.ts)+(b? ', BMI '+num(b)+' ('+Nova.bmiClass(b).label+').':'')+' That comes from your own entries, not a medical assessment.')};
    }
    if (/ضغط|blood pressure/.test(text)){
      const bp = p.data.bp.slice(-1)[0];
      if (!bp) return {type:'data', text:L('مسجلتيش ضغط. سجّليه من «صحتي» وبعدها أشوفه معاك.','No blood pressure logged yet. Add it in My Health and I can look at it with you.')};
      return {type:'data', text:L('آخر ضغط سجلتيه '+num(bp.sys)+'/'+num(bp.dia)+' بتاريخ '+dstr(bp.ts)+'. لو الرقم ١٤٠/٩٠ أو أعلى، خدي قياس تاني بعد راحة وروحي لدكتور.','Your last reading was '+num(bp.sys)+'/'+num(bp.dia)+' on '+dstr(bp.ts)+'. If it is 140/90 or higher, re-check after rest and see a doctor.')};
    }
    const toks = text.replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(w=>w.length>2);
    let best = null, bestScore = 0;
    (window.NOVA_FAQ||[]).forEach(f=>{
      const hay = (f.q+' '+f.a+' '+f.tagAr).toLowerCase();
      let sc = 0;
      toks.forEach(t=>{ if (hay.includes(t)) sc += 1; });
      if (sc > bestScore){ bestScore = sc; best = f; }
    });
    if (best && bestScore >= 2) return {type:'faq', text: best.a};
    return {type:'unknown', text:L('مش متأكد إني فهمت السؤال. التطبيق بيجاوب على أسئلة عن: السعرات، البروتين، المية، الضغط، السكر، النوم، التمرين، الوزن، المكملات، والتحاليل. ولو محتاجة رأي طبي، ده وقت الدكتور مش التطبيق.','I am not sure I understood. I can answer about calories, protein, water, blood pressure, glucose, sleep, exercise, weight, supplements and lab results. For a medical opinion, that is a doctor’s job, not the app’s.')};
  }

  window.Views.assistant = function(){
    const log = chatLog();
    const sugg = [L('كام سعرة أحتاج؟','How many calories do I need?'), L('وزني كام؟','What is my weight?'), L('الضغط الطبيعي كام؟','What is normal blood pressure?'), L('إزاي أنام أحسن؟','How do I sleep better?')];
    return `${pageHead(L('المساعد','Assistant'), L('مساعد بقواعد محلية — مش موديل ذكاء اصطناعي، ومش دكتور.','A local rule-based helper — not an AI model, and not a doctor.'))}
      <div class="notice warn">${L('المساعد بيجاوب من قواعد مكتوبة وبياناتك المسجلة على جهازك. مش بيشخص، مش بيوصف دواء، ومش بيحل محل دكتور. لو في أعراض خطرة، ده إسعاف.','The assistant answers from written rules and the data on your device. It does not diagnose, prescribe, or replace a doctor. For dangerous symptoms, that is an emergency.')}</div>
      <div class="card" style="margin-top:12px">
        <div class="list" id="chatList" style="max-height:44vh;overflow:auto">
          ${log.length? log.map(m=>`<div class="item" style="align-items:flex-start;background:${m.role==='me'?'rgba(45,212,191,.10)':'rgba(255,255,255,.03)'}">
            <div class="grow"><b>${m.role==='me'?L('إنتي','You'):L('المساعد','Assistant')}</b><small style="white-space:pre-wrap;display:block;margin-top:4px;color:${m.type==='emergency'?'#FFD5D5':'var(--silver)'}">${esc(m.text)}</small></div></div>`).join('')
            : `<div class="empty"><b>${L('اسألي أي حاجة','Ask anything')}</b>${L('مثال: كام سعرة أحتاج في اليوم؟','e.g. how many calories do I need a day?')}</div>`}
        </div>
        <form data-act="ask" class="row" style="margin-top:12px;gap:8px">
          <input name="q" placeholder="${L('اكتبي سؤالك…','Type your question…')}" required autocomplete="off">
          <button class="btn primary" type="submit">${L('اسألي','Ask')}</button>
        </form>
        <div class="chips" style="margin-top:10px">${sugg.map(s=>`<button class="chip" data-act="askSugg" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="row" style="margin-top:10px"><button class="btn sm ghost" data-act="clearChat">${L('مسح المحادثة','Clear chat')}</button></div>
      </div>
      <div class="card" style="margin-top:12px"><h3>${L('الأعراض الطارئة','Emergency symptoms')}</h3>
        <p class="small">${esc(L(NOVA_EMERGENCY.ar.body, NOVA_EMERGENCY.en.body))}</p></div>`;
  };

  /* ---------------- Coming-soon modules (honest labels) ---------------- */
  function soon(title, sub, items, note){
    return `${pageHead(title, sub)}
      <div class="card">
        <div class="row between"><span class="badge-soon">${L('قريبًا','Coming soon')}</span><span class="small">${L('مش شغال دلوقتي','Not live yet')}</span></div>
        <p style="margin-top:12px">${note}</p>
        <ul class="prose" style="padding-inline-start:20px">${items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>
        <div class="notice info" style="margin-top:12px">${L('الجزء ده محتاج حسابات تجارية وتراخيص ودفع إلكتروني، ومش هنحط أزرار بتشتري حاجة مش موجودة. لحد ما يبقى جاهز، أي طلب أو حجز بيتم على واتساب.','This part needs business accounts, licences and online payment, and we will not show buttons that buy something that does not exist. Until it is ready, every order or booking happens on WhatsApp.')}</div>
        <div class="row" style="margin-top:12px"><a class="btn primary" href="${waLink(L('مرحبًا د. أمنية، عايزة أستفسر عن ','Hello Dr. Omnia, I would like to ask about '))}" target="_blank" rel="noopener">${icon('wa')} ${L('كلميني على واتساب','Message on WhatsApp')}</a></div>
      </div>`;
  }

  window.Views.market = function(){
    return soon(L('السوق','Market'), L('مكملات وأكل صحي — لسه مش شغال.','Supplements and healthy food — not live yet.'),
      [L('كتالوج منتجات بصور ومكونات وقيم غذائية','A product catalogue with images, ingredients and nutrition facts'),
       L('بحث وفلترة ومقارنة أسعار','Search, filters and price comparison'),
       L('بائعين متحققين وتقييمات','Verified sellers and reviews'),
       L('سلة وطلب وتوصيل ومتابعة الطلب','Cart, ordering, delivery and order tracking'),
       L('تنبيه تفاعلات بين المكملات والأدوية','Interaction flags between supplements and your medicines')],
      L('السوق محتاج بائعين متحققين، ودفع، ومسؤولية قانونية على المنتجات — مفيش حاجة من دي متاحة مجانًا دلوقتي.','A marketplace needs verified sellers, payments and legal responsibility for products — none of that is available for free right now.'));
  };
  window.Views.community = function(){
    return soon(L('المجتمع','Community'), L('نقاشات ومجموعات وتحديات — لسه مش شغال.','Discussions, groups and challenges — not live yet.'),
      [L('نقاشات تعليمية عامة','Public educational discussions'),
       L('مجموعات حسب الاهتمام','Interest-based groups'),
       L('تحديات رياضية وعادات','Fitness and habit challenges'),
       L('أسئلة وأجوبة مع مختصين','Expert Q&A'),
       L('إشراف صارم ومنع المعلومات المضللة','Strict moderation and misinformation controls')],
      L('المجتمع محتاج إشراف بشري وموديريشن على مدار اليوم — مش حاجة تتفتح لوحدها.','A community needs human moderation around the clock — not something to switch on by itself.'));
  };
  window.Views.telehealth = function(){
    return soon(L('استشارات عن بعد','Telehealth'), L('حجز فيديو مع دكتور — لسه مش شغال.','Video appointments with a doctor — not live yet.'),
      [L('دكاترة وأخصائيين ببيانات موثقة','Doctors and specialists with verified credentials'),
       L('مواعيد وحجز وفيديو','Availability, booking and video calls'),
       L('رسائل آمنة وسجل استشارات','Secure messaging and consultation history'),
       L('دفع إلكتروني وتذكيرات','Online payment and reminders')],
      L('الفيديو والدفع والبيانات الطبية محتاجين تراخيص وحماية قانونية لكل بلد. لحد ساعتها، المتابعة بتتم على واتساب.','Video, payments and medical data need licences and legal protection in each country. Until then, follow-up happens on WhatsApp.'));
  };

  Object.assign(window.Actions, {
    eduCat(k){ CAT = k; render(); },
    ask(form){
      const q = form.q.value.trim(); if(!q) return;
      const log = chatLog(); log.push({role:'me', text:q});
      const a = answer(q);
      log.push({role:'bot', text:(a.title? a.title+'\n\n':'') + a.text, type:a.type});
      saveChat(log); render();
    },
    askSugg(q){ const log = chatLog(); log.push({role:'me', text:q}); const a = answer(q); log.push({role:'bot', text:(a.title? a.title+'\n\n':'')+a.text, type:a.type}); saveChat(log); render(); },
    clearChat(){ localStorage.removeItem(CHAT_KEY); render(); }
  });
})();
