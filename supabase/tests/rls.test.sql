-- Run against a disposable Supabase test database after setup.sql,
-- admin-features.sql, projects.sql, ai-features.sql, and stage-three.sql.
begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(29);

insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'rls-user-a@example.invalid', '{}'::jsonb, '{}'::jsonb),
  ('00000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'rls-admin@example.invalid', '{}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

update public.profiles
set role = 'admin'
where id = '00000000-0000-0000-0000-000000000002';

insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
values (
  '00000000-0000-0000-0000-000000000004',
  '00000000-0000-0000-0000-000000000002',
  'rls-test-admin-totp',
  'totp',
  'verified',
  now(),
  now(),
  'test-secret'
)
on conflict (id) do nothing;

insert into public.templates (id, name, tag, description, category, visual, art, scenes, is_published)
values
  ('rls-test-published', 'RLS published test', 'TEST', '', 'studio', 'visual-memory', 'art-3', '[]'::jsonb, true),
  ('rls-test-private', 'RLS private test', 'TEST', '', 'studio', 'visual-memory', 'art-3', '[]'::jsonb, false)
on conflict (id) do update set is_published = excluded.is_published;

insert into public.projects (id, user_id, name, template_id, scenes)
values (
  '00000000-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000002',
  'RLS test project',
  'rls-test-published',
  '[]'::jsonb
)
on conflict (id) do nothing;

set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-published'), 1, 'anonymous users can read a published template');
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-private'), 0, 'anonymous users cannot read an unpublished template');

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select extensions.is((select count(*)::integer from public.profiles where id = '00000000-0000-0000-0000-000000000001'), 1, 'users can read their own profile');
select extensions.is((select count(*)::integer from public.profiles where id = '00000000-0000-0000-0000-000000000002'), 0, 'users cannot read another profile');
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-published'), 1, 'signed-in users can read published templates');
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-private'), 0, 'non-admin users cannot read unpublished templates');
select extensions.lives_ok(
  $$insert into public.templates (id, name, tag, description, category, visual, art, scenes, is_published, owner_id, author_name)
    values ('rls-test-community', 'Community template', 'COMMUNITY', 'Shared safely', 'studio', 'visual-memory', 'art-3',
      '[{"kicker":"K","title":"T","caption":"C","duration":3}]'::jsonb, true, auth.uid(), 'Test member')$$,
  'signed-in users can immediately publish a bounded community template'
);
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-community'), 1, 'community owners can read their published template');
select extensions.throws_ok(
  $$insert into public.templates (id, name, tag, category, visual, art, scenes, is_published, owner_id)
    values ('rls-test-spoof', 'Spoofed owner', 'TEST', 'studio', 'visual-memory', 'art-3', '[{}]'::jsonb, true,
      '00000000-0000-0000-0000-000000000002')$$,
  '42501',
  null,
  'users cannot publish a community template for another account'
);
select extensions.throws_ok(
  $$insert into public.templates (id, name, tag, category, visual, art, scenes, is_published, owner_id)
    values ('rls-test-unpublished-community', 'Private community', 'TEST', 'studio', 'visual-memory', 'art-3', '[{}]'::jsonb, false, auth.uid())$$,
  '42501',
  null,
  'community submissions must be immediately public'
);
set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-community'), 1, 'community templates are visible to anonymous visitors immediately');
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select extensions.is((select count(*)::integer from public.projects where id = '00000000-0000-0000-0000-000000000003'), 0, 'users cannot read another user project');
select extensions.throws_ok(
  $$insert into public.templates (id, name, tag, category, visual, art, scenes) values ('rls-test-forbidden', 'Forbidden', 'TEST', 'studio', 'visual-memory', 'art-3', '[]'::jsonb)$$,
  '42501',
  null,
  'non-admin users cannot create templates'
);
select extensions.ok(
  not has_function_privilege('anon', 'public.reserve_ai_quota()', 'EXECUTE'),
  'anonymous users cannot reserve AI quota'
);
select extensions.ok(
  has_function_privilege('authenticated', 'public.reserve_ai_quota()', 'EXECUTE'),
  'signed-in users can reserve AI quota'
);
select extensions.ok(
  not has_function_privilege('authenticated', 'public.settle_ai_quota(uuid,boolean)', 'EXECUTE'),
  'authenticated users cannot refund quota directly'
);
select extensions.ok(
  has_function_privilege('service_role', 'public.settle_ai_quota(uuid,boolean)', 'EXECUTE'),
  'only the service role can settle quota reservations'
);

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal1","amr":[{"method":"password"}]}', true);
select extensions.is(public.is_current_user_admin(), false, 'admin at aal1 is not authorized for admin operations');
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-private'), 0, 'admins at aal1 cannot read unpublished templates');
select extensions.throws_ok(
  $$insert into public.templates (id, name, tag, category, visual, art, scenes) values ('rls-test-aal1-created', 'AAL1 template', 'TEST', 'studio', 'visual-memory', 'art-3', '[]'::jsonb)$$,
  '42501',
  null,
  'admins at aal1 cannot create templates'
);
select extensions.is((select count(*)::integer from public.admin_list_users()), 0, 'admins at aal1 cannot list accounts');
select extensions.throws_ok(
  $$select public.admin_set_user_role('00000000-0000-0000-0000-000000000001', 'admin')$$,
  '42501',
  null,
  'admins at aal1 cannot change roles'
);

select set_config('request.jwt.claims', '{"aal":"aal2","amr":[{"method":"totp"}]}', true);

reset role;
delete from auth.mfa_factors
where id = '00000000-0000-0000-0000-000000000004';

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal2","amr":[{"method":"totp"}]}', true);
select extensions.is(public.is_current_user_admin(), false, 'aal2 without a verified TOTP factor is not authorized');

reset role;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
values (
  '00000000-0000-0000-0000-000000000004',
  '00000000-0000-0000-0000-000000000002',
  'rls-test-admin-totp',
  'totp',
  'verified',
  now(),
  now(),
  'test-secret'
)
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"aal":"aal2","amr":[{"method":"webauthn"}]}', true);
select extensions.is(public.is_current_user_admin(), false, 'aal2 from a non-TOTP factor is not authorized');

select set_config('request.jwt.claims', '{"aal":"aal2","amr":[{"method":"totp"}]}', true);
select extensions.is(public.is_current_user_admin(), true, 'admin with a verified aal2 TOTP session is authorized');
select extensions.is((select count(*)::integer from public.templates where id = 'rls-test-private'), 1, 'admins can read unpublished templates');
select extensions.lives_ok(
  $$insert into public.templates (id, name, tag, category, visual, art, scenes) values ('rls-test-admin-created', 'Admin template', 'TEST', 'studio', 'visual-memory', 'art-3', '[]'::jsonb)$$,
  'admins can create templates'
);
select extensions.ok((select count(*) >= 2 from public.admin_list_users()), 'admins with aal2 can list accounts');
select extensions.lives_ok(
  $$select public.admin_set_user_role('00000000-0000-0000-0000-000000000001', 'admin')$$,
  'admins with aal2 can change roles'
);

reset role;
select * from extensions.finish();
rollback;
