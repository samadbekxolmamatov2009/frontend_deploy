-- ClassPay initial schema
-- Requires pgcrypto for gen_random_uuid()
create extension if not exists "pgcrypto";

-- ============================================================
-- profiles: one row per auth user
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- organizations: one workspace per learning center
-- ============================================================
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  phone text,
  currency text not null default 'UZS',
  language text not null default 'uz' check (language in ('uz', 'en')),
  plan text not null default 'free' check (plan in ('free', 'starter', 'pro')),
  monthly_tuition_default numeric(14, 2) not null default 0,
  reminder_template text not null default
    'Assalomu alaykum! Farzandingiz uchun ushbu oyda {amount} to''lov qoldig''i mavjud. Iltimos, to''lovni amalga oshirishingizni so''raymiz.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_organizations_owner on public.organizations (owner_id);

-- ============================================================
-- organization_members: staff access to a workspace
-- ============================================================
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index if not exists idx_org_members_user on public.organization_members (user_id);
create index if not exists idx_org_members_org on public.organization_members (organization_id);

-- ============================================================
-- groups
-- ============================================================
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  teacher_name text,
  subject text,
  monthly_tuition numeric(14, 2) not null default 0,
  schedule text,
  capacity integer,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_groups_org on public.groups (organization_id);
create index if not exists idx_groups_org_status on public.groups (organization_id, status);

-- ============================================================
-- students
-- ============================================================
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  full_name text not null,
  phone text,
  parent_name text,
  parent_phone text,
  monthly_tuition numeric(14, 2) not null default 0,
  enrollment_date date not null default current_date,
  status text not null default 'active' check (status in ('active', 'archived')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_students_org on public.students (organization_id);
create index if not exists idx_students_org_status on public.students (organization_id, status);
create index if not exists idx_students_name on public.students using gin (to_tsvector('simple', full_name));

-- ============================================================
-- group_students: many-to-many group membership
-- ============================================================
create table if not exists public.group_students (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (group_id, student_id)
);

create index if not exists idx_group_students_group on public.group_students (group_id);
create index if not exists idx_group_students_student on public.group_students (student_id);
create index if not exists idx_group_students_org on public.group_students (organization_id);

-- ============================================================
-- payment_periods: one row per student per month (e.g. 2026-01)
-- ============================================================
create table if not exists public.payment_periods (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  period text not null, -- 'YYYY-MM'
  tuition_amount numeric(14, 2) not null default 0,
  amount_paid numeric(14, 2) not null default 0,
  status text not null default 'unpaid' check (status in ('unpaid', 'partially_paid', 'paid')),
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, period)
);

create index if not exists idx_periods_org on public.payment_periods (organization_id);
create index if not exists idx_periods_org_period on public.payment_periods (organization_id, period);
create index if not exists idx_periods_student on public.payment_periods (student_id);
create index if not exists idx_periods_status on public.payment_periods (organization_id, status);

-- ============================================================
-- payments: append-only ledger of actual money received
-- ============================================================
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  payment_period_id uuid not null references public.payment_periods (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  payment_date date not null default current_date,
  payment_method text not null default 'cash' check (payment_method in ('cash', 'bank_transfer', 'card', 'other')),
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_payments_org on public.payments (organization_id);
create index if not exists idx_payments_student on public.payments (student_id);
create index if not exists idx_payments_period on public.payments (payment_period_id);
create index if not exists idx_payments_date on public.payments (organization_id, payment_date);

-- ============================================================
-- attendance
-- ============================================================
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  date date not null,
  status text not null default 'present' check (status in ('present', 'absent', 'late', 'excused')),
  marked_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, student_id, date)
);

create index if not exists idx_attendance_org on public.attendance (organization_id);
create index if not exists idx_attendance_group_date on public.attendance (group_id, date);
create index if not exists idx_attendance_student on public.attendance (student_id);

-- ============================================================
-- audit_logs
-- ============================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references public.profiles (id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_org on public.audit_logs (organization_id, created_at desc);
