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
    return `${pageHead(L('التنبيهات','Reminders'), L('تنبيهات محلية على الجهاز — من غير سيرفر.','Local reminders on your device — no server.'))}
      <div class="card">
        <div class="row between"><div><b>${L('حالة الإشعارات','Notification status')}</b><div class="small">${status}</div></div>
          ${perm !== 'granted' && supported()? `<button class="btn sm primary" data-act="notifAsk">${L('اسمحي بالإشعارات','Allow')}</button>`:''}</div>
        <div class="notice warn" style="margin-top:12px">${L('التنبيهات بتشتغل والتطبيق مفتوح (أو في تاب مفتوح). مفيش إشعارات وات بتبان والتطبيق مقفول، لأن ده محتاج سيرفر ودفع. على الآيفون لازم تضيفي التطبيق للشاشة الرئيسية الأول (iOS 16.4 وأحدث).','Reminders fire while the app is open (or in an open tab). There are no push notifications when the app is closed, because that needs a server and money. On iPhone you must add the app to the home screen first (iOS 16.4+).')}</div>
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
