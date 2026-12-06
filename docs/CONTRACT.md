# عقد المحتوى مع المنصة

> مرجع ملزم، مستخرج من `albayan-backend` و`albayan-frontend` بالفحص المباشر.
> أي تغيير في الباك يوجب تحديث هذا الملف و`schema/` معًا.

## 1. شجرة المنهج في القاعدة

```text
Stage (stage.key: primary | prep | secondary)
  └── Grade (grade.key: grade-1 … grade-6 — يتكرر بين المراحل)
        ├── Semester (semester.key: semester-1 | semester-2)
        └── Subject (subjects.name + slug — تابع لصف وفصل)
              └── Course (تابع لمادة)
                    └── Lesson
```

- **لا يوجد كيان «وحدة»**: `unit` في المشروع بيانات تأليف فقط.
- الدرس يُربط بـ`course_id`؛ فالاستيراد يحسم `stage + grade + semester + subject ← course`، ويفشل برسالة صريحة إن لم يوجد.
- `lessons.slug` فريد عالميًا، لذلك يبدأ بمفتاح المرحلة: `<subject>-<stage><grade>-<t><semester>-<name>`.

## 2. الدرس (الغلاف)

| الحقل | القاعدة |
|---|---|
| `title` | مطلوب، ≤ 255 |
| `slug` | `^[a-z0-9]+(?:-[a-z0-9]+)*$`، فريد |
| `summary` | نص حر |
| `learning_objectives` | مصفوفة نصوص، كل هدف ≤ 500 |
| `image` | نص، ≤ 2048 |
| `video` | رابط يوتيوب فقط (`YoutubeUrlRule`) |
| `icon` | ≤ 100 |
| `color` | `#RGB` أو `#RRGGBB` |
| `sort_order` | **فريد داخل المقرر** — يُقرأ آخر ترتيب قبل الإنشاء |
| `is_published` | منطقي، الافتراضي `true` — الاستيراد يبدأ بـ`false` |

## 3. كتل الرحلة

| النوع | العدد | ملاحظة |
|---|---|---|
| `pre_assessment` | واحد | يُعاد استخدام التقييم الموجود عند التكرار |
| `paragraph` | 2–12 | |
| `formative_assessment` | متعدد | يُربط بالفقرة السابقة عبر `paragraph_id` |
| `lesson_video` | واحد | **بلا بيانات**: رابط الفيديو في حقول الدرس |
| `final_assessment` | واحد | يُعاد استخدام الموجود |

الترتيب يُحفظ في `lesson_blocks` فقط، ويُضبط بـ`LessonEditorService::reorder()`.

## 4. الفقرة

| الحقل | القاعدة |
|---|---|
| `title` | مطلوب، ويُستخدم **وصفًا للصورة (alt)** |
| `type` | الافتراضي `text` |
| `slug` | فريد — نستخدم `<lesson-slug>-pNN` |
| `image`، `video`، `icon`، `color` | اختيارية |
| `content` | مستند TipTap بصيغة JSON |

### العقد المسموحة في `content`

العقد: `doc`، `paragraph`، `heading`، `bulletList`، `orderedList`، `listItem`، `blockquote`، `text`، `hardBreak`، `diagram`.

العلامات: `bold`، `italic`، `strike` فقط.

- لا عقدة `image` — الصورة حقل في الفقرة.
- المخططات عبر `diagram` بكود Mermaid في **`attrs.content`** (لا `code`)، ≤ 20,000 حرف.
- العمق ≤ 12، طول المستند ≤ 200,000.
- أي عقدة أو علامة خارج القائمة تُجرَّد بصمت عند الحفظ.

## 5. التقييمات

- الأنواع المدعومة: `mcq` و`true_false` **فقط**.
- `questions.content` نص، والاختيارات في جدول `options` (`content`, `is_correct`, `sort_order`).
- `mcq`: 3–4 اختيارات، خيار صحيح واحد. في ملفاتنا `correct_index` **يبدأ من صفر**.
- `true_false`: `correct_answer` منطقي.
- العدد: قبلي ٣–٦، ختامي ٤–٨، تكويني ١–٣.
- أسئلة الإنتاج والتحليل لا تُستورد؛ تُحوَّل إلى `mcq` أو تُترك لبنك الامتحانات.

## 6. الصور

| البند | القاعدة |
|---|---|
| التخزين | `storage/app/public/images/<hash>.<ext>` |
| القيمة في القاعدة | `/storage/images/<hash>.<ext>` (مسار نسبي) |
| الواجهة | `next.config.ts` يعيد توجيه `/storage/*` إلى الباك |
| الصيغ | `jpeg`، `png`، `webp`، `gif` — و`webp` مفضّل |
| الحجم | ≤ 2MB |
| النسبة | 16:9، والأفضل 1280×720 |
| الرفع | **لا مسار HTTP للرفع** — الاستيراد ينسخ الملف مباشرة |

## 7. غير مدعوم حاليًا

- رفع الصور عبر API (لا route).
- كيان الوحدة (`unit`).
- أنواع أسئلة غير `mcq` و`true_false` داخل الدرس.
