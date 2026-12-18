/* NOVA WELLNESS — plans, report, owner codes, profile, admin */
(function(){
 const P = () => Nova.profile();

 /* ---------------- Follow-up plans ---------------- */
 const PRICES = { month:250, monthBefore:350, quarter:650, gulf:49, iraq:25000, usdNote:true };
 const fmt = (n) => num(n);
 function rp(){
 const R = window.Region;
 const t = R ? R.priceText() : L('السعر النهائي تحدده د. أمنية','The final price is set by Dr. Omnia');
 return { month: t, before: null, quarter: R ? R.quarterText() : t };
 }

 window.Views.plans = function(){
 const p = P();
 const RP = rp();
 const tiers = [
 {id:'free', tone:'assistant', name:L('مجاني','Free'), price:L('٠ جنيه','0 EGP'), note:L('كل التتبع والأدوات والمقالات','All tracking, tools and articles'),
 items:[L('تسجيل أكل وقياسات ونوم ومية','Food, measurements, sleep and water'),L('برامج تمارين ومكتبة كاملة','Workout programs and the full library'),L('٤٠ مقال تثقيفي والأدوات كلها','40 education articles and every tool'),L('تقرير مجاني ومساعد محلي','A free report and the local assistant')]},
 {id:'month', tone:'plans', name:L('متابعة شهرية','Monthly follow-up'), price:RP.month, note:L('شهر كامل مع د. أمنية','A full month with Dr. Omnia'),
 items:[L('خطة أكل مخصوصة لحالتك','A meal plan built for your case'),L('مراجعة وزن ومحيط كل أسبوع','Weekly weight and waist review'),L('أسئلة على واتساب طول الشهر','Questions on WhatsApp all month'),L('كود يفتح قسم «متابعتي»','A code that opens the “My follow-up” area')]},
 {id:'quarter', tone:'report', name:L('متابعة ٣ شهور','3-month follow-up'), price:RP.quarter, note:L('متابعة أطول','A longer run'),
 items:[L('كل اللي في الشهري','Everything in the monthly plan'),L('مراجعة أسبوعية موسّعة','An extended weekly review'),L('تعديل الخطة مع كل مرحلة','The plan adjusted at every stage'),L('متابعة أطول = نتايج أوضح','A longer run for a clearer picture')]}
 ];
 return \`${pageHead(L('خطط المتابعة','Follow-up plans'), L('مجاني للاستخدام، والمتابعة بتتفعّل بكود من صاحبة التطبيق.','Free to use; follow-up is activated with a code from the app owner.'))}
 
 ${tiers.map(t=>\` 
 ${t.name} ${t.note} 
 ${t.price} 
 ${t.items.map(i=>\` ${esc(i)} \`).join('')} 
 ${t.id==='free'? \` ${L('متاح دلوقتي','Available now')} \`
 : \` ${L('احجزي متابعة','Book a follow-up')} \`}
 \`).join('')}
 

 
 ${L('الدفع','Payment')} 
 ${L('مفيش دفع جوه التطبيق. بعد ما تضغطي «احجزي»، رسالة واتساب بتفتح، ود. أمنية بترد عليك وتقولك طريقة الدفع.','There is no payment inside the app. After you tap “Book”, a WhatsApp message opens and Dr. Omnia replies with the payment method.')} 
 

 
 ${L('للعملاء بره مصر','For clients outside Egypt')} 
 ${window.Region ? Region.payNote() : L('التحصيل الدولي قيد التفعيل.','International collection is being activated.')} 
 ${L('العملة بتتغير حسب المنطقة، والسعر النهائي بتحدده د. أمنية وقت الحجز.','The currency follows your region; the final price is set by Dr. Omnia at booking.')} 
 

 
 ${L('كودك','Your code')} 
 ${esc(refCode(p))} 
 ${L('نسخ','Copy')} 
 ${L('الكود بيمشي مع رسالة الواتساب، ود. أمنية بتحدد الخصم وقت الحجز.','The code travels with the WhatsApp message; Dr. Omnia decides the discount at booking.')} 
 
 ${L('المتابعة مش علاج طبي ومش بديل عن دكتور.','Follow-up is not medical treatment and not a substitute for a doctor.')} \`;
 };

 function bookingMessage(){
 const p = P(); const b = Nova.bmi(); const w = Nova.latestWeight();
 const lines = [L('مرحبًا د. أمنية، عايزة أحجز متابعة تغذية من تطبيق Novia.','Hello Dr. Omnia, I would like to book a nutrition follow-up from the Novia app.')];
 if (p && p.name) lines.push(L('الاسم: ','Name: ')+p.name);
 lines.push(L('الكود: ','Code: ')+refCode(p));
 if (w) lines.push(L('آخر وزن: ','Last weight: ')+num(w.kg)+L(' كجم',' kg'));
 if (b) lines.push(L('مؤشر كتلة الجسم: ','BMI: ')+num(b));
 if (p && p.goals && p.goals.length) lines.push(L('هدفي: ','My goal: ')+(p.goals[0]==='lose'?L('خسارة وزن','lose weight'):p.goals[0]==='gain'?L('زيادة وزن','gain weight'):p.goals[0]==='muscle'?L('بناء عضل','build muscle'):L('الحفاظ على الوزن','maintain')));
 lines.push(L('محتاجة أعرف تفاصيل المتابعة والدفع.','I would like the details of the follow-up and payment.'));

 return lines.join('\n');
 }

 /* ---------------- Free report ---------------- */
 window.Views.report = function(){
 const p = P(); const b = Nova.bmi(); const w = Nova.latestWeight();
 const bp = p.data.bp.slice(-1)[0]; const gl = p.data.glucose.slice(-1)[0];
 const meals = Nova.dayTotals(); const ws = p.data.workouts;
 const weekW = p.data.weights.filter(x=>new Date(x.ts) > new Date(Date.now()-7*864e5));
 const trend = (weekW.length>=2)? (weekW[weekW.length-1].kg - weekW[0].kg) : null;
 const recs = [];
 if (b && b >= 30) recs.push(L('وزنك في نطاق السمنة. أنسب بداية: عجز سعرات بسيط (٣٠٠–٥٠٠ سعرة) + مشي يومي، مش حمية قاسية.','Your weight is in the obesity range. The soundest start is a modest calorie deficit (300–500 kcal) plus daily walking, not a crash diet.'));
 if (b && b < 18.5) recs.push(L('وزنك أقل من الطبيعي. محتاجة سعرات وبروتين أعلى، وتقييم طبي للأسباب.','Your weight is below the healthy range. You need more calories and protein, plus a medical check of the causes.'));
 if (bp && (bp.sys>=130||bp.dia>=85)) recs.push(L('آخر ضغط سجلتيه أعلى من المثالي — قللي الملح، وامشي، وقيسي بانتظام، واعرضي القياس على دكتور.','Your last blood pressure is above the ideal — cut salt, walk, keep measuring, and show the readings to a doctor.'));
 if (gl && gl.mgdl >= 100) recs.push(L('سكرك الصايم في نطاق محتاج متابعة — قللي المشروبات السكرية والعصاير، وزوّدي الخضار والبروتين والمشي بعد الأكل.','Your fasting glucose is in a range worth following — cut sugary drinks and juices, and add vegetables, protein and a walk after meals.'));
 const water = Nova.todayWater();
 if (water < 8) recs.push(L('مية النهاردة '+num(water)+' كوب من ٨. ابدئي بكوب قبل كل وجبة.','Water today is '+num(water)+' of 8 cups. Start with a glass before each meal.'));
 if (meals.kcal === 0) recs.push(L('مسجلتيش أكل النهاردة — التسجيل هو اللي بيخلي الأرقام مفيدة.','Nothing logged today — logging is what makes the numbers useful.'));
 if (!ws.length) recs.push(L('مفيش تمارين مسجلة. ٣ جلسات في الأسبوع، ٢٠ دقيقة، بداية كويسة.','No sessions logged. Three 20-minute sessions a week is a good start.'));
 if (!recs.length) recs.push(L('بياناتك في نطاق كويس — كمّلي التسجيل أسبوع كامل عشان الصورة تبقى أوضح.','Your numbers look fine — keep logging for a full week so the picture is clearer.'));

 return \` ← ${L('رجوع','Back')} 
 
 ${L('تقرير مجاني','Free report')} ${esc(p.name||L('بدون اسم','No name'))} 
 ${dstr(todayISO())} · ${L('كود','Code')}: ${esc(refCode(p))} 
 ${icon('doc')} ${L('طباعة / PDF','Print / PDF')} 
 
 
 ${L('الوزن','Weight')} ${w? num(w.kg)+' '+L('كجم','kg'):'—'} 
 ${L('مؤشر كتلة الجسم','BMI')} ${b? num(b)+' — '+Nova.bmiClass(b).label:'—'} 
 ${L('اتجاه الأسبوع','This week')} ${trend===null? L('محتاج قياسين','Needs two readings') : (trend>0?'+':'')+num(trend.toFixed(1))+' '+L('كجم','kg')} 
 ${L('آخر ضغط','Last BP')} ${bp? num(bp.sys)+'/'+num(bp.dia):'—'} 
 ${L('آخر سكر صايم','Last fasting glucose')} ${gl? num(gl.mgdl)+' mg/dL':'—'} 
 ${L('أكل النهاردة','Food today')} ${num(Math.round(meals.kcal))} ${L('سعرة','kcal')} 
 ${L('تمارين مسجلة','Sessions')} ${num(ws.length)} 
 
 
 ${L('نصايح عامة من بياناتك','General advice from your data')} 
 ${recs.map(r=>\` ${esc(r)} \`).join('')} 
 ${L('التقرير ده تعليمي وملخص لتسجيلاتك انتي. مش تشخيص ولا خطة علاج، ومش بديل عن طبيب.','This report is educational and summarises your own entries. It is not a diagnosis or a treatment plan, and not a substitute for a doctor.')} 
 
 
 ${L('عايزة خطة مخصوصة ليكي؟','Want a plan built for you?')} 
 ${L('متابعة شهر كامل مع د. أمنية — خطة أكل على حالتك، مراجعة أسبوعية، وأسئلة على واتساب. السعر النهائي بتحدده د. أمنية.','A full month with Dr. Omnia — a plan for your case, weekly review, and questions on WhatsApp. The final price is set by Dr. Omnia.')} 
 ${icon('wa')} ${L('احجزي متابعة','Book a follow-up')} 
 ${L('تفاصيل الخطط','Plan details')} 
 \`;
 };

 /* ---------------- Owner: codes ---------------- */
 function ownerGate(what){
 const st = Nova.state;
 if (st.adminUnlocked) return null;
 return \`${pageHead(L('إعدادات صاحبة التطبيق على هذا الجهاز','Owner settings on this device'), L('الشاشة دي مش للعميلات، ومفيش فيها أي بيانات سيرفر.','Not for clients, and there is nothing here from a server.'))}
 
 ${st.adminPin? \` ${L('ادخلي كود الإدارة.','Enter the admin code.')} 
 
 ${L('دخول','Unlock')} \`
 : \` ${L('أول مرة: حددي كود إدارة (٤–٦ أرقام) بيتحفظ على الجهاز ده.','First time: set an admin code (4–6 digits). It is saved on this device.')} 
 
 ${L('حفظ الكود','Save code')} \`}
 ${L('ده كود على الجهاز مش حساب مالك. أي حد بيفتح التطبيق على جهاز جديد بيبدأ من الأول، ومفيش أي بيانات بتنتقل بين الأجهزة.','This is a device code, not an owner account. Anyone opening the app on a new device starts fresh, and nothing moves between devices.')} 
 \`;
 }

 window.Views.codes = function(){
 const gated = ownerGate(); if (gated) return gated;
 const rows = Nova.state.profiles.map(p=>{
 const w = (p.data.weights||[]).slice(-1)[0];
 return \` ${esc(p.name||L('بدون اسم','No name'))} 
 ${esc(refCode(p))} · ${w? num(w.kg)+' '+L('كجم','kg'):L('مفيش وزن','no weight')} · ${dstr(p.createdAt)} 
 ${L('نسخ','Copy')} \`;
 }).join('') || \` ${L('مفيش بروفايلات لسه','No profiles yet')} \`;
 return \`${pageHead(L('أكواد المتابعة','Follow-up codes'), L('كل بروفايل على الجهاز ده واخد كود — ده اللي بتوصلك بيه الطلبات.','Every profile on this device has a code — that is how requests reach you.'))}
 ${L('الصفحة دي محلية على الجهاز ده. الأكواد بتتولد أول ما البروفايل يتعمل، وبتتبعت لك جوه رسالة الواتساب. لو عايزة تجمعي أكواد كل المستخدمين، خلي كل واحدة تبعت الكود في رسالتها.','This page is local to this device. Codes are created when a profile is made and travel inside the WhatsApp message. To collect every user’s code, ask them to send it with their message.')} 
 ${L('الأكواد','Codes')} ${rows} 
 ${L('أكواد التفعيل النهاردة','Activation codes for today')} 
 ${L('كل كود بيشتغل على الجهاز بتاع صاحبة البروفايل بس، وبيتحسب من كودها. ابعتيه لها بعد الدفع.','Each code only works on that profile’s device and is derived from its own code. Send it after payment.')} 
 ${Nova.state.profiles.map(p=>{
 const pc = refCode(p);
 const m = Follow.makeCode(pc, 'M', Follow.today());
 const q = Follow.makeCode(pc, 'Q', Follow.today());
 const st = p.follow && p.follow.end ? p.follow.end : null;
 return \` 
 ${esc(p.name||L('بدون اسم','No name'))} ${esc(pc)}${st? ' · '+L('مفعّلة لحد ','active to ')+dstr(st):''} 
 ${esc(m)} ${L('نسخ شهر','Copy month')} 
 ${esc(q)} ${L('نسخ ٣ شهور','Copy 3 months')} 
 \`;
 }).join('') || \` ${L('مفيش بروفايلات','No profiles')} \`} 
 
 ${L('إزاي الكود يشتغل؟','How a code works')} 
 
 ${L('المستخدمة تفتح التطبيق وتعمل بروفايل، فيطلع لها كود زي NOVA-7K2P.','A user opens the app, creates a profile, and gets a code like NOVA-7K2P.')} 
 ${L('لما تضغط «احجزي متابعة»، الكود بيتبعت جوه رسالة الواتساب مع بياناتها.','When she taps “Book a follow-up”, the code travels inside the WhatsApp message with her details.')} 
 ${L('انتي بتحددي الخصم وقت الرد. التطبيق مش بيحسب خصم أوتوماتيك.','You decide the discount when you reply. The app never applies a discount automatically.')} 
 ${L('بعد الدفع، ابعتي لها كود التفعيل من الكارت اللي فوق. هي بتكتبه في «متابعتي» فيتفعّل على جهازها.','After payment, send her an activation code from the card above. She types it in “My follow-up” and it activates on her device.')} 
 \`;
 };

 /* ---------------- Profile ---------------- */
 window.Views.profile = function(){
 const p = P();
 return \`${pageHead(L('حسابي','Profile'), L('بياناتك وإعداداتك — كلها على جهازك.','Your details and settings — all on your device.'))}
 
 ${esc((p.name||'N').slice(0,1).toUpperCase())} 
 ${esc(p.name||L('بدون اسم','No name'))} 
 ${roleLabel(p.role)} · ${esc(refCode(p))} 
 ${L('تعديل','Edit')} 
 
 
 ${L('الثيم','Theme')} 
 ${L('ستة ثيمات، ونفس التخطيط في كلهم. بيتحفظ ويبقى عليه.','Six themes, same layout in all of them. Your choice is saved.')} 
 
 ${L('الثيم الحالي:','Current theme:')} ${{light:L('حديقة','Garden'),sea:L('بحر','Sea'),night:L('ليلي','Night'),sunny:L('شمس','Sunny'),mint:L('نعنع','Mint'),rose:L('وردي','Rose')}[Nova.state.theme]||L('حديقة','Garden')} 
 ${L('غيّري الثيم','Change theme')} 
 
 
 
 ${L('المنطقة','Region')} 
 ${L('بتغيّر العملة والأسعار، وقاعدة الأكل (مصري ولا خليجي)، وبعض الكلام في التطبيق.','Changes the currency and prices, the food table (Egyptian or Gulf) and some of the wording.')} 
 
 ${[['egypt',L('مصر','Egypt')],['gulf',L('الخليج','Gulf')],['iraq',L('العراق','Iraq')]].map(([k,v])=>\` ${v} \`).join('')}
 
 ${L('العملة:','Currency:')} ${window.Region? Region.currencyLabel() : ''} · ${window.Region? Region.priceText() : ''} 
 
 
 ${L('اللغة','Language')} 
 
 العربية 
 English 
 
 
 
 ${L('الأجهزة','Devices')} 
 ${L('ربط الساعات والأجهزة الذكية محتاج حساب وتطبيق من الشركة المصنعة — مش متاح في النسخة المجانية.','Connecting watches and wearables needs an account and the maker’s app — not available in the free version.')} 
 ${L('قريبًا','Coming soon')} 
 
 
 ${L('قفل التطبيق بكود','App lock')} 
 ${L('كود ٤ أرقام على الجهاز ده بس، بيتطلب كل مرة تفتحي التطبيق. لو نسيته مفيش استرجاع.','A 4-digit code on this device only, asked each time you open the app. If you forget it there is no recovery.')} 
 ${p.pin
 ? \` ${L('شيل الكود','Remove the code')} \`
 : \` 
 ${L('حفظ الكود','Save the code')} \`}
 
 ${Nova.state.profiles.length>1? \` 
 ${L('البروفايلات على الجهاز','Profiles on this device')} 
 ${L('كل بروفايل بياناته لوحده على نفس الجهاز.','Each profile keeps its own data on the same device.')} 
 ${Nova.state.profiles.map(x=>\` ${x.id===p.id? '✓ ':''}${esc(x.name||L('بدون اسم','No name'))}${x.pin? ' 🔒':''} \`).join('')} 
 \`:''}
 
 ${L('شاركي كودك','Share your code')} 
 ${L('لو صاحبتك جربت التطبيق وقالت كودك، د. أمنية بتشوف الكود في رسالتها. مفيش خصم أوتوماتيك — هي اللي بتقرر.','If a friend tries the app and mentions your code, Dr. Omnia sees it in her message. Nothing is discounted automatically — she decides.')} 
 ${esc(refCode(p))} 
 ${L('شاركي على واتساب','Share on WhatsApp')} 
 
 
 ${L('بياناتك','Your data')} 
 
 ${L('تصدير نسخة','Export a copy')} 
 ${L('لوحة المتابعة','Dashboard')} 
 ${L('مسح كل البيانات','Delete all data')} 
 
 ${L('بياناتك الصحية متخزنة في المتصفح على الجهاز ده، ومفيش مزامنة بين الأجهزة. اللي بيتبعت للسيرفر بس: حالة الاشتراك (كود التفعيل ووقت التجربة) ونوع التذكير ووقته لو شغّلتي الإشعارات — من غير أي تفاصيل صحية. لو مسحتي بيانات المتصفح، بياناتك الصحية بتروح.','Your health data is stored in this browser on this device, with no syncing between devices. Only the subscription state (activation code and trial time) and, if notifications are on, the reminder type and time go to the server — no health details. Clearing browser data deletes your health data.')} 
 
 
 ${L('عن التطبيق','About')} 
 ${L('Novia — نسخة مجانية بالكامل، بيانات محلية، بدون أي دفع إلكتروني. المحتوى تعليمي ومش تشخيص أو وصفة.','Novia — a completely free build with local data and no online payment. Content is educational, not a diagnosis or prescription.')} 
 ${L('التطبيق ده مستقل عن موقع Be Fit Nova Wellness (befit-habits-eg.github.io/nova-wellness-omnia) — الاتنين لنفس الشخص، وكل واحد ليه غرضه: ده منظومة صحية، وده موقع الكورسات والمتابعة.','This app is separate from the Be Fit Nova Wellness site (befit-habits-eg.github.io/nova-wellness-omnia). Both belong to the same person and serve different purposes: this one is a health system, that one is the courses and follow-up site.')} 
 ${L('خطط المتابعة','Follow-up plans')} 
 ${L('إدارة (لصاحبة التطبيق)','Admin (owner)')} 
 \`;
 };

 window.modals = window.modals || {};
 window.modals.editProfile = function(){
 const p = P();
 return \` ${L('تعديل البروفايل','Edit profile')} 
 
 ${L('الاسم','Name')} 
 
 ${L('النوع','Sex')} ${L('أنثى','Female')} ${L('ذكر','Male')} 
 ${L('سنة الميلاد','Birth year')} 
 ${L('الطول (سم)','Height (cm)')} 
 ${L('الدور','Role')} 
 ${[['member',L('مستخدمة','Member')],['dietitian',L('أخصائية تغذية','Dietitian')],['trainer',L('مدربة','Trainer')],['admin',L('مديرة','Admin')]].map(([k,v])=>\`<option value="${k}" ${p.role===k?'selected':''}>${v} \`).join('')}
 
 
 ${L('حفظ','Save')} ${L('إلغاء','Cancel')} 
 \`;
 };

 /* ---------------- Admin / professional dashboard ---------------- */
 function last7(){
 const out = [];
 for (let i=6; i>=0; i--){ const d = new Date(); d.setDate(d.getDate()-i); out.push(d.toISOString().slice(0,10)); }
 return out;
 }
 function weekStats(p){
 const days = last7();
 const meals = p.data.meals || {};
 const mealsDays = days.filter(d => (meals[d]||[]).length).length;
 const mealsCount = days.reduce((a,d)=>a + (meals[d]||[]).length, 0);
 const ws = (p.data.workouts||[]).filter(w => days.indexOf(String(w.ts||'').slice(0,10)) >= 0).length;
 const waterDays = days.filter(d => (p.data.water||{})[d] > 0).length;
 const weights = (p.data.weights||[]);
 const first = weights.find(w => String(w.ts||'').slice(0,10) >= days[0]);
 const last = weights.slice(-1)[0];
 const dw = (first && last && first !== last) ? +(last.kg - first.kg).toFixed(1) : null;
 return { days, mealsDays, mealsCount, sessions: ws, waterDays, dw, lastWeight: last? last.kg : null };
 }

 window.Views.admin = function(){
 const gated = ownerGate(); if (gated) return gated;
 const profiles = Nova.state.profiles;
 const wk = profiles.map(p => ({ p, s: weekStats(p) }));
 const totMeals = wk.reduce((a,x)=>a + x.s.mealsCount, 0);
 const totSess = wk.reduce((a,x)=>a + x.s.sessions, 0);
 const activeFollow = profiles.filter(p => p.follow && p.follow.end && new Date(p.follow.end) >= new Date(new Date().toISOString().slice(0,10))).length;
 const maxMeals = Math.max(1, ...last7().map(d => profiles.reduce((a,p)=>a + (((p.data.meals||{})[d])||[]).length, 0)));
 const chart = last7().map(d => {
 const n = profiles.reduce((a,p)=>a + (((p.data.meals||{})[d])||[]).length, 0);
 const h = Math.round(n / maxMeals * 100);
 return \` ${d.slice(8)} \`;
 }).join('');
 const cards = profiles.map(p=>{
 const w = (p.data.weights||[]).slice(-1)[0];
 const b = p.heightCm && w ? +(w.kg/Math.pow(p.heightCm/100,2)).toFixed(1) : null;
 const bp = (p.data.bp||[]).slice(-1)[0];
 return \` 
 ${esc(p.name||L('بدون اسم','No name'))} 
 ${roleLabel(p.role)} · ${esc(refCode(p))} · ${dstr(p.createdAt)} 
 ${L('كارت الأسبوع','Week card')} 
 ${L('فتح','Open')} 
 
 ${L('آخر نشاط','Last activity')} ${p.data.weights.length? dstr(p.data.weights[p.data.weights.length-1].ts) : L('مفيش','none')} 
 ${L('أكل مسجل','Meals logged')} ${num(Object.keys(p.data.meals||{}).length)} ${L('يوم','days')} 
 ${L('تمارين','Sessions')} ${num((p.data.workouts||[]).length)} 
 
 \`;
 }).join('') || \` ${L('مفيش بروفايلات','No profiles')} \`;

 const audit = (Nova.state.audit||[]).slice(0,20).map(a=>\` ${esc(a.action)} ${esc(a.who)} · ${dtime(a.ts)}${a.detail? ' · '+esc(a.detail):''} \`).join('') || \` ${L('مفيش سجل','No log yet')} \`;

 return \`${pageHead(L('لوحة المتابعة','Dashboard'), L('متابعة محلية: البروفايلات، الأعلام، التقرير، والسجل.','Local dashboard: profiles, flags, reports and the audit log.'))}
 
 ${statCard(L('بروفايلات','Profiles'), num(profiles.length), L('على الجهاز','on this device'), 'info')}
 ${statCard(L('أعلام خطر','Flags'), num(Nova.flags().length), L('للبروفايل المفتوح','for open profile'), Nova.flags().length? 'warn':'ok')}
 ${statCard(L('جلسات مسجلة','Sessions'), num((P().data.workouts||[]).length), '', 'ok')}
 ${statCard(L('أكواد','Codes'), num(profiles.length), L('جاهزة للإرسال','ready to send'), 'mute')}
 
 
 ${L('آخر ٧ أيام','Last 7 days')} ${L('من بيانات الجهاز','from this device')} 
 ${chart} 
 
 ${L('وجبات مسجلة','meals logged')}: ${num(totMeals)} 
 ${L('جلسات','sessions')}: ${num(totSess)} 
 ${L('متابعات مفعّلة','active follow-ups')}: ${num(activeFollow)} 
 
 ${L('الأرقام دي من البروفايلات الموجودة على الجهاز ده بس — مفيش بيانات بتيجي من أجهزة تانية.','These numbers come only from the profiles on this device — nothing arrives from other devices.')} 
 
 ${L('ملخص البروفايل المفتوح','Summary for the open profile')} 
 ${L('فتح التقرير','Open report')} 
 ${L('التقرير بيطلع من تسجيلات البروفايل المفتوح، وبيتطبع من المتصفح كـ PDF.','The report is built from the open profile’s entries and prints from the browser as a PDF.')} 
 ${L('البروفايلات','Profiles')} ${cards}
 ${L('سجل النشاط','Audit log')} ${L('آخر ٢٠','last 20')} 
 ${audit} 
 ${L('كل حاجة هنا محلية على الجهاز ده. مفيش سجلات مرضى ولا بيانات طبية بتتخزن لأي حد غير صاحبة الجهاز، ومفيش أي مزامنة بين الأجهزة.','Everything here is local to this device. There are no patient records or medical files beyond what the device owner entered, and nothing syncs between devices.')} \`;
 };

 Object.assign(window.Actions, {
 setAdminPin(form){
 const pin = (form.pin.value||'').trim();
 if (!/^[0-9]{4,6}$/.test(pin)) return toast(L('الكود لازم ٤–٦ أرقام','The code must be 4–6 digits'));
 Nova.state.adminPin = pin; Nova.state.adminUnlocked = true; Nova.save();
 toast(L('اتحفظ — القسم اتفتح','Saved — unlocked')); render();
 },
 unlockAdmin(form){
 if ((form.pin.value||'').trim() !== Nova.state.adminPin) return toast(L('الكود غلط','Wrong code'));
 Nova.state.adminUnlocked = true; Nova.save(); render();
 },
 lockAdmin(){ Nova.state.adminUnlocked = false; Nova.save(); toast(L('اتقفل','Locked')); render(); },
 print(){ window.print(); },
 copyCode(){ copyText(refCode(P())); },
 copyText(t){ copyText(t); },
 switchProfile(id){ Nova.setActive(id); toast(L('اتفتح','Opened')); go('#/admin'); },
 weekCard(id){
 const p = Nova.state.profiles.find(x => x.id === id); if (!p) return;
 const s = weekStats(p);
 const flagText = (function(){
 const out = [];
 if (!s.mealsDays) out.push(L('مفيش أكل مسجل الأسبوع ده','No meals logged this week'));
 if (s.dw !== null && Math.abs(s.dw) >= 1) out.push(L('تغيّر وزن ','Weight change ')+num(Math.abs(s.dw))+L(' كجم',' kg'));
 if (!s.sessions) out.push(L('مفيش جلسات تمرين','No workout sessions'));
 return out.length ? out : [L('مفيش حاجة ملفتة','Nothing stands out')];
 })();
 openModal(\` ${L('كارت أسبوع','Week card')} — ${esc(p.name||L('بدون اسم','No name'))} 
 ${esc(refCode(p))} · ${L('آخر ٧ أيام','last 7 days')} 
 
 ${L('أيام فيها أكل','Days with food')} ${num(s.mealsDays)}/7 
 ${L('وجبات مسجلة','Meals logged')} ${num(s.mealsCount)} 
 ${L('جلسات تمرين','Workout sessions')} ${num(s.sessions)} 
 ${L('أيام مية','Water days')} ${num(s.waterDays)}/7 
 ${L('آخر وزن','Latest weight')} ${s.lastWeight? num(s.lastWeight)+L(' كجم',' kg') : L('مفيش','none')} 
 ${L('تغيّر الوزن','Weight change')} ${s.dw === null ? L('مش كفاية قياسات','not enough data') : (s.dw > 0? '+'+num(s.dw) : num(s.dw))+L(' كجم',' kg')} 
 
 ${flagText.map(t=>esc(t)).join(' · ')} 
 ${L('الكارت ده ملخص أرقام مسجلة، مش تقييم طبي ولا تشخيص.','This card summarises logged numbers; it is not a medical assessment or a diagnosis.')} 
 ${L('طباعة','Print')} ${L('إغلاق','Close')} \`);
 },
 saveProfile(form){
 const h = +form.heightCm.value;
 if (h && (h<120||h>220)) return toast(L('الطول مش منطقي','Height looks off'));
 Nova.update({name:form.name.value.trim(), sex:form.sex.value, birthYear:+form.birthYear.value||null, heightCm:h||null, role:form.role.value});
 closeModal(); toast(L('اتحفظ','Saved')); render();
 },
 setTheme(k){ Nova.state.theme = k; Nova.save(); applyTheme(k); render(); toast(L('الثيم اتغيّر','Theme changed')); },
 setLang(k){ Nova.state.lang = k; Nova.save(); document.documentElement.lang = k==='en'?'en':'ar'; document.documentElement.dir = k==='en'?'ltr':'rtl'; render(); },
 exportData(){ download('nova-wellness-data.json', JSON.stringify(Nova.state, null, 2)); },
 wipe(){
 if(!confirm(L('ده هيمسح كل البيانات على الجهاز ده نهائي. متأكدة؟','This deletes every record on this device for good. Are you sure?'))) return;
 Nova.reset(); location.hash = ''; location.reload();
 }
 });
})();

