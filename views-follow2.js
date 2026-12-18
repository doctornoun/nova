/* Novia — follow-up activation code + "My follow-up" (local only, no server, no payment) */
(function(){
  const P = () => Nova.profile();
  const DAYS = { M: 30, Q: 90 };
  function todayLocal(){
    const d = new Date(), z = n => String(n).padStart(2,'0');
    return d.getFullYear() + '-' + z(d.getMonth()+1) + '-' + z(d.getDate());
  }
  const PLAN_NAME = { M: () => L('متابعة شهرية','Monthly follow-up'), Q: () => L('متابعة ٣ شهور','3-month follow-up') };

  function chk(str){
    let h = 7;
    for (let i=0;i<str.length;i++) h = (h*33 + str.charCodeAt(i)) % 1679616;
    return h.toString(36).toUpperCase().padStart(4,'0');
  }
  function makeCode(profileCode, plan, ymd){
    return 'NV-' + plan + '-' + ymd.replace(/-/g,'').slice(2) + '-' + chk(profileCode + '|' + plan + '|' + ymd);
  }
  function parseCode(code){
    const m = /^NV-([MQ])-(\d{6})-([0-9A-Z]{4})$/.exec((code||'').trim().toUpperCase().replace(/\s+/g,''));
    if (!m) return null;
    const ymd = '20' + m[2].slice(0,2) + '-' + m[2].slice(2,4) + '-' + m[2].slice(4,6);
    return { plan:m[1], ymd, sum:m[3] };
  }
  function verify(profileCode, code){
    const p = parseCode(code);
    if (!p) return null;
    return chk(profileCode + '|' + p.plan + '|' + p.ymd) === p.sum ? p : null;
  }
  function addDays(ymd, n){
    const d = new Date(ymd + 'T00:00:00');
    d.setDate(d.getDate() + n);
    const z = x => String(x).padStart(2,'0');
    return d.getFullYear() + '-' + z(d.getMonth()+1) + '-' + z(d.getDate());
  }
  function daysLeft(end){
    const t = new Date(todayLocal() + 'T00:00:00').getTime();
    const e = new Date(end + 'T00:00:00').getTime();
    return Math.round((e - t) / 86400000);
  }
  function status(){
    const p = P(); if (!p || !p.follow) return null;
    const f = p.follow;
    const left = daysLeft(f.end);
    return { plan:f.plan, start:f.start, end:f.end, code:f.code, left, active: left >= 0 };
  }

  window.Follow = { makeCode, parseCode, verify, status, DAYS, today: todayLocal };

  /* ---------- locked screen: section opens only with the followup gate ---------- */
  function lockedFollow(){
    return pageHead(L('متابعتي','My follow-up'), L('القسم ده بيفتح بكود من د. أمنية.','This area opens with a code from Dr. Omnia.')) + `
      <div class="card" style="margin-top:12px;text-align:center">
        <div style="font-size:2rem;line-height:1;margin-bottom:6px">🔒</div>
        <h3 style="margin:0 0 6px">${L('المتابعة مع د. أمنية مقفولة','Follow-up with Dr. Omnia is locked')}</h3>
        <p class="small" style="margin:0 0 12px">${L('القسم ده بيفتح لما يكون معاكي كود متابعة مفعّل. لو د. أمنية بعتتلك كود على واتساب، اضغطي «عندك كود؟» واكتبيه هنا.','This area opens when you have an active follow-up code. If Dr. Omnia sent you a code on WhatsApp, tap “Have a code?” and enter it here.')}</p>
        <button class="btn primary block" data-nvgate-toggle="1">${L('عندك كود؟','Have a code?')}</button>
        <form data-nvgate-form="1" style="display:none;margin-top:12px;text-align:start">
          <div class="field"><input name="code" placeholder="${L('اكتبي الكود','Enter the code')}" autocapitalize="characters" autocomplete="off" required></div>
          <button class="btn block" type="submit">${L('فعّلي الكود','Activate the code')}</button>
        </form>
        <div class="small" data-nvgate-msg="1" style="margin-top:10px"></div>
      </div>`;
  }

  if (!window.__nvGateBound) {
    window.__nvGateBound = true;
    document.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('[data-nvgate-toggle]') : null;
      if (!b) return;
      var f = document.querySelector('[data-nvgate-form]');
      if (!f) return;
      f.style.display = (f.style.display === 'none' || !f.style.display) ? 'block' : 'none';
      var inp = f.querySelector('input[name=code]');
      if (inp && f.style.display === 'block') { try { inp.focus(); } catch (err) {} }
    });
    document.addEventListener('submit', function(e){
      var f = e.target;
      if (!f || !f.hasAttribute || !f.hasAttribute('data-nvgate-form')) return;
      e.preventDefault();
      var msg = document.querySelector('[data-nvgate-msg]');
      var code = (f.code && f.code.value || '').trim();
      if (!code) return;
      var A = window.NoviaAuth;
      if (msg) msg.textContent = L('بنتأكد من الكود...','Checking the code...');
      if (!A || typeof A.activate !== 'function') {
        if (msg) msg.textContent = L('مفيش اتصال بالسيرفر دلوقتي — جرّبي تاني.','No connection to the server — try again.');
        return;
      }
      A.activate(code).then(function(r){
        if (r && r.ok) {
          if (window.NoviaGates) NoviaGates.capture(r);
          if (window.NoviaGates && !NoviaGates.has('followup')) {
            if (msg) msg.textContent = L('الكود اتفعّل، بس مش فيه متابعة. كلمي د. أمنية.','The code is active but does not include follow-up. Message Dr. Omnia.');
            return;
          }
          if (msg) msg.textContent = L('تم ✓','Done ✓');
          if (typeof render === 'function') render();
        } else {
          if (msg) msg.textContent = (A.errorText && r && r.error) ? A.errorText(r.error) : L('الكود مش صح — راجعيه مع د. أمنية.','That code is not right — check it with Dr. Omnia.');
        }
      }).catch(function(){
        if (msg) msg.textContent = L('حصلت مشكلة — جرّبي تاني.','Something went wrong — try again.');
      });
    });
  }

  window.Views.follow = function(){
    if (window.NoviaGates && !NoviaGates.has('followup')) return lockedFollow();
    const p = P();
    const st = status();
    const pcode = refCode(p);
    const note = `<div class="notice info" style="margin-top:12px">${L('الكود بيتأكد على الجهاز، من غير سيرفر ولا إنترنت. يعني الحماية بسيطة ومقصودة كده، والدفع بيتم مع د. أمنية على واتساب بره التطبيق.','The code is checked on your device, with no server and no internet. That means the protection is simple by design, and payment happens with Dr. Omnia on WhatsApp outside the app.')}</div>`;
    const head = pageHead(L('متابعتي','My follow-up'), L('كودك وحالة متابعتك — كلها على جهازك.','Your code and your follow-up status — all on your device.'));

    if (!st || !st.active){
      return `${head}
        ${st && !st.active ? `<div class="notice warn">${L('متابعتك خلصت يوم '+dstr(st.end)+'. لو عايزة تكملي، اطلبي كود جديد من د. أمنية.','Your follow-up ended on '+dstr(st.end)+'. To continue, ask Dr. Omnia for a new code.')}</div>` : ''}
        <div class="card" style="margin-top:12px">
          <h3 style="margin:0 0 6px">${L('كودك','Your code')}</h3>
          <div class="row between" style="margin-top:6px"><code style="font-size:1.25rem;font-weight:800;color:var(--accent-strong)">${esc(pcode)}</code>
            <button class="btn sm" data-act="copyText" data-t="${esc(pcode)}">${L('نسخ','Copy')}</button></div>
          <p class="small" style="margin:8px 0 0">${L('الكود ده بيوصلك بد. أمنية في رسالة الواتساب، وهي اللي بتبعتلك كود التفعيل بعد الدفع.','This code travels with you to Dr. Omnia in the WhatsApp message; she sends the activation code after payment.')}</p>
        </div>
        <div class="card" style="margin-top:12px">
          <h3 style="margin:0 0 6px">${L('عندك كود تفعيل؟','Have an activation code?')}</h3>
          <form data-act="activateFollow" style="margin-top:8px">
            <div class="field"><input name="code" placeholder="NV-M-000000-XXXX" autocapitalize="characters" autocomplete="off" required></div>
            <button class="btn primary block" type="submit">${L('فعّلي المتابعة','Activate')}</button>
          </form>
          ${note}
        </div>
        <div class="card" style="margin-top:12px">
          <h3 style="margin:0 0 6px">${L('مش مفعّلة؟','Not active?')}</h3>
          <p class="small">${L('المتابعة ','Follow-up: ')}${Region.priceText()} · ${Region.quarterText()}. ${Region.payNote()}</p>
          <a class="btn primary block" style="margin-top:8px" href="#/book">${L('احجزي متابعة','Book a follow-up')}</a>
        </div>`;
    }

    const pct = Math.max(0, Math.min(100, Math.round(((DAYS[st.plan] - st.left) / DAYS[st.plan]) * 100)));
    return `${head}
      <div class="card grad" style="margin-top:6px">
        <div class="row between"><div>
          <div class="small">${L('متابعتك','Your follow-up')}</div>
          <div style="font-size:1.35rem;font-weight:800">${PLAN_NAME[st.plan]()}</div>
          <div class="small">${L('من','From')} ${dstr(st.start)} · ${L('لـ','to')} ${dstr(st.end)}</div></div>
          <div class="ring" style="--p:${pct}"><div>${num(st.left)}<small>${L('يوم','d')}</small></div></div></div>
        <div class="bar" style="margin-top:14px"><i style="width:${pct}%"></i></div>
        <div class="small" style="margin-top:8px">${st.left <= 5 ? L('قربت تخلص — اطلبي كود التجديد من د. أمنية.','Ending soon — ask Dr. Omnia for a renewal code.') : L('باقي '+num(st.left)+' يوم.',''+num(st.left)+' days left.')}</div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3 style="margin:0 0 6px">${L('كودك','Your code')}</h3>
        <div class="row between" style="margin-top:6px"><code style="font-size:1.15rem;font-weight:800;color:var(--accent-strong)">${esc(pcode)}</code>
          <button class="btn sm" data-act="copyText" data-t="${esc(pcode)}">${L('نسخ','Copy')}</button></div>
        <p class="small" style="margin:8px 0 0">${L('كود التفعيل اللي استخدمتيه:','The activation code you used:')} <span style="direction:ltr;display:inline-block">${esc(st.code)}</span></p>
      </div>
      <div class="card" style="margin-top:12px">
        <h3 style="margin:0 0 6px">${L('تجديد','Renew')}</h3>
        <form data-act="activateFollow" style="margin-top:8px">
          <div class="field"><input name="code" placeholder="NV-M-000000-XXXX" autocapitalize="characters" autocomplete="off" required></div>
          <button class="btn block" type="submit">${L('استخدمي كود تجديد','Use a renewal code')}</button>
        </form>
        ${note}
      </div>
      <div class="card" style="margin-top:12px">
        <h3 style="margin:0 0 6px">${L('عايزة تكلمي د. أمنية؟','Need to talk to Dr. Omnia?')}</h3>
        <a class="btn primary block" style="margin-top:8px" href="${waLink(L('مرحبًا د. أمنية، أنا ','Hello Dr. Omnia, I am ')+ (p.name||'') + L('. كودي: ',' . My code: ') + pcode)}" target="_blank" rel="noopener">${icon('wa')} ${L('افتحي واتساب','Open WhatsApp')}</a>
      </div>`;
  };

  Object.assign(window.Actions, {
    activateFollow(form){
      const p = P(); if (!p) return;
      const raw = form.code.value;
      const ok = verify(refCode(p), raw);
      if (!ok) return toast(L('الكود مش صح. راجعيه مع د. أمنية.','That code is not right. Check it with Dr. Omnia.'));
      const cur = status();
      const start = (cur && cur.active && cur.end > ok.ymd) ? cur.end : ok.ymd;
      const end = addDays(start, DAYS[ok.plan]);
      Nova.update({ follow: { plan: ok.plan, start, end, code: (raw||'').trim().toUpperCase(), activatedAt: new Date().toISOString() } });
      Nova.log('follow.activate', ok.plan + ' ' + start);
      toast(L('اتفعّلت متابعتك لحد '+dstr(end)+'.','Your follow-up is active until '+dstr(end)+'.'));
      render();
    }
  });
})();
