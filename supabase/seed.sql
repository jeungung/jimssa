-- 캐리어 6개 + 기본 설정 (schema.sql 다음에 한 번만 실행)
insert into luggage (label, owner, type, capacity_pt, max_kg, sort) values
  ('남편 대형1',     'husband', 'large',    40, 23, 1),
  ('남편 대형2',     'husband', 'large',    40, 23, 2),
  ('남편 비즈니스',  'husband', 'business', 20, 23, 3),
  ('아내 대형1',     'wife',    'large',    40, 23, 4),
  ('아내 대형2',     'wife',    'large',    40, 23, 5),
  ('아내 비즈니스',  'wife',    'business', 20, 23, 6);

insert into settings (id, data) values (1, '{
  "departure": "2026-12-26",
  "online_deadline": "2026-12-23",
  "offline_deadline": "2026-12-25",
  "start_date": "2026-12-19",
  "budget": { "shared": 1500000, "husband": 500000, "wife": 500000 },
  "names": { "husband": "남편", "wife": "아내" }
}'::jsonb)
on conflict (id) do nothing;
