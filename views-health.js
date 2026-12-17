/* NOVA WELLNESS — My Health module */
(function(){
  const P = () => Nova.profile();

  function bmiRing(){
    const b = Nova.bmi(); const cls = Nova.bmiClass(b);
    const pct = b ? Math.max(3, Math.min(100, ((b - 14) / (40 - 14)) * 100)) : 0;
    return `<div class="card grad row" style="gap:16px">
      <div class="ring" style="--p:${pct.toFixed(0)}"><div>${b? num(b):'—'}</div></div>
      <div class="grow">
        <div class="small">${L('مؤشر كتلة الجسم','Body mass index')}</div>
        <div style="font-weight:800;font-size:1.05rem;margin:2px 0">${cls.label}</div>
        <div class="small">${P() && P().heightCm ? L('الطول '+num(P().heightCm)+' سم','Height '+num(P().heightCm)+' cm') : L('سجّلي طولك في البروفايل','Add your height in Profile')}</div>
      </div>
      <button class="btn sm" data-act="nav" data-to="profile">${L('تعديل','Edit')}</button>
    </div>`;
  }

  function weightChart(){
    const w = (P()?.data.weights || []).slice(-14);
    if (w.length < 2) return `<div class="empty"><b>${L('مفيش رسم لسه','No chart yet')}</b>${L('سجّلي وزنك مرتين على الأقل عشان يظهر التقدم.','Log your weight twice to see progress.')}</div>`;
    const pts = w.map((e,i)=>({x:i, y:e.kg, label:dstr(e.ts)}));
    return lineChart(pts, {unit:'kg'});
  }

  function flagsBlock(){
    const f = Nova.flags();
    if (!f.length) return `<div class="notice info">${L('مفيش علامات محتاجة انتباه دلوقتي. كمّلي تسجيل القياسات.','No flags right now. Keep logging your measurements.')}</div>`;
    return f.map(x=>`<div class="notice ${x.tone==='bad'?'bad':x.tone==='warn'?'warn':'info'}" style="margin-bottom:8px">${esc(x.text)}</div>`).join('');
  }

  function quickLog(){
    return `<div class="tiles">
      <div class="tile" data-act="modal" data-m="weight"><div class="ic">${icon('scale')}</div><b>${L('وزن','Weight')}</b><small>${L('سجلي وزنك','Log weight')}</small></div>
      <div class="tile" data-act="modal" data-m="bp"><div class="ic">${icon('heart')}</div><b>${L('ضغط','Blood pressure')}</b><small>${L('قياس ضغط','Add reading')}</small></div>
      <div class="tile" data-act="modal" data-m="glucose"><div class="ic">${icon('drop')}</div><b>${L('سكر','Glucose')}</b><small>${L('قياس سكر','Add reading')}</small></div>
      <div class="tile" data-act="modal" data-m="sleep"><div class="ic">${icon('moon')}</div><b>${L('نوم','Sleep')}</b><small>${L('ساعات النوم','Hours slept')}</small></div>
      <div class="tile" data-act="modal" data-m="water"><div class="ic">${icon('water')}</div><b>${L('مية','Water')}</b><small>${L('أكواب النهاردة','Cups today')}</small></div>
      <div class="tile" data-act="modal" data-m="activity"><div class="ic">${icon('steps')}</div><b>${L('نشاط','Activity')}</b><small>${L('خطوات ودقايق','Steps & minutes')}</small></div>
      <div class="tile" data-act="modal" data-m="lab"><div class="ic">${icon('lab')}</div><b>${L('تحليل','Lab result')}</b><small>${L('رفع صورة','Upload image')}</small></div>
      <div class="tile" data-act="nav" data-to="report"><div class="ic">${icon('doc')}</div><b>${L('تقريري','My report')}</b><small>${L('ملخص مجاني','Free summary')}</small></div>
    </div>`;
  }

  function overview(){
    const p = P(); const bp = p.data.bp.slice(-1)[0]; const gl = p.data.glucose.slice(-1)[0];
    const sl = p.data.sleep.slice(-1)[0]; const act = Nova.todayActivity();
    return `
      ${bmiRing()}
      <div class="grid g4" style="margin-top:12px">
        ${statCard(L('ضغط','Blood pressure'), bp? num(bp.sys)+'/'+num(bp.dia) : '—', bp? dstr(bp.ts):L('مسجلش','Not logged'), bp && (bp.sys>=140||bp.dia>=90)?'bad':'ok')}
        ${statCard(L('سكر','Glucose'), gl? num(gl.mgdl) : '—', gl? (gl.when==='fasting'?L('صايم','Fasting'):L('بعد الأكل','After food')) : L('مسجلش','Not logged'), gl && gl.mgdl>=126?'bad':'ok')}
        ${statCard(L('مية النهاردة','Water today'), num(Nova.todayWater())+' / '+num(8), L('كوب','cups'), Nova.todayWater()>=8?'ok':'warn')}
        ${statCard(L('خطوات','Steps'), num(act.steps||0), L('هدف ٧٠٠٠','Target 7,000'), (act.steps||0)>=7000?'ok':'warn')}
      </div>
      <div class="section-head"><h2>${L('علامات تحتاج انتباه','Flags to review')}</h2><span class="small">${L('ليست تشخيص','Not a diagnosis')}</span></div>
      ${flagsBlock()}
      <div class="section-head"><h2>${L('تسجيل سريع','Quick log')}</h2></div>
      ${quickLog()}
      <div class="section-head"><h2>${L('الوزن','Weight')}</h2><span class="small">${L('آخر ١٤ قياس','Last 14 entries')}</span></div>
      <div class="card">${weightChart()}</div>`;
  }

  function measurements(){
    const p = P();
    const rows = (bucket, render) => p.data[bucket].slice().reverse().map((e,i)=>render(e, p.data[bucket].length-1-i)).join('') ||
      `<div class="empty">${L('مفيش تسجيلات','No entries yet')}</div>`;
    return `
      <div class="grid g2">
        <div class="card">
          <div class="row between"><h3>${L('الوزن والمحيط','Weight & waist')}</h3><button class="btn sm" data-act="modal" data-m="weight">+</button></div>
          <div class="list" style="margin-top:10px">${rows('weights', (e,idx)=>`
            <div class="item"><div class="grow"><b>${num(e.kg)} ${L('كجم','kg')}</b><small>${dstr(e.ts)}${e.waist? ' · '+L('محيط '+num(e.waist)+' سم','waist '+num(e.waist)+' cm'):''}</small></div>
            <button class="icon-btn" data-act="del" data-b="weights" data-i="${idx}" aria-label="delete">${icon('trash')}</button></div>`)}</div>
        </div>
        <div class="card">
          <div class="row between"><h3>${L('ضغط الدم','Blood pressure')}</h3><button class="btn sm" data-act="modal" data-m="bp">+</button></div>
          <div class="list" style="margin-top:10px">${rows('bp', (e,idx)=>`
            <div class="item"><div class="grow"><b>${num(e.sys)}/${num(e.dia)}</b><small>${dstr(e.ts)}${e.pulse? ' · '+num(e.pulse)+' bpm':''}</small></div>
            <button class="icon-btn" data-act="del" data-b="bp" data-i="${idx}" aria-label="delete">${icon('trash')}</button></div>`)}</div>
        </div>
        <div class="card">
          <div class="row between"><h3>${L('سكر الدم','Blood glucose')}</h3><button class="btn sm" data-act="modal" data-m="glucose">+</button></div>
          <div class="list" style="margin-top:10px">${rows('glucose', (e,idx)=>`
            <div class="item"><div class="grow"><b>${num(e.mgdl)} mg/dL</b><small>${dstr(e.ts)} · ${e.when==='fasting'?L('صايم','Fasting'):L('بعد الأكل','After food')}</small></div>
            <button class="icon-btn" data-act="del" data-b="glucose" data-i="${idx}" aria-label="delete">${icon('trash')}</button></div>`)}</div>
        </div>
        <div class="card">
          <div class="row between"><h3>${L('النوم','Sleep')}</h3><button class="btn sm" data-act="modal" data-m="sleep">+</button></div>
          <div class="list" style="margin-top:10px">${rows('sleep', (e,idx)=>`
            <div class="item"><div class="grow"><b>${num(e.hours)} ${L('ساعة','h')}</b><small>${dstr(e.ts)}${e.quality? ' · '+e.quality:''}</small></div>
            <button class="icon-btn" data-act="del" data-b="sleep" data-i="${idx}" aria-label="delete">${icon('trash')}</button></div>`)}</div>
        </div>
      </div>`;
  }

  function labs(){
    const p = P();
    const list = p.data.labs.slice().reverse().map((e, i)=>{
      const idx = p.data.labs.length-1-i;
      return `<div class="item" style="align-items:flex-start">
        <div class="grow"><b>${esc(e.title)}</b><small>${dstr(e.ts)}${e.note? ' · '+esc(e.note):''}</small>
          <div class="row" style="margin-top:8px"><button class="btn sm" data-act="viewLab" data-i="${idx}">${L('عرض','View')}</button>
          <button class="btn sm danger" data-act="del" data-b="labs" data-i="${idx}">${L('حذف','Delete')}</button></div></div>
      </div>`;
    }).join('') || `<div class="empty"><b>${L('مفيش تحاليل مرفوعة','No reports uploaded')}</b>${L('ارفعي صورة التحليل وتفضل على جهازك انتي بس.','Upload a photo; it stays on your device only.')}</div>`;
    return `<div class="card">
      <div class="row between"><h3>${L('تحاليلي','My lab reports')}</h3><button class="btn sm primary" data-act="modal" data-m="lab">${L('رفع صورة','Upload')}</button></div>
      <div class="list" style="margin-top:12px">${list}</div>
      <div class="local-note">${icon('lock')}<span>${L('الصور بتتخزن على جهازك مش على سيرفر. مسحها من هنا بيمسحها نهائي.','Images are stored on this device, not on a server. Deleting here deletes them for good.')}</span></div>
    </div>`;
  }

  function history(){
    const p = P();
    const conds = [['pcos',L('تكيس المبايض','PCOS')],['ir',L('مقاومة أنسولين','Insulin resistance')],['thyroid',L('الغدة الدرقية','Thyroid')],['diabetes',L('سكري','Diabetes')],['htn',L('ضغط عالي','High blood pressure')],['chol',L('كوليسترول','High cholesterol')],['fatty',L('كبد دهني','Fatty liver')],['anemia',L('أنيميا','Anaemia')],['fibro',L('فيبروميالجيا','Fibromyalgia')]];
    return `<div class="card">
      <h3>${L('الحالات المسجلة','Recorded conditions')}</h3>
      <p class="small">${L('تسجيلك للحالة بيساعد التطبيق ينبهك، لكنه مش تشخيص.','Recording a condition helps the app flag things — it is not a diagnosis.')}</p>
      <div class="chips">${conds.map(([k,label])=>`<button class="chip ${p.conditions.includes(k)?'on':''}" data-act="toggleCond" data-k="${k}">${label}</button>`).join('')}</div>
      <hr class="sep">
      <form data-act="saveHistory">
        <div class="field"><label>${L('أدوية أو مكملات بتاخديها','Medicines or supplements')}</label><textarea name="meds" rows="2" placeholder="${L('مثال: ميتفورمين ٥٠٠ مجم مرتين','e.g. metformin 500 mg twice')}">${esc(p.meds)}</textarea></div>
        <div class="field"><label>${L('حساسية أو عدم تحمل','Allergies or intolerances')}</label><textarea name="allergies" rows="2" placeholder="${L('مثال: حساسية من المكسرات','e.g. nut allergy')}">${esc(p.allergies)}</textarea></div>
        <div class="field"><label>${L('تاريخ صحي / تاريخ عائلي','Health & family history')}</label><textarea name="history" rows="3" placeholder="${L('عمليات، أمراض في العيلة، أي حاجة مهمة','Surgeries, family conditions, anything relevant')}">${esc(p.history)}</textarea></div>
        <button class="btn primary" type="submit">${L('حفظ','Save')}</button>
      </form>
    </div>
    <div class="card" style="margin-top:12px">
      <h3>${L('ملاحظاتي','My notes')}</h3>
      <form data-act="addNote" class="row" style="gap:8px">
        <input name="note" placeholder="${L('اكتبي ملاحظة…','Write a note…')}" required>
        <button class="btn" type="submit">${L('إضافة','Add')}</button>
      </form>
      <div class="list" style="margin-top:10px">${(p.data.notes||[]).slice().reverse().map((n,i)=>`<div class="item"><div class="grow"><b>${esc(n.text)}</b><small>${dstr(n.ts)}</small></div><button class="icon-btn" data-act="delNote" data-i="${p.data.notes.length-1-i}">${icon('trash')}</button></div>`).join('') || `<div class="empty">${L('مفيش ملاحظات','No notes')}</div>`}</div>
    </div>`;
  }

  const tabs = () => `
    <div class="tabs">
      <button data-act="tab" data-t="overview" class="${TAB==='overview'?'on':''}">${L('نظرة عامة','Overview')}</button>
      <button data-act="tab" data-t="measures" class="${TAB==='measures'?'on':''}">${L('قياساتي','Measurements')}</button>
      <button data-act="tab" data-t="labs" class="${TAB==='labs'?'on':''}">${L('التحاليل','Labs')}</button>
      <button data-act="tab" data-t="history" class="${TAB==='history'?'on':''}">${L('تاريخي الصحي','History')}</button>
    </div>`;
  let TAB = 'overview';

  window.Views = window.Views || {};
  window.Views.health = function(){
    const body = TAB==='overview'? overview() : TAB==='measures'? measurements() : TAB==='labs'? labs() : history();
    return `${pageHead(L('صحتي','My Health'), L('بياناتك كلها في مكان واحد — على جهازك.','Everything about your body, in one place — on your device.'))}${tabs()}${body}`;
  };
  window.setHealthTab = (t)=>{ TAB = t; };

  Object.assign(window.Actions, {
    tab(t){
      if (t.startsWith('health:')){ setHealthTab(t.split(':')[1]); render(); return; }
      if (t.startsWith('nut:') && window.__tabNut){ window.__tabNut(t.split(':')[1]); return; }
      if (t.startsWith('fit:') && window.__tabFit){ window.__tabFit(t.split(':')[1]); return; }
      if (t.startsWith('mkt:') && window.__tabMkt){ window.__tabMkt(t.split(':')[1]); return; }
    },
    toggleCond(k){
      const p = P(); const i = p.conditions.indexOf(k);
      if (i>=0) p.conditions.splice(i,1); else p.conditions.push(k);
      Nova.save(); render();
    },
    saveHistory(form){
      Nova.update({meds:form.meds.value.trim(), allergies:form.allergies.value.trim(), history:form.history.value.trim()});
      Nova.log('health.history','updated'); toast(L('اتحفظ','Saved'));
    },
    addNote(form){
      const t = form.note.value.trim(); if(!t) return;
      P().data.notes.push({ts:todayISO(), text:t}); Nova.save(); form.reset(); render();
    },
    delNote(i){ P().data.notes.splice(+i,1); Nova.save(); render(); },
    del(b, i){
      if(!confirm(L('تحذف التسجيل ده؟','Delete this entry?'))) return;
      Nova.removeAt(b, +i); render();
    },
    viewLab(i){
      const e = P().data.labs[+i]; if(!e) return;
      openModal(`<div class="row between"><h3 style="margin:0">${esc(e.title)}</h3><button class="icon-btn" data-act="closeModal">✕</button></div>
        <p class="small">${dstr(e.ts)}</p>
        ${e.img? `<img class="lab-img" src="${e.img}" alt="">` : `<div class="empty">${L('الصورة مش موجودة','Image not available')}</div>`}
        ${e.note? `<p class="small" style="margin-top:8px">${esc(e.note)}</p>`:''}
        <p class="small" style="margin-top:10px">${L('ده تسجيل شخصي. التطبيق مش بيفسر التحاليل — العرض على دكتور.','This is a personal record. The app does not interpret lab results — show them to a doctor.')}</p>`);
    }
  });
})();
