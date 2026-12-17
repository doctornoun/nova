/* NOVA WELLNESS — shared modals for daily health logging */
(function(){
  window.modals = window.modals || {};
  const P = () => Nova.profile();

  window.modals.weight = () => `<h3>${L('تسجيل الوزن','Log weight')}</h3>
    <form data-act="saveWeight">
      <div class="field"><label>${L('الوزن (كجم)','Weight (kg)')}</label><input name="kg" type="number" step="0.1" min="25" max="300" required value="${Nova.latestWeight()? Nova.latestWeight().kg:''}"></div>
      <div class="field"><label>${L('محيط الوسط (سم) — اختياري','Waist (cm) — optional')}</label><input name="waist" type="number" min="40" max="200"></div>
      <div class="row"><button class="btn primary" type="submit">${L('حفظ','Save')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;

  window.modals.bp = () => `<h3>${L('تسجيل ضغط الدم','Log blood pressure')}</h3>
    <form data-act="saveBP">
      <div class="grid g2">
        <div class="field"><label>${L('الانقباضي','Systolic')}</label><input name="sys" type="number" min="60" max="260" required placeholder="120"></div>
        <div class="field"><label>${L('الانبساطي','Diastolic')}</label><input name="dia" type="number" min="30" max="180" required placeholder="80"></div>
      </div>
      <div class="field"><label>${L('النبض — اختياري','Pulse — optional')}</label><input name="pulse" type="number" min="30" max="220"></div>
      <p class="small">${L('خدي القياس بعد ٥ دقايق راحة، والذراع في مستوى القلب.','Measure after five minutes of rest, arm at heart level.')}</p>
      <div class="row"><button class="btn primary" type="submit">${L('حفظ','Save')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;

  window.modals.glucose = () => `<h3>${L('تسجيل سكر الدم','Log blood glucose')}</h3>
    <form data-act="saveGlucose">
      <div class="field"><label>${L('القراءة (mg/dL)','Reading (mg/dL)')}</label><input name="mgdl" type="number" min="20" max="600" required placeholder="95"></div>
      <div class="field"><label>${L('الوقت','Timing')}</label><select name="when"><option value="fasting">${L('صايم','Fasting')}</option><option value="after">${L('بعد الأكل','After food')}</option></select></div>
      <div class="row"><button class="btn primary" type="submit">${L('حفظ','Save')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;

  window.modals.sleep = () => `<h3>${L('تسجيل النوم','Log sleep')}</h3>
    <form data-act="saveSleep">
      <div class="field"><label>${L('عدد ساعات النوم','Hours slept')}</label><input name="hours" type="number" min="0" max="16" step="0.5" required placeholder="7"></div>
      <div class="field"><label>${L('الجودة','Quality')}</label><select name="quality"><option value="">—</option><option>${L('كويس','Good')}</option><option>${L('متوسط','Fair')}</option><option>${L('وحش','Poor')}</option></select></div>
      <div class="row"><button class="btn primary" type="submit">${L('حفظ','Save')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;

  window.modals.water = () => `<h3>${L('مية النهاردة','Water today')}</h3>
    <form data-act="saveWater">
      <div class="field"><label>${L('عدد الأكواب','Cups')}</label><input name="cups" type="number" min="0" max="30" step="1" value="${Nova.todayWater()}"></div>
      <p class="small">${L('الهدف الشائع ٨ أكواب. لو عندك مشكلة في القلب أو الكلى، اسألي دكتورك.','A common target is 8 cups. With heart or kidney disease, ask your doctor.')}</p>
      <div class="row"><button class="btn primary" type="submit">${L('حفظ','Save')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;

  window.modals.activity = () => {
    const a = Nova.todayActivity();
    return `<h3>${L('نشاط النهاردة','Activity today')}</h3>
    <form data-act="saveActivity">
      <div class="grid g2">
        <div class="field"><label>${L('خطوات','Steps')}</label><input name="steps" type="number" min="0" max="60000" value="${a.steps||0}"></div>
        <div class="field"><label>${L('دقايق حركة','Active minutes')}</label><input name="minutes" type="number" min="0" max="600" value="${a.minutes||0}"></div>
      </div>
      <div class="row"><button class="btn primary" type="submit">${L('حفظ','Save')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;
  };

  window.modals.lab = () => `<h3>${L('رفع صورة تحليل','Upload a lab report')}</h3>
    <form data-act="saveLab">
      <div class="field"><label>${L('اسم التحليل','Report name')}</label><input name="title" required placeholder="${L('مثال: صورة دم كاملة','e.g. full blood count')}"></div>
      <div class="field"><label>${L('صورة التحليل','Report image')}</label><input name="file" type="file" accept="image/*" required></div>
      <div class="field"><label>${L('ملاحظة — اختياري','Note — optional')}</label><input name="note"></div>
      <p class="small">${L('الصورة بتتصغر وتتخزن على جهازك بس.','The image is compressed and stored only on your device.')}</p>
      <div class="row"><button class="btn primary" type="submit">${L('رفع','Upload')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;

  window.modals.newProfile = () => `<h3>${L('إضافة بروفايل','Add a profile')}</h3>
    <form data-act="createProfile">
      <div class="field"><label>${L('الاسم','Name')}</label><input name="name" required></div>
      <div class="field"><label>${L('الدور','Role')}</label><select name="role">
        <option value="member">${L('فرد من العائلة','Family member')}</option>
        <option value="dietitian">${L('أخصائية تغذية','Dietitian')}</option>
        <option value="trainer">${L('مدربة','Trainer')}</option>
        <option value="admin">${L('مديرة','Admin')}</option></select></div>
      <div class="row"><button class="btn primary" type="submit">${L('إضافة','Add')}</button><button class="btn ghost" type="button" data-act="closeModal">${L('إلغاء','Cancel')}</button></div>
    </form>`;

  function compress(file, maxSide, quality){
    return new Promise((resolve, reject)=>{
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width*scale); c.height = Math.round(img.height*scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }

  Object.assign(window.Actions, {
    saveWeight(form){
      const kg = +form.kg.value;
      if (!kg || kg < 25 || kg > 300) return toast(L('الوزن مش منطقي','That weight looks off'));
      const waist = +form.waist.value || null;
      Nova.push('weights', {ts:todayISO(), kg, waist});
      Nova.log('health.weight', kg+'kg');
      closeModal(); toast(L('اتسجل','Saved')); render();
    },
    saveBP(form){
      const sys = +form.sys.value, dia = +form.dia.value;
      if (!sys || !dia) return toast(L('اكتبي الرقمين','Enter both numbers'));
      if (dia >= sys) return toast(L('الانبساطي لازم يكون أقل من الانقباضي','Diastolic must be lower than systolic'));
      Nova.push('bp', {ts:todayISO(), sys, dia, pulse:+form.pulse.value||null});
      Nova.log('health.bp', sys+'/'+dia);
      closeModal(); toast(L('اتسجل','Saved')); render();
    },
    saveGlucose(form){
      const mgdl = +form.mgdl.value;
      if (!mgdl || mgdl < 20 || mgdl > 600) return toast(L('القراءة مش منطقية','That reading looks off'));
      Nova.push('glucose', {ts:todayISO(), mgdl, when:form.when.value});
      closeModal(); toast(L('اتسجل','Saved')); render();
    },
    saveSleep(form){
      const hours = +form.hours.value;
      if (isNaN(hours) || hours < 0 || hours > 16) return toast(L('عدد الساعات مش منطقي','Those hours look off'));
      Nova.push('sleep', {ts:todayISO(), hours, quality:form.quality.value});
      closeModal(); toast(L('اتسجل','Saved')); render();
    },
    saveWater(form){
      const cups = Math.max(0, Math.min(30, +form.cups.value || 0));
      Nova.setWater(cups);
      closeModal(); toast(L('اتسجل','Saved')); render();
    },
    saveActivity(form){
      const steps = Math.max(0, Math.min(60000, +form.steps.value || 0));
      const minutes = Math.max(0, Math.min(600, +form.minutes.value || 0));
      Nova.setActivity({steps, minutes});
      closeModal(); toast(L('اتسجل','Saved')); render();
    },
    async saveLab(form){
      const f = form.file.files[0];
      if (!f) return toast(L('اختاري صورة','Choose an image'));
      if (!f.type.startsWith('image/')) return toast(L('لازم صورة','It has to be an image'));
      const btn = form.querySelector('button[type=submit]'); if (btn){ btn.disabled = true; btn.textContent = L('بيترفع…','Uploading…'); }
      try{
        const img = await compress(f, 1100, 0.72);
        Nova.push('labs', {ts:todayISO(), title:form.title.value.trim(), note:form.note.value.trim(), img});
        Nova.log('health.lab', form.title.value.trim());
        closeModal(); toast(L('التحليل اترفع','Report uploaded')); render();
      }catch(e){
        toast(L('الصورة مش واضحة — جرّبي صورة تانية','That image did not load — try another'));
        if (btn){ btn.disabled = false; btn.textContent = L('رفع','Upload'); }
      }
    },
    createProfile(form){
      const p = Nova.addProfile({name:form.name.value.trim(), role:form.role.value});
      refCode(p);
      closeModal(); toast(L('البروفايل اتضاف','Profile added')); go('#/admin');
    }
  });
})();
