-- The five "Discover yourself" options are now a free test with a paid, automatic result. Only their descriptions change.
update public.products set description = 'اختبار قصير، ثم نتيجة مفصّلة تُكتب آلياً من مواقع الكواكب يوم ميلادك ومن إجاباتك.'
where id in ('self_chart', 'self_love', 'self_marriage', 'self_work', 'self_discovery');
