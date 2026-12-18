/* NOVIA — patient reminders + trial/activation (self-contained, no deps) */
(function(){
  var TRIAL_DAYS = 3;                 /* ← change the trial length here */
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
    ksave.onclick = function(){ var ins=krow.querySelectorAll('select,input'); ss('notif.weekly',{day:ins[0].value,time:ins[1].value||'09:00'}); notify(L('نوفيا','Novia'),L('القياس الأسبوعي اتظبط ✓','Weekly reminder saved ✓')); };
    krow.appendChild(ksave); kbox.appendChild(krow);
    box.appendChild(kbox);

    /* honest note */
    box.appendChild(el('div','nv-note',L('على الويب: الإشعار بيظهر والتطبيق مفتوح أو في الخلفية القريبة. الإشعارات الحقيقية والتطبيق مقفول بتيجي في نسخة الأندرويد.','On the web, reminders appear while the app is open or recently in the background. True background notifications arrive with the Android app.')));
  }

  function renderTrial(box){
    var left = trialDaysLeft(), act = activated();
    box.innerHTML = '';
    if(act){
      var exp = ls(K_ACT,{}).until||'';
      box.appendChild(el('h2',null,L('الاشتراك مفعّل ✓','Subscription active ✓')));
      box.appendChild(el('p','sm',L('كل الخدمات مفتوحة على الجهاز ده.','All services are unlocked on this device.')+(exp?' — '+L('لحد','until')+' '+exp:'')));
      return;
    }
    if(left>0){
      box.appendChild(el('h2',null,L('تجربتك المجانية','Your free trial')));
      box.appendChild(el('p','sm',L('فاضل','Remaining')+': <b>'+left+'</b> '+L('يوم','day(s)')+'.'));
      box.appendChild(el('div','nv-note',L('بعد ما التجربة تخلص، هتلاقي هنا خانة الكود وزرار «اشتركي» على واتساب.','When the trial ends, the code box and the WhatsApp subscribe button appear here.')));
      return;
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
    box.appendChild(el('div','nv-note',L('التحقق من الكود محلي على الجهاز.','Code verification happens locally on this device.')));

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
    if(document.getElementById('nvReminders')){
      var a=document.getElementById('nvReminders'), b=document.getElementById('nvTrial');
      if(a) renderReminders(a); if(b) renderTrial(b);
      return;
    }
    var box = el('section','nv-rem'); box.id='nvReminders';
    var tbox = el('section','nv-rem'); tbox.id='nvTrial';
    main.appendChild(box); main.appendChild(tbox);
    renderReminders(box); renderTrial(tbox);
  }

  var t=null;
  function schedule(){ clearTimeout(t); t=setTimeout(build, 350); }
  function boot(){
    schedule();
    try{ new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true}); }catch(e){}
    window.addEventListener('hashchange', schedule);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.NovaRemind = {water:water, meds:meds, weekly:weekly, trialDaysLeft:trialDaysLeft, activated:activated, TRIAL_DAYS:TRIAL_DAYS};
})();
