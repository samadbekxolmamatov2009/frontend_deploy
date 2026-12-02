-- ============================================================
-- updated_at helper
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_organizations_updated_at on public.organizations;
create trigger trg_organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_groups_updated_at on public.groups;
create trigger trg_groups_updated_at before update on public.groups
  for each row execute function public.set_updated_at();

drop trigger if exists trg_students_updated_at on public.students;
create trigger trg_students_updated_at before update on public.students
  for each row execute function public.set_updated_at();

drop trigger if exists trg_periods_updated_at on public.payment_periods;
create trigger trg_periods_updated_at before update on public.payment_periods
  for each row execute function public.set_updated_at();

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_attendance_updated_at on public.attendance;
create trigger trg_attendance_updated_at before update on public.attendance
  for each row execute function public.set_updated_at();

-- ============================================================
-- auto-create profile row when a new auth user signs up
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- membership helper (used by RLS policies) — security definer to
-- avoid recursive RLS checks on organization_members itself
-- ============================================================
create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.current_org_role(org_id uuid)
returns text
language sql
security definer set search_path = public
stable
as $$
  select role from public.organization_members
  where organization_id = org_id and user_id = auth.uid()
  limit 1;
$$;

-- ============================================================
-- recompute a payment_period's amount_paid + status from its
-- non-deleted payments. Called by payments trigger below.
-- ============================================================
create or replace function public.recompute_payment_period(p_period_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_total numeric(14, 2);
  v_tuition numeric(14, 2);
begin
  select coalesce(sum(amount), 0) into v_total
  from public.payments
  where payment_period_id = p_period_id and deleted_at is null;

  select tuition_amount into v_tuition
  from public.payment_periods where id = p_period_id;

  update public.payment_periods
  set
    amount_paid = v_total,
    status = case
      when v_total <= 0 then 'unpaid'
      when v_total < v_tuition then 'partially_paid'
      else 'paid'
    end
  where id = p_period_id;
end;
$$;

create or replace function public.trg_payments_recompute()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (tg_op = 'DELETE') then
    perform public.recompute_payment_period(old.payment_period_id);
    return old;
  end if;

  perform public.recompute_payment_period(new.payment_period_id);
  if (tg_op = 'UPDATE' and old.payment_period_id <> new.payment_period_id) then
    perform public.recompute_payment_period(old.payment_period_id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_payments_after_write on public.payments;
create trigger trg_payments_after_write
  after insert or update or delete on public.payments
  for each row execute function public.trg_payments_recompute();

-- ============================================================
-- audit log: automatically record payment updates/deletes
-- ============================================================
create or replace function public.trg_payments_audit()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (tg_op = 'UPDATE') then
    insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, before, after)
    values (new.organization_id, auth.uid(), 'payment_updated', 'payment', new.id, to_jsonb(old), to_jsonb(new));
    return new;
  elsif (tg_op = 'DELETE') then
    insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, before, after)
    values (old.organization_id, auth.uid(), 'payment_deleted', 'payment', old.id, to_jsonb(old), null);
    return old;
  else
    insert into public.audit_logs (organization_id, user_id, action, entity_type, entity_id, before, after)
    values (new.organization_id, auth.uid(), 'payment_recorded', 'payment', new.id, null, to_jsonb(new));
    return new;
  end if;
end;
$$;

drop trigger if exists trg_payments_audit_write on public.payments;
create trigger trg_payments_audit_write
  after insert or update or delete on public.payments
  for each row execute function public.trg_payments_audit();

-- ============================================================
-- get-or-create the payment_period row for a student/period,
-- snapshotting the student's current monthly_tuition.
-- ============================================================
create or replace function public.get_or_create_payment_period(p_student_id uuid, p_period text)
returns public.payment_periods
language plpgsql
security definer set search_path = public
as $$
declare
  v_org uuid;
  v_tuition numeric(14, 2);
  v_row public.payment_periods;
begin
  select organization_id, monthly_tuition into v_org, v_tuition
  from public.students where id = p_student_id;

  if v_org is null then
    raise exception 'student not found';
  end if;

  if not public.is_org_member(v_org) then
    raise exception 'not authorized for this organization';
  end if;

  insert into public.payment_periods (organization_id, student_id, period, tuition_amount)
  values (v_org, p_student_id, p_period, coalesce(v_tuition, 0))
  on conflict (student_id, period) do nothing;

  select * into v_row from public.payment_periods
  where student_id = p_student_id and period = p_period;

  return v_row;
end;
$$;

-- ============================================================
-- plan limits: block inserting more active students/groups than
-- the organization's plan allows. Enforced server-side so the
-- frontend cannot bypass it.
-- ============================================================
create or replace function public.enforce_student_limit()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_plan text;
  v_count integer;
  v_limit integer;
begin
  if new.status <> 'active' then
    return new;
  end if;

  select plan into v_plan from public.organizations where id = new.organization_id;

  select count(*) into v_count from public.students
  where organization_id = new.organization_id and status = 'active'
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  v_limit := case v_plan when 'starter' then 100 when 'pro' then 300 else 20 end;

  if v_count + 1 > v_limit then
    raise exception 'Student limit reached for the % plan (max %). Upgrade your plan to add more students.', v_plan, v_limit
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_students_limit on public.students;
create trigger trg_students_limit
  before insert or update of status on public.students
  for each row execute function public.enforce_student_limit();

create or replace function public.enforce_group_limit()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_plan text;
  v_count integer;
  v_limit integer;
begin
  if new.status <> 'active' then
    return new;
  end if;

  select plan into v_plan from public.organizations where id = new.organization_id;
  if v_plan <> 'free' then
    return new;
  end if;

  select count(*) into v_count from public.groups
  where organization_id = new.organization_id and status = 'active'
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  v_limit := 2;

  if v_count + 1 > v_limit then
    raise exception 'Group limit reached for the free plan (max %). Upgrade your plan to add more groups.', v_limit
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_groups_limit on public.groups;
create trigger trg_groups_limit
  before insert or update of status on public.groups
  for each row execute function public.enforce_group_limit();

-- ============================================================
-- create an organization + owner membership atomically (used by
-- the onboarding flow)
-- ============================================================
create or replace function public.create_organization(
  p_name text,
  p_owner_name text,
  p_phone text,
  p_currency text,
  p_language text
)
returns public.organizations
language plpgsql
security definer set search_path = public
as $$
declare
  v_org public.organizations;
begin
  update public.profiles
  set full_name = coalesce(nullif(p_owner_name, ''), full_name), phone = coalesce(nullif(p_phone, ''), phone)
  where id = auth.uid();

  insert into public.organizations (name, owner_id, phone, currency, language)
  values (p_name, auth.uid(), p_phone, coalesce(p_currency, 'UZS'), coalesce(p_language, 'uz'))
  returning * into v_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org.id, auth.uid(), 'owner');

  return v_org;
end;
$$;
