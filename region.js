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
    const p = PRICES[get()];
    if (get() === 'egypt') return L(num(p.month)+' جنيه بدل '+num(p.before), '250 instead of 350 EGP');
    if (get() === 'gulf') return L(num(p.month)+' ريال (حوالي '+num(p.usd)+' دولار تقريبي)', '49 SAR (about $13, approximate)');
    return L(num(p.month)+' دينار عراقي', '25,000 IQD');
  }
  function quarterText(){
    const p = PRICES[get()];
    if (p.quarter) return L(num(p.quarter)+' جنيه لـ٣ شهور', '650 EGP for 3 months');
    return L('٣ شهور — السعر بيتحدد على واتساب', '3 months — price agreed on WhatsApp');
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

  window.Region = { get, set, applyFoods, money, priceText, quarterText, payNote, t, label:() => L(LABEL[get()][0], LABEL[get()][1]), list: Object.keys(PRICES) };
})();
