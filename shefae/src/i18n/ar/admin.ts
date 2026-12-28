/** The owner's page. Customers never see it. */
export const admin = {
  title: 'إدارة الموقع', open: 'إدارة الموقع', refresh: 'تحديث', loading: 'لحظة من فضلك', updated: (d: string) => `آخر تحديث: ${d}`,
  tabs: { home: 'الملخص', readings: 'القراءات', orders: 'الطلبات', people: 'الحسابات', products: 'المنتجات', messages: 'الرسائل' },
  numbers: { waiting: 'قراءات وأسئلة بانتظار الإرسال', month: 'مبيعات آخر 30 يوماً', total: 'كل المبيعات', people: 'الحسابات', week: (n: number) => `${n} في آخر 7 أيام`, sales: (n: number) => `عدد الطلبات: ${n}` },
  visits: { title: 'زوار الموقع', today: 'اليوم', week: 'آخر 7 أيام', month: 'آخر 30 يوماً', days: 'آخر 14 يوماً', people: (n: number) => `الزوار: ${n}`,
    note: (d: string) => `بدأ العدّ في ${d}. كل زائرة تُحسب مرة واحدة في اليوم، ومن تعود في يوم آخر تُحسب مرة جديدة. زياراتك بحسابك لا تُحسب.`, none: 'بدأ العدّ الآن. ستظهر الأعداد هنا مع أول زيارة.' },
  lastOrders: 'آخر الطلبات المدفوعة', lastPeople: 'آخر من انضم', all: 'عرض الكل',
  search: 'بحث بالبريد أو الاسم', none: 'لا يوجد شيء هنا بعد.',
  paidOnly: 'المدفوعة', unfinished: 'غير المكتملة', unfinishedNote: 'يُسجَّل طلب هنا بمجرد فتح صفحة الدفع، حتى لو لم تدفع الزائرة. هذه ليست مبيعات.',
  test: 'تجريبي', status: { created: 'لم يُدفع', pending: 'الدفع قيد المراجعة', paid: 'مدفوع', failed: 'فشل الدفع', cancelled: 'ملغى', refunded: 'أُعيد المبلغ' },
  stage: { awaiting_details: 'لم ترسل تفاصيلها بعد', pending: 'بانتظار الإرسال', in_progress: 'بانتظار الإرسال', completed: 'أُرسلت القراءة' },
  hoursLeft: (n: number) => `باقٍ ${n} ساعة من 48`, late: 'تجاوز 48 ساعة',
  write: 'فتح القراءة', show: 'عرض القراءة', hide: 'إخفاء القراءة', again: 'إرسالها إلى بريدها مرة أخرى', sending: 'جارٍ الإرسال', sent: 'أُرسلت إلى بريدها.', notSent: 'لم تُرسل. المحاولة مرة أخرى ممكنة.',
  joined: (d: string) => `انضمت في ${d}`, seen: (d: string) => `آخر دخول: ${d}`, never: 'لم تدخل بعد', bought: (n: number) => `طلبات مدفوعة: ${n}`,
  name: 'الاسم', description: 'الوصف', visible: 'ظاهر في الموقع', hidden: 'مخفي', save: 'حفظ', saving: 'جارٍ الحفظ', saved: 'حُفظ. يظهر التغيير في الموقع عند فتحه من جديد.', notSaved: 'لم يُحفظ. يجب ألا يكون الاسم أو الوصف قصيراً جداً أو طويلاً جداً.',
  priceNote: 'السعر لا يتغير من هنا، لأنه يجب أن يطابق السعر في Shopify وإلا توقف الدفع.',
  failed: 'تعذّر تحميل البيانات.',
}
