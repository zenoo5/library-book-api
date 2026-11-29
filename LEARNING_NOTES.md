# ملاحظات التعلّم

## Assignment 1 — PostgreSQL

### شو تغيّر وليش

عملنا ملفات SQL والشرح ضمن `assignments/postgresql/`. التصميم فيه `authors` و`books` و`loans`، وكلهم ضمن schema اسمها `assignment_library` حتى يضل شغل التدريب منفصل عن جداول التطبيق.

### كيف بيشتغل

كل جدول عنده `PRIMARY KEY`. جدول الكتب مربوط بالمؤلف عن طريق `FOREIGN KEY`، والإعارات مربوطة بالكتب. في `UNIQUE` للبريد وISBN، وفي `CHECK` للقيم الأساسية والتواريخ. ملف `sample-data.sql` بيضيف أمثلة و10,000 كتاب تجريبي لحتى تكون مقارنة الـ index أوضح.

```sql
author_id integer NOT NULL REFERENCES assignment_library.authors(id) ON DELETE RESTRICT
```

استخدمنا `ON DELETE RESTRICT` حتى ما ينحذف مؤلف أو كتاب عليه بيانات مرتبطة. ممكن بدل `RESTRICT` نستخدم `CASCADE` إذا سياسة المشروع بدها حذف السجلات التابعة تلقائياً، بس هالشي أخطر على البيانات.

### التحقق

نفذنا إنشاء الجداول والبيانات بنجاح عن طريق Prisma CLI. صار عنا 10,004 كتاب و3 مؤلفين و3 إعارات. نفذنا CRUD وJOIN و`GROUP BY` وpagination، وكمان transaction فيها `COMMIT` وtransaction ثانية فيها `ROLLBACK`. بعد rollback ضل نوع Dune هو `Science Fiction`.

قبل index العنوان، PostgreSQL عمل `Seq Scan` وأخذ تقريباً 0.475 ms. بعد `books_title_lookup_idx` استخدم `Bitmap Index Scan` مع `Bitmap Heap Scan` وأخذ تقريباً 0.064 ms. الأرقام من تشغيل محلي واحد، وممكن تختلف حسب الجهاز.

### ملخص شفهي

«صممت قاعدة PostgreSQL منفصلة للمكتبة من مؤلفين وكتب وإعارات. أضفت مفاتيح وقيود لحماية صحة البيانات، وجربت الاستعلامات والمعاملات. قارنت خطة البحث قبل وبعد index على العنوان وشفت PostgreSQL انتقل من مسح الجدول إلى استخدام index.»

### أسئلة ممكن يسألها المدرّس

1. **ليش استخدمت `FOREIGN KEY`؟** لحتى ما يصير كتاب بمؤلف غير موجود أو إعارة لكتاب غير موجود.
2. **شو الفرق بين `PRIMARY KEY` و`UNIQUE`؟** الـ primary key هو الهوية الأساسية للصف، والـ unique بيمنع تكرار قيمة بحقل إضافي مثل ISBN.
3. **ليش استخدمت `RESTRICT`؟** حتى ما تنحذف بيانات مرتبطة بالغلط.
4. **شو فائدة transaction؟** بتجمع تغييرات ضمن وحدة؛ `COMMIT` بيثبتها و`ROLLBACK` بيرجعها.
5. **شو عمل الـ index؟** سرّع البحث الانتقائي على العنوان بهالتجربة، مقابل مساحة إضافية وكلفة تحديث وقت الكتابة.

