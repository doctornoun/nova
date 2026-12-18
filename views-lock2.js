/* Novia — local lock screen: profile picker + optional 4-digit code + guest */
(function(){
  const SKEY = 'nova_unlocked';
  function unlocked(){
    try{ return JSON.parse(sessionStorage.getItem(SKEY) || '[]'); }catch(e){ return []; }
  }
  function markUnlocked(id){
    const a = unlocked();
    if (a.indexOf(id) < 0){ a.push(id); try{ sessionStorage.setItem(SKEY, JSON.stringify(a)); }catch(e){} }
  }
  function active(){ return Nova.profile(); }
  function needed(){
    const p = active();
    if (!p || !p.pin) return false;
    return unlocked().indexOf(p.id) < 0;
  }

  window.Lock = { needed, markUnlocked, unlocked };

  window.renderLock = function(){
    const p = active();
    const others = Nova.state.profiles.filter(x => x.id !== p.id);
    const app = document.getElementById('app');
    app.innerHTML = `<div class="lock-wrap">
      <div class="lock-card">
        <div class="brand" style="justify-content:center"><img src="icon.svg" alt="Novia" style="width:34px;height:34px"> <div>Novia<span class="sub">${L('صحتك على طريقتك','YOUR HEALTH, YOUR WAY')}</span></div></div>
        <div class="lock-avatar">${esc((p.name||'N').slice(0,1).toUpperCase())}</div>
        <h2 style="margin:6px 0 2px">${esc(p.name || L('بروفايلك','Your profile'))}</h2>
        <p class="small" style="margin:0 0 14px">${L('اكتبي كود الدخول (٤ أرقام).','Enter your 4-digit code.')}</p>
        <form data-act="lockTry">
          <input name="pin" class="lock-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="••••" required>
          <button class="btn primary block" type="submit" style="margin-top:10px">${L('دخول','Unlock')}</button>
        </form>
        <div class="notice info" style="margin-top:12px;text-align:start">${L('كود الدخول ده على الجهاز ده بس. لو نسيته مفيش استرجاع، لأن مفيش حساب أونلاين — اللي على السيرفر بس هو حالة الاشتراك (كود التفعيل ووقت التجربة)، ومفيش أي بيانات صحية.','This unlock code lives only on this device. If you forget it there is no recovery, because there is no online account — the server only holds your subscription state (activation code and trial time), with no health data.')}</div>
        ${others.length? `<div style="margin-top:12px"><div class="small" style="margin-bottom:6px">${L('بروفايل تاني على الجهاز ده:','Another profile on this device:')}</div>
          ${others.map(o=>`<button class="btn sm block" style="margin-bottom:6px" data-act="lockSwitch" data-k="${o.id}">${esc(o.name||L('بدون اسم','No name'))}${o.pin? ' 🔒':''}</button>`).join('')}</div>`:''}
        <button class="btn ghost block" style="margin-top:10px" data-act="lockGuest">${L('دخول كضيفة','Continue as guest')}</button>
      </div>
    </div>`;
    app.hidden = false;
    const sp = document.getElementById('splash'); if (sp) sp.classList.add('hide');
  };

  Object.assign(window.Actions, {
    lockTry(form){
      const p = active(); if (!p) return;
      const v = (form.pin.value || '').trim();
      if (v === p.pin){ markUnlocked(p.id); render(); return; }
      form.pin.value = '';
      toast(L('الكود مش صح — جرّبي تاني.','That code is not right — try again.'));
    },
    lockSwitch(id){
      const p = Nova.state.profiles.find(x => x.id === id); if (!p) return;
      Nova.setActive(id); render();
    },
    lockGuest(){
      const existing = Nova.state.profiles.find(x => x.guest);
      if (existing){ Nova.setActive(existing.id); markUnlocked(existing.id); render(); return; }
      const g = Nova.addProfile({ name: L('ضيفة','Guest'), guest: true });
      markUnlocked(g.id);
      toast(L('دخلتي كضيفة — بياناتك على الجهاز ده بس.','You are in as a guest — your data stays on this device.'));
      render();
    },
    setPin(form){
      const v = (form.pin.value || '').trim();
      if (!/^[0-9]{4}$/.test(v)) return toast(L('الكود لازم ٤ أرقام.','The code must be 4 digits.'));
      Nova.update({ pin: v }); markUnlocked(Nova.profile().id);
      toast(L('اتقفل بكود. هيتطلب كل مرة تفتحي التطبيق.','Locked. It will ask for the code each time you open the app.'));
      render();
    },
    clearPin(){
      Nova.update({ pin: null });
      toast(L('اتشال الكود.','The code is removed.'));
      render();
    }
  });
})();
