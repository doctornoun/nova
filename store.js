/* NOVA WELLNESS — local data store (no server, no accounts online) */
window.Actions = window.Actions || {};
(function(){
  const KEY = 'nova.wellness.v1';
  const blankData = () => ({
    weights:[], bp:[], glucose:[], sleep:[], labs:[],
    water:{}, activity:{}, meals:{}, workouts:[], notes:[]
  });
  const blankProfile = (p) => Object.assign({
    id: 'p' + Math.random().toString(36).slice(2,9),
    role: 'member', name:'', sex:'female', birthYear:1996, heightCm:null,
    goals:[], conditions:[], meds:'', allergies:'', history:'',
    consent:false, createdAt: new Date().toISOString(), data: blankData()
  }, p || {});

  const Nova = {
    state: null,
    KEY,
    blankProfile,
    load(){
      try{
        const raw = localStorage.getItem(KEY);
        if (raw) { this.state = JSON.parse(raw); }
      }catch(e){ console.warn('load failed', e); }
      if (!this.state || !this.state.profiles){
        this.state = { version:1, lang:'ar', theme:'emerald', onboarded:false, activeId:null, profiles:[], audit:[] };
      }
      // migrate: ensure every profile has data buckets
      this.state.profiles.forEach(p => {
        p.data = Object.assign(blankData(), p.data || {});
        Object.keys(blankData()).forEach(k => {
          const dv = blankData()[k];
          if (p.data[k] === undefined || p.data[k] === null) p.data[k] = dv;
        });
      });
      if (!this.state.audit) this.state.audit = [];
      if (!this.state.themeMigrated){ this.state.themeMigrated = true; if (this.state.theme==='light' || this.state.theme==='mint' || this.state.theme==='sunny' || this.state.theme==='rose') this.state.theme = 'emerald'; }
      if (!this.state.theme) this.state.theme = 'emerald';
      return this.state;
    },
    save(){
      try{
        localStorage.setItem(KEY, JSON.stringify(this.state));
        return true;
      }catch(e){
        console.warn('save failed', e);
        if (window.toast) toast(L('المساحة على الجهاز امتلت. امسحي تحليل قديم أو صورة كبيرة وجرّبي تاني.','This device is out of storage. Remove an old lab image and try again.'));
        return false;
      }
    },
    reset(){
      localStorage.removeItem(KEY);
      this.state = { version:1, lang:'ar', theme:'emerald', onboarded:false, activeId:null, profiles:[], audit:[] };
      this.save();
    },
    profile(){
      const s = this.state;
      return s.profiles.find(p => p.id === s.activeId) || s.profiles[0] || null;
    },
    addProfile(p){
      const prof = blankProfile(p);
      this.state.profiles.push(prof);
      this.state.activeId = prof.id;
      this.log('profile.create', prof.name || prof.id);
      this.save();
      return prof;
    },
    setActive(id){ this.state.activeId = id; this.save(); },
    update(patch){
      const p = this.profile(); if (!p) return null;
      Object.assign(p, patch); this.save(); return p;
    },
    push(bucket, entry){
      const p = this.profile(); if (!p) return;
      if (!Array.isArray(p.data[bucket])) p.data[bucket] = [];
      p.data[bucket].push(entry);
      this.save();
    },
    removeAt(bucket, index){
      const p = this.profile(); if (!p) return;
      p.data[bucket].splice(index,1); this.save();
    },
    log(action, detail){
      this.state.audit.unshift({ ts:new Date().toISOString(), who:(this.profile()||{}).name || '—', action, detail:detail||'' });
      this.state.audit = this.state.audit.slice(0,300);
    },
    /* ---- derived ---- */
    latestWeight(){ const p=this.profile(); if(!p) return null; const a=p.data.weights; return a.length? a[a.length-1] : null; },
    bmi(){
      const p = this.profile(); const w = this.latestWeight();
      if (!p || !w || !p.heightCm) return null;
      const m = p.heightCm/100;
      return +(w.kg/(m*m)).toFixed(1);
    },
    bmiClass(b){
      if (b === null) return {key:'na', label:L('مش محسوب','Not set'), tone:'mute'};
      if (b < 18.5) return {key:'low', label:L('نقص وزن','Underweight'), tone:'warn'};
      if (b < 25) return {key:'ok', label:L('وزن صحي','Healthy range'), tone:'ok'};
      if (b < 30) return {key:'over', label:L('زيادة وزن','Overweight'), tone:'warn'};
      return {key:'obese', label:L('سمنة','Obesity'), tone:'bad'};
    },
    todayWater(){ const p=this.profile(); if(!p) return 0; return p.data.water[dayKey()] || 0; },
    setWater(cups){ const p=this.profile(); if(!p) return; p.data.water[dayKey()] = Math.max(0, cups); this.save(); },
    todayMeals(){ const p=this.profile(); if(!p) return []; return p.data.meals[dayKey()] || []; },
    addMeal(entry){
      const p = this.profile(); if(!p) return;
      const k = dayKey(); if(!p.data.meals[k]) p.data.meals[k] = [];
      p.data.meals[k].push(entry); this.save();
    },
    removeMeal(index){
      const p = this.profile(); if(!p) return;
      const k = dayKey(); if(p.data.meals[k]) { p.data.meals[k].splice(index,1); this.save(); }
    },
    dayTotals(k){
      const p = this.profile(); if(!p) return {kcal:0,p:0,c:0,f:0};
      const list = p.data.meals[k || dayKey()] || [];
      return list.reduce((a,m)=>({kcal:a.kcal+(m.kcal||0), p:a.p+(m.p||0), c:a.c+(m.c||0), f:a.f+(m.f||0)}), {kcal:0,p:0,c:0,f:0});
    },
    todayActivity(){ const p=this.profile(); if(!p) return {steps:0,minutes:0}; return p.data.activity[dayKey()] || {steps:0,minutes:0}; },
    setActivity(a){ const p=this.profile(); if(!p) return; p.data.activity[dayKey()] = a; this.save(); },
    /* ---- quick logging helpers ---- */
    allMeals(){
      const p = this.profile(); if (!p) return [];
      const out = [];
      Object.keys(p.data.meals || {}).forEach(day => {
        (p.data.meals[day] || []).forEach(m => out.push(Object.assign({day}, m)));
      });
      return out;
    },
    recentFoods(limit){
      const seen = {}, out = [];
      const list = this.allMeals().slice().reverse();
      for (const m of list){
        const key = m.foodId || m.name;
        if (seen[key]) continue;
        seen[key] = 1;
        out.push({id:m.foodId, name:m.name, portion:m.portion, kcal:m.kcal, p:m.p, c:m.c, f:m.f, meal:m.meal});
        if (out.length >= (limit||8)) break;
      }
      return out;
    },
    favs(){
      const p = this.profile(); if (!p) return [];
      return (p.data.favs || []).map(id => (window.NOVA_FOODS||[]).find(f=>f.id===id)).filter(Boolean);
    },
    toggleFav(id){
      const p = this.profile(); if (!p) return false;
      p.data.favs = p.data.favs || [];
      const i = p.data.favs.indexOf(id);
      if (i>=0) p.data.favs.splice(i,1); else p.data.favs.push(id);
      this.save();
      return i<0;
    },
    yesterdayMeals(mealLabel){
      const p = this.profile(); if (!p) return [];
      const d = new Date(); d.setDate(d.getDate()-1);
      const k = d.toISOString().slice(0,10);
      return (p.data.meals[k] || []).filter(m => !mealLabel || m.meal === mealLabel);
    },
    copyMeals(entries, mealLabel){
      const p = this.profile(); if (!p) return 0;
      const k = dayKey();
      p.data.meals[k] = p.data.meals[k] || [];
      let n = 0;
      entries.forEach(m => {
        p.data.meals[k].push(Object.assign({}, m, {ts:new Date().toISOString(), meal: mealLabel || m.meal}));
        n++;
      });
      this.save();
      return n;
    },
    logFood(food, units, mealLabel){
      const u = units || 1;
      this.addMeal({ts:new Date().toISOString(), foodId:food.id, meal:mealLabel || 'فطار', name:food.ar||food.name,
        portion:food.uAr||food.portion||'', units:u,
        kcal:(food.kcal||0)*u, p:(food.p||0)*u, c:(food.c||0)*u, f:(food.f||0)*u});
      return true;
    },
    /* ---- risk flags: plain-language, never a diagnosis ---- */
    flags(){
      const p = this.profile(); if (!p) return [];
      const out = [];
      const b = this.bmi();
      if (b !== null && b >= 30) out.push({tone:'warn', key:'bmi', text:L('مؤشر كتلة الجسم '+num(b)+' — في نطاق السمنة. ده مش تشخيص، بس يستاهل متابعة مع دكتور تغذية.','BMI '+num(b)+' is in the obesity range. Not a diagnosis, but worth following up with a doctor.')});
      const bp = p.data.bp.slice(-1)[0];
      if (bp && (bp.sys >= 140 || bp.dia >= 90)) out.push({tone:'bad', key:'bp', text:L('آخر قياس ضغط '+num(bp.sys)+'/'+num(bp.dia)+'. الرقم ده عالي — خدي قياس تاني بعد راحة، ولو فضل عالي كلمي دكتور.','Last blood pressure '+num(bp.sys)+'/'+num(bp.dia)+'. That is high — re-check after rest, and see a doctor if it stays high.')});
      else if (bp && (bp.sys >= 130 || bp.dia >= 85)) out.push({tone:'warn', key:'bp', text:L('آخر قياس ضغط '+num(bp.sys)+'/'+num(bp.dia)+' — أعلى شوية من المثالي. تابعي القياس أسبوع.','Last blood pressure '+num(bp.sys)+'/'+num(bp.dia)+' is slightly above the ideal range. Keep measuring for a week.')});
      const gl = p.data.glucose.slice(-1)[0];
      if (gl && gl.when === 'fasting' && gl.mgdl >= 126) out.push({tone:'bad', key:'glucose', text:L('سكر صايم '+num(gl.mgdl)+' mg/dL. الرقم ده محتاج تقييم طبي — مش معناها إن عندك سكر، بس لازم تحليل ومراجعة دكتور.','Fasting glucose '+num(gl.mgdl)+' mg/dL needs medical review — it does not mean you have diabetes, but it needs a test and a doctor.')});
      else if (gl && gl.when === 'fasting' && gl.mgdl >= 100) out.push({tone:'warn', key:'glucose', text:L('سكر صايم '+num(gl.mgdl)+' mg/dL — في نطاق ما قبل السكري. يستاهل متابعة.','Fasting glucose '+num(gl.mgdl)+' mg/dL is in the pre-diabetes range. Worth following up.')});
      const sl = p.data.sleep.slice(-3);
      if (sl.length >= 2 && (sl.reduce((a,s)=>a+s.hours,0)/sl.length) < 6) out.push({tone:'warn', key:'sleep', text:L('متوسط نومك آخر قياسات أقل من ٦ ساعات. النوم القليل بيأثر على الوزن والسكر والمزاج.','Your recent sleep averages under 6 hours. Short sleep affects weight, blood sugar and mood.')});
      if (p.conditions && p.conditions.length) out.push({tone:'info', key:'cond', text:L('عندك حالة مسجلة ('+p.conditions.join('، ')+'). أي خطة أكل أو تمرين لازم تتظبط مع دكتور.','You have a recorded condition ('+p.conditions.join(', ')+'). Any diet or exercise plan should be set with a doctor.')});
      return out;
    }
  };
  window.Nova = Nova;
})();
