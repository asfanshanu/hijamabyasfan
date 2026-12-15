-- Hijama by Shanu: tables, admin-only access, and safe public booking.
-- Safe to run on an empty project or on top of 20260712000000_init_schema.sql.

-- ---------------------------------------------------------------------------
-- 1. Tables (no-ops when they already exist)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.services (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text not null,
  cta_label text not null,
  display_order integer default 0 not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.availability_slots (
  id uuid default gen_random_uuid() primary key,
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  status text default 'available' not null check (status in ('available', 'reserved', 'booked', 'unavailable')),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint start_time_before_end_time check (start_time < end_time),
  constraint unique_slot_time unique (appointment_date, start_time)
);

create table if not exists public.appointments (
  id uuid default gen_random_uuid() primary key,
  full_name text not null,
  phone_number text not null,
  age integer check (age >= 12 and age <= 100),
  appointment_slot_id uuid references public.availability_slots(id) on delete restrict,
  session_note text,
  status text default 'pending' not null check (status in ('pending', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'declined')),
  admin_note text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.faqs (
  id uuid default gen_random_uuid() primary key,
  question text not null,
  answer text not null,
  display_order integer default 0 not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.certifications (
  id uuid default gen_random_uuid() primary key,
  certificate_name text not null,
  issuing_organisation text not null,
  certification_year integer not null,
  certificate_image_url text not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz default now() not null
);

-- ---------------------------------------------------------------------------
-- 2. A slot can be requested again once its request is declined or cancelled
-- ---------------------------------------------------------------------------
alter table public.appointments drop constraint if exists unique_appointment_slot;
create unique index if not exists appointments_one_active_per_slot
  on public.appointments (appointment_slot_id)
  where status in ('pending', 'confirmed', 'rescheduled', 'completed');
create index if not exists appointments_slot_idx on public.appointments (appointment_slot_id);
create index if not exists appointments_status_idx on public.appointments (status);
create index if not exists appointments_phone_idx on public.appointments (phone_number);

-- ---------------------------------------------------------------------------
-- 3. Admin check: only users listed in admin_profiles are admins
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_profiles where id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Row level security: public reads what the website shows, admins do the rest
-- ---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('admin_profiles', 'services', 'availability_slots', 'appointments', 'faqs', 'certifications', 'site_settings')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.admin_profiles enable row level security;
alter table public.services enable row level security;
alter table public.availability_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.faqs enable row level security;
alter table public.certifications enable row level security;
alter table public.site_settings enable row level security;

create policy "Admins read own profile" on public.admin_profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Public reads active services" on public.services
  for select to anon, authenticated using (is_active);
create policy "Admins manage services" on public.services
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads open slots" on public.availability_slots
  for select to anon, authenticated using (status = 'available');
create policy "Admins manage slots" on public.availability_slots
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- No public policy on appointments: visitors book through request_appointment() only.
create policy "Admins manage appointments" on public.appointments
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads active faqs" on public.faqs
  for select to anon, authenticated using (is_active);
create policy "Admins manage faqs" on public.faqs
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads active certifications" on public.certifications
  for select to anon, authenticated using (is_active);
create policy "Admins manage certifications" on public.certifications
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads site settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Admins manage site settings" on public.site_settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- 5. updated_at
-- ---------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['admin_profiles', 'services', 'availability_slots', 'appointments', 'faqs', 'certifications', 'site_settings']
  loop
    execute format('drop trigger if exists set_%s_updated_at on public.%I', t, t);
    execute format('create trigger set_%s_updated_at before update on public.%I for each row execute function public.handle_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Slot status follows its appointment
--    pending -> reserved; confirmed/rescheduled/completed -> booked;
--    declined/cancelled -> available. Moving an appointment frees the old slot.
--    Slots the admin closed ('unavailable') are never reopened.
-- ---------------------------------------------------------------------------
drop trigger if exists on_appointment_status_update on public.appointments;
drop function if exists public.sync_slot_status_on_appointment_confirm();

create or replace function public.sync_slot_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and old.appointment_slot_id is not null
     and old.appointment_slot_id is distinct from new.appointment_slot_id then
    update public.availability_slots set status = 'available'
    where id = old.appointment_slot_id and status in ('reserved', 'booked');
  end if;

  if new.appointment_slot_id is null then
    return new;
  end if;

  if new.status = 'pending' then
    update public.availability_slots set status = 'reserved'
    where id = new.appointment_slot_id and status = 'available';
  elsif new.status in ('confirmed', 'rescheduled', 'completed') then
    update public.availability_slots set status = 'booked'
    where id = new.appointment_slot_id and status in ('available', 'reserved');
  elsif new.status in ('declined', 'cancelled') then
    update public.availability_slots set status = 'available'
    where id = new.appointment_slot_id and status in ('reserved', 'booked');
  end if;

  return new;
end;
$$;
revoke all on function public.sync_slot_status() from public, anon, authenticated;

drop trigger if exists sync_slot_status on public.appointments;
create trigger sync_slot_status
  after insert or update of status, appointment_slot_id on public.appointments
  for each row execute function public.sync_slot_status();

-- ---------------------------------------------------------------------------
-- 7. Public booking: validates input, locks the slot, then creates the request
-- ---------------------------------------------------------------------------
create or replace function public.request_appointment(
  p_slot_id uuid,
  p_full_name text,
  p_phone text,
  p_age integer default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slot public.availability_slots;
  v_id uuid;
  v_name text := btrim(coalesce(p_full_name, ''));
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'INVALID_NAME' using errcode = '22023';
  end if;
  if coalesce(p_phone, '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'INVALID_PHONE' using errcode = '22023';
  end if;
  if p_age is not null and (p_age < 12 or p_age > 100) then
    raise exception 'INVALID_AGE' using errcode = '22023';
  end if;
  if char_length(coalesce(v_note, '')) > 300 then
    raise exception 'NOTE_TOO_LONG' using errcode = '22023';
  end if;

  select * into v_slot from public.availability_slots where id = p_slot_id for update;
  if not found
     or v_slot.status <> 'available'
     or v_slot.appointment_date < (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  -- Stops one number from holding many slots with fake requests.
  if (select count(*) from public.appointments where phone_number = p_phone and status = 'pending') >= 2 then
    raise exception 'TOO_MANY_PENDING' using errcode = 'P0001';
  end if;

  insert into public.appointments (full_name, phone_number, age, appointment_slot_id, session_note, status)
  values (v_name, p_phone, p_age, p_slot_id, v_note, 'pending')
  returning id into v_id;

  return v_id;
end;
$$;
revoke all on function public.request_appointment(uuid, text, text, integer, text) from public;
grant execute on function public.request_appointment(uuid, text, text, integer, text) to anon, authenticated;
