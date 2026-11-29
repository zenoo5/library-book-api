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

## Assignment 2 — Session 6: Prisma وPostgreSQL

### شو تغيّر وليش

بدل تخزين الكتب بـ `Map` داخل الذاكرة، صار التخزين بقاعدة PostgreSQL باستخدام Prisma. أضفنا shared Prisma Client ضمن `src/db/prisma.ts`، وخليّنا طبقة `services` تنفذ عمليات CRUD عن طريق Prisma.

### كيف بيشتغل

الـ `controllers` بعدها بتتحقق من body باستخدام Zod وبتحافظ على نفس endpoints والـ status codes. الـ service بتستخدم `findMany` و`findUnique` و`create` و`update` و`delete`. إذا Prisma رجعت `P2025` وقت update أو delete، منرجع نفس سلوك `404` القديم.

```ts
return prisma.book.create({ data: input });
```

استخدمنا `@prisma/adapter-pg` لأن Prisma 7 بدها driver adapter. الـ Client instance مشتركة، وما مننشئ واحدة جديدة مع كل request. ممكن استخدام driver adapter تاني حسب قاعدة البيانات، بس هون اخترنا PostgreSQL المطلوب بالمهمة.

### التحقق

`prisma generate` نجح، و`prisma migrate deploy` أكد إنه ما في migrations معلقة. `typecheck` نجح والاختبارين نجحوا. كمان أنشأنا كتاب، وقفنا process السيرفر وشغلناه من جديد، وبعدها `GET` رجع نفس السجل بنجاح؛ وبعدين حذفنا سجل التحقق.

### ملخص شفهي

«ربطت الـ API بقاعدة PostgreSQL عن طريق Prisma 7. خليت Prisma Client instance مشتركة، ونقلت عمليات الكتب من Map إلى قاعدة البيانات مع المحافظة على validation والـ API contract. جربت CRUD والاختبارات، وتأكدت إن الكتاب بيضل موجود بعد إعادة تشغيل السيرفر.»

### أسئلة ممكن يسألها المدرّس

1. **ليش ما عاد نستخدم `Map`؟** لأنها بتضيع مع restart وما بتشارك البيانات بين أكثر من process.
2. **ليش Prisma Client مشتركة؟** حتى نستخدم اتصال قاعدة البيانات بطريقة موحدة وما نعمل client جديد لكل طلب.
3. **شو بيعمل `P2025`؟** Prisma بتستخدمه لما update أو delete ما يلاقي السجل المطلوب.
4. **شو وظيفة migration؟** بتوثق تغييرات schema وبتطبقها على قاعدة البيانات بشكل منظم.
5. **كيف تأكدت من persistence؟** أنشأت كتاب، أعدت تشغيل process السيرفر، وجلبت نفس ID بنجاح.

