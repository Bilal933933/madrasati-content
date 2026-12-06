# AGENTS.md — قواعد العمل في madrasati-content

## النطاق

- المستودع يحمل **مشاريع دروس** جاهزة للمنصة، لا المصادر ولا نسخًا منها.
- المصادر في `madrasati-curriculum` — قراءة فقط، بلا تعديل.
- لا تعمل على أكثر من مشروع في التشغيل الواحد إلا بطلب صريح.

## قبل أي كتابة

1. اقرأ `docs/CONTRACT.md` — عقد المنصة.
2. اقرأ `source/brief.md` و`source/sources.json` للمشروع.
3. لا تكتب نصًا تعليميًا بلا اقتباس مسند إلى صفحة في المصدر.

## طريقة العمل

جزء واحد في الجولة، ولا يبدأ جزء قبل اعتماد سابقه:

```text
source → cover → plan → pre → paragraphs → final → review
```

الطلب «أنجز الدرس كاملًا» يُرفض، ويُنفّذ الجزء الأول فقط. الحالة في `project.json.parts`، والاعتماد منك لا من الوكيل. التفصيل: مهارة `madrasati-workflow`.

## المهارات

| تعمل على | حمّل أولًا |
|---|---|
| بداية أي جلسة على درس | `madrasati-workflow` |
| بداية أي عمل في المستودع | `madrasati-content` |
| `source/` | `madrasati-source` |
| أي كتابة عربية | `madrasati-editorial` |
| `cover/` | `madrasati-cover` |
| `paragraphs/` | `madrasati-paragraphs` |
| تنسيق `content` (TipTap) | `madrasati-tiptap` |
| `pre/` · `final/` · التكويني | `madrasati-assessments` |
| `review.md` | `madrasati-review` |
| الاستيراد | `madrasati-import` |

مصدرها `skills/<id>/SKILL.md`، ومرآتها العامة `~/.agents/skills/<id>`.

## الممنوعات

- تعديل `output/` أو `index/` أو `curriculum_raw/` في مساحة المصادر.
- إدخال أنواع أسئلة غير `mcq` و`true_false` في ملفات الدروس.
- عقدة `image` داخل مستند TipTap؛ الصورة حقل في الفقرة.
- كتابة أسرار أو روابط محلية خاصة داخل أي ملف متعقّب.
- استيراد درس حالته ليست `reviewed` أو `published`.

## التحقق قبل الإعلان عن الإنجاز

- كل `{{TODO}}` أُزيل.
- `project.json` يشير إلى ملفات موجودة فعلًا.
- عدد الأسئلة داخل الحدود: قبلي ٣–٦، ختامي ٤–٨، تكويني ١–٣.
- الصور: 16:9، ≤ 2MB، بأسماء إنجليزية.
