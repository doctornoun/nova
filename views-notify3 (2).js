/* Novia — local reminders (Notification API while the app is open). No server, no push. */
(function(){
  const DEFAULTS = { enabled:false, waterOn:true, waterEvery:2, waterFrom:9, waterTo:21, medsOn:false, medsAt:'10:00', weeklyOn:false, weeklyDay:5, weeklyAt:'10:00' };
  function S(){
    Nova.state.notify = Object.assign({}, DEFAULTS, Nova.state.notify || {});
    if (!Nova.state.notifyLog) Nova.state.notifyLog = {};
    return Nova.state.notify;
  }
  function supported(){ return typeof window.Notification !== 'undefined'; }
  function permission(){ return supported() ? Notification.permission : 'unsupported'; }
  function hhmm(d){ const z = n => String(n).padStart(2,'0'); return z(d.getHours())+':'+z(d.getMinutes()); }
  function todayKey(){ const d = new Date(), z = n => String(n).padStart(2,'0'); return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()); }
  function fire(title, body, tag){
    if (!supported() || Notification.permission !== 'granted') return false;
    try{ new Notification(title, { body, tag, icon:'icon-192.png' }); return true; }catch(e){ return false; }
  }
  function tick(){
    const s = S(); if (!s.enabled || permission() !== 'granted') return;
    const now = new Date(); const h = now.getHours(); const log = Nova.state.notifyLog; const k = todayKey();
    if (s.waterOn && h >= s.waterFrom && h < s.waterTo){
      const last = log.water || 0;
      if (Date.now() - last >= s.waterEvery * 3600 * 1000){
        if (fire(L('وقت المية','Water time'), L('اشربي كوباية مية دلوقتي.','Drink a glass of water now.'), 'water')){ log.water = Date.now(); Nova.save(); }
      }
    }
    if (s.medsOn && hhmm(now) === s.medsAt && log['meds:'+k] !== true){
      if (fire(L('افتكري دواك','Medicine reminder'), L('ده وقت الدوا اللي سجلتيه.','This is the time you set for your medicine.'), 'meds')){ log['meds:'+k] = true; Nova.save(); }
    }
    if (s.weeklyOn && now.getDay() === +s.weeklyDay && hhmm(now) === s.weeklyAt && log['week:'+k] !== true){
      if (fire(L('قياس الأسبوع','Weekly check-in'), L('قيسي وزنك ومحيطك وسجّليهم في «صحتي».','Measure your weight and waist and log them in My Health.'), 'weekly')){ log['week:'+k] = true; Nova.save(); }
    }
  }
  window.Notif = { tick, permission, supported, S };

  window.Views.notify = function(){
    const s = S(); const perm = permission();
    const status = !supported() ? L('المتصفح ده مش بيدعم الإشعارات','This browser does not support notifications')
      : perm === 'granted' ? L('الإشعارات مسموحة','Notifications allowed')
      : perm === 'denied' ? L('الإشعارات مرفوضة من إعدادات المتصفح','Notifications are blocked in the browser settings')
      : L('لسه محتاجة إذن','Permission not given yet');
    return `${pageHead(L('التنبيهات','Reminders'), L('التنبيهات بتوصلك من غير ما تخرج أي تفاصيل صحية من جهازك.','Reminders reach you without any health detail leaving your device.'))}
      <div class="card" style="margin-bottom:12px">
        <b>${L('إشعارات حقيقية (والتطبيق مقفول)','Real notifications (even when the app is closed)')}</b>
        <div class="small" style="margin:6px 0 10px">${L('دوسي «شغّلي الإشعارات» مرة واحدة واسمحي بالإذن، وبعد كده التنبيهات توصل على الموبايل حتى لو التطبيق مقفول.','Tap “Turn on notifications” once and allow permission; reminders then reach your phone even when the app is closed.')}</div>
        <div class="notice" style="margin:0 0 10px;font-size:12.5px">${L('السيرفر بياخد نوع التذكير ووقته بس (مية / دوا / قياس / كاليندر) عشان يبعت الإشعار. مفيش أسماء أدوية ولا أي تفاصيل صحية بتخرج من جهازك، والنص اللي بيظهر على الشاشة عام: «وقت تذكيرك».','The server only receives the reminder type and time (water / medicine / measurement / calendar) so it can send the notification. No medicine names and no health details leave your device, and the notification text is generic: “Time for your reminder”.')}</div>
        <div class="row"><button class="btn primary" data-act="notifPushOn">${L('شغّلي الإشعارات','Turn on notifications')}</button>
        <button class="btn" data-act="notifPushTest">${L('إشعار تجريبي','Send a test notification')}</button></div>
      </div>
      <div class="card">
        <div class="row between"><div><b>${L('حالة الإشعارات','Notification status')}</b><div class="small">${status}</div></div>
          ${perm !== 'granted' && supported()? `<button class="btn sm primary" data-act="notifAsk">${L('اسمحي بالإشعارات','Allow')}</button>`:''}</div>
        <div class="notice warn" style="margin-top:12px">${L('الإشعارات الحقيقية بتيجي بعد ما تدوسي «شغّلي الإشعارات» وتسمحي بالإذن. على الآيفون لازم تضيفي التطبيق للشاشة الرئيسية الأول (iOS 16.4 وأحدث).','Real notifications arrive after you tap “Turn on notifications” and allow permission. On iPhone you must add the app to the home screen first (iOS 16.4+).')}</div>
        <div class="row" style="margin-top:10px"><button class="btn" data-act="notifTest">${L('جرّبي تنبيه دلوقتي','Send a test reminder')}</button></div>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="row between"><div><b>${L('تشغيل التنبيهات','Turn reminders on')}</b><div class="small">${L('المفتاح الرئيسي — لو مقفول مفيش أي تنبيه.','The main switch — nothing fires while it is off.')}</div></div>
          <button class="chip ${s.enabled?'on':''}" data-act="notifToggle" data-k="enabled">${s.enabled? L('شغالة','On') : L('مقفولة','Off')}</button></div>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="row between"><b>${L('تذكير المية','Water reminder')}</b>
          <button class="chip ${s.waterOn?'on':''}" data-act="notifToggle" data-k="waterOn">${s.waterOn? L('شغال','On'):L('مقفول','Off')}</button></div>
        <div class="grid g2" style="margin-top:10px">
          <div class="field"><label>${L('كل كام ساعة','Every (hours)')}</label><input id="nWaterEvery" type="number" min="1" max="6" value="${s.waterEvery}" data-act="notifSet" data-k="waterEvery"></div>
          <div class="field"><label>${L('من الساعة','From')}</label><input id="nWaterFrom" type="number" min="0" max="23" value="${s.waterFrom}" data-act="notifSet" data-k="waterFrom"></div>
        </div>
        <p class="small" style="margin-top:6px">${L('التنبيهات بتقف بعد الساعة ','Reminders stop after ')}${num(s.waterTo)}:00.</p>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="row between"><b>${L('تذكير الدوا','Medicine reminder')}</b>
          <button class="chip ${s.medsOn?'on':''}" data-act="notifToggle" data-k="medsOn">${s.medsOn? L('شغال','On'):L('مقفول','Off')}</button></div>
        <div class="field" style="margin-top:10px"><label>${L('الساعة','Time')}</label><input type="time" value="${s.medsAt}" data-act="notifSet" data-k="medsAt"></div>
        <p class="small" style="margin-top:6px">${L('تنبيه واحد في اليوم بالساعة اللي تختاريها. التطبيق مش بيقول لك تاخدي إيه — ده كلام دكتورك.','One reminder a day at the time you choose. The app never tells you what to take — that is your doctor’s call.')}</p>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="row between"><b>${L('قياس الأسبوع','Weekly check-in')}</b>
          <button class="chip ${s.weeklyOn?'on':''}" data-act="notifToggle" data-k="weeklyOn">${s.weeklyOn? L('شغال','On'):L('مقفول','Off')}</button></div>
        <div class="grid g2" style="margin-top:10px">
          <div class="field"><label>${L('اليوم','Day')}</label><select data-act="notifSet" data-k="weeklyDay">
            ${['الأحد','الاتنين','التلات','الأربع','الخميس','الجمعة','السبت'].map((d,i)=>`<option value="${i}" ${+s.weeklyDay===i?'selected':''}>${d}</option>`).join('')}</select></div>
          <div class="field"><label>${L('الساعة','Time')}</label><input type="time" value="${s.weeklyAt}" data-act="notifSet" data-k="weeklyAt"></div>
        </div>
      </div>

      <div class="notice info" style="margin-top:12px">${L('الإشعارات دي تذكير بس — مش إنذار طبي ولا متابعة لحظية. لو عندك عرض خطير كلمي الطوارئ ١٢٣.','These are reminders only — not a medical alarm and not live monitoring. If you have a serious symptom call emergency 123.')}</div>`;
  };

  function resyncGenericOnce(){
 try{
 if (sessionStorage.getItem('novia.push.resync')) return;
 sessionStorage.setItem('novia.push.resync','1');
 if (!(window.NoviaPush && NoviaPush.status && NoviaPush.sendSettings)) return;
 NoviaPush.status().then(function(st){
 if (st && st.subscribed) NoviaPush.sendSettings(Actions.notifPushSettings());
 }).catch(function(){});
 }catch(e){}
 }
 setTimeout(resyncGenericOnce, 1500);

 Object.assign(window.Actions, {
    notifAsk(){
      if (!supported()) return toast(L('المتصفح ده مش بيدعم الإشعارات','This browser does not support notifications'));
      Notification.requestPermission().then(()=>render());
    },
    notifToggle(k){
      const s = S(); s[k] = !s[k]; Nova.save();
      if (k === 'enabled' && s.enabled && permission() !== 'granted' && supported()) Notification.requestPermission().then(()=>render());
      render();
    },
    notifSet(el){
      const s = S(); const k = el.dataset.k;
      const v = el.type === 'time' ? el.value : +el.value;
      s[k] = v; Nova.save();
    },
    notifPushSettings(){
 const rd = (k,d) => { try { return JSON.parse(localStorage.getItem(k)||JSON.stringify(d)); } catch(e){ return d; } };
 const w = rd('notif.water',{}), m = rd('notif.meds',[]), k = rd('notif.weekly',{}), cal = rd('cal.items',[]);
 const DI = {sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
 const hour = v => { const n = parseInt(String(v||'').split(':')[0],10); return isNaN(n)?null:n; };
 const first = cal.filter(x=>x.type!=='note')[0] || cal[0] || null;
 const rec = first && first.rec ? first.rec : {mode:'daily'};
 return {
 water: { enabled: w.mode!=='off', everyHours: +w.hours||2, from: hour(w.from)===null?8:hour(w.from), to: hour(w.to)===null?22:hour(w.to) },
 meds: { enabled: (m||[]).length>0, times: (m||[]).map(x=>({ time: x.time||'09:00' })) },
 measure: { enabled: !!k.day, weekday: DI[k.day]!==undefined?DI[k.day]:6, time: k.time||'09:00' },
 calendar: { enabled: !!first, mode: rec.mode==='every'?'everyN':(rec.mode==='weekly'?'days':'daily'), everyDays: rec.n||1, days: rec.days||[], time: (first&&first.time)||'09:00', title: 'وقت تذكيرك', body: 'وقت تذكيرك' }
 };
 },
 notifPushOn(){
 if (!(window.NoviaPush && NoviaPush.subscribe)) return toast(L('الإشعارات مش مدعومة في المتصفح ده','Notifications are not supported in this browser'));
 toast(L('بطلب الإذن…','Asking for permission…'));
 NoviaPush.subscribe(Actions.notifPushSettings()).then(r=>{
 if (r && r.ok) toast(L('الإشعارات اتفعّلت ✓','Notifications are on ✓'));
 else if (r && r.permission==='denied') toast(L('الإذن مرفوض — اسمحي بالإشعارات من إعدادات المتصفح','Permission denied — allow notifications in the browser settings'));
 else toast(L('مقدرتش أفعّل الإشعارات — جرّبي تاني','Could not turn notifications on — try again'));
 }).catch(()=>toast(L('مفيش اتصال — جرّبي تاني','No connection — try again')));
 },
 notifPushTest(){
 if (!(window.NoviaPush && NoviaPush.test)) return toast(L('الإشعارات مش مدعومة','Notifications are not supported'));
 NoviaPush.test().then(r=>{
 toast((r && r.ok) ? L('اتبعت — استني ثانية','Sent — give it a second') : L('الإشعارات لسه مش متفعلة — اضغطي «شغّلي الإشعارات» الأول','Notifications are not on yet — tap “Turn on notifications” first'));
 }).catch(()=>toast(L('مفيش اتصال','No connection')));
 },
 notifTest(){
      const ok = fire(L('تجربة تنبيه','Test reminder'), L('لو شفتي الرسالة دي، التنبيهات شغالة.','If you can see this, reminders work.'), 'test');
      if (!ok){
        if (!supported()) toast(L('المتصفح مش بيدعم الإشعارات','This browser does not support notifications'));
        else if (permission() !== 'granted') toast(L('اسمحي بالإشعارات الأول','Allow notifications first'));
        else toast(L('التنبيه مطلعش — جرّبي من متصفح تاني','The reminder did not fire — try another browser'));
      } else toast(L('اتبعت','Sent'));
    }
  });
})();
