
(function(){
  var API = 'https://novia-codes.omniasoliman086.workers.dev';
  var KEY_STORE = 'noon.admin.key';
  var state = { key:'', apps:[], app:null, codes:[], stats:{} };

  var $ = function(id){ return document.getElementById(id); };
  function toast(m){ var t=$('toast'); t.textContent=m; t.classList.add('on'); clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove('on');},2500); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function api(path, opts){
    opts = opts || {};
    var h = {'content-type':'application/json'};
    if (state.key) h['x-admin-key'] = state.key;
    return fetch(API + path, { method: opts.method || 'POST', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function(r){ return r.json().catch(function(){ return {ok:false,error:'bad_json'}; }); });
  }
  function fmt(iso){ if(!iso) return '—'; var d=new Date(iso); if(isNaN(d)) return '—';
    try{ return d.toLocaleString('ar-EG',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); }catch(e){ return iso.slice(0,16).replace('T',' '); } }
  function waPhone(p){ var d=String(p||'').replace(/[^0-9]/g,''); if(d.indexOf('00')===0)d=d.slice(2); if(d.indexOf('0')===0)d='20'+d.slice(1); return d; }
  function copy(text){ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(function(){toast('اتنسخ');},function(){toast('انسخي بنفسك');}); } else toast('انسخي بنفسك'); }
  function icon(id){
    var map = {
      novia:'🩺', nova:'🩺', 'nova-wellness':'🌿', 'nova-wellness-omnia':'🌿', balsam:'🌸',
      hanin:'📻', 'noon-studio':'🎬', 'nova-studio':'🎬', basair:'🕌', 'nour-al-itra':'🕯️',
      'bini-wa-baynak':'💬', aurora:'✨', 'bab-al-hawaij':'🚪', mishkat:'📖',
      'mishkat-al-arefin':'📖', 'noon-diary':'📔', noun:'🗒️', 'nova-clinic':'🏥',
      nabra:'🎙️', 'nova-followup':'📋', hikayati:'📚', 'biology-reviews':'🧬',
      'be-healthy-clinic-demo':'🏥', 'daftar-noon':'📒'
    };
    return map[id] || '📱';
  }

  /* ---------- login ---------- */
  function showLogin(){ $('loginView').style.display='block'; $('homeView').style.display='none'; $('appView').style.display='none'; $('logoutBtn').style.display='none'; }
  function afterLogin(){ $('loginView').style.display='none'; $('logoutBtn').style.display='block'; syncApps(true); }

  var ACCOUNTS = ['doctornoun','befit-habits-eg','nova-wellness'];

  function readGithubRepos(){
    var out = [];
    var chain = Promise.resolve();
    ACCOUNTS.forEach(function(u){
      chain = chain.then(function(){
        return fetch('https://api.github.com/users/'+u+'/repos?per_page=100&sort=updated', {headers:{'accept':'application/vnd.github+json'}})
          .then(function(r){ return r.ok ? r.json() : []; })
          .then(function(list){
            (Array.isArray(list)?list:[]).forEach(function(x){
              if(x && x.has_pages) out.push({owner:u, name:x.name, has_pages:true});
            });
          }).catch(function(){});
      });
    });
    return chain.then(function(){ return out; });
  }

  function syncApps(silent){
    readGithubRepos().then(function(repos){
      var known = {};
      state.apps.forEach(function(a){ if(a.repo) known[a.repo]=true; });
      var fresh = repos.filter(function(r){ return !known[r.owner + '/' + r.name]; });
      if(!fresh.length){ if(!silent) toast('القايمة محدّثة'); showHome(); return; }
      var added = 0;
      var chain = Promise.resolve();
      fresh.forEach(function(r){
        chain = chain.then(function(){
          return api('/api/admin/apps',{body:{name:r.name, repo:r.owner + '/' + r.name}}).then(function(x){
            if(x && x.ok) added++;
          }).catch(function(){});
        });
      });
      chain.then(function(){
        if(!silent) toast(added ? ('اتضاف ' + added + ' تطبيق') : 'القايمة محدّثة');
        showHome();
      });
    }).catch(function(){ showHome(); });
  }
  $('syncBtn').onclick = function(){ syncApps(false); };

  $('loginBtn').onclick = function(){
    var k = $('adminKey').value.trim(); if(!k) return;
    state.key = k; $('loginErr').style.display='none';
    api('/api/admin/ping',{body:{}}).then(function(r){
      if(r&&r.ok){ try{localStorage.setItem(KEY_STORE,k);}catch(e){} afterLogin(); }
      else { state.key=''; $('loginErr').textContent = (r&&r.error==='unauthorized')?'كود الإدارة غلط':'مش عارفة أدخل دلوقتي'; $('loginErr').style.display='block'; }
    }).catch(function(){ state.key=''; $('loginErr').textContent='مفيش اتصال بالسيرفر'; $('loginErr').style.display='block'; });
  };
  $('adminKey').addEventListener('keydown',function(e){ if(e.key==='Enter') $('loginBtn').click(); });
  $('logoutBtn').onclick = function(){ state.key=''; try{localStorage.removeItem(KEY_STORE);}catch(e){} showLogin(); };

  /* ---------- home ---------- */
  function showHome(){
    $('homeView').style.display='block'; $('appView').style.display='none'; $('addAppCard').style.display='none';
    api('/api/admin/apps',{method:'GET'}).then(function(r){
      if(!r||!r.ok){ if(r&&r.error==='unauthorized'){ showLogin(); toast('كود الإدارة غلط'); } else toast('مش عارفة أجيب التطبيقات'); return; }
      state.apps = r.apps || [];
      renderApps();
    });
  }
  function renderApps(){
    var html = state.apps.map(function(a){
      var active = (a.stats&&a.stats.active)||0;
      var total = (a.stats&&a.stats.total)||0;
      return '<div class="tile" data-app="'+esc(a.id)+'">'+
        '<div class="ico">'+icon(a.id)+'</div>'+
        '<div class="nm">'+esc(a.name)+'</div>'+
        '<span class="pill'+(active?'':' zero')+'">'+active+' شغالين · '+total+' كود</span>'+
      '</div>';
    }).join('');
    html += '<div class="tile add" id="addTile"><div class="ico">＋</div><div class="nm">ضيفي تطبيق</div><span class="pill zero">جديد</span></div>';
    $('appsGrid').innerHTML = html;
  }
  $('appsGrid').addEventListener('click', function(e){
    var t = e.target.closest('.tile'); if(!t) return;
    if(t.id==='addTile'){ $('addAppCard').style.display='block'; $('appName').focus(); loadRepos(); return; }
    var id = t.getAttribute('data-app');
    var app = state.apps.filter(function(a){ return a.id===id; })[0];
    if(app) openApp(app);
  });
  $('cancelAppBtn').onclick = function(){ $('addAppCard').style.display='none'; $('appName').value=''; };

  function loadRepos(){
    $('repoList').innerHTML = 'بجيب القايمة…';
    api('/api/admin/github/repos',{method:'GET'}).then(function(r){
      if(!r||!r.ok){ $('repoList').innerHTML = '<div class="err">مش عارفة أجيب رييوز جيتهاب دلوقتي</div>'; return; }
      var known = {}; state.apps.forEach(function(a){ if(a.repo) known[a.repo]=true; });
      var repos = (r.repos||[]).filter(function(x){ return !known[x.full_name]; });
      if(!repos.length){ $('repoList').innerHTML = '<div class="hint">كل رييوزك مضافة خلاص.</div>'; return; }
      $('repoList').innerHTML = repos.map(function(x){
        return '<div class="item" style="margin-bottom:8px"><div class="top"><div class="grow">'+
          '<div class="nm2">'+esc(x.name)+(x.private?' <span class="chip unused">خاص</span>':'')+'</div>'+
          '<div class="meta">'+esc(x.description||'بدون وصف')+'</div></div>'+
          '<button class="btn btn-primary btn-sm" data-repo="'+esc(x.full_name)+'" data-name="'+esc(x.name)+'">ضيف</button>'+
        '</div></div>';
      }).join('');
    });
  }
  $('repoList').addEventListener('click', function(e){
    var b = e.target.closest('button[data-repo]'); if(!b) return;
    api('/api/admin/apps',{body:{name:b.getAttribute('data-name'), repo:b.getAttribute('data-repo')}}).then(function(r){
      if(r&&r.ok){ toast('اتضاف'); $('addAppCard').style.display='none'; showHome(); }
      else toast((r&&r.message)||'معرفتش أضيف');
    });
  });
  $('addAppBtn').onclick = function(){
    var name = $('appName').value.trim(); if(!name) return;
    api('/api/admin/apps',{body:{name:name}}).then(function(r){
      if(r&&r.ok){ $('appName').value=''; $('addAppCard').style.display='none'; toast('اتضاف'); showHome(); }
      else toast((r&&r.message)||'معرفتش أضيف');
    });
  };

  /* ---------- app detail ---------- */
  function openApp(app){
    state.app = app;
    $('homeView').style.display='none'; $('appView').style.display='block';
    $('appTitle').textContent = app.name;
    $('newBox').classList.remove('on');
    $('search').value='';
    $('appUrlLine').textContent = app.url ? ('لينك التطبيق: ' + app.url) : '';
    $('appSettings').value = '';
    loadCodes();
    loadSettings();
  }
  $('backBtn').onclick = function(){ showHome(); };

  function loadSettings(){
    if(!state.app) return;
    api('/api/admin/settings?app='+encodeURIComponent(state.app.id),{method:'GET'}).then(function(r){
      if(!r||!r.ok) return;
      var s = r.settings||{};
      $('appSettings').value = Object.keys(s).length ? JSON.stringify(s, null, 2) : '';
    });
  }
  $('saveSettingsBtn').onclick = function(){
    if(!state.app) return;
    var txt = $('appSettings').value.trim();
    var obj = {};
    if(txt){
      try{ obj = JSON.parse(txt); }catch(e){ toast('صيغة JSON غلط'); return; }
    }
    api('/api/admin/settings',{body:{app:state.app.id, settings:obj}}).then(function(r){
      toast(r&&r.ok?'الإعدادات اتحفظت':'معرفتش أحفظ');
    });
  };

  function loadCodes(){
    if(!state.app) return;
    api('/api/admin/codes?app='+encodeURIComponent(state.app.id),{method:'GET'}).then(function(r){
      if(!r||!r.ok){ toast('مش عارفة أجيب الأكواد'); return; }
      state.codes = r.codes||[]; state.stats = r.stats||{};
      $('sTotal').textContent = state.stats.total||0;
      $('sActive').textContent = state.stats.active||0;
      $('sUnused').textContent = state.stats.unused||0;
      $('sTrials').textContent = r.trials||0;
      renderCodes();
    });
  }
  function renderCodes(){
    var q = ($('search').value||'').trim().toLowerCase();
    var rows = state.codes.filter(function(c){
      if(!q) return true;
      return (c.name||'').toLowerCase().indexOf(q)>=0 || (c.phone||'').indexOf(q)>=0 || (c.code||'').toLowerCase().indexOf(q)>=0;
    });
    if(!rows.length){ $('codesList').innerHTML = '<div class="empty">مفيش أكواد هنا لسه.</div>'; return; }
    $('codesList').innerHTML = rows.map(function(c){
      var st = c.status||'unused';
      var chip = st==='active'?'<span class="chip active">مفعّل</span>':st==='revoked'?'<span class="chip revoked">ملغي</span>':'<span class="chip unused">لسه</span>';
      var wa = waPhone(c.phone);
      var left = '';
      if (c.expiresAt) {
        var daysLeft = Math.ceil((new Date(c.expiresAt).getTime() - Date.now()) / 86400000);
        left = daysLeft > 0 ? ('<div>باقي: ' + daysLeft + ' يوم (لحد ' + fmt(c.expiresAt) + ')</div>') : '<div style="color:#FFB4B4">خلصت المدة</div>';
      } else if (st === 'active') {
        left = '<div>بدون حد</div>';
      }
      var msg = 'أهلاً '+(c.name||'')+'، ده كودك في تطبيق '+state.app.name+': '+c.code+' — افتحي التطبيق واكتبي الكود. الكود ليكي لوحدك وبيتفعّل على موبايل واحد.';
      return '<div class="item" data-code="'+esc(c.code)+'">'+
        '<div class="top"><div class="grow"><div class="nm2">'+esc(c.name||'بدون اسم')+' <span class="code" style="margin-inline-start:6px">'+esc(c.code)+'</span></div>'+
        '<div class="meta">'+
          '<div>تليفون: <span dir="ltr">'+esc(c.phone||'—')+'</span></div>'+
          '<div>اتعمل: '+fmt(c.createdAt)+'</div>'+
          (c.activatedAt?'<div>اتفعّل: '+fmt(c.activatedAt)+'</div>':'')+
          (c.deviceId?'<div>الجهاز: '+esc(c.deviceLabel||'موبايل')+'</div>':'')+
          left+
          (c.note?'<div>ملاحظة: '+esc(c.note)+'</div>':'')+
        '</div></div>'+chip+'</div>'+
        '<div class="actions">'+
          '<button class="btn btn-ghost btn-sm" data-act="copy">نسخ</button>'+
          (wa?'<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/'+wa+'?text='+encodeURIComponent(msg)+'">واتساب</a>':'')+
          (st!=='revoked'?'<button class="btn btn-danger btn-sm" data-act="revoke">إلغاء</button>':'<button class="btn btn-ghost btn-sm" data-act="restore">رجّع</button>')+
          '<button class="btn btn-ghost btn-sm" data-act="extend">＋٣٠ يوم</button>'+
          (c.deviceId?'<button class="btn btn-ghost btn-sm" data-act="unbind">فك الربط</button>':'')+
          '<button class="btn btn-ghost btn-sm" data-act="delete">حذف</button>'+
        '</div></div>';
    }).join('');
  }
  $('search').addEventListener('input', renderCodes);

  $('codesList').addEventListener('click', function(e){
    var b = e.target.closest('button[data-act]'); if(!b) return;
    var code = b.closest('.item').getAttribute('data-code');
    var act = b.getAttribute('data-act');
    var body = { app: state.app.id, code: code };
    if(act==='copy'){ copy(code); return; }
    if(act==='revoke'){ if(!confirm('تلغي كود '+code+'؟')) return; api('/api/admin/revoke',{body:body}).then(function(r){ toast(r&&r.ok?'اتلغى':'معرفتش'); loadCodes(); }); return; }
    if(act==='restore'){ api('/api/admin/unbind',{body:body}).then(function(r){ toast(r&&r.ok?'رجع متاح':'معرفتش'); loadCodes(); }); return; }
    if(act==='unbind'){ if(!confirm('تفكي الكود من الجهاز؟')) return; api('/api/admin/unbind',{body:body}).then(function(r){ toast(r&&r.ok?'اتفك':'معرفتش'); loadCodes(); }); return; }
    if(act==='delete'){ if(!confirm('تحذفي الكود نهائي؟')) return; api('/api/admin/delete',{body:body}).then(function(r){ toast(r&&r.ok?'اتحذف':'معرفتش'); loadCodes(); }); return; }
    if(act==='extend'){ api('/api/admin/extend',{body:{app:state.app.id,code:code,days:30}}).then(function(r){ toast(r&&r.ok?'اتمدد ٣٠ يوم':'معرفتش'); loadCodes(); }); return; }
  });

  $('createBtn').onclick = function(){
    var name = $('cName').value.trim(), phone = $('cPhone').value.trim(), note = $('cNote').value.trim();
    if(!name){ toast('اكتبي اسم العميلة'); return; }
    if(phone.replace(/[^0-9]/g,'').length < 8){ toast('رقم التليفون ناقص'); return; }
    $('createBtn').disabled = true;
    api('/api/admin/codes',{body:{app:state.app.id,name:name,phone:phone,note:note,days:Number($('cDays').value)}}).then(function(r){
      $('createBtn').disabled = false;
      if(!r||!r.ok){ toast((r&&r.message)||'معرفتش أعمل الكود'); return; }
      var c = r.code;
      $('newName').textContent = c.name;
      $('newCode').textContent = c.code;
      $('newBox').classList.add('on');
      var wa = waPhone(c.phone);
      var msg = 'أهلاً '+c.name+'، ده كودك في تطبيق '+state.app.name+': '+c.code+' — افتحي التطبيق واكتبي الكود. الكود ليكي لوحدك وبيتفعّل على موبايل واحد.';
      $('waNewBtn').href = wa ? ('https://wa.me/'+wa+'?text='+encodeURIComponent(msg)) : '#';
      $('copyNewBtn').onclick = function(){ copy(c.code); };
      $('cName').value=''; $('cPhone').value=''; $('cNote').value='';
      toast('الكود اتعمل');
      loadCodes();
    }).catch(function(){ $('createBtn').disabled=false; toast('مفيش اتصال'); });
  };

  /* ---------- boot ---------- */
  var saved=''; try{ saved = localStorage.getItem(KEY_STORE)||''; }catch(e){}
  if(saved){
    state.key = saved;
    api('/api/admin/ping',{body:{}}).then(function(r){ if(r&&r.ok) afterLogin(); else { state.key=''; showLogin(); } })
      .catch(function(){ state.key=''; showLogin(); });
  } else showLogin();

  if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(function(){}); }
})();
