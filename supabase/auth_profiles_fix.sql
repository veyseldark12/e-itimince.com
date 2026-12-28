-- supabase/auth_profiles_fix.sql
-- Kayıt ol (Sign Up) ve Profil oluşturma sorununu çözen SQL.
-- Supabase Dashboard > SQL Editor > New query > çalıştır.

-- 1) Yeni kullanıcı kaydında profiles satırını otomatik oluştur
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(new.email, '@', 1)
    ),
    'student'
  )
  on conflict (id) do update
    set email = excluded.email,
        name = coalesce(nullif(public.profiles.name, ''), excluded.name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2) Eksik kalmış kullanıcıları tamamla
insert into public.profiles (id, email, name, role)
select
  u.id,
  u.email,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    split_part(u.email, '@', 1)
  ),
  'student'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- 3) RLS politikaları
alter table public.profiles enable row level security;

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id and role = 'student');

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- Öğretmen: sınıfındaki öğrencileri görüntüleyebilir
drop policy if exists "profiles_select_teacher_own_class" on public.profiles;
create policy "profiles_select_teacher_own_class" on public.profiles
  for select using (
    exists (
      select 1 from public.classes c
      where c.id = class_id
        and c.teacher_id = auth.uid()
    )
  );

-- Öğretmen: sınıfındaki öğrencilerin class_id'ni güncelleyebilir
-- USING: eski class_id null veya zaten öğretmenin sınıfında olabilir
-- WITH CHECK: yeni class_id öğretmenin sınıfına ait olmalı
drop policy if exists "profiles_update_teacher_own_class" on public.profiles;
create policy "profiles_update_teacher_own_class" on public.profiles
  for update using (
    class_id IS NULL OR
    exists (
      select 1 from public.classes c
      where c.id = class_id
        and c.teacher_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.classes c
      where c.id = class_id
        and c.teacher_id = auth.uid()
    )
  );

-- Öğretmen: kendi sınıflarını görüntüleyebilir
drop policy if exists "classes_select_teacher_own" on public.classes;
create policy "classes_select_teacher_own" on public.classes
  for select using (auth.uid() = teacher_id);

-- Öğretmen: yeni sınıf oluşturabilir
drop policy if exists "classes_insert_teacher_own" on public.classes;
create policy "classes_insert_teacher_own" on public.classes
  for insert with check (auth.uid() = teacher_id);

-- Öğretmen: emaile göre herhangi bir öğrenci profilini arayabilir (sınıfa ekleme için)
drop policy if exists "profiles_select_teacher_lookup" on public.profiles;
create policy "profiles_select_teacher_lookup" on public.profiles
  for select using (
    role = 'student' AND
    exists (
      select 1 from public.classes c
      where c.teacher_id = auth.uid()
    )
  );

-- Öğretmen: sınıfındaki öğrencilerin test verilerini ve tercih listesini görüntüleyebilir
drop policy if exists "student_data_select_teacher_own_class" on public.student_data;
create policy "student_data_select_teacher_own_class" on public.student_data
  for select using (
    exists (
      select 1 from public.profiles p
      join public.classes c on c.id = p.class_id
      where p.id = student_id
        and c.teacher_id = auth.uid()
    )
  );

-- Öğretmen: kendi koçluk notlarına erişebilir
drop policy if exists "teacher_notes_teacher_own" on public.teacher_notes;
create policy "teacher_notes_teacher_own" on public.teacher_notes
  for all using (auth.uid() = teacher_id)
  with check (auth.uid() = teacher_id);

-- Öğretmen: sınıf duyuruları için öğrenci notlarına ekleyebilir
drop policy if exists "student_notes_insert_teacher" on public.student_notes;
create policy "student_notes_insert_teacher" on public.student_notes
  for insert with check (
    exists (
      select 1 from public.profiles p
      join public.classes c on c.id = p.class_id
      where p.id = student_id
        and c.teacher_id = auth.uid()
    )
  );

-- Öğrenci: kendi notlarını görüntüleyebilir
drop policy if exists "student_notes_select_own" on public.student_notes;
create policy "student_notes_select_own" on public.student_notes
  for select using (auth.uid() = student_id);
