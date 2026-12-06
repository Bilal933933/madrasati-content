---
name: madrasati-import
description: "استيراد مشروع درس معتمد إلى albayan-backend خطوة بخطوة: cover ثم pre ثم الفقرات والتكويني ثم final، مع dry-run وstate.json ومنع التكرار والصور والنشر. استخدمه عند الاستيراد أو إعادة المزامنة أو التحقق من درس على المنصة."
---

# استيراد الدرس

## الشروط المسبقة

1. `status: reviewed` في `project.json` — لا استيراد لغيره.
2. `review.md` قراره `PASS`.
3. كل الأجزاء في `project.json.parts` بحالة `approved`.
4. لا `{{TODO}}`، والمخططات والصور مكتملة.

## الخطوات

```text
cover → pre → paragraphs (+ formative) → final → verify → publish
```

تُشغَّل منفردة أو متتابعة، وكل خطوة قابلة لإعادة التشغيل بأمان.

```bash
php scripts/import.php <slug> --step=cover --dry-run
php scripts/import.php <slug> --step=pre
php scripts/import.php <slug> --step=paragraphs
php scripts/import.php <slug> --step=final
php scripts/import.php <slug> --step=verify
php scripts/import.php <slug> --publish
```

## ما تفعله كل خطوة

| الخطوة | الأثر |
|---|---|
| `cover` | يحسم `stage+grade+semester+subject ← course`، ثم upsert درسًا بـ`slug`، ويقرأ `sort_order` التالي إنشاءً |
| `pre` | upsert قبليًا واحدًا (يُعاد استخدام الموجود) ويسجّل `paragraph_id` إن ارتبط |
| `paragraphs` | upsert لكل فقرة بـ`slug` = `<lesson-slug>-pNN`، ثم كتلتها، ثم تكوينيها مربوطًا بـ`paragraph_id` |
| `final` | upsert ختاميًا واحدًا |
| `verify` | يطابق العدد والترتيب والصور والأسئلة |
| `publish` | `is_published = true` بعد نجاح `verify` |

## القواعد

- **idempotent**: لا تكرار عند إعادة التشغيل؛ المفتاح `slug` ثم النوع.
- **معاملة واحدة** لكل خطوة: فشل = لا كتابة.
- **`--dry-run`** يطبع الفرق بلا كتابة، ويُشغَّل دائمًا أولًا.
- **الصور**: تُنسخ إلى `storage/app/public/images/` باسم `sha1` للمحتوى، والقيمة `/storage/images/<hash>.<ext>`؛ إن وُجدت لا تُكرَّر.
- **الترتيب**: `reorder` بعد إنشاء الكتل، وليس بترتيب الاستدعاء.
- **الحالة**: `state.json` يُكتب بعد النجاح فقط، ولا يُلتزم في git.
- **النشر**: آخر خطوة، ولا تعمل إن فشلت `verify`.

## الممنوعات

- استيراد غير `reviewed`.
- كتابة SQL مباشرة أو تعديل الباك.
- رفع عبر HTTP: لا مسار رفع صور في المنصة.
- إسقاط كتل موجودة بلا `--prune` صريح.

## عند الفشل

1. اقرأ رسالة الخطوة.
2. أصلح الملف في المشروع لا في القاعدة.
3. أعد `--dry-run`، ثم الخطوة الفاشلة وحدها.

## معيار الإنجاز

`verify` تمر، وقراءة الدرس من الـAPI تُظهر العدد نفسه من الكتل والفقرات والأسئلة والصور.
