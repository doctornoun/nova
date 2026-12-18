/* NOVA WELLNESS — onboarding (8 steps) */
(function(){
 const OB = {step:0, role:'member', lang:'ar', name:'', sex:'female', birthYear:1996, heightCm:'', weight:'', waist:'', goals:[], conditions:[], meds:'', allergies:'', consent:false};
 window.__OB = OB;

 const dots = () => \` ${Array.from({length:8},(_,i)=>\` \`).join('')} \`;
 const hero = () => \` 
 
 Novia 
 ${L('صحتك على طريقتك','Your health, your way')} 
 \`;

 const TYPES = () => [
 ['member', L('فرد أو عائلة','Individual or family'), L('صحتك وتغذيتك ورياضتك','Your health, food and training'), 'profile'],
 ['dietitian', L('أخصائية تغذية','Dietitian'), L('متابعة بروفايلات المرضى على الجهاز','Review patient profiles on this device'), 'health'],
 ['trainer', L('مدربة رياضية','Trainer'), L('برامج ومتابعة تمرين','Programs and training follow-up'), 'fitness'],
 ['admin', L('مديرة النظام','Administrator'), L('كل البروفايلات والأكواد','All profiles and codes'), 'doc']
 ];

 function body(){
 switch(OB.step){
 case 0: return \`${hero()}
 ${L('تطبيق مجاني بالكامل وشغال أوفلاين. بياناتك (قياساتك وتعاليلك وأكلك) بتتخزن على جهازك ومش على سيرفر. الحاجة الوحيدة اللي بتتبعت هي اللي بتكتبيها بنفسك في فورم الحجز، وبموافقتك.','Completely free and works offline. Your data (measurements, labs, food) stays on your device, not on a server. The only thing ever sent is what you type yourself in the booking form, with your consent.')} \`;
 case 1: return \` ${L('مين اللي هيستخدم التطبيق؟','Who is using the app?')} 
 ${L('كل الحسابات محلية على الجهاز ده — مفيش تسجيل أونلاين.','Every account here is local to this device — no online sign-up.')} 
 ${TYPES().map(([k,t,s,ic])=>\` ${icon(ic)} ${t} ${s} \`).join('')}\`;
 case 2: return \` ${L('اختاري اللغة','Choose your language')} 
 ${L('تقدري تغيريها في أي وقت من «حسابي».','You can change it any time in Profile.')} 
 ${icon('check')} العربية واجهة من اليمين للشمال 
 ${icon('check')} English Left-to-right interface \`;
 case 3: return \` ${L('عرّفينا بنفسك','Tell us about you')} 
 
 ${L('الاسم','Name')} 
 ${L('النوع','Sex')} 
 ${L('أنثى','Female')} ${L('ذكر','Male')} 
 ${L('سنة الميلاد','Birth year')} 
 ${L('التالي','Next')} 
 \`;
 case 4: return \` ${L('قياساتك','Your measurements')} 
 ${L('محتاجينها لحساب مؤشر كتلة الجسم والهدف اليومي. تقدري تعدليها بعدين.','Needed for BMI and your daily target. You can change them later.')} 
 
 ${L('الطول (سم)','Height (cm)')} 
 ${L('الوزن الحالي (كجم)','Current weight (kg)')} 
 ${L('محيط الوسط (سم) — اختياري','Waist (cm) — optional')} 
 ${L('التالي','Next')} 
 \`;
 case 5: {
 const goals = [['lose',L('خسارة وزن','Lose weight')],['gain',L('زيادة وزن','Gain weight')],['keep',L('الحفاظ على الوزن','Maintain')],['muscle',L('بناء عضل','Build muscle')],['sleep',L('نوم أفضل','Better sleep')],['cond',L('إدارة حالة مزمنة','Manage a condition')],['habit',L('عادات صحية','Healthier habits')]];
 return \` ${L('هدفك إيه؟','What is your goal?')} 
 ${L('اختاري واحد أو أكتر.','Pick one or more.')} 
 ${goals.map(([k,v])=>\` ${v} \`).join('')} 
 ${L('التالي','Next')} \`;
 }
 case 6: {
 const conds = [['pcos',L('تكيس المبايض','PCOS')],['ir',L('مقاومة أنسولين','Insulin resistance')],['thyroid',L('الغدة الدرقية','Thyroid')],['diabetes',L('سكري','Diabetes')],['htn',L('ضغط عالي','High blood pressure')],['chol',L('كوليسترول','High cholesterol')],['fatty',L('كبد دهني','Fatty liver')],['anemia',L('أنيميا','Anaemia')],['fibro',L('فيبروميالجيا','Fibromyalgia')]];
 return \` ${L('معلومات صحية (اختيارية)','Health information (optional)')} 
 ${L('لو حبيتي، سجّلي حالتك عشان التطبيق ينبهك للأرقام المهمة. تقدري تسيبيها فاضية.','If you like, record your condition so the app can flag relevant numbers. You can skip it.')} 
 ${conds.map(([k,v])=>\` ${v} \`).join('')} 
 
 ${L('أدوية أو مكملات','Medicines or supplements')} 
 ${L('حساسية','Allergies')} 
 
 ${L('أوافق إن بياناتي تتخزن على الجهاز ده، وأفهم إن التطبيق تعليمي ومش تشخيص ولا بديل عن دكتور.','I agree that my data is stored on this device, and I understand the app is educational — not a diagnosis and not a substitute for a doctor.')} 
 ${L('التالي','Next')} 
 \`;
 }
 default: return \` ${L('آخر خطوة','One last step')} 
 
 ${L('ربط الأجهزة والساعات','Wearables')} 
 ${L('ربط الساعات والأجهزة محتاج حساب وتطبيق من الشركة المصنعة، ومش متاح في النسخة المجانية. تقدري تسجّلي خطواتك ونومك يدوي — دقيقتين في اليوم.','Connecting a watch needs the maker’s account and app, and is not part of the free build. You can log steps and sleep by hand — two minutes a day.')} 
 ${L('قريبًا','Coming soon')} 
 
 
 ${L('إيه اللي جاهز دلوقتي؟','What is ready now')} 
 
 ${L('صحتي: قياسات، ضغط، سكر، نوم، تحاليل بالصور','My Health: measurements, blood pressure, glucose, sleep, lab images')} 
 ${L('تغذية: تسجيل أكل، سعرات، خطة أسبوع، قايمة شرآ','Nutrition: food log, calories, a week plan, shopping list')} 
 ${L('رياضة: برامج وتمارين وتسجيل وتقدم','Fitness: programs, exercises, logging and progress')} 
 ${L('تثقيف ومساعد بقواعد محلية وتقرير مجاني','Education, a local-rules assistant, and a free report')} 
 
 \`;
 }
 }

 window.renderOnboarding = function(){
 const app = document.getElementById('app');
 const isLast = OB.step >= 7;
 app.innerHTML = \` 
 
 ${OB.step>0 && !isLast? \` ← ${L('رجوع','Back')} \`:' '}
 ${dots()}
 ${num(OB.step+1)}/${num(8)} 
 
 ${body()} 
 
 ${OB.step===0? \` ${L('يلا نبدأ','Get started')} \`:''}
 ${OB.step===1? \` ${L('التالي','Next')} \`:''}
 ${OB.step===2? \` ${L('التالي','Next')} \`:''}
 ${isLast? \` ${L('افتحي التطبيق','Open the app')} \`:''}
 ${OB.step===0? \` ${L('عندي نسخة محفوظة؟ استيراد','Have a backup? Import')} \`:''}
 
 \`;
 app.hidden = false;
 };

 function applyLang(l){
 OB.lang = l;
 document.documentElement.lang = l==='en'?'en':'ar';
 document.documentElement.dir = l==='en'?'ltr':'rtl';
 renderOnboarding();
 }

 Object.assign(window.Actions, {
 obStep(k){ OB.step = Math.max(0, Math.min(7, +k)); renderOnboarding(); },
 obType(k){ OB.role = k; renderOnboarding(); },
 obLang(k){ applyLang(k); },
 obGoal(k){ const i = OB.goals.indexOf(k); if(i>=0) OB.goals.splice(i,1); else OB.goals.push(k); renderOnboarding(); },
 obCond(k){ const i = OB.conditions.indexOf(k); if(i>=0) OB.conditions.splice(i,1); else OB.conditions.push(k); renderOnboarding(); },
 obNext(form){
 if (OB.step===3){
 const n = form.name.value.trim();
 if (n.length < 2) return toast(L('اكتبي اسمك','Please enter your name'));
 OB.name = n; OB.sex = form.sex.value;
 const y = +form.birthYear.value;
 if (y && (y < 1930 || y > 2020)) return toast(L('سنة الميلاد مش منطقية','That birth year looks off'));
 OB.birthYear = y || 1996;
 }
 if (OB.step===4){
 const h = +form.heightCm.value, w = +form.weight.value;
 if (!h || h < 120 || h > 220) return toast(L('الطول لازم يكون بين ١٢٠ و٢٢٠ سم','Height should be between 120 and 220 cm'));
 if (!w || w < 25 || w > 300) return toast(L('الوزن لازم يكون بين ٢٥ و٣٠٠ كجم','Weight should be between 25 and 300 kg'));
 OB.heightCm = h; OB.weight = w; OB.waist = +form.waist.value || '';
 }
 if (OB.step===6){
 OB.meds = form.meds.value.trim(); OB.allergies = form.allergies.value.trim();
 OB.consent = form.consent.checked;
 if (!OB.consent) return toast(L('محتاجين موافقتك على تخزين البيانات','We need your consent to store the data'));
 }
 OB.step = Math.min(7, OB.step+1); renderOnboarding();
 },
 obFinish(){
 const s = Nova.state;
 s.lang = OB.lang;
 const p = Nova.addProfile({
 role: OB.role, name: OB.name, sex: OB.sex, birthYear: OB.birthYear,
 heightCm: OB.heightCm, goals: OB.goals, conditions: OB.conditions,
 meds: OB.meds, allergies: OB.allergies, consent: OB.consent
 });
 if (OB.weight){
 p.data.weights.push({ts:todayISO(), kg:+OB.weight, waist:OB.waist? +OB.waist : null});
 }
 s.onboarded = true;
 Nova.save();
 if (OB.role === 'admin') { location.href = 'admin-codes.html'; return; }
 refCode(p);
 document.documentElement.lang = OB.lang==='en'?'en':'ar';
 document.documentElement.dir = OB.lang==='en'?'ltr':'rtl';
 location.hash = '#/home';
 render();
 toast(L('أهلًا بيكي في NOVA WELLNESS','Welcome to NOVA WELLNESS'));
 },
 obImport(){
 const inp = document.createElement('input');
 inp.type = 'file'; inp.accept = 'application/json';
 inp.onchange = () => {
 const f = inp.files[0]; if (!f) return;
 const r = new FileReader();
 r.onload = () => {
 try{
 const data = JSON.parse(r.result);
 if (!data.profiles || !Array.isArray(data.profiles)) throw new Error('bad');
 Nova.state = data; Nova.save(); location.reload();
 }catch(e){ toast(L('الملف مش صالح','That file is not valid')); }
 };
 r.readAsText(f);
 };
 inp.click();
 }
 });
})();

