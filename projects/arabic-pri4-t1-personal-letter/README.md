# الرسالة الشخصية

> المشروع: `arabic-pri4-t1-personal-letter` | المصدر: `arabic_p4_t1` — الصفحات: page_037 … page_041

## الأجزاء

| الجزء | الملف | الحالة |
|---|---|---|
| المصدر | `source/brief.md` + `source/sources.json` | ☐ |
| الخطة | `source/plan.json` | ☐ |
| الغلاف | `cover/cover.json` | ☐ |
| القبلي | `pre/pre.json` | ☐ |
| الفقرات | `paragraphs/` | ☐ |
| الختامي | `final/final.json` | ☐ |
| المراجعة | `review.md` | ☐ |

## الأوامر

```bash
node scripts/scaffold.mjs arabic-pri4-t1-personal-letter
```

> `validate` و`preview` و`import` لم تُبنَ بعد؛ تُضاف قبل أول استيراد.

## قواعد سريعة

- المصدر يُقتبس بلا صياغة، وكل نقل يحمل رقم الملف.
- الصور في `media/` باسم إنجليزي، و16:9، و≤ 2MB.
- الأسئلة: `mcq` و`true_false` فقط. `correct_index` يبدأ من صفر.
- عنوان الفقرة يُستخدم وصفًا للصورة (alt)، فاجعله وصفًا حقيقيًا.
- العقد الكامل: `docs/CONTRACT.md`.
