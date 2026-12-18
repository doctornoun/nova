# نوفيا — نظام أكواد الاشتراك (Novia subscription codes)

**لوحة التحكم:** https://doctornoun.github.io/nova/admin-codes.html
**السيرفر (API):** https://novia-codes.omniasoliman086.workers.dev

نظام مجاني بالكامل: Cloudflare Worker + KV (الخطة المجانية). مفيش أي خدمة مدفوعة.

---

## إزاي بيشتغل

1. أي موبايل جديد يفتح التطبيق → السيرفر يديله **تجربة ٤٨ ساعة بالظبط** (من أول تشغيل، ومربوطة بالجهاز).
2. بعد الـ٤٨ ساعة → لازم كود.
3. كل كود لعميلة واحدة، و**بيتقفل على أول جهاز يفعّله**. لو حد تاني جرّب نفس الكود على موبايل تاني → السيرفر يرفض.
4. صاحبة التطبيق تدخل اللوحة بكودها السري، تكتب اسم العميلة وتليفونها، وتطلّع كود، وتبعت الكود للعميلة على واتساب.
5. اللوحة بتورّي كل الأكواد: مين فعّل، امتى، وعلى أنهي جهاز، مع زر إلغاء وفك ربط وحذف.

## الملفات

| الملف | إيه هو |
| --- | --- |
| `admin-codes.html` | لوحة التحكم (GitHub Pages) |
| `novia-auth.js` | ملف بيتحمّل في التطبيق ويتكلم مع السيرفر |
| `worker/novia-codes-worker.js` | كود السيرفر (Cloudflare Worker) |
| `worker/wrangler.toml` | إعدادات النشر (اسم الـWorker + ربط KV) |

## ربط التطبيق (خطوات للمبرمج)

في `index.html` ضيف السكربت:

```html
<script src="novia-auth.js"></script>
```

### شاشة الدخول — الأدوار

الأدوار المعروضة: **عميلة / مريضة**، **صاحبة**، **أدمن**، **موديريتور**، **دكتورة تغذية**.
- «صاحبة / أدمن» → بعد كودها السري تفتح لوحة الأكواد (`admin-codes.html`). مفيش أي زرار أدمن ظاهر لباقي الأدوار.
- «عميلة / مريضة» → تدخل الكود لو التجربة خلصت.

### فحص الحالة عند فتح التطبيق

```js
NoviaAuth.gate().then(function (g) {
  if (g.licensed) { /* مفتوح بالكود */ }
  else if (g.trial && !g.expired) { /* في التجربة: اعرض باقي الوقت */ }
  else { /* اطلب كود */ }
});
```

### تفعيل كود

```js
NoviaAuth.activate('ABCD-2345').then(function (r) {
  if (r.ok) { /* اتفعّل */ }
  else { alert(NoviaAuth.errorText(r.error)); } // code_used / code_not_found / code_revoked
});
```

---

## شكل الطلب والرد (API)

كل الردود JSON، وفيها `ok: true/false`. لو `ok:false` فيه كمان `error` و`message`.
CORS مفتوح لأي origin (الموقع ساكن على GitHub Pages).

### 1) `POST /api/trial`
```json
{ "deviceId": "uuid-الجهاز", "deviceLabel": "iPhone Safari" }
```
```json
{ "ok": true, "licensed": false,
  "trial": { "startedAt": "2026-12-18T05:00:00.000Z",
             "endsAt": "2026-12-20T05:00:00.000Z",
             "remainingMs": 172800000, "expired": false } }
```
لو الجهاز مفعّل بكود أصلاً: `{ "ok": true, "licensed": true, "code": "ABCD-2345", "trial": null }`

### 2) `POST /api/activate`
```json
{ "code": "ABCD-2345", "deviceId": "uuid-الجهاز", "deviceLabel": "Android Chrome" }
```
نجاح:
```json
{ "ok": true, "licensed": true, "code": "ABCD-2345", "name": "منى أحمد",
  "status": "active", "activatedAt": "2026-12-18T06:12:00.000Z" }
```
فشل (HTTP 409): `{ "ok": false, "error": "code_used", "message": "الكود ده اتنشط على جهاز تاني" }`
أخطاء تانية: `code_not_found` (404)، `code_revoked` (403).

### 3) `POST /api/check`
```json
{ "deviceId": "uuid-الجهاز" }
```
```json
{ "ok": true, "licensed": true,
  "record": { "code": "ABCD-2345", "name": "منى أحمد", "activatedAt": "..." },
  "trial": { "startedAt": "...", "endsAt": "...", "remainingMs": 0, "expired": true } }
```

### 4) أدمن — كلها محتاجة هيدر `x-admin-key: <كود الإدارة>`

| الطلب | الوظيفة |
| --- | --- |
| `POST /api/admin/ping` | يتأكد إن الكود صح |
| `GET /api/admin/codes` | كل الأكواد + إحصائيات + عدد التجارب |
| `POST /api/admin/codes` `{name, phone, note}` | يعمل كود جديد |
| `POST /api/admin/revoke` `{code}` | يلغي الكود |
| `POST /api/admin/unbind` `{code}` | يفك الكود من الجهاز (يرجع متاح) |
| `POST /api/admin/delete` `{code}` | يحذف الكود نهائي |

