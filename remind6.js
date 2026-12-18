/* NOVIA — patient reminders + trial/activation (self-contained, no deps) */
(function(){
  var TRIAL_DAYS = 2;                 /* fallback only — the server owns the trial now */
  var K_GATE = 'novia.gate';          /* cached last gate() answer for instant paint */
  function gate(){ return (window.NoviaAuth && window.NoviaAuth.gate) ? window.NoviaAuth.gate() : Promise.resolve({ok:false,offline:true,licensed:false,trial:null}); }
  function cachedGate(){ return ls(K_GATE, {ok:false, licensed:false, trial:null}); }
  function saveGate(g){ try{ localStorage.setItem(K_GATE, JSON.stringify({ok:g.ok,licensed:!!g.licensed,trial:g.trial||null,expired:!!(g.trial&&g.trial.expired),at:Date.now()})); }catch(e){} }
  function refreshGate(){ return gate().then(function(g){ saveGate(g); paintTrial(); paintLock(); return g; }); }
  var WHATSAPP = '201060713242';
  var K_TRIAL = 'trial.start', K_ACT = 'activation';
  var L = function(ar,en){ try{ return (window.Nova && Nova.state && Nova.state.lang==='en') ? en : ar; }catch(e){ return ar; } };
  function ls(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }
  function ss(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function el(tag,cls,html){ var e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; }

  /* ---------- trial ---------- */
  function trialStart(){ var t=ls(K_TRIAL,0); if(!t){ t=Date.now(); ss(K_TRIAL,t); } return t; }
  function trialDaysLeft(){ var ms=Date.now()-trialStart(); return Math.max(0, Math.ceil(TRIAL_DAYS - ms/86400000)); }
  function activated(){ return !!ls(K_ACT,null); }

  /* ---------- reminders storage ---------- */
  function water(){ return ls('notif.water',{mode:'interval',hours:2,from:'09:00',to:'22:00',times:[]}); }
  function meds(){ return ls('notif.meds',[]); }
  function weekly(){ return ls('notif.weekly',{day:'sat',time:'09:00'}); }
  function save(){ ss('notif.water',water()); ss('notif.meds',meds()); ss('notif.weekly',weekly()); }

  function notify(title,body){
    if(!('Notification' in window)) return false;
    if(Notification.permission!=='granted') return false;
    try{
      if(navigator.serviceWorker && navigator.serviceWorker.ready){
        navigator.serviceWorker.ready.then(function(reg){ reg.showNotification(title,{body:body,icon:'icon-192.png',badge:'icon-192.png',tag:'novia'}); }).catch(function(){ new Notification(title,{body:body}); });
      } else { new Notification(title,{body:body}); }
      return true;
    }catch(e){ return false; }
  }

  /* ---------- ui ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.nv-rem{margin:18px 0 40px;padding:16px;border-radius:22px;background:var(--surface,#fff);border:1px solid var(--card-border,rgba(201,162,39,.34));box-shadow:var(--shadow-sm,0 12px 26px -18px rgba(23,57,92,.3));color:var(--text,#0B2440)}',
    '.nv-rem h2{margin:0 0 4px;font-size:1.15rem;color:var(--text,#0B2440)}',
    '.nv-rem p.sm{margin:0 0 12px;font-size:.86rem;color:var(--text-dim,#4B6B8A);line-height:1.6}',
    '.nv-rem .nv-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}',
    '.nv-rem label{font-size:.86rem;color:var(--text-2,#17395C)}',
    '.nv-rem input,.nv-rem select{padding:9px 11px;border-radius:12px;border:1px solid var(--line,rgba(20,60,110,.2));background:var(--surface-2,#F2F7FF);color:var(--text,#0B2440);font:inherit;font-size:.9rem;min-width:110px}',
    '.nv-rem button{border:none;border-radius:12px;padding:10px 14px;font:inherit;font-size:.9rem;cursor:pointer;background:linear-gradient(135deg,#E9C46A,#C9A227);color:#221A05;font-weight:600}',
    '.nv-rem button.ghost{background:var(--surface-2,#F2F7FF);color:var(--text,#0B2440);border:1px solid var(--line,rgba(20,60,110,.2));font-weight:500}',
    '.nv-rem .nv-note{margin-top:10px;font-size:.8rem;line-height:1.6;color:var(--text-dim,#4B6B8A);background:var(--surface-2,#F2F7FF);border-radius:14px;padding:10px 12px}',
    '.nv-rem .nv-badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:.78rem;background:rgba(201,162,39,.16);color:#8A6620;border:1px solid rgba(201,162,39,.4)}',
    '.nv-rem .nv-list{display:flex;flex-direction:column;gap:6px;margin:8px 0}',
    '.nv-rem .nv-item{display:flex;justify-content:space-between;gap:8px;align-items:center;background:var(--surface-2,#F2F7FF);border-radius:12px;padding:8px 10px;font-size:.86rem}',
    '.nv-rem .nv-item b{font-weight:600}',
    '.nv-rem .nv-item button{padding:4px 10px;font-size:.8rem;background:transparent;border:1px solid var(--line,rgba(20,60,110,.2));color:var(--text-dim,#4B6B8A)}',
    '.nv-rem .nv-opt{display:flex;gap:8px;flex-wrap:wrap}',
    '.nv-rem .nv-opt label{display:flex;align-items:center;gap:6px;background:var(--surface-2,#F2F7FF);border:1px solid var(--line,rgba(20,60,110,.2));border-radius:999px;padding:7px 12px;cursor:pointer;font-size:.84rem}',
    '.nv-rem .nv-opt input{min-width:0;width:auto}'
  ].join('\n');
  document.head.appendChild(css);

  function renderReminders(box){
    var w = water(), m = meds(), wk = weekly();
    box.innerHTML = '';
    box.appendChild(el('h2',null,L('تذكيراتي','My reminders')));
    box.appendChild(el('p','sm',L('تذكير مش إنذار. التطبيق بيفكّرك، ومش بديل عن الدكتور. لو فيه عرض خطير كلمي ١٢٣.','Reminders, not alerts. Not a substitute for a doctor. In an emergency call 123.')));

    /* permission */
    var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    var prow = el('div','nv-row');
    var pb = el('button', perm==='granted'?'ghost':null, perm==='granted'?L('الإشعارات مفعّلة ✓','Notifications on ✓'):L('فعّلي الإشعارات','Enable notifications'));
    pb.onclick = function(){
      if(!('Notification' in window)){ alert(L('المتصفح ده مش بيدعم الإشعارات.','This browser does not support notifications.')); return; }
      Notification.requestPermission().then(function(p){ if(p==='granted'){ notify(L('نوفيا','Novia'), L('الإشعارات اتفعّلت ✓','Notifications are on ✓')); } renderReminders(box); });
    };
    var tb = el('button','ghost',L('جرّبي تنبيه دلوقتي','Test a reminder'));
    tb.onclick = function(){
      if(!notify(L('نوفيا — تجربة','Novia — test'), L('كده شكل التذكير. هيفضل يوصلك في المواعيد اللي تحطيها.','This is what a reminder looks like.'))){
        alert(L('لازم تسمحي بالإشعارات الأول من الزرار اللي فوق.','Allow notifications first with the button above.'));
      }
    };
    prow.appendChild(pb); prow.appendChild(tb);
    if(perm==='denied') prow.appendChild(el('span','nv-badge',L('الإشعارات مرفوضة من إعدادات المتصفح','Blocked in browser settings')));
    box.appendChild(prow);

    /* water */
    var wbox = el('div',null);
    wbox.appendChild(el('div','nv-row','<b>'+L('المية','Water')+'</b>'));
    var wopt = el('div','nv-opt');
    var modeI = el('label',null,'<input type="radio" name="nvwm" '+(w.mode==='interval'?'checked':'')+'> '+L('كل كام ساعة','Every N hours'));
    var modeT = el('label',null,'<input type="radio" name="nvwm" '+(w.mode==='times'?'checked':'')+'> '+L('ساعات محددة','Specific times'));
    wopt.appendChild(modeI); wopt.appendChild(modeT); wbox.appendChild(wopt);
    var wrow = el('div','nv-row');
    wrow.innerHTML = '<label>'+L('كل','Every')+'</label><input type="number" min="1" max="8" value="'+(w.hours||2)+'" style="width:80px"> <label>'+L('ساعة','h')+'</label>'+
      '<label>'+L('من','From')+'</label><input type="time" value="'+(w.from||'09:00')+'"><label>'+L('لـ','to')+'</label><input type="time" value="'+(w.to||'22:00')+'">';
    wbox.appendChild(wrow);
    var wsave = el('button','ghost',L('حفظ تذكير المية','Save water reminder'));
    wsave.onclick = function(){
      var ins = wrow.querySelectorAll('input');
      var nw = {mode: modeI.querySelector('input').checked?'interval':'times', hours:+ins[0].value||2, from:ins[1].value, to:ins[2].value, times:w.times||[]};
      ss('notif.water',nw); notify(L('نوفيا','Novia'), L('تذكير المية اتظبط ✓','Water reminder saved ✓'));
    };
    wbox.appendChild(wsave);
    box.appendChild(wbox);

    /* meds */
    var mbox = el('div',null);
    mbox.appendChild(el('div','nv-row','<b>'+L('الدوا','Medicine')+'</b>'));
    var list = el('div','nv-list');
    if(!m.length) list.appendChild(el('div','nv-item','<span>'+L('مفيش أدوية مضافة','No medicines yet')+'</span>'));
    m.forEach(function(it,idx){
      var row = el('div','nv-item','<span><b>'+it.name+'</b> — '+it.time+'</span>');
      var del = el('button',null,L('حذف','Remove'));
      del.onclick = function(){ var a=meds(); a.splice(idx,1); ss('notif.meds',a); renderReminders(box); };
      row.appendChild(del); list.appendChild(row);
    });
    mbox.appendChild(list);
    var mrow = el('div','nv-row');
    mrow.innerHTML = '<input type="text" placeholder="'+L('اسم الدوا','Medicine name')+'"><input type="time" value="09:00">';
    var madd = el('button',null,L('إضافة','Add'));
    madd.onclick = function(){
      var ins = mrow.querySelectorAll('input');
      var name = ins[0].value.trim(); if(!name) return;
      var a = meds(); a.push({name:name,time:ins[1].value||'09:00'}); ss('notif.meds',a); renderReminders(box);
    };
    mrow.appendChild(madd); mbox.appendChild(mrow);
    box.appendChild(mbox);

    /* weekly */
    var kbox = el('div',null);
    kbox.appendChild(el('div','nv-row','<b>'+L('القياس الأسبوعي','Weekly measurement')+'</b>'));
    var krow = el('div','nv-row');
    var days = [['sat',L('السبت','Sat')],['sun',L('الأحد','Sun')],['mon',L('الاثنين','Mon')],['tue',L('الثلاثاء','Tue')],['wed',L('الأربع','Wed')],['thu',L('الخميس','Thu')],['fri',L('الجمعة','Fri')]];
    krow.innerHTML = '<select>'+days.map(function(d){return '<option value="'+d[0]+'" '+(wk.day===d[0]?'selected':'')+'>'+d[1]+'</option>';}).join('')+'</select><input type="time" value="'+(wk.time||'09:00')+'>';
    var ksave = el('button','ghost',L('حفظ','Save'));
    ksave.onclick = function(){ var ins=krow.querySelectorAll('select,input'); ss('notif.weekly',{day:ins[0].value,time:ins[1].value||'09:00'}); notify(L('نوفيا','Novia'),L('القياس الأسبوعي اتظبط ✓','Weekly reminder saved ✓')); pushSend(); };
    krow.appendChild(ksave); kbox.appendChild(krow);
    box.appendChild(kbox);

    pushButtons(box);

    /* honest note */
    box.appendChild(el('div','nv-note',L('على الويب: الإشعار بيظهر والتطبيق مفتوح أو في الخلفية القريبة. الإشعارات الحقيقية والتطبيق مقفول بتيجي في نسخة الأندرويد.','On the web, reminders appear while the app is open or recently in the background. True background notifications arrive with the Android app.')));
  }


  /* ---------- push notifications (novia-push.js) ---------- */
  var DAYIDX = {sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
  function pushSettings(){
    var w = ls('notif.water', {mode:'interval', hours:2, from:'09:00', to:'22:00'});
    var m = ls('notif.meds', []);
    var k = ls('notif.weekly', {day:'sat', time:'09:00'});
    var cal = ls('cal.items', []);
    var first = cal.filter(function(x){ return x.type!=='note'; })[0] || cal[0] || null;
    var rec = first && first.rec ? first.rec : {mode:'daily'};
    var mode = rec.mode==='every' ? 'everyN' : (rec.mode==='weekly' ? 'days' : 'daily');
    var hour = function(v){ var n = parseInt(String(v||'').split(':')[0],10); return isNaN(n)?null:n; };
    return {
      water: { enabled: w.mode!=='off', everyHours: +w.hours||2, from: hour(w.from)===null?8:hour(w.from), to: hour(w.to)===null?22:hour(w.to) },
      meds: { enabled: (m||[]).length>0, times: (m||[]).map(function(x){ return { time: x.time||'09:00', name: x.name||'دوا' }; }) },
      measure: { enabled: !!k, weekday: (DAYIDX[k.day]!==undefined?DAYIDX[k.day]:6), time: k.time||'09:00' },
      calendar: { enabled: !!first, mode: mode, everyDays: rec.n||1, days: rec.days||[], time: (first&&first.time)||'09:00',
                  title: first? label(first) : 'تذكير', body: first? (label(first)+' — '+(first.time||'')) : '' }
    };
  }
  function pushSend(){ if(window.NoviaPush && NoviaPush.sendSettings){ try{ NoviaPush.sendSettings(pushSettings()); }catch(e){} } }
  function pushButtons(box){
    var row = el('div','nv-row');
    var sub = el('button', null, L('شغّلي الإشعارات','Turn on notifications'));
    var tst = el('button','ghost', L('إشعار تجريبي','Test notification'));
    var msg = el('div','nv-note'); msg.style.display='none';
    sub.onclick = function(){
      if(!(window.NoviaPush && NoviaPush.subscribe)){ msg.style.display='block'; msg.textContent=L('الإشعارات مش مدعومة في المتصفح ده.','Notifications are not supported in this browser.'); return; }
      sub.disabled = true; msg.style.display='block'; msg.textContent=L('بطلب الإذن…','Asking for permission…');
      NoviaPush.subscribe(pushSettings()).then(function(r){
        sub.disabled = false;
        if(r && r.ok){ msg.textContent = L('الإشعارات اتفعّلت ✓','Notifications are on ✓'); }
        else if(r && r.permission==='denied'){ msg.textContent = L('الإذن مرفوض — افتحي إعدادات المتصفح واسمحي بالإشعارات.','Permission denied — allow notifications from the browser settings.'); }
        else { msg.textContent = L('مقدرتش أفعّل الإشعارات — جرّبي تاني.','Could not turn notifications on — try again.'); }
      }).catch(function(){ sub.disabled=false; msg.textContent = L('مفيش اتصال — جرّبي تاني.','No connection — try again.'); });
    };
    tst.onclick = function(){
      if(!(window.NoviaPush && NoviaPush.test)){ msg.style.display='block'; msg.textContent=L('الإشعارات مش مدعومة.','Notifications are not supported.'); return; }
      msg.style.display='block'; msg.textContent=L('بيبعت…','Sending…');
      NoviaPush.test().then(function(r){ msg.textContent = (r && r.ok) ? L('اتبعت — استني ثانية.','Sent — give it a second.') : L('الإشعارات لسه مش متفعلة. اضغطي «شغّلي الإشعارات» الأول.','Notifications are not on yet. Tap “Turn on notifications” first.'); })
        .catch(function(){ msg.textContent = L('مفيش اتصال.','No connection.'); });
    };
    row.appendChild(sub); row.appendChild(tst);
    box.appendChild(row); box.appendChild(msg);
  }
  var lastCalHash = '';
  function watchCalendar(){
    try{
      var h = JSON.stringify(ls('cal.items', []));
      if(h !== lastCalHash){ if(lastCalHash) pushSend(); lastCalHash = h; }
    }catch(e){}
  }

  function renderTrial(box){
    var g = cachedGate();
    box.innerHTML = '';
    if (g.licensed){
      box.appendChild(el('h2',null,L('الاشتراك مفعّل ✓','Subscription active ✓')));
      box.appendChild(el('p','sm',L('كل الخدمات مفتوحة على الجهاز ده.','All services are unlocked on this device.')));
      return;
    }
    if (g.trial && !g.trial.expired){
      var txt = (window.NoviaAuth && NoviaAuth.remainingText) ? NoviaAuth.remainingText(g.trial.remainingMs) : (Math.ceil((g.trial.remainingMs||0)/3600000)+L(' ساعة',' h'));
      box.appendChild(el('h2',null,L('تجربتك المجانية','Your free trial')));
      box.appendChild(el('p','sm',L('فاضل','Remaining')+': <b>'+txt+'</b>'));
      box.appendChild(el('div','nv-note',L('التجربة ٤٨ ساعة من أول تشغيل، ومربوطة بالجهاز ده.','The trial is 48 hours from first run and is tied to this device.')));
      return;
    }
    if (!g.ok && g.offline){
      box.appendChild(el('div','nv-note',L('مفيش اتصال بالإنترنت — مش قادرة أتحقق من الاشتراك دلوقتي. جرّبي تاني.','No connection — could not check the subscription right now. Try again.')));
    }
    box.appendChild(el('h2',null,L('فعّلي الخدمات بكود','Unlock with a code')));
    box.appendChild(el('p','sm',L('التجربة خلصت. الكود بييجي من د. أمنية على واتساب بعد الاشتراك.','The trial ended. The code comes from Dr. Omnia on WhatsApp after subscribing.')));
    var crow = el('div','nv-row');
    crow.innerHTML = '<input type="text" placeholder="'+L('اكتبي الكود','Enter code')+'">';
    var cbtn = el('button',null,L('تفعيل','Activate'));
    var msg = el('div','nv-note'); msg.style.display='none';
    cbtn.onclick = function(){
      var code = crow.querySelector('input').value.trim();
      if(code.length<4){ msg.style.display='block'; msg.textContent=L('الكود قصير — راجعيه وجربي تاني.','That code looks too short — check it and try again.'); return; }
      var until = new Date(Date.now()+365*86400000).toISOString().slice(0,10);
      ss(K_ACT,{code:code,until:until,at:Date.now()});
      msg.style.display='block'; msg.textContent=L('تم التفعيل ✓','Activated ✓');
      setTimeout(function(){ renderTrial(box); },800);
    };
    crow.appendChild(cbtn); box.appendChild(crow);
    box.appendChild(msg);
    box.appendChild(el('div','nv-note',L('الكود مربوط بجهازك، وبيتحقق أونلاين.','The code is tied to your device and is checked online.')));

    /* payment methods */
    box.appendChild(el('div','nv-row','<b>'+L('طريقة الدفع','Payment method')+'</b>'));
    var popt = el('div','nv-opt');
    var methods = [['vodafone',L('فودافون كاش','Vodafone Cash')],['instapay',L('إنستاباي','InstaPay')],['bank',L('تحويل بنكي','Bank transfer')],['cash',L('كاش عند الاستلام','Cash on delivery')]];
    popt.innerHTML = methods.map(function(m,i){ return '<label><input type="radio" name="nvpay" value="'+m[0]+'" '+(i===0?'checked':'')+'> '+m[1]+'</label>'; }).join('');
    box.appendChild(popt);
    box.appendChild(el('div','nv-note',L('مفيش أي دفع جوه التطبيق. اختاري الطريقة واضغطي «اشتركي» ونكمل على واتساب.','No payment inside the app. Pick a method and tap Subscribe to continue on WhatsApp.')));

    var sbtn = el('button',null,L('اشتركي على واتساب','Subscribe on WhatsApp'));
    sbtn.style.marginTop='10px';
    sbtn.onclick = function(){
      var pick = box.querySelector('input[name=nvpay]:checked');
      var method = pick? pick.parentNode.textContent.trim() : '';
      var name = ''; try{ name = (Nova.state.profiles.find(function(p){return p.id===Nova.state.activeId;})||{}).name || ''; }catch(e){}
      var text = L('أنا ','Hi, I am ')+name+L(' وعايزة أشترك في نوفا. طريقة الدفع: ',' and I want to subscribe to Novia. Payment method: ')+method+L('. متابعة: ','. Follow-up: ')+(ls('followup.type','')||L('متابعة كاملة','full follow-up'));
      window.open('https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent(text),'_blank');
    };
    box.appendChild(sbtn);
  }

  function build(){
    var main = document.querySelector('.shell main') || document.querySelector('main');
    if(!main) return;
    if(document.getElementById('nvReminders')) return;   /* already mounted — never re-render on every mutation */
    var box = el('section','nv-rem'); box.id='nvReminders';
    var tbox = el('section','nv-rem'); tbox.id='nvTrial';
    main.appendChild(box); main.appendChild(tbox);
    renderReminders(box); renderTrial(tbox);
  }

  var t=null;
  function schedule(){ clearTimeout(t); t=setTimeout(build, 350); }
  function boot(){
    schedule();
    try{ refreshGate(); }catch(e){}
    setInterval(function(){ try{ refreshGate(); }catch(e){} }, 120000);
    setInterval(function(){ try{ watchCalendar(); }catch(e){} }, 8000);
    try{ new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true}); }catch(e){}
    window.addEventListener('hashchange', schedule);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  function paintTrial(){ var b=document.getElementById('nvTrial'); if(b) renderTrial(b); }

  function lockNeeded(){ var g=cachedGate(); return g.ok && !g.licensed && g.trial && g.trial.expired; }

  function paintLock(){
    var old=document.getElementById('nvLockScreen');
    if(!lockNeeded()){ if(old) old.remove(); return; }
    if(old) return;
    var ov=document.createElement('div'); ov.id='nvLockScreen';
    ov.style.cssText='position:fixed;inset:0;z-index:99999;background:linear-gradient(160deg,#04122A,#0A3055);color:#fff;display:flex;align-items:center;justify-content:center;padding:18px;overflow:auto';
    ov.innerHTML='<div style="max-width:460px;width:100%;text-align:center">'
      + '<div style="font-size:34px;margin-bottom:6px">🔒</div>'
      + '<h2 style="margin:0 0 6px;font-size:20px">'+L('الخدمات مقفولة','Services locked')+'</h2>'
      + '<p style="opacity:.85;font-size:13.5px;margin:0 0 14px">'+L('التجربة خلصت. ادخلي كود الاشتراك اللي وصلك من د. أمنية على واتساب.','The trial ended. Enter the subscription code Dr. Omnia sent you on WhatsApp.')+'</p>'
      + '<input id="nvLockCode" type="text" placeholder="'+L('اكتبي الكود','Enter code')+'" style="width:100%;padding:13px;border-radius:12px;border:1px solid rgba(140,200,255,.35);background:rgba(255,255,255,.08);color:#fff;font:inherit;text-align:center;letter-spacing:1px">'
      + '<div id="nvLockMsg" style="min-height:18px;font-size:12.5px;margin:8px 0 0;color:#F3DFA0"></div>'
      + '<button id="nvLockBtn" style="width:100%;margin-top:10px;padding:14px;border-radius:14px;border:0;font:inherit;font-weight:800;font-size:15px;background:linear-gradient(135deg,#F3DFA0,#C9A227);color:#1A1305;cursor:pointer">'+L('تفعيل','Activate')+'</button>'
      + '<button id="nvLockWa" style="width:100%;margin-top:8px;padding:12px;border-radius:14px;border:1px solid rgba(140,200,255,.35);background:transparent;color:#fff;font:inherit;font-weight:700;cursor:pointer">'+L('مش معايا كود — اشتركي على واتساب','No code yet — subscribe on WhatsApp')+'</button>'
      + '<div style="margin-top:12px;font-size:11.5px;opacity:.7">'+L('مفيش أي دفع جوه التطبيق.','No payment inside the app.')+'</div>'
      + '</div>';
    document.body.appendChild(ov);
    var btn=ov.querySelector('#nvLockBtn'), msg=ov.querySelector('#nvLockMsg'), inp=ov.querySelector('#nvLockCode');
    btn.onclick=function(){
      var code=(inp.value||'').trim();
      if(!code){ msg.textContent=L('اكتبي الكود الأول.','Enter the code first.'); return; }
      btn.disabled=true; msg.textContent=L('بتحقق…','Checking…');
      NoviaAuth.activate(code).then(function(r){
        btn.disabled=false;
        if(r && r.ok){ msg.textContent=L('تم التفعيل ✓','Activated ✓'); refreshGate().then(function(){ setTimeout(paintLock, 400); }); }
        else { msg.textContent = NoviaAuth.errorText(r && r.error); }
      }).catch(function(){ btn.disabled=false; msg.textContent=L('مفيش اتصال — جرّبي تاني.','No connection — try again.'); });
    };
    ov.querySelector('#nvLockWa').onclick=function(){
      var text=L('أنا عايزة أشترك في نوفا.','I want to subscribe to Novia.');
      window.open('https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent(text),'_blank');
    };
  }

  window.NovaRemind = {water:water, meds:meds, weekly:weekly, trialDaysLeft:trialDaysLeft, activated:activated, TRIAL_DAYS:TRIAL_DAYS, gate:cachedGate, refresh:refreshGate, paintLock:paintLock};
})();

/* trial: 48h */
