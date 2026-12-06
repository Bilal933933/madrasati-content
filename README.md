# madrasati-content

مساحة تأليف محتوى منصة **مدرستي** (Madrasati) — مستودع مستقل خارج مستودع الكود.

الغرض: تحضير درس واحد كمشروع مستقل (فقرات، صور، مخططات، تقييمات)، مراجعته،
ثم استيراده إلى `albayan-backend` عبر خدماته. لا يُخزَّن المحتوى ولا الصور
داخل مستودع المشروع.

## البنية

```text
projects/
└── <slug>/                      ← مشروع درس واحد، مكتفٍ بذاته
    ├── project.json             ← الهوية والترتيب (إشارات للأجزاء)
    ├── README.md                ← بطاقة عمل المشروع
    ├── source/
    │   ├── brief.md             ← المصدر المجموع
    │   ├── sources.json         ← كتاب · صفحات · حزمة · اقتباسات
    │   └── plan.json            ← خطة الأجزاء وعدد الفقرات
    ├── cover/cover.json         ← الغلاف: الملخص والأهداف والصورة
    ├── pre/pre.json             ← التقييم القبلي
    ├── paragraphs/              ← الفقرات + التكويني بعد فقرته
    ├── final/final.json         ← التقييم الختامي
    ├── media/                   ← الصور
    ├── review.md                ← قرار المراجع
    └── state.json               ← معرّفات المنصة (مستبعد من git)

schema/                          ← العقود: taxonomy + schemas
scripts/                         ← الأدوات
templates/                       ← قوالب المشروع والأجزاء
skills/                          ← مهارات الوكيل (مرآتها ~/.agents/skills)
docs/CONTRACT.md                 ← عقد المنصة
```

## المبادئ

- **كل درس مشروع**: لا شجرة منهج فوق الدروس، ولا إنشاء دفعة واحدة.
- **العدد يتبع الدرس**: فقراته تُخطَّط في `source/plan.json` ثم تُولَّد.
- **`project.json` إشارات لا محتوى**: لا يكرّر نص أي جزء.
- **`source` يُقتبس ولا يُصاغ**: كل نقل يحمل رقم الصفحة.
- **الاستيراد خطوات**: `cover` ← `pre` ← `paragraphs` ← `final`، كل خطوة قابلة للتكرار بأمان.

## الأوامر

```bash
node scripts/new.mjs --name=personal-letter --title="الرسالة الشخصية" \
  --stage=primary --grade=4 --semester=t1 --subject=arabic \
  --book=arabic_p4_t1 --pages=37-41

node scripts/scaffold.mjs <slug>

node scripts/validate.mjs                      # فحص كل المشاريع
node scripts/validate.mjs <slug>               # مشروع واحد
```

## العقد

- المنصة: `docs/CONTRACT.md`
- المخططات: `schema/*.schema.json`
- التصنيف المعتمد: `schema/taxonomy.json`

## القواعد

- لا أسرار ولا بيانات اعتماد في المستودع.
- `preview/` و`state.json` لا يُلتزمان.
- المصادر في `madrasati-curriculum` للقراءة فقط، ولا تُنسخ هنا.
