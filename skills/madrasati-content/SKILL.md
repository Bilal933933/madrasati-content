---
name: madrasati-content
description: "مدخل العمل في مستودع madrasati-content: خريطة مشاريع الدروس، خط الأجزاء، حالات المشروع، وأي مهارة تُحمَّل عند العمل على جزء. استخدمه عند بدء أي عمل على محتوى منصة مدرستي: تأليف درس، تعديل فقرة أو تقييم، مراجعة، أو استيراد."
---

# مدخل محتوى مدرستي

## المستودع

```text
projects/<slug>/     مشروع درس واحد
  project.json       الهوية وترتيب الكتل (إشارات فقط)
  source/            brief.md · sources.json · plan.json
  cover/             غلاف الدرس (ملخص · أهداف · صورة)
  pre/               التقييم القبلي
  paragraphs/        الفقرات + تكويني بعد فقرته
  final/             التقييم الختامي
  media/             الصور
  review.md          قرار المراجع
  state.json         معرّفات المنصة (مستبعد من git)
```

## خط الأجزاء

```text
source → cover → pre → paragraphs → final → review → import
```

كل جزء مستقل: يُكتب ويُفحص ويُعتمد قبل الذي بعده، ويُعاد العمل عليه دون إعادة بناء المشروع.

## الحالات

| الحالة | تنتقل إلى | بواسطة |
|---|---|---|
| `draft` | `reviewed` | مراجعة بشرية فقط |
| `reviewed` | `imported` | الاستيراد |
| `imported` | `published` | نشر صريح |

لا يرفع الوكيل حالة إلا بمراجعة فعلية.

## المهارات

| تعمل على | حمّل |
|---|---|
| بداية أي جلسة على درس | `madrasati-workflow` |
| جمع المصادر | `madrasati-source` |
| أي كتابة عربية | `madrasati-editorial` |
| `cover/` | `madrasati-cover` |
| `paragraphs/` | `madrasati-paragraphs` |
| تنسيق المستند | `madrasati-tiptap` |
| `pre/` و`final/` والتكويني | `madrasati-assessments` |
| `review.md` | `madrasati-review` |
| الاستيراد | `madrasati-import` |

## قواعد صارمة

1. لا كتابة خارج `projects/<slug>/`.
2. لا استيراد بلا `reviewed`، ولا نشر بلا تحقق.
3. العقد في `docs/CONTRACT.md` — يُقرأ عند الشك، ولا تُخالف قاعدة فيه.
4. المصادر في `madrasati-curriculum` قراءة فقط.

## الأوامر

```bash
node scripts/new.mjs --name=<kebab> --title=<عنوان> --stage=<stage> \
  --grade=<n> --semester=<t1|t2> --subject=<key> [--book=<id>] [--pages=<37-41>]
node scripts/scaffold.mjs <slug>
```
