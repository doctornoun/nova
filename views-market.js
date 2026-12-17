/* NOVA WELLNESS — Market: owner-managed catalogue, no payment inside the app */
(function(){
  const P = () => Nova.profile();
  let TAB = 'catalog', Q = '', PICK = null;
  window.__tabMkt = k => { TAB = k; render(); };

  const CATS = [['vitamins',L('فيتامينات','Vitamins')],['minerals',L('معادن','Minerals')],['protein',L('بروتين','Protein')],['sports',L('تغذية رياضية','Sports nutrition')],['omega',L('أوميجا ودهون','Omega & fats')],['probiotics',L('بروبيوتيك','Probiotics')],['fiber',L('ألياف','Fibre')],['food',L('أكل صحي','Healthy food')],['accessories',L('أدوات رياضية','Accessories')],['other',L('أخرى','Other')]];
  const catLabel = (k) => (CATS.find(c=>c[0]===k)||[,''])[1];

  const TAGS = [['caffeine',L('كافيين','Caffeine')],['iron',L('حديد','Iron')],['calcium',L('كالسيوم','Calcium')],['vitd',L('فيتامين د','Vitamin D')],['omega',L('أوميجا ٣','Omega-3')],['vitk',L('فيتامين ك','Vitamin K')],['zinc',L('زنك','Zinc')],['protein',L('بروتين','Protein')],['fiber',L('ألياف','Fibre')],['sugar',L('سكر مضاف','Added sugar')],['sodium',L('صوديوم عالي','High sodium')],['stim',L('منبهات/حرق دهون','Stimulants')]];

  const market = () => { Nova.state.market = Nova.state.market || {products:[], inquiries:[]}; return Nova.state.market; };

  /* interaction rules: educational flags only, never a safety verdict */
  function interactions(product){
    const p = P(); const conds = (p && p.conditions) || [];
    const meds = ((p && p.meds) || '').toLowerCase();
    const tags = product.tags || [];
    const out = [];
    const has = t => tags.includes(t);
    if (has('iron') && /غدة|ثيروكس|levothyrox|thyrox/.test(meds)) out.push(L('الحديد مع أدوية الغدة: الأفضل فاصل ٤ ساعات بينهم، واسألي دكتورك.','Iron with thyroid medicine: leave about 4 hours between them, and check with your doctor.'));
    if (has('calcium') && /غدة|ثيروكس|levothyrox|حديد|iron/.test(meds)) out.push(L('الكالسيوم بيقلل امتصاص الحديد وأدوية الغدة لو اتاخدوا مع بعض.','Calcium reduces absorption of iron and thyroid medicine if taken together.'));
    if (has('vitk') && /سيولة|warfarin|ماريفان/.test(meds)) out.push(L('فيتامين ك بيتعارض مع أدوية السيولة — لازم مراجعة دكتور قبل أي مكمل.','Vitamin K interacts with blood thinners — a doctor should review any supplement first.'));
    if (has('caffeine') || has('stim')) {
      if (conds.includes('htn')) out.push(L('منتج فيه كافيين أو منبهات، وعندك ضغط مسجل — اسألي دكتورك الأول.','This contains caffeine or stimulants and you have recorded high blood pressure — ask your doctor first.'));
      out.push(L('المنبهات ممكن تزود ضربات القلب وتأثر على النوم.','Stimulants can raise heart rate and affect sleep.'));
    }
    if (has('sugar') && (conds.includes('diabetes') || conds.includes('ir'))) out.push(L('فيه سكر مضاف، وعندك حالة مرتبطة بالسكر — راجعي الكمية مع دكتورك.','Added sugar, and you have a sugar-related condition — review the amount with your doctor.'));
    if (has('sodium') && conds.includes('htn')) out.push(L('صوديوم عالي مع ضغط مسجل — يفضل تقليل الملح.','High sodium with recorded high blood pressure — better to reduce salt.'));
    if (has('protein') && /كلى|kidney/.test(meds)) out.push(L('مع مشاكل الكلى، كمية البروتين بتتحدد بدكتور.','With kidney problems, protein amount is set by a doctor.'));
    if (!out.length) out.push(L('مفيش تعارض واضح مع البيانات المسجلة — وده مش معناه إن المنتج آمن.','No obvious conflict with your recorded data — that does not mean the product is safe.'));
    return out;
  }

  function productCard(pr){
    const inList = (P().data.wishlist||[]).includes(pr.id);
    return `<div class="card" style="margin-bottom:10px">
      <div class="row between"><div><b>${esc(pr.name)}</b>
        <div class="small">${esc(pr.brand||'')}${pr.brand?' · ':''}${catLabel(pr.cat)}${pr.size? ' · '+esc(pr.size):''}</div></div>
        ${pr.price? `<span class="num">${num(pr.price)} ${L('جنيه','EGP')}</span>`:''}</div>
      ${pr.notes? `<p class="small" style="margin:8px 0 0">${esc(pr.notes)}</p>`:''}
      <div class="row wrap" style="margin-top:10px;gap:8px">
        <a class="btn sm primary" href="${waLink(L('مرحبًا د. أمنية، عايزة أستفسر عن ','Hello Dr. Omnia, I would like to ask about ')+pr.name+(pr.price? ' — '+pr.price+' ':'')+L('جنيه. كودي: ','EGP. My code: ')+refCode(P()))}" target="_blank" rel="noopener">${icon('wa')} ${L('اسألي/اطلبي','Ask / order')}</a>
        <button class="btn sm" data-act="wish" data-id="${pr.id}">${inList? L('شيل من قايمتي','Remove from list') : L('حفظ في قايمتي','Save to my list')}</button>
        <button class="btn sm ghost" data-act="checkProduct" data-id="${pr.id}">${L('فحص مع بياناتي','Check with my data')}</button>
        <button class="btn sm ghost" data-act="delProduct" data-id="${pr.id}">${L('حذف','Delete')}</button>
      </div>
    </div>`;
  }

  function catalog(){
    const m = market();
    const list = m.products.filter(p=>{
      if (!Q) return true;
      const q = Q.toLowerCase();
      return (p.name+' '+(p.brand||'')+' '+(p.notes||'')).toLowerCase().includes(q);
    });
    return `<div class="notice info">${L('الكتالوج ده بتضيفه صاحبة التطبيق بنفسها (منتجات عندها فعلًا). مفيش دفع جوه التطبيق: الطلب والدفع على واتساب وفودافون كاش.','The owner adds this catalogue herself, with products she actually stocks. There is no payment in the app: ordering and payment happen on WhatsApp and Vodafone Cash.')}</div>
      <div class="card" style="margin-top:12px">
        <div class="field"><input id="foodSearch" value="${esc(Q)}" placeholder="${L('دوّري على منتج…','Search products…')}" data-act="mktSearch"></div>
        ${list.length? list.map(productCard).join('') : `<div class="empty"><b>${L('الكتالوج فاضي لسه','The catalogue is empty')}</b>${L('ضيفي المنتجات اللي عندك فعلًا من تاب «إضافة منتج» — الاسم والسعر والملاحظات.','Add the products you actually stock from the “Add product” tab — name, price, notes.')}</div>`}
      </div>`;
  }

  function addProduct(){
    return `<div class="card">
      <h3>${L('إضافة منتج','Add a product')}</h3>
      <p class="small">${L('اكتبي المنتجات الحقيقية بس. مفيش أسعار أو ماركات تجريبية في التطبيق.','Only real products. There are no demo brands or prices in the app.')}</p>
      <form data-act="saveProduct">
        <div class="field"><label>${L('اسم المنتج','Product name')}</label><input name="name" required placeholder="${L('مثال: فيتامين د ١٠٠٠ وحدة','e.g. Vitamin D 1000 IU')}"></div>
        <div class="grid g2">
          <div class="field"><label>${L('الماركة','Brand')}</label><input name="brand"></div>
          <div class="field"><label>${L('الحجم','Size')}</label><input name="size" placeholder="${L('٦٠ كبسولة','60 capsules')}"></div>
          <div class="field"><label>${L('السعر (جنيه)','Price (EGP)')}</label><input name="price" type="number" min="0" max="100000" step="1"></div>
          <div class="field"><label>${L('التصنيف','Category')}</label><select name="cat">${CATS.map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>${L('المكوّنات المهمة','Key ingredients')}</label>
          <div class="chips">${TAGS.map(([k,v])=>`<button type="button" class="chip" data-act="tagToggle" data-k="${k}">${v}</button>`).join('')}</div>
          <span class="hint">${L('الاختيار ده بيستخدم في فحص التعارض مع أدويتك.','These are used to check against your medicines.')}</span></div>
        <div class="field"><label>${L('ملاحظات','Notes')}</label><textarea name="notes" rows="2"></textarea></div>
        <button class="btn primary" type="submit">${L('إضافة للكتالوج','Add to catalogue')}</button>
      </form>
    </div>`;
  }

  function myList(){
    const p = P(); const ids = p.data.wishlist || [];
    const m = market();
    const items = m.products.filter(pr=>ids.includes(pr.id));
    return `<div class="card"><h3>${L('قايمتي','My list')}</h3>
      ${items.length? items.map(pr=>`<div class="item"><div class="grow"><b>${esc(pr.name)}</b><small>${esc(pr.brand||'')} ${pr.price? '· '+num(pr.price)+' '+L('جنيه','EGP'):''}</small></div>
        <button class="btn sm" data-act="wish" data-id="${pr.id}">${L('شيل','Remove')}</button></div>`).join('')
        : `<div class="empty">${L('قايمتك فاضية — احفظي أي منتج من الكتالوج.','Your list is empty — save a product from the catalogue.')}</div>`}
      <p class="small" style="margin-top:10px">${L('القايمة محفوظة على جهازك بس.','The list is stored on your device only.')}</p>
    </div>`;
  }

  const tabsBar = () => `<div class="tabs">
    ${[['catalog',L('الكتالوج','Catalogue')],['add',L('إضافة منتج','Add product')],['list',L('قايمتي','My list')]].map(([k,v])=>`<button data-act="tab" data-t="${'mkt:'+k}" class="${TAB===k?'on':''}">${v}</button>`).join('')}
  </div>`;

  window.Views.market = function(){
    const body = TAB==='add'? addProduct() : TAB==='list'? myList() : catalog();
    return `${pageHead(L('السوق','Market'), L('منتجات حقيقية من عند د. أمنية — بدون دفع داخل التطبيق.','Real products from Dr. Omnia — no payment inside the app.'))}${tabsBar()}${body}`;
  };
  window.setMktTab = (t)=>{ TAB = t; };
  let TAGSEL = [];

  Object.assign(window.Actions, {
    mktSearch(el){ Q = el.value; render(); const i=document.getElementById('foodSearch'); if(i){i.focus(); i.setSelectionRange(i.value.length,i.value.length);} },
    tagToggle(el){ const k = el.dataset.k; const i = TAGSEL.indexOf(k); if(i>=0) TAGSEL.splice(i,1); else TAGSEL.push(k); el.classList.toggle('on'); },
    saveProduct(form){
      const m = market();
      const pr = {
        id: 'pr'+Math.random().toString(36).slice(2,8),
        name: form.name.value.trim(), brand: form.brand.value.trim(), size: form.size.value.trim(),
        price: form.price.value? +form.price.value : null, cat: form.cat.value,
        notes: form.notes.value.trim(), tags: TAGSEL.slice(), ts: todayISO()
      };
      if (!pr.name) return toast(L('اكتبي اسم المنتج','Enter a product name'));
      m.products.unshift(pr); TAGSEL = []; Nova.save();
      toast(L('المنتج اتضاف','Product added')); TAB = 'catalog'; render();
    },
    delProduct(id){
      if (!confirm(L('تحذفي المنتج من الكتالوج؟','Remove this product?'))) return;
      const m = market(); m.products = m.products.filter(p=>p.id!==id); Nova.save(); render();
    },
    wish(id){
      const p = P(); p.data.wishlist = p.data.wishlist || [];
      const i = p.data.wishlist.indexOf(id);
      if (i>=0) p.data.wishlist.splice(i,1); else p.data.wishlist.push(id);
      Nova.save(); render();
    },
    checkProduct(id){
      const pr = market().products.find(p=>p.id===id); if(!pr) return;
      const flags = interactions(pr);
      openModal(`<h3>${esc(pr.name)}</h3>
        <p class="small">${L('فحص تعارض مع البيانات المسجلة في «صحتي».','Checked against the data recorded in My Health.')}</p>
        <div class="list">${flags.map(f=>`<div class="notice ${f.includes('مفيش')?'info':'warn'}" style="margin-bottom:8px">${esc(f)}</div>`).join('')}</div>
        <div class="notice bad" style="margin-top:6px">${L('ده مش فحص طبي ولا حكم إن المنتج آمن. أي مكمل مع أدوية أو حمل أو حالة مزمنة لازم مراجعة دكتور أو صيدلي.','This is not a medical check and not a verdict that the product is safe. Any supplement with medicines, pregnancy or a chronic condition needs a doctor or pharmacist.')}</div>
        <div class="row" style="margin-top:12px"><a class="btn primary" href="${waLink(L('مرحبًا د. أمنية، عندي سؤال عن ','Hello Dr. Omnia, I have a question about ')+pr.name+L('. كودي: ','. My code: ')+refCode(P()))}" target="_blank" rel="noopener">${icon('wa')} ${L('اسألي د. أمنية','Ask Dr. Omnia')}</a>
        <button class="btn ghost" data-act="closeModal">${L('إغلاق','Close')}</button></div>`);
    }
  });
})();
