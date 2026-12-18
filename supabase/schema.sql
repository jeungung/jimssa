-- 짐싸 스키마: Supabase 대시보드 > SQL Editor 에 붙여넣고 Run
-- (다시 실행해도 안전하도록 if not exists 사용)

create table if not exists luggage (
  id uuid primary key default gen_random_uuid(),
  label text not null,               -- 남편 대형1, 아내 비즈니스 등
  owner text not null default 'shared', -- shared / husband / wife
  type text not null default 'large',   -- large / business
  capacity_pt int not null default 40,  -- 부피 포인트 한도 (S1 M3 L6 XL10)
  max_kg numeric not null default 23,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'etc',   -- home / computer / personal / food / etc
  owner text not null default 'shared',   -- shared / husband / wife
  price int,
  qty int not null default 1,
  store text,
  url text,
  og_image text,
  og_title text,
  photos text[] not null default '{}',    -- Supabase Storage 공개 URL
  memo_md text,                           -- ChatGPT/Claude 답변 붙여넣기용 마크다운
  status text not null default 'todo',    -- todo / ordered / bought / skipped
  due_date date,
  volume text,                            -- S / M / L / XL
  weight_kg numeric,
  luggage_id uuid references luggage(id) on delete set null,
  tags text[] not null default '{}',      -- carry_on / customs_check
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_due_idx on items (due_date);
create index if not exists items_luggage_idx on items (luggage_id);

-- 앱 설정 (출국일, 마감일, 예산 등) : 한 줄짜리 테이블
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function touch_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

drop trigger if exists items_touch on items;
create trigger items_touch before update on items
  for each row execute function touch_updated_at();

-- 로그인한 사용자(부부 두 계정)만 읽고 쓸 수 있게
alter table items enable row level security;
alter table luggage enable row level security;
alter table settings enable row level security;

drop policy if exists "auth all" on items;
drop policy if exists "auth all" on luggage;
drop policy if exists "auth all" on settings;
create policy "auth all" on items for all to authenticated using (true) with check (true);
create policy "auth all" on luggage for all to authenticated using (true) with check (true);
create policy "auth all" on settings for all to authenticated using (true) with check (true);

-- 실시간 동기화
do $$ begin
  alter publication supabase_realtime add table items, luggage, settings;
exception when duplicate_object then null; end $$;

-- 사진 저장소 (공개 읽기, 로그인 사용자만 업로드/삭제)
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

drop policy if exists "photos upload" on storage.objects;
drop policy if exists "photos delete" on storage.objects;
create policy "photos upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos');
create policy "photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos');
