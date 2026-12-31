/**
 * The question box in "Personal readings": she writes her question, picks its subject, and pays to get the answer.
 * `field`: where the question goes in the details form after payment (components/ReadingForm.tsx).
 * `sample` is invented for illustration and is always shown under the word "example" (shop page).
 */
export type MoodId = 'partner' | 'chart' | 'dreams' | 'energy'
export interface Mood { topic: string; hint: string; field: string; sample: { wrote: string; reply: string } }

const items: Record<MoodId, Mood> = {
  partner: { topic: 'شخص في بالي', hint: 'مثال: يختفي أياماً ثم يعود. هل أنتظر أم أبتعد؟', field: 'situation',
    sample: { wrote: 'يختفي أياماً، ثم يعود كأن شيئاً لم يكن. ولا أسأله أين كان.', reply: 'هو يعود من دون تفسير، وأنتِ تفتحين الباب من دون سؤال. وجملتك الأخيرة هي الأهم، لأنها تقول شيئاً عنكِ أنتِ، لا عنه.' } },
  chart: { topic: 'حياتي عموماً', hint: 'مثال: هل أغيّر عملي هذه السنة؟', field: 'questions',
    sample: { wrote: 'لماذا أقترب من الناس بسرعة، ثم أبتعد؟', reply: 'قمرك في السرطان يبحث عن بيت، وزهرتك في الدلو تبحث عن مساحة. لذلك تقتربين بسرعة، ثم تحتاجين فجأة إلى الهواء.' } },
  dreams: { topic: 'حلم رأيته', hint: 'اكتبي الحلم كما تتذكرينه، وما الذي شعرتِ به بعده.', field: 'dream',
    sample: { wrote: 'كنت في بيت جدتي. كل الأبواب مفتوحة إلا واحداً، ووقفت أمامه.', reply: 'لم تقولي إنكِ حاولتِ فتحه. قلتِ إنكِ وقفتِ أمامه. قد تكون هذه الوقفة هي قلب الحلم.' } },
  energy: { topic: 'ثقل أشعر به', hint: 'مثال: منذ شهر وأنا أتعب من أصغر شيء، ولا أعرف السبب.', field: 'feeling',
    sample: { wrote: 'أقول نعم للجميع، ثم أغضب من نفسي في الليل.', reply: 'لاحظي أنكِ لم تكتبي أنكِ غضبتِ منهم. كان النهار كله لهم، فلم يبقَ لكِ إلا الليل، ومعه الغضب.' } },
}

export const moods = {
  items,
  lead: 'اكتبي سؤالكِ حول أي جانب من حياتكِ، لتصلكِ الإجابة من خلال قراءة فلكية مخصّصة لكِ، يراجعها المنجّم قبل إرسالها.',
  question: 'سؤالك', about: 'عن ماذا تسألين؟', pay: 'ادفعي واحصلي على الإجابة', empty: 'اكتبي سؤالك أولاً.',
  kept: 'سؤالك محفوظ. بعد الدفع نطلب منك بعض التفاصيل، ثم نبدأ بالإجابة.',
  sample: 'مثال', sampleNote: 'مثال للتوضيح، وليس رسالة زبونة.', wrote: 'لو كتبتِ لنا', reply: 'فقد نجيبك هكذا', readSample: 'اقرئي مثالاً',
  /** Under a finished $10 test: the reading that continues it. */
  after: {
    title: 'هل تريدين إجابة عن سؤالك أنتِ؟',
    partner: 'هذه النتيجة تبدأ منكِ. إن كان في بالك شخص محدد، فاكتبي لنا ما يحدث بينكما، ويصلك رد مفصّل.',
    chart: 'هنا سألناكِ نحن. في قراءة خريطتك تكتبين أنتِ أسئلتك، ونجيبك عنها من خريطتك.',
  },
  /** Under the free marriage result. */
  match: { title: 'هذا عن الأبراج. وماذا عنه هو؟', text: 'إن كان في بالك شخص محدد، فاكتبي لنا ما يحدث بينكما. نقرأ معكِ ما يقرّبكما وما يبعدكما.' },
}
