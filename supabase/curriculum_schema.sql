-- supabase/curriculum_schema.sql
-- Öğretmen paneli "Müfredat & Konu Takibi" (Faz 1) için gerekli veritabanı kurulumu.
--
-- NASIL ÇALIŞTIRILIR:
--   Supabase Dashboard > SQL Editor > New query > bu dosyanın tamamını yapıştır > Run.
--   (Bir kere çalıştırmak yeterlidir; tekrar çalıştırılabilir.)

-- 1) Sınıflara sınıf düzeyi (9-12) kolonu ekle.
alter table public.classes
  add column if not exists grade smallint;

-- 2) Sınıf bazlı konu ilerleme tablosu.
--    Her satır: bir sınıfın belirli bir konudaki durumunu tutar.
--    topic_key, uygulamadaki müfredat verisinden üretilen sabit bir anahtardır.
create table if not exists public.class_topic_progress (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  topic_key text not null,
  status text not null default 'done',  -- 'done' | 'in_progress' | 'missing'
  note text,
  updated_at timestamptz not null default now(),
  unique (class_id, topic_key)
);

create index if not exists class_topic_progress_class_idx
  on public.class_topic_progress (class_id);

-- 3) Row Level Security: öğretmen yalnızca kendi kayıtlarına erişebilir.
alter table public.class_topic_progress enable row level security;

drop policy if exists "ctp_select_own" on public.class_topic_progress;
create policy "ctp_select_own" on public.class_topic_progress
  for select using (auth.uid() = teacher_id);

drop policy if exists "ctp_insert_own" on public.class_topic_progress;
create policy "ctp_insert_own" on public.class_topic_progress
  for insert with check (auth.uid() = teacher_id);

drop policy if exists "ctp_update_own" on public.class_topic_progress;
create policy "ctp_update_own" on public.class_topic_progress
  for update using (auth.uid() = teacher_id) with check (auth.uid() = teacher_id);

drop policy if exists "ctp_delete_own" on public.class_topic_progress;
create policy "ctp_delete_own" on public.class_topic_progress
  for delete using (auth.uid() = teacher_id);
