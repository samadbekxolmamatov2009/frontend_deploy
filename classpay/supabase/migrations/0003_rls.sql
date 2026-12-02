-- Row Level Security: every business table is scoped to the
-- caller's organization via organization_members. Nothing here
-- relies on frontend filtering.

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.groups enable row level security;
alter table public.students enable row level security;
alter table public.group_students enable row level security;
alter table public.payment_periods enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.audit_logs enable row level security;

-- ---------- profiles ----------
drop policy if exists "profiles_select_self_or_org" on public.profiles;
create policy "profiles_select_self_or_org" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1 from public.organization_members m1
      join public.organization_members m2 on m1.organization_id = m2.organization_id
      where m1.user_id = auth.uid() and m2.user_id = public.profiles.id
    )
  );

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid());

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert with check (id = auth.uid());

-- ---------- organizations ----------
drop policy if exists "organizations_select_member" on public.organizations;
create policy "organizations_select_member" on public.organizations
  for select using (public.is_org_member(id));

drop policy if exists "organizations_insert_owner" on public.organizations;
create policy "organizations_insert_owner" on public.organizations
  for insert with check (owner_id = auth.uid());

drop policy if exists "organizations_update_owner" on public.organizations;
create policy "organizations_update_owner" on public.organizations
  for update using (public.current_org_role(id) = 'owner');

-- ---------- organization_members ----------
drop policy if exists "org_members_select_member" on public.organization_members;
create policy "org_members_select_member" on public.organization_members
  for select using (public.is_org_member(organization_id));

drop policy if exists "org_members_insert_owner" on public.organization_members;
create policy "org_members_insert_owner" on public.organization_members
  for insert with check (
    user_id = auth.uid() or public.current_org_role(organization_id) = 'owner'
  );

drop policy if exists "org_members_delete_owner" on public.organization_members;
create policy "org_members_delete_owner" on public.organization_members
  for delete using (public.current_org_role(organization_id) = 'owner');

-- ---------- groups ----------
drop policy if exists "groups_select_member" on public.groups;
create policy "groups_select_member" on public.groups
  for select using (public.is_org_member(organization_id));

drop policy if exists "groups_insert_member" on public.groups;
create policy "groups_insert_member" on public.groups
  for insert with check (public.is_org_member(organization_id));

drop policy if exists "groups_update_member" on public.groups;
create policy "groups_update_member" on public.groups
  for update using (public.is_org_member(organization_id));

drop policy if exists "groups_delete_member" on public.groups;
create policy "groups_delete_member" on public.groups
  for delete using (public.is_org_member(organization_id));

-- ---------- students ----------
drop policy if exists "students_select_member" on public.students;
create policy "students_select_member" on public.students
  for select using (public.is_org_member(organization_id));

drop policy if exists "students_insert_member" on public.students;
create policy "students_insert_member" on public.students
  for insert with check (public.is_org_member(organization_id));

drop policy if exists "students_update_member" on public.students;
create policy "students_update_member" on public.students
  for update using (public.is_org_member(organization_id));

drop policy if exists "students_delete_member" on public.students;
create policy "students_delete_member" on public.students
  for delete using (public.is_org_member(organization_id));

-- ---------- group_students ----------
drop policy if exists "group_students_select_member" on public.group_students;
create policy "group_students_select_member" on public.group_students
  for select using (public.is_org_member(organization_id));

drop policy if exists "group_students_insert_member" on public.group_students;
create policy "group_students_insert_member" on public.group_students
  for insert with check (
    public.is_org_member(organization_id)
    and exists (select 1 from public.groups g where g.id = group_id and g.organization_id = group_students.organization_id)
    and exists (select 1 from public.students s where s.id = student_id and s.organization_id = group_students.organization_id)
  );

drop policy if exists "group_students_delete_member" on public.group_students;
create policy "group_students_delete_member" on public.group_students
  for delete using (public.is_org_member(organization_id));

-- ---------- payment_periods ----------
drop policy if exists "periods_select_member" on public.payment_periods;
create policy "periods_select_member" on public.payment_periods
  for select using (public.is_org_member(organization_id));

drop policy if exists "periods_insert_member" on public.payment_periods;
create policy "periods_insert_member" on public.payment_periods
  for insert with check (public.is_org_member(organization_id));

drop policy if exists "periods_update_member" on public.payment_periods;
create policy "periods_update_member" on public.payment_periods
  for update using (public.is_org_member(organization_id));

-- ---------- payments ----------
drop policy if exists "payments_select_member" on public.payments;
create policy "payments_select_member" on public.payments
  for select using (public.is_org_member(organization_id));

drop policy if exists "payments_insert_member" on public.payments;
create policy "payments_insert_member" on public.payments
  for insert with check (
    public.is_org_member(organization_id)
    and exists (
      select 1 from public.payment_periods p
      where p.id = payment_period_id and p.organization_id = payments.organization_id
    )
  );

drop policy if exists "payments_update_member" on public.payments;
create policy "payments_update_member" on public.payments
  for update using (public.is_org_member(organization_id));

drop policy if exists "payments_delete_member" on public.payments;
create policy "payments_delete_member" on public.payments
  for delete using (public.is_org_member(organization_id));

-- ---------- attendance ----------
drop policy if exists "attendance_select_member" on public.attendance;
create policy "attendance_select_member" on public.attendance
  for select using (public.is_org_member(organization_id));

drop policy if exists "attendance_insert_member" on public.attendance;
create policy "attendance_insert_member" on public.attendance
  for insert with check (public.is_org_member(organization_id));

drop policy if exists "attendance_update_member" on public.attendance;
create policy "attendance_update_member" on public.attendance
  for update using (public.is_org_member(organization_id));

drop policy if exists "attendance_delete_member" on public.attendance;
create policy "attendance_delete_member" on public.attendance
  for delete using (public.is_org_member(organization_id));

-- ---------- audit_logs ----------
drop policy if exists "audit_logs_select_member" on public.audit_logs;
create policy "audit_logs_select_member" on public.audit_logs
  for select using (public.is_org_member(organization_id));

-- audit_logs are written only by security-definer triggers; no
-- insert/update/delete policy is granted to regular clients.