مثال رد `GET /api/admin/codes`:
```json
{ "ok": true,
  "codes": [{ "code": "ABCD-2345", "name": "منى أحمد", "phone": "01060713242",
              "status": "active", "createdAt": "...", "activatedAt": "...",
              "deviceId": "…", "deviceLabel": "iPhone Safari", "lastSeenAt": "...", "note": "" }],
  "stats": { "total": 1, "unused": 0, "active": 1, "revoked": 0 },
  "trials": 3, "logs": [], "serverTime": "..." }
```

---

## التخزين (عشان تنبيهات التطبيق بعدين)

كل البيانات في KV بمفاتيح واضحة، والسيرفر يقدر يقراها من أي Worker تاني في نفس الحساب:

- `code:<CODE>` → بيانات الكود والعميلة والجهاز
- `device:<deviceId>` → `{ code, at }` (ربط الجهاز بالكود)
- `trial:<deviceId>` → `{ startedAt, endsAt }` (تجربة ٤٨ ساعة)
- `log:<ISO time>:<rand>` → سجل الأحداث (اتعمل / اتفعّل / اتلغى / اتفك / اتحذف)

يعني لما نربط التنبيهات (push) بنفس السيرفر، نقدر نبعت التنبيه للعميلة عن طريق الكود/الجهاز من نفس الـKV.

## الأمان

- كود الإدارة محفوظ كـ**Secret** في الـWorker (`ADMIN_KEY`)، ومش موجود في الريبو ولا في اللوحة.
- الأكواد عشوائية ٨ حروف من أبجدية من غير حروف متلخبطة (مفيش 0/O/1/I).
- الكود بيتقفل على أول جهاز يفعّله؛ أي محاولة من جهاز تاني بترجع `code_used`.
- التجربة محدودة بـ٨ تجارب لكل IP في اليوم، عشان محدش يعمل تجارب بلا نهاية.

---

## الإشعارات (Web Push / VAPID)

**المفتاح العام (VAPID public key):**
```
BKSz5jEtdC0qO5HLGC9K6--v2B_LufAeuvOt8RSY_O-HFd45tGK6Frc7d8LOp81ZFOw9Jj8zZXmUnASy0MWxwao
```
بيتقدّم من السيرفر كمان: `GET /api/push/key` → `{ok:true, publicKey:"…", subject:"mailto:…"}`.
المفتاح الخاص محفوظ كـSecret في الـWorker باسم `VAPID_PRIVATE` (JWK) — مش في الريبو.

### الطلبات
```http
POST /api/subscribe
{ "deviceId": "uuid-الجهاز",
  "subscription": { "endpoint": "https://fcm.googleapis.com/…", "keys": { "p256dh": "…", "auth": "…" } },
  "settings": { … } }
→ { "ok": true, "id": "uuid-الجهاز", "settings": {…} }

POST /api/unsubscribe   { "deviceId": "uuid" }        → { "ok": true, "removed": true }
POST /api/push/test     { "deviceId": "uuid" }        → { "ok": true, "sent": true, "status": 200 }
```
`/api/subscribe` بيتنادى تاني لتحديث الإعدادات (نفس الـdeviceId).

### شكل الإعدادات (settings)
```json
{
  "water":    { "enabled": true, "everyHours": 2, "from": 8, "to": 22 },
  "meds":     { "enabled": true, "times": [ { "time": "08:00", "name": "دوا الضغط" }, "20:00" ] },
  "measure":  { "enabled": true, "weekday": 5, "time": "09:00" },
  "calendar": { "enabled": true, "mode": "daily",
                "everyDays": 2, "days": [1,3,5], "time": "10:00",
                "title": "تذكير", "body": "عندك موعد النهاردة" }
}
```
- `water.everyHours` من 1 لـ12، من `from` لـ`to` (بالساعات، توقيت مصر).
- `measure.weekday`: 0 = الأحد … 5 = الجمعة.
- `calendar.mode`: `daily` | `everyN` (كل `everyDays`) | `days` (أيام محددة `days`).

### التوقيت والتنظيم
- **Cron كل ٥ دقايق** (`*/5 * * * *` في `wrangler.toml`)، والحساب كله بتوقيت **Africa/Cairo** (بما فيه التوقيت الصيفي).
- كل تذكير له مفتاح `type:التاريخ:الوقت` بيتخزن في `lastSent` جوه `push:<deviceId>` — فمفيش إشعارين لنفس الحاجة.
- لو خدمة الإشعارات ردّت **404/410** (اشتراك ميت) → الاشتراك بيتحذف من KV فورًا.

### التخزين
- `push:<deviceId>` → `{ deviceId, subscription:{endpoint,keys}, settings, createdAt, updatedAt, lastSent, failCount }`

### في التطبيق
```html
<script src="novia-push.js"></script>
```
```js
await NoviaPush.subscribe(settings);     // إذن + اشتراك + حفظ على السيرفر
await NoviaPush.sendSettings(settings);  // تحديث المواعيد
await NoviaPush.test();                  // إشعار تجريبي
await NoviaPush.unsubscribe();
await NoviaPush.status();
```
`novia-push.js` بيسجّل service worker صغير في `push/push-sw.js` (scope `push/`) — **مش بيتعارض** مع `sw.js` بتاع التطبيق.
صفحة تجربة جاهزة: https://doctornoun.github.io/nova/push/
