-- Disposable PostgreSQL only. Original account fixtures are applied first.
-- Storage schema here is a SQL policy fixture, not the hosted Storage service.
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,owner_id text,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;
-- Deliberately broad pre-existing policies exercise the new restrictive guards.
create policy existing_shared_authenticated on storage.objects for all to authenticated using(true) with check(true);
create policy existing_shared_anon on storage.objects for all to anon using(true) with check(true);
insert into storage.buckets values('unrelated-existing-bucket','unrelated-existing-bucket',false,null,null);
insert into storage.objects(bucket_id,name,owner_id) values('unrelated-existing-bucket','shared-fixture','unrelated');
\i /work/development/proposals/fifa-private-projects-profile.sql
select set_config('request.jwt.claims',jsonb_build_object('sub','11111111-1111-4111-8111-111111111111','email','a@example.test','session_id','33333333-3333-4333-8333-333333333333','exp',extract(epoch from now())+3600,'amr',jsonb_build_array(jsonb_build_object('method','otp','timestamp',extract(epoch from now()))))::text,false);
set role authenticated;
do $$ declare saved jsonb; begin
 assert public.adigunfifa2027_verify_product_session(repeat('p',72),'a@example.test',repeat('c',64));
 saved:=public.adigunfifa2027_save_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555',0,'Ìrìn ⚽','{"version":1,"career":[],"nativeSentinel":"preserve exact native content"}');
 assert saved->'project'->>'name'='Ìrìn ⚽' and saved->'project'->>'revision'='1';
 assert saved->>'nativeSentinel'='preserve exact native content';
 assert (select count(*) from public.adigunfifa2027_list_native_projects(repeat('p',72)))=1;
 begin perform public.adigunfifa2027_save_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555',0,'Stale','{"version":1}'); raise exception 'stale overwrite accepted'; exception when serialization_failure then null;end;
 saved:=public.adigunfifa2027_rename_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555',1,'Renamed ⚽');
 assert saved->'project'->>'revision'='2' and saved->>'nativeSentinel'='preserve exact native content';
 begin update adigunfifa2027_private.native_projects set owner_id='22222222-2222-4222-8222-222222222222'; raise exception 'owner reassignment granted';exception when insufficient_privilege then null;end;
 begin perform public.adigunfifa2027_read_native_project('invalid-proof','55555555-5555-4555-8555-555555555555');raise exception 'untrusted RPC proof accepted';exception when insufficient_privilege then null;end;
 insert into storage.objects(bucket_id,name,owner_id) values('adigunfifa2027-private-avatars','11111111-1111-4111-8111-111111111111/avatar/66666666-6666-4666-8666-666666666666.png','11111111-1111-4111-8111-111111111111');
 saved:=public.adigunfifa2027_save_profile(repeat('p',72),0,'Player A','11111111-1111-4111-8111-111111111111/avatar/66666666-6666-4666-8666-666666666666.png');
 assert saved->>'displayName'='Player A' and saved->>'revision'='1';
 begin perform public.adigunfifa2027_save_profile(repeat('p',72),0,'Stale',null);raise exception 'profile conflict accepted';exception when serialization_failure then null;end;
 begin perform public.adigunfifa2027_preview_list_native_projects(repeat('v',72));raise exception 'production session granted preview membership';exception when insufficient_privilege then null;end;
 assert (select count(*) from storage.objects where bucket_id='unrelated-existing-bucket')=1,'unrelated Storage policy changed';
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('sub','22222222-2222-4222-8222-222222222222','email','b@example.test','session_id','44444444-4444-4444-8444-444444444444','exp',extract(epoch from now())+3600,'amr',jsonb_build_array(jsonb_build_object('method','otp','timestamp',extract(epoch from now()))))::text,false);
set role authenticated;
do $$ begin
 assert public.adigunfifa2027_verify_product_session(repeat('p',72),'b@example.test',repeat('b',64));
 assert (select count(*) from public.adigunfifa2027_list_native_projects(repeat('p',72)))=0;
 assert public.adigunfifa2027_read_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555') is null;
 assert public.adigunfifa2027_rename_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555',2,'B tries A') is null;
 assert not public.adigunfifa2027_delete_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555',2);
 begin perform public.adigunfifa2027_save_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555',2,'B tries update','{"version":1}');raise exception 'B overwrote A';exception when serialization_failure then null;end;
 assert public.adigunfifa2027_read_profile(repeat('p',72)) is null;
 assert (select count(*) from storage.objects where bucket_id='adigunfifa2027-private-avatars')=0,'broad existing policy leaked avatar';
 begin insert into storage.objects(bucket_id,name,owner_id) values('adigunfifa2027-private-avatars','11111111-1111-4111-8111-111111111111/avatar/77777777-7777-4777-8777-777777777777.png','11111111-1111-4111-8111-111111111111');raise exception 'B uploaded into A folder';exception when insufficient_privilege then null;end;
 begin perform public.adigunfifa2027_save_profile(repeat('p',72),0,'Player B','11111111-1111-4111-8111-111111111111/avatar/66666666-6666-4666-8666-666666666666.png');raise exception 'B selected A avatar';exception when insufficient_privilege then null;end;
 assert not has_table_privilege('authenticated','adigunfifa2027_private.native_projects','TRUNCATE');
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('sub','11111111-1111-4111-8111-111111111111','email','a@example.test','session_id','33333333-3333-4333-8333-333333333333','exp',extract(epoch from now())+3600,'amr',jsonb_build_array(jsonb_build_object('method','otp','timestamp',extract(epoch from now()))))::text,false);
set role authenticated;
do $$ declare saved jsonb;begin
 assert (public.adigunfifa2027_read_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555')->'project'->>'name')='Renamed ⚽';
 assert public.adigunfifa2027_preview_activate_product_account(repeat('v',72),'a@example.test',repeat('d',64));
 assert public.adigunfifa2027_preview_verify_product_session(repeat('v',72),'a@example.test',repeat('d',64));
 assert (select count(*) from public.adigunfifa2027_preview_list_native_projects(repeat('v',72)))=0;
 saved:=public.adigunfifa2027_preview_save_native_project(repeat('v',72),'55555555-5555-4555-8555-555555555555',0,'Preview only','{"version":1}');
 assert saved->'project'->>'name'='Preview only';
 assert public.adigunfifa2027_read_native_project(repeat('p',72),'55555555-5555-4555-8555-555555555555')->'project'->>'name'='Renamed ⚽';
 assert public.adigunfifa2027_revoke_product_session();
 begin perform public.adigunfifa2027_list_native_projects(repeat('p',72));raise exception 'revoked RPC accepted';exception when insufficient_privilege then null;end;
 assert (select count(*) from adigunfifa2027_private.native_projects)=0,'revoked direct RLS read accepted';
 assert (select count(*) from storage.objects where bucket_id='adigunfifa2027-private-avatars')=0,'revoked avatar read accepted';
end $$;
reset role;
select set_config('request.jwt.claims','{}',false);
set role authenticated;
do $$begin
 assert (select count(*) from adigunfifa2027_private.native_projects)=0,'authenticated role alone is not authority';
 begin perform public.adigunfifa2027_read_profile(repeat('p',72));raise exception 'role-only profile accepted';exception when insufficient_privilege then null;end;
end$$;
reset role;
set role anon;
do $$begin
 assert not has_function_privilege('anon','public.adigunfifa2027_list_native_projects(text)','EXECUTE');
 assert not has_table_privilege('anon','adigunfifa2027_private.native_projects','SELECT');
 assert (select count(*) from storage.objects where bucket_id='adigunfifa2027-private-avatars')=0,'existing anonymous policy leaked FIFA avatar';
 assert (select count(*) from storage.objects where bucket_id='unrelated-existing-bucket')=1,'unrelated anonymous policy changed';
end$$;
reset role;
select 'PASS: actual PostgreSQL own native CRUD/revisions/profile and restrictive Storage policy predicates; hosted binary Storage/API remains untested' as result;
