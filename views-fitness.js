/* NOVA WELLNESS — Fitness module */
(function(){
  const P = () => Nova.profile();
  let TAB = 'programs', FG = 'all', FL = 'all';
  window.__tabFit = k => { TAB = k; render(); };
  const exById = (id) => NOVA_EX.find(e=>e.id===id);
  const GROUPS = [['all',L('الكل','All')],['legs',L('رجل','Legs')],['glutes',L('مؤخرة','Glutes')],['chest',L('صدر','Chest')],['back',L('ضهر','Back')],['shoulders',L('كتاف','Shoulders')],['arms',L('دراعات','Arms')],['core',L('بطن','Core')],['cardio',L('كارديو','Cardio')],['mobility',L('مرونة','Mobility')]];
  const LEVELS = [['all',L('الكل','All')],['beginner',L('مبتدئ','Beginner')],['intermediate',L('متوسط','Intermediate')],['advanced',L('متقدم','Advanced')]];

  function programs(){
    return NOVA_PROGRAMS.map(p=>`<div class="card" style="margin-bottom:12px">
      <div class="row between"><div><h3 style="margin:0">${esc(L(p.ar,p.en))}</h3><div class="small">${esc(L(p.noteAr,p.noteEn))}</div></div>
      <span class="pill ${p.level==='beginner'?'ok':p.level==='intermediate'?'info':'warn'}">${p.level==='beginner'?L('مبتدئ','Beginner'):p.level==='intermediate'?L('متوسط','Intermediate'):L('متقدم','Advanced')}</span></div>
      <div class="row wrap" style="margin-top:10px">${p.days.map((d,i)=>`<button class="chip" data-act="openDay" data-p="${p.id}" data-d="${i}">${esc(L(d.ar,d.en))}</button>`).join('')}</div>
    </div>`).join('') + `<div class="notice warn">${L('قبل ما تبدأي: لو عندك ألم في الصدر، ضيق نفس، دوخة، أو حمل، أو عملية حديثة — استشيري دكتور الأول. سخّني ٥ دقايق قبل أي تمرين.','Before you start: with chest pain, breathlessness, dizziness, pregnancy or recent surgery, check with a doctor first. Warm up for five minutes before any session.')}</div>`;
  }

  function yt(name){
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' تمرين طريقة');
  }

  function library(){
    const list = NOVA_EX.filter(e=>(FG==='all'||e.g===FG) && (FL==='all'||e.l===FL));
    return `<div class="card" style="margin-bottom:12px">
      <div class="chips" style="margin-bottom:8px">${GROUPS.map(([k,v])=>`<button class="chip ${FG===k?'on':''}" data-act="fGroup" data-k="${k}">${v}</button>`).join('')}</div>
      <div class="chips">${LEVELS.map(([k,v])=>`<button class="chip ${FL===k?'on':''}" data-act="fLevel" data-k="${k}">${v}</button>`).join('')}</div>
    </div>
    <div class="grid g2">${list.map(e=>`<div class="card">
      <div class="row between"><b>${esc(L(e.ar,e.en))}</b><span class="pill mute">${e.place==='home'?L('بيت','Home'):e.place==='gym'?L('جيم','Gym'):L('الاتنين','Both')}</span></div>
      <div class="small" style="margin:4px 0 8px">${num(e.sets)} ${L('مجموعات','sets')} × ${esc(e.reps)}</div>
      <p class="small" style="color:var(--silver)">${esc(L(e.howAr,e.howEn))}</p>
      <div class="row" style="gap:8px"><button class="btn sm" data-act="logEx" data-id="${e.id}">${L('سجّلي مجموعات','Log sets')}</button>
        <a class="btn sm ghost" href="${yt(L(e.ar,e.en))}" target="_blank" rel="noopener">${L('شاهدي الطريقة','Watch')}</a></div>
    </div>`).join('') || `<div class="empty">${L('مفيش تمارين بالفلتر ده','No exercises match')}</div>`}</div>`;
  }

  function sessions(){
    const p = P(); const ws = p.data.workouts.slice().reverse();
    if (!ws.length) return `<div class="empty"><b>${L('مفيش تمارين مسجلة','No sessions logged')}</b>${L('ابدئي من تاب «البرامج» أو سجّلي تمرينك.','Start from Programs or log your own session.')}</div>`;
    return `<div class="list">${ws.slice(0,30).map(w=>{
      const ex = exById(w.exId) || {ar:w.exId,en:w.exId};
      const vol = (w.sets||[]).reduce((a,s)=>a + (s.reps||0)*(s.kg||0), 0);
      return `<div class="item"><div class="grow"><b>${esc(L(ex.ar,ex.en))}</b>
        <small>${dtime(w.ts)} · ${num((w.sets||[]).length)} ${L('مجموعة','sets')}${vol? ' · '+num(Math.round(vol))+' kg '+L('حجم','volume'):''}</small></div>
        <button class="icon-btn" data-act="delWorkout" data-id="${w.ts}">${icon('trash')}</button></div>`;
    }).join('')}</div>`;
  }

  function progress(){
    const p = P(); const ws = p.data.workouts;
    const totalVol = ws.reduce((a,w)=>a+(w.sets||[]).reduce((b,s)=>b+(s.reps||0)*(s.kg||0),0),0);
    const thisWeek = ws.filter(w=>new Date(w.ts) > new Date(Date.now()-7*864e5));
    const buckets = [];
    for (let i=7;i>=0;i--){
      const start = new Date(Date.now()-(i+1)*7*864e5), end = new Date(Date.now()-i*7*864e5);
      const v = ws.filter(w=>{const t=new Date(w.ts); return t>=start && t<end;}).reduce((a,w)=>a+(w.sets||[]).reduce((b,s)=>b+(s.reps||0)*(s.kg||0),0),0);
      buckets.push({label:L('أسبوع','W')+' '+(8-i), value:Math.round(v)});
    }
    return `<div class="grid g4" style="margin-bottom:12px">
      ${statCard(L('تمارين مسجلة','Sessions'), num(ws.length), L('إجمالي','total'), 'info')}
      ${statCard(L('الأسبوع ده','This week'), num(thisWeek.length), L('تمارين','sessions'), 'ok')}
      ${statCard(L('حجم التمرين','Total volume'), num(Math.round(totalVol)), 'kg', 'ok')}
      ${statCard(L('آخر تمرين','Last session'), ws.length? dstr(ws[ws.length-1].ts):'—', '', 'mute')}
    </div>
    <div class="card"><h3>${L('حجم التمرين أسبوع بأسبوع','Weekly training volume')}</h3>
      ${barChart(buckets, {unit:'kg'})}
      <p class="small">${L('الحجم = مجموع (عدد التكرارات × الوزن) لكل مجموعة سجلتيها.','Volume = sum of (reps × weight) across the sets you logged.')}</p>
    </div>
    <div class="section-head"><h2>${L('جلساتي','My sessions')}</h2></div>${sessions()}`;
  }

  const tabsBar = () => `<div class="tabs">
    ${[['programs',L('البرامج','Programs')],['library',L('مكتبة التمارين','Exercise library')],['progress',L('تقدّمي','Progress')]].map(([k,v])=>`<button data-act="tab" data-t="${'fit:'+k}" class="${TAB===k?'on':''}">${v}</button>`).join('')}
  </div>`;

  window.Views.fitness = function(){
    const body = TAB==='programs'? programs() : TAB==='library'? library() : progress();
    return `${pageHead(L('رياضة','Fitness'), L('برامج واضحة، تسجيل بسيط، وتقدم بتشوفيه.','Clear programs, simple logging, progress you can see.'))}${tabsBar()}${body}`;
  };
  window.setFitTab = (t)=>{ TAB = t; };

  window.Views.program = function(id){
    const p = NOVA_PROGRAMS.find(x=>x.id===id);
    if (!p) return `<div class="empty">${L('البرنامج مش موجود','Program not found')}</div>`;
    return `<button class="btn sm" data-act="nav" data-to="fitness" style="margin-bottom:12px">← ${L('رجوع','Back')}</button>
      ${pageHead(L(p.ar,p.en), L(p.noteAr,p.noteEn))}
      ${p.days.map((d,di)=>`<div class="card" style="margin-bottom:10px"><h3>${esc(L(d.ar,d.en))}</h3>
        <div class="list" style="margin-top:8px">${d.ex.map(exId=>{const e=exById(exId); if(!e) return ''; return `<div class="item"><div class="grow"><b>${esc(L(e.ar,e.en))}</b><small>${num(e.sets)} × ${esc(e.reps)} · ${esc(L(e.howAr,e.howEn))}</small></div>
          <button class="btn sm" data-act="logEx" data-id="${e.id}">${L('تسجيل','Log')}</button></div>`;}).join('')}</div></div>`).join('')}
      <div class="notice info">${L('البرنامج ده تعليمي وعام. لو عندك إصابة أو حمل أو حالة قلبية، لازم تعديل من مدرب أو دكتور.','This plan is general and educational. With an injury, pregnancy or a heart condition it needs adjusting with a trainer or doctor.')}</div>`;
  };

  Object.assign(window.Actions, {
    fGroup(k){ FG = k; render(); },
    fLevel(k){ FL = k; render(); },
    openDay(pId, di){ go('#/program/'+pId); },
    logEx(id){
      const e = exById(id) || {ar:id, en:id, sets:3, reps:'10', howAr:'', howEn:''};
      openModal(`<h3>${esc(L(e.ar,e.en))}</h3><p class="small">${esc(L(e.howAr,e.howEn))}</p>
        <p class="small" style="margin:-4px 0 10px"><a href="${yt(L(e.ar,e.en))}" target="_blank" rel="noopener">${L('شاهدي الطريقة على يوتيوب','Watch how it is done on YouTube')}</a> — ${L('بحث على يوتيوب، مش فيديو متحقق منه.','a YouTube search, not a verified video.')}</p>
        <form data-act="saveWorkout"><input type="hidden" name="exId" value="${id}">
          <div class="field"><label>${L('عدد المجموعات','Sets')}</label><input name="sets" type="number" min="1" max="10" value="${e.sets||3}"></div>
          <div class="field"><label>${L('التكرارات في كل مجموعة','Reps per set')}</label><input name="reps" type="number" min="1" max="100" value="10"></div>
          <div class="field"><label>${L('الوزن (كجم) — لو وزن الجسم سيبيه ٠','Weight (kg) — 0 for bodyweight')}</label><input name="kg" type="number" min="0" max="400" step="0.5" value="0"></div>
          <div class="row"><button class="btn primary" type="submit">${L('حفظ التمرين','Save session')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
        </form>`);
    },
    saveWorkout(form){
      const n = Math.max(1, Math.min(10, +form.sets.value||3));
      const reps = Math.max(1, +form.reps.value||10); const kg = Math.max(0, +form.kg.value||0);
      const sets = Array.from({length:n}, ()=>({reps, kg}));
      Nova.push('workouts', {ts:todayISO(), exId:form.exId.value, sets});
      Nova.log('fitness.log', form.exId.value);
      closeModal(); toast(L('التمرين اتسجل','Session saved')); setFitTab('progress'); render();
    },
    delWorkout(ts){
      const p = P(); const i = p.data.workouts.findIndex(w=>w.ts===ts);
      if (i>=0){ p.data.workouts.splice(i,1); Nova.save(); render(); }
    }
  });
})();
