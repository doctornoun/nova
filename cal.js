/* NOVA — Follow-up calendar (meds + meals) v1
   Stored on device: localStorage 'cal.items'
   Shape: {id, type:'med'|'meal', title, dose, time:'HH:MM',
           rec:{mode:'daily'|'every'|'weekly', n:1, days:[0..6]}, notif:true}
   Exposes window.NovaCal for a future push server. */
(function(){
  var KEY='cal.items', UI='cal.ui';
  var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function read(){ try{ return JSON.parse(localStorage.getItem(KEY)||'[]'); }catch(e){ return []; } }
  function write(a){ try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){} }
  function uid(){ return 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
  function pad(n){ return (n<10?'0':'')+n; }
  function ymd(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
  function parseYmd(s){ var p=String(s).split('-'); return new Date(+p[0], +p[1]-1, +p[2]); }
  function ui(){ try{ return JSON.parse(localStorage.getItem(UI)||'{}'); }catch(e){ return {}; } }
  function setUi(o){ try{ localStorage.setItem(UI, JSON.stringify(o)); }catch(e){} }
  function occurs(it, date){
    var rec = it.rec || {mode:'daily'};
    if (rec.mode==='weekly'){ return (rec.days||[]).indexOf(date.getDay())>-1; }
    if (rec.mode==='every'){ var n=Math.max(1, +rec.n||1); var start=parseYmd(it.start||ymd(new Date())); var d0=new Date(start.getFullYear(),start.getMonth(),start.getDate()); var d1=new Date(date.getFullYear(),date.getMonth(),date.getDate()); var diff=Math.round((d1-d0)/86400000); return diff>=0 && diff%n===0; }
    return true;
  }
  function itemsFor(date){
    return read().filter(function(it){ return occurs(it, date); }).sort(function(a,b){ return (a.time||'00:00').localeCompare(b.time||'00:00'); });
  }
  function label(it){ return it.type==='med' ? (it.title||'دوا') : (it.type==='note' ? (it.title||'تذكير') : (it.title||'وجبة')); }
  function recLabel(it){
    var r=it.rec||{mode:'daily'};
    if (r.mode==='every') return 'كل '+(r.n||1)+' يوم';
    if (r.mode==='weekly'){ var d=(r.days||[]).map(function(i){return DAYS[i];}).join('، '); return d?d:'أيام محددة'; }
    return 'كل يوم';
  }

  var CSS = ''
  + '.nvcal{max-width:820px;margin:0 auto}'
  + '.nvcal-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}'
  + '.nvcal-seg{display:flex;background:rgba(255,255,255,.08);border:1px solid rgba(140,200,255,.25);border-radius:12px;overflow:hidden}'
  + '.nvcal-seg button{background:transparent;border:0;color:inherit;font:inherit;padding:8px 14px;cursor:pointer}'
  + '.nvcal-seg button.on{background:linear-gradient(135deg,#F3DFA0,#C9A227);color:#1A1305;font-weight:800}'
  + '.nvcal-nav{display:flex;align-items:center;gap:6px;margin-inline-start:auto}'
  + '.nvcal-nav button{background:rgba(255,255,255,.10);border:1px solid rgba(140,200,255,.25);color:inherit;border-radius:10px;width:34px;height:34px;font-size:15px;cursor:pointer}'
  + '.nvcal-date{font-weight:800;font-size:15px}'
  + '.nvcal-add{width:100%;margin:6px 0 8px;padding:12px;border-radius:14px;border:0;cursor:pointer;font:inherit;font-weight:800;background:linear-gradient(135deg,#F3DFA0,#C9A227);color:#1A1305}'
  + '.nvcal-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(140,200,255,.20);margin-bottom:8px}'
  + '.nvcal-row .t{font-weight:800;min-width:52px}'
  + '.nvcal-row .n{flex:1;min-width:0}.nvcal-row .n b{display:block}.nvcal-row .n span{font-size:12px;opacity:.8}'
  + '.nvcal-row .ic{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(34,211,238,.16)}'
  + '.nvcal-row button{background:transparent;border:1px solid rgba(140,200,255,.25);color:inherit;border-radius:10px;width:32px;height:32px;cursor:pointer}'
  + '.nvcal-week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}'
  + '.nvcal-wd{background:rgba(255,255,255,.05);border:1px solid rgba(140,200,255,.18);border-radius:12px;padding:6px;min-height:120px}'
  + '.nvcal-wd h4{margin:0 0 6px;font-size:11px;font-weight:700;opacity:.85;text-align:center}'
  + '.nvcal-chip{display:block;font-size:10.5px;padding:3px 5px;border-radius:7px;margin-bottom:3px;background:rgba(34,211,238,.18)}'
  + '.nvcal-chip.meal{background:rgba(201,162,39,.20)}.nvcal-chip.note{background:rgba(255,255,255,.16)}'
  + '.nvcal-month{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}'
  + '.nvcal-mc{aspect-ratio:1/1;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(140,200,255,.15);padding:4px;font-size:11px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;cursor:pointer}'
  + '.nvcal-mc.today{border-color:#E9C46A;box-shadow:0 0 0 1px rgba(233,196,106,.5) inset}'
  + '.nvcal-mc .dots{display:flex;gap:2px;margin-top:3px}.nvcal-mc i{width:4px;height:4px;border-radius:50%;background:#22D3EE;display:block}'
  + '.nvcal-mc i.meal{background:#E9C46A}'
  + '.nvcal-form{position:fixed;inset:0;background:rgba(2,10,22,.78);display:flex;align-items:flex-end;justify-content:center;z-index:9999}'
  + '.nvcal-card{background:#0A2340;color:#fff;width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:16px;max-height:92vh;overflow:auto;border-top:2px solid #C9A227}'
  + '.nvcal-card h3{margin:0 0 10px;font-size:17px}'
  + '.nvcal-card label{display:block;font-size:12.5px;margin:10px 0 4px;opacity:.9}'
  + '.nvcal-card input[type=text],.nvcal-card input[type=time],.nvcal-card input[type=number],.nvcal-card select{width:100%;padding:11px;border-radius:12px;border:1px solid rgba(140,200,255,.3);background:rgba(255,255,255,.07);color:#fff;font:inherit}'
  + '.nvcal-card .row2{display:flex;gap:8px}.nvcal-card .row2>*{flex:1}'
  + '.nvcal-days{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}'
  + '.nvcal-days button{border-radius:10px;border:1px solid rgba(140,200,255,.3);background:transparent;color:#fff;padding:7px 9px;font:inherit;font-size:12px;cursor:pointer}'
  + '.nvcal-days button.on{background:#22D3EE;color:#04202F;font-weight:800}'
  + '.nvcal-actions{display:flex;gap:8px;margin-top:16px}'
  + '.nvcal-actions button{flex:1;padding:13px;border-radius:14px;border:0;font:inherit;font-weight:800;cursor:pointer}'
  + '.nvcal-actions .save{background:linear-gradient(135deg,#F3DFA0,#C9A227);color:#1A1305}'
  + '.nvcal-actions .cancel{background:rgba(255,255,255,.10);color:#fff}'
  + '.nvcal-actions .del{background:rgba(242,109,109,.18);color:#F26D6D;flex:0 0 90px}'
  + '.nvcal-empty{text-align:center;opacity:.75;padding:18px;font-size:13px}';

  function style(){ if (document.getElementById('nvcalCss')) return; var s=document.createElement('style'); s.id='nvcalCss'; s.textContent=CSS; document.head.appendChild(s); }

  function openForm(item){
    style();
    var it = item ? JSON.parse(JSON.stringify(item)) : {id:uid(), type:'med', title:'', dose:'', time:'09:00', rec:{mode:'daily', n:1, days:[]}, notif:true, start:ymd(new Date())};
    var wrap=document.createElement('div'); wrap.className='nvcal-form';
    wrap.innerHTML = '<div class="nvcal-card">'
      + '<h3>'+(item?'تعديل':'إضافة')+' للكاليندر</h3>'
      + '<label>النوع</label><div class="row2"><select id="cType"><option value="med">دوا</option><option value="meal">أكل</option><option value="note">تذكير</option></select></div>'
      + '<label>الاسم</label><input id="cTitle" type="text" placeholder="مثال: ميتفورمين / فطار">'
      + '<div id="cDoseWrap"><label>الجرعة</label><input id="cDose" type="text" placeholder="مثال: قرص بعد الأكل"></div>'
      + '<label>الوقت</label><input id="cTime" type="time">'
      + '<label>التكرار</label><select id="cRec"><option value="daily">كل يوم</option><option value="every">كل كام يوم</option><option value="weekly">أيام محددة</option></select>'
      + '<div id="cEveryWrap" style="display:none"><label>كل كام يوم</label><input id="cEvery" type="number" min="1" value="2"></div>'
      + '<div id="cDaysWrap" class="nvcal-days" style="display:none"></div>'
      + '<label style="margin-top:14px"><input id="cNotif" type="checkbox" checked> تنبيه على الموبايل</label>'
      + '<div class="nvcal-actions">'+(item?'<button class="del" id="cDel">حذف</button>':'')+'<button class="cancel" id="cCancel">إلغاء</button><button class="save" id="cSave">حفظ</button></div>'
      + '</div>';
    document.body.appendChild(wrap);
    var q=function(id){ return wrap.querySelector('#'+id); };
    q('cType').value=it.type; q('cTitle').value=it.title||''; q('cDose').value=it.dose||''; q('cTime').value=it.time||'09:00';
    q('cRec').value=(it.rec&&it.rec.mode)||'daily'; q('cEvery').value=(it.rec&&it.rec.n)||2; q('cNotif').checked = it.notif!==false;
    var daysBox=q('cDaysWrap');
    DAYS.forEach(function(n,i){ var b=document.createElement('button'); b.type='button'; b.textContent=n; if ((it.rec&&it.rec.days||[]).indexOf(i)>-1) b.className='on'; b.onclick=function(){ b.classList.toggle('on'); }; daysBox.appendChild(b); });
    function sync(){ var m=q('cRec').value; q('cEveryWrap').style.display = m==='every'?'block':'none'; daysBox.style.display = m==='weekly'?'flex':'none'; q('cDoseWrap').style.display = q('cType').value==='med'?'block':'none'; }
    q('cRec').onchange=sync; q('cType').onchange=sync; sync();
    q('cCancel').onclick=function(){ wrap.remove(); };
    if (item) q('cDel').onclick=function(){ var arr=read().filter(function(x){ return x.id!==it.id; }); write(arr); wrap.remove(); paint(); };
    q('cSave').onclick=function(){
      it.type=q('cType').value; it.title=q('cTitle').value.trim(); it.dose=q('cDose').value.trim(); it.time=q('cTime').value||'09:00';
      it.notif=q('cNotif').checked;
      var m=q('cRec').value; it.rec={mode:m};
      if (m==='every') it.rec.n=Math.max(1, parseInt(q('cEvery').value,10)||1);
      if (m==='weekly') it.rec.days=[].slice.call(daysBox.children).map(function(b,i){ return b.className.indexOf('on')>-1?i:-1; }).filter(function(i){ return i>=0; });
      if (!it.title) { q('cTitle').focus(); return; }
      var arr=read(); var idx=-1; arr.forEach(function(x,i){ if (x.id===it.id) idx=i; });
      if (idx>-1) arr[idx]=it; else arr.push(it);
      write(arr); wrap.remove(); paint();
      if (window.toast) { try{ toast('اتحفظ في الكاليندر'); }catch(e){} }
    };
  }

  function seedFromPlan(){
    var arr=read(); var have=arr.length;
    var meals=[['فطار','08:30'],['سناك','11:30'],['غدا','14:00'],['سناك','17:30'],['عشا','20:00']];
    meals.forEach(function(m){
      if (!arr.some(function(x){ return x.type==='meal' && x.title===m[0]; })) arr.push({id:uid(), type:'meal', title:m[0], dose:'', time:m[1], rec:{mode:'daily'}, notif:true, start:ymd(new Date()), fromPlan:true});
    });
    write(arr); paint();
    if (window.toast){ try{ toast(have? 'ضفت وجبات الخطة للكاليندر':'جهزت كاليندر الخطة'); }catch(e){} }
  }

  var state={view:'day', date:new Date()};

  function paint(){
    style();
    var host=document.getElementById('nvcal'); if(!host) return;
    var d=state.date;
    var head='<div class="nvcal-top">'
      + '<div class="nvcal-seg"><button data-v="day" class="'+(state.view==='day'?'on':'')+'">يوم</button><button data-v="week" class="'+(state.view==='week'?'on':'')+'">أسبوع</button><button data-v="month" class="'+(state.view==='month'?'on':'')+'">شهر</button></div>'
      + '<div class="nvcal-nav"><button data-nav="-1">‹</button><span class="nvcal-date">'+(state.view==='month'? MONTHS[d.getMonth()]+' '+d.getFullYear() : DAYS[d.getDay()]+' '+d.getDate()+' '+MONTHS[d.getMonth()])+'</span><button data-nav="1">›</button></div>'
      + '</div>';
    var body='';
    if (state.view==='day'){
      var items=itemsFor(d);
      body = items.length ? items.map(function(it){
        return '<div class="nvcal-row" data-id="'+it.id+'"><span class="ic">'+(it.type==='med'?'💊':(it.type==='note'?'🔔':'🍽'))+'</span>'
          + '<span class="t">'+it.time+'</span>'
          + '<span class="n"><b>'+label(it)+'</b><span>'+recLabel(it)+(it.dose?' · '+it.dose:'')+'</span></span>'
          + '<button data-edit="'+it.id+'">✎</button><button data-del="'+it.id+'">🗑</button></div>';
      }).join('') : '<div class="nvcal-empty">مفيش حاجة النهاردة. ضيفي دوا أو وجبة.</div>';
    } else if (state.view==='week'){
      var start=new Date(d); start.setDate(d.getDate()-d.getDay());
      body='<div class="nvcal-week">';
      for (var i=0;i<7;i++){
        var day=new Date(start); day.setDate(start.getDate()+i);
        var list=itemsFor(day);
        body+='<div class="nvcal-wd"><h4>'+DAYS[i]+' '+day.getDate()+'</h4>'
          + list.map(function(it){ return '<span class="nvcal-chip'+(it.type==='meal'?' meal':(it.type==='note'?' note':''))+'">'+it.time+' '+label(it)+'</span>'; }).join('')
          + '</div>';
      }
      body+='</div>';
    } else {
      var first=new Date(d.getFullYear(), d.getMonth(), 1);
      var startPad=first.getDay();
      var daysInMonth=new Date(d.getFullYear(), d.getMonth()+1, 0).getDate();
      body='<div class="nvcal-month">';
      for (var p=0;p<startPad;p++) body+='<div></div>';
      for (var dd=1; dd<=daysInMonth; dd++){
        var cur=new Date(d.getFullYear(), d.getMonth(), dd);
        var list2=itemsFor(cur);
        var meds=list2.filter(function(x){return x.type==='med';}).length;
        var mels=list2.length-meds;
        var dots=''; for (var a=0;a<Math.min(meds,3);a++) dots+='<i></i>'; for (var b=0;b<Math.min(mels,3);b++) dots+='<i class="meal"></i>';
        body+='<div class="nvcal-mc'+(ymd(cur)===ymd(new Date())?' today':'')+'" data-day="'+dd+'"><span>'+dd+'</span><span class="dots">'+dots+'</span></div>';
      }
      body+='</div>';
    }
    host.innerHTML = head + '<button class="nvcal-add" id="nvcalAdd">+ إضافة دوا أو وجبة</button>'
      + '<button class="nvcal-add" id="nvcalSeed" style="background:rgba(255,255,255,.10);color:inherit;border:1px solid rgba(140,200,255,.3);font-weight:700">املأ من خطة المتابعة</button>'
      + body;
    host.querySelectorAll('[data-v]').forEach(function(b){ b.onclick=function(){ state.view=b.getAttribute('data-v'); setUi({view:state.view}); paint(); }; });
    host.querySelectorAll('[data-nav]').forEach(function(b){ b.onclick=function(){
      var k=+b.getAttribute('data-nav');
      if (state.view==='day') state.date.setDate(state.date.getDate()+k);
      else if (state.view==='week') state.date.setDate(state.date.getDate()+7*k);
      else state.date.setMonth(state.date.getMonth()+k);
      paint();
    };});
    var add=host.querySelector('#nvcalAdd'); if (add) add.onclick=function(){ openForm(null); };
    var seed=host.querySelector('#nvcalSeed'); if (seed) seed.onclick=seedFromPlan;
    host.querySelectorAll('[data-edit]').forEach(function(b){ b.onclick=function(){ var id=b.getAttribute('data-edit'); var it=read().filter(function(x){return x.id===id;})[0]; if(it) openForm(it); }; });
    host.querySelectorAll('[data-del]').forEach(function(b){ b.onclick=function(){ var id=b.getAttribute('data-del'); write(read().filter(function(x){return x.id!==id;})); paint(); }; });
    host.querySelectorAll('[data-day]').forEach(function(c){ c.onclick=function(){ state.date=new Date(state.date.getFullYear(), state.date.getMonth(), +c.getAttribute('data-day')); state.view='day'; paint(); }; });
  }

  function mount(){
    if (document.getElementById('nvcal')) { paint(); return; }
    var main=document.querySelector('main'); if (!main) return;
    var box=document.createElement('section');
    box.id='nvcal'; box.className='nvcal';
    var anchor=document.getElementById('nvReminders') || document.getElementById('nvTrial');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
    else main.appendChild(box);
    var u=ui(); if (u.view) state.view=u.view;
    paint();
  }

  window.NovaCal = {
    items: read,
    schedule: function(){
      var out=[]; var today=new Date();
      for (var i=0;i<7;i++){ var d=new Date(today); d.setDate(today.getDate()+i); itemsFor(d).forEach(function(it){ out.push({date:ymd(d), time:it.time, type:it.type, title:it.title, dose:it.dose, notif:it.notif!==false, id:it.id}); }); }
      return out;
    },
    seedFromPlan: seedFromPlan,
    mount: mount
  };

  document.addEventListener('DOMContentLoaded', function(){ setTimeout(mount, 800); });
  if (document.readyState!=='loading') setTimeout(mount, 800);
  window.addEventListener('hashchange', function(){ setTimeout(mount, 300); });
})();
