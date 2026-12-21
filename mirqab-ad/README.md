# إعلانات مرقاب — Remotion (9:16)

| التركيبة | الوصف | الكود |
|---|---|---|
| `MirqabExplodedAd` | تفكيك المنتج وتجميعه على خلفية بنية عاتمة، 20 ثانية (نموذج صامت قبل تسجيل الصوت) | `src/MirqabExplodedAd.tsx` |
| `MirqabAd` | الحوش قبل وبعد، 20 ثانية | `src/MirqabAd.tsx` و `src/scenes/` |

## MirqabExplodedAd

```bash
npm install
npx remotion preview
npx remotion render MirqabExplodedAd out/mirqab-exploded.mp4 --codec=h264 --crf=17
```

بعد تسجيل الصوت:

1. ضع التسجيل في `public/audio/voiceover-exploded.mp3`.
2. في `src/MirqabExplodedAd.tsx` غيّر `HAS_VOICEOVER` إلى `true`.
3. عدّل `startSec` و `endSec` في `CAPTIONS`. حركة الأجزاء تتبعها تلقائيًا.
4. إذا تغيّر طول الإعلان عدّل `TOTAL_DURATION_IN_FRAMES`.

المؤثرات: ضعها في `public/audio/exploded/` وغيّر `HAS_SFX` إلى `true`.

خامات الأجزاء: الصور في `public/images/parts/` ومساراتها في `PART_IMAGES`. الدرفتان وغطاء PVC من صورة المنتج، أما القماش فلونه تقديري.

الخط: Noto Naskh Arabic بوزن 400 (رخصة SIL OFL 1.1).

---

# MirqabAd

إعلان موشن عمودي: 1080×1920، ‏30 فريم/ثانية، 600 فريم (20 ثانية).

## التشغيل

```bash
npm install
npm run dev                     # معاينة وتعديل في Remotion Studio
npx remotion render MirqabAd out/mirqab-ad.mp4 --codec=h264 --crf=18
```

## استبدال الملفات

ضع ملفك بنفس الاسم داخل `public/` بدون تعديل الكود:

| الملف | المحتوى |
|---|---|
| `audio/voiceover.mp3` | التعليق الصوتي. **الملف الحالي صامت** (20 ثانية) |
| `audio/*.mp3` | مؤثرات مؤقتة مولّدة برمجيًا، استبدلها بمؤثرات ElevenLabs |
| `images/courtyard-after.jpg` | الحوش مع الدولاب (المشهد 1) |
| `images/courtyard-empty.jpg` | الحوش الفارغ، معدّل من نفس الصورة |
| `images/cabinet-closed.png` | الدولاب المغلق مقصوصًا (المشهد 3) |
| `images/cabinet-open.png` | الدولاب المفتوح مقصوصًا (المشهد 4) |
| `images/cabinet-doors.jpg` | واجهة الدرفتين للمجسم (المشهد 2) |
| `images/logo.png` | شعار مرقاب |

لاستخدام صورة حقيقية لحوش غير مرتب بدل الرسم، ضعها في `public/images/`
ومرّر مسارها إلى `messyYardFile` في `src/Root.tsx`.

## أماكن التعديل

- النصوص والعدادات في المشهد 2: المصفوفة `LAYERS` في `src/scenes/SceneLayers.tsx`
- توقيت المؤثرات: المصفوفة `SFX` في `src/MirqabAd.tsx`
- الألوان والخطوط وتوقيت المشاهد: `src/theme.ts`

## قواعد النصوص

- الهيكل **حديد**.
- «تقفيل محكم» أو «إغلاق محكم» فقط.
- لا تُستخدم خلفيات ورش أو مستودعات أو معارض.
