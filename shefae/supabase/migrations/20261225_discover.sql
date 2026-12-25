-- SHE FAE: the five "Discover yourself" options as one-time products, 10 USD each (price set by the owner, 25 Dec 2026).
-- Only adds rows. Existing products, prices and orders are not touched.
insert into public.products (id, name, description, price, currency, kind, sort, price_source) values
  ('self_chart',     'خريطتي الفلكية',        'قراءة شخصية موجزة لصورة السماء لحظة ميلادك، وما ترمز إليه.', 10, 'USD', 'reading', 11, 'owner, 25 Dec 2026'),
  ('self_love',      'الحب والعلاقات',        'قراءة شخصية موجزة: كيف تحبين، وماذا تحتاجين لتشعري بالأمان.', 10, 'USD', 'reading', 12, 'owner, 25 Dec 2026'),
  ('self_marriage',  'الزواج والتوافق',       'قراءة شخصية موجزة: أين تلتقي طباعكما، وأين تحتاج إلى حوار.', 10, 'USD', 'reading', 13, 'owner, 25 Dec 2026'),
  ('self_work',      'العمل والمال',          'قراءة شخصية موجزة لمواهبك، وعلاقتك بالقيمة والاستقرار.', 10, 'USD', 'reading', 14, 'owner, 25 Dec 2026'),
  ('self_discovery', 'الشخصية واكتشاف الذات', 'قراءة شخصية موجزة مع أسئلة صادقة تقربك من نفسك.', 10, 'USD', 'reading', 15, 'owner, 25 Dec 2026')
on conflict (id) do nothing;
