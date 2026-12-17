/* Novia — region mode: Egypt / Gulf / Iraq (currency, food base, wording) */
(function(){
  let EG = null;
  const PRICES = {
    egypt: { month:250, before:350, quarter:650, curAr:'جنيه', curEn:'EGP', pay:'eg' },
    gulf:  { month:49,  before:null, quarter:null, curAr:'ريال', curEn:'SAR', usd:13, pay:'soon' },
    iraq:  { month:25000, before:null, quarter:null, curAr:'دينار', curEn:'IQD', pay:'soon' }
  };
  const LABEL = { egypt:['مصر','Egypt'], gulf:['الخليج','Gulf'], iraq:['العراق','Iraq'] };

  function get(){ return (Nova.state && Nova.state.region) || 'egypt'; }
  function set(id){
    if (!PRICES[id]) return;
    Nova.state.region = id;
    Nova.save();
    applyFoods();
  }
  function applyFoods(){
    if (!EG) EG = (window.NOVA_FOODS || []).slice();
    const gulf = window.NOVA_GULF || [];
    if (get() === 'egypt' || !gulf.length){ window.NOVA_FOODS = EG.slice(); return; }
    const seen = {}; const out = [];
    gulf.concat(EG).forEach(f => { if (!seen[f.id]){ seen[f.id] = 1; out.push(f); } });
    window.NOVA_FOODS = out;
  }
  function money(amount){
    return num(amount) + ' ' + L(PRICES[get()].curAr, PRICES[get()].curEn);
  }
  function priceText(){
    return L('السعر النهائي تحدده د. أمنية', 'The final price is set by Dr. Omnia');
  }
  function quarterText(){
    return L('٣ شهور — السعر النهائي تحدده د. أمنية', '3 months — the final price is set by Dr. Omnia');
  }
  function currencyLabel(){
    return L(PRICES[get()].curAr, PRICES[get()].curEn);
  }
  function payNote(){
    if (get() === 'egypt') return L('الدفع بيتفق عليه مع د. أمنية على واتساب بعد الحجز. مفيش أي دفع جوه التطبيق.','Payment is arranged with Dr. Omnia on WhatsApp after booking. Nothing is paid inside the app.');
    return L('التحصيل من برّه مصر لسه قيد التفعيل — مفيش طريقة استلام جاهزة. ابعتي على واتساب ونتفق على الطريقة.','Collection from outside Egypt is still being activated — there is no ready way to receive it. Message on WhatsApp and we will agree on a method.');
  }
  function t(eg, gulf){ return get() === 'gulf' ? gulf : eg; }

  window.Actions = window.Actions || {};
  window.Actions.setRegion = function(k){
    set(k);
    toast(L('اتغيّرت المنطقة لـ ','Region set to ')+L(LABEL[k][0], LABEL[k][1]));
    render();
  };

  window.Region = { get, set, applyFoods, money, priceText, quarterText, currencyLabel, payNote, t, label:() => L(LABEL[get()][0], LABEL[get()][1]), list: Object.keys(PRICES) };
})();
