-- ROOT REVIEW ONLY. Additive to the already-installed FIFA account schemas.
-- Do not replay the account migration or run this against a different project.
begin;

-- Additive proposal for adigunfifa2027 only. Root must review existing schema/Storage
-- inventory and apply exact bytes; this file is NOT a replayable migration.
create table adigunfifa2027_private.native_projects (
  owner_id uuid not null default auth.uid() references adigunfifa2027_private.product_accounts(user_id) on delete cascade,
  id uuid not null,
  name text not null check (char_length(name) between 1 and 100 and name = btrim(name) and name !~ '[[:cntrl:]]'),
  revision bigint not null check (revision > 0),
  content jsonb not null check (jsonb_typeof(content) = 'object' and content->>'version' = '1' and octet_length(content::text) <= 1000000),
  updated_at timestamptz not null default statement_timestamp(),
  primary key (owner_id,id)
);
create index adigunfifa2027_native_projects_recent on adigunfifa2027_private.native_projects(owner_id,updated_at desc);
create table adigunfifa2027_private.profiles (
  owner_id uuid primary key default auth.uid() references adigunfifa2027_private.product_accounts(user_id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80 and display_name = btrim(display_name) and display_name !~ '[[:cntrl:]]'),
  avatar_path text check (avatar_path is null or avatar_path ~ ('^'||owner_id::text||'/avatar/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$')),
  revision bigint not null check (revision > 0),
  updated_at timestamptz not null default statement_timestamp()
);
alter table adigunfifa2027_private.native_projects enable row level security;
alter table adigunfifa2027_private.profiles enable row level security;
revoke all on adigunfifa2027_private.native_projects,adigunfifa2027_private.profiles from public,anon,authenticated;
grant select,insert,delete on adigunfifa2027_private.native_projects to authenticated;
grant update(name,revision,content,updated_at) on adigunfifa2027_private.native_projects to authenticated;
grant select,insert on adigunfifa2027_private.profiles to authenticated;
grant update(display_name,avatar_path,revision,updated_at) on adigunfifa2027_private.profiles to authenticated;
create policy adigunfifa2027_project_owner on adigunfifa2027_private.native_projects
  for all to authenticated
  using (owner_id=(select auth.uid()) and (select adigunfifa2027_private.has_verified_session()))
  with check (owner_id=(select auth.uid()) and (select adigunfifa2027_private.has_verified_session()));
create policy adigunfifa2027_profile_owner on adigunfifa2027_private.profiles
  for all to authenticated
  using (owner_id=(select auth.uid()) and (select adigunfifa2027_private.has_verified_session()))
  with check (owner_id=(select auth.uid()) and (select adigunfifa2027_private.has_verified_session()));

-- Only this narrowly privileged internal proof lookup uses SECURITY DEFINER.
-- Public APIs and data access remain SECURITY INVOKER and obey table RLS.
create function adigunfifa2027_private.authorize_private_rpc(worker_proof text)
returns boolean language sql stable security definer set search_path=''
as $$ select auth.uid() is not null
  and adigunfifa2027_private.has_verified_session()
  and adigunfifa2027_private.worker_is_authorized(worker_proof); $$;
revoke execute on function adigunfifa2027_private.authorize_private_rpc(text) from public,anon,authenticated;
grant execute on function adigunfifa2027_private.authorize_private_rpc(text) to authenticated;

create function public.adigunfifa2027_list_native_projects(worker_proof text)
returns table(id uuid,name text,revision bigint,updated_at timestamptz)
language plpgsql stable security invoker set search_path=''
as $$ begin
  if adigunfifa2027_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  return query select p.id,p.name,p.revision,p.updated_at from adigunfifa2027_private.native_projects p where p.owner_id=auth.uid() order by p.updated_at desc,p.id;
end; $$;
create function public.adigunfifa2027_read_native_project(worker_proof text,project_id uuid)
returns jsonb language plpgsql stable security invoker set search_path=''
as $$ declare saved jsonb; begin
  if adigunfifa2027_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  select p.content into saved from adigunfifa2027_private.native_projects p where p.owner_id=auth.uid() and p.id=project_id;
  return saved;
end; $$;
create function public.adigunfifa2027_save_native_project(worker_proof text,project_id uuid,expected_revision bigint,project_name text,native_content jsonb)
returns jsonb language plpgsql volatile security invoker set search_path=''
as $$ declare next_revision bigint; saved jsonb; begin
  if adigunfifa2027_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  if project_id is null or expected_revision is null or expected_revision < 0 or expected_revision >= 9007199254740991
    or project_name is null or char_length(project_name) not between 1 and 100 or project_name<>btrim(project_name) or project_name ~ '[[:cntrl:]]'
    or native_content is null or jsonb_typeof(native_content)<>'object' or native_content->>'version' is distinct from '1' then
    raise invalid_parameter_value using message='invalid-native-project'; end if;
  next_revision:=expected_revision+1;
  saved:=jsonb_set(native_content,'{project}',jsonb_build_object('id',project_id,'name',project_name,'revision',next_revision),true);
  if octet_length(saved::text)>1000000 then raise invalid_parameter_value using message='native-project-exceeds-1mb'; end if;
  if expected_revision=0 then
    begin insert into adigunfifa2027_private.native_projects(owner_id,id,name,revision,content) values(auth.uid(),project_id,project_name,next_revision,saved);
    exception when unique_violation then raise serialization_failure using message='project-revision-conflict'; end;
  else
    update adigunfifa2027_private.native_projects set name=project_name,revision=next_revision,content=saved,updated_at=statement_timestamp()
    where owner_id=auth.uid() and id=project_id and revision=expected_revision;
    if not found then raise serialization_failure using message='project-revision-conflict'; end if;
  end if;
  return saved;
end; $$;
create function public.adigunfifa2027_rename_native_project(worker_proof text,project_id uuid,expected_revision bigint,project_name text)
returns jsonb language plpgsql volatile security invoker set search_path=''
as $$ declare saved jsonb; begin
  if adigunfifa2027_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  select p.content into saved from adigunfifa2027_private.native_projects p where p.owner_id=auth.uid() and p.id=project_id;
  if saved is null then return null; end if;
  return public.adigunfifa2027_save_native_project(worker_proof,project_id,expected_revision,project_name,saved);
end; $$;
create function public.adigunfifa2027_delete_native_project(worker_proof text,project_id uuid,expected_revision bigint)
returns boolean language plpgsql volatile security invoker set search_path=''
as $$ begin
  if adigunfifa2027_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  delete from adigunfifa2027_private.native_projects where owner_id=auth.uid() and id=project_id and revision=expected_revision;
  return found;
end; $$;

-- Private Storage, never signed URLs or public object URLs. Downloads must use
-- the current provider JWT so logout/revocation immediately rechecks policies.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('adigunfifa2027-private-avatars','adigunfifa2027-private-avatars',false,262144,array['image/png','image/jpeg','image/webp']);
create function adigunfifa2027_private.owns_avatar(object_bucket text,object_name text,object_owner text)
returns boolean language sql stable security invoker set search_path=''
as $$ select object_bucket='adigunfifa2027-private-avatars' and (select adigunfifa2027_private.has_verified_session())
  and object_owner=(select auth.uid())::text
  and object_name ~ ('^'||(select auth.uid())::text||'/avatar/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$'); $$;
revoke execute on function adigunfifa2027_private.owns_avatar(text,text,text) from public,anon,authenticated;
grant execute on function adigunfifa2027_private.owns_avatar(text,text,text) to authenticated;
-- Restrictive guards stop an unrelated permissive Storage policy from granting
-- access to FIFA's bucket. They do not narrow any other product's bucket.
create policy adigunfifa2027_avatar_guard on storage.objects as restrictive for all to authenticated
  using (bucket_id<>'adigunfifa2027-private-avatars' or adigunfifa2027_private.owns_avatar(bucket_id,name,owner_id))
  with check (bucket_id<>'adigunfifa2027-private-avatars' or adigunfifa2027_private.owns_avatar(bucket_id,name,owner_id));
create policy adigunfifa2027_avatar_anon_guard on storage.objects as restrictive for all to anon
  using (bucket_id<>'adigunfifa2027-private-avatars') with check (bucket_id<>'adigunfifa2027-private-avatars');
create policy adigunfifa2027_avatar_owner on storage.objects for all to authenticated
  using (adigunfifa2027_private.owns_avatar(bucket_id,name,owner_id))
  with check (adigunfifa2027_private.owns_avatar(bucket_id,name,owner_id));

create function public.adigunfifa2027_read_profile(worker_proof text)
returns jsonb language plpgsql stable security invoker set search_path=''
as $$ declare result jsonb; begin
  if adigunfifa2027_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  select jsonb_build_object('displayName',p.display_name,'avatarPath',p.avatar_path,'revision',p.revision) into result from adigunfifa2027_private.profiles p where p.owner_id=auth.uid();
  return result;
end; $$;
create function public.adigunfifa2027_save_profile(worker_proof text,expected_revision bigint,profile_name text,avatar_object text)
returns jsonb language plpgsql volatile security invoker set search_path=''
as $$ declare next_revision bigint; begin
  if adigunfifa2027_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  if expected_revision is null or expected_revision<0 or expected_revision>=9007199254740991
    or profile_name is null or char_length(profile_name) not between 1 and 80 or profile_name<>btrim(profile_name) or profile_name ~ '[[:cntrl:]]' then
    raise invalid_parameter_value using message='invalid-profile'; end if;
  if avatar_object is not null and not exists(select 1 from storage.objects o where adigunfifa2027_private.owns_avatar(o.bucket_id,o.name,o.owner_id) and o.name=avatar_object) then
    raise insufficient_privilege using message='owned-avatar-required'; end if;
  next_revision:=expected_revision+1;
  if expected_revision=0 then
    begin insert into adigunfifa2027_private.profiles(owner_id,display_name,avatar_path,revision) values(auth.uid(),profile_name,avatar_object,next_revision);
    exception when unique_violation then raise serialization_failure using message='profile-revision-conflict'; end;
  else
    update adigunfifa2027_private.profiles set display_name=profile_name,avatar_path=avatar_object,revision=next_revision,updated_at=statement_timestamp()
    where owner_id=auth.uid() and revision=expected_revision;
    if not found then raise serialization_failure using message='profile-revision-conflict'; end if;
  end if;
  return jsonb_build_object('displayName',profile_name,'avatarPath',avatar_object,'revision',next_revision);
end; $$;

revoke execute on function public.adigunfifa2027_list_native_projects(text),public.adigunfifa2027_read_native_project(text,uuid),public.adigunfifa2027_save_native_project(text,uuid,bigint,text,jsonb),public.adigunfifa2027_rename_native_project(text,uuid,bigint,text),public.adigunfifa2027_delete_native_project(text,uuid,bigint),public.adigunfifa2027_read_profile(text),public.adigunfifa2027_save_profile(text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.adigunfifa2027_list_native_projects(text),public.adigunfifa2027_read_native_project(text,uuid),public.adigunfifa2027_save_native_project(text,uuid,bigint,text,jsonb),public.adigunfifa2027_rename_native_project(text,uuid,bigint,text),public.adigunfifa2027_delete_native_project(text,uuid,bigint),public.adigunfifa2027_read_profile(text),public.adigunfifa2027_save_profile(text,bigint,text,text) to authenticated;

-- Additive proposal for adigunfifa2027_preview only. Root must review existing schema/Storage
-- inventory and apply exact bytes; this file is NOT a replayable migration.
create table adigunfifa2027_preview_private.native_projects (
  owner_id uuid not null default auth.uid() references adigunfifa2027_preview_private.product_accounts(user_id) on delete cascade,
  id uuid not null,
  name text not null check (char_length(name) between 1 and 100 and name = btrim(name) and name !~ '[[:cntrl:]]'),
  revision bigint not null check (revision > 0),
  content jsonb not null check (jsonb_typeof(content) = 'object' and content->>'version' = '1' and octet_length(content::text) <= 1000000),
  updated_at timestamptz not null default statement_timestamp(),
  primary key (owner_id,id)
);
create index adigunfifa2027_preview_native_projects_recent on adigunfifa2027_preview_private.native_projects(owner_id,updated_at desc);
create table adigunfifa2027_preview_private.profiles (
  owner_id uuid primary key default auth.uid() references adigunfifa2027_preview_private.product_accounts(user_id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80 and display_name = btrim(display_name) and display_name !~ '[[:cntrl:]]'),
  avatar_path text check (avatar_path is null or avatar_path ~ ('^'||owner_id::text||'/avatar/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$')),
  revision bigint not null check (revision > 0),
  updated_at timestamptz not null default statement_timestamp()
);
alter table adigunfifa2027_preview_private.native_projects enable row level security;
alter table adigunfifa2027_preview_private.profiles enable row level security;
revoke all on adigunfifa2027_preview_private.native_projects,adigunfifa2027_preview_private.profiles from public,anon,authenticated;
grant select,insert,delete on adigunfifa2027_preview_private.native_projects to authenticated;
grant update(name,revision,content,updated_at) on adigunfifa2027_preview_private.native_projects to authenticated;
grant select,insert on adigunfifa2027_preview_private.profiles to authenticated;
grant update(display_name,avatar_path,revision,updated_at) on adigunfifa2027_preview_private.profiles to authenticated;
create policy adigunfifa2027_preview_project_owner on adigunfifa2027_preview_private.native_projects
  for all to authenticated
  using (owner_id=(select auth.uid()) and (select adigunfifa2027_preview_private.has_verified_session()))
  with check (owner_id=(select auth.uid()) and (select adigunfifa2027_preview_private.has_verified_session()));
create policy adigunfifa2027_preview_profile_owner on adigunfifa2027_preview_private.profiles
  for all to authenticated
  using (owner_id=(select auth.uid()) and (select adigunfifa2027_preview_private.has_verified_session()))
  with check (owner_id=(select auth.uid()) and (select adigunfifa2027_preview_private.has_verified_session()));

-- Only this narrowly privileged internal proof lookup uses SECURITY DEFINER.
-- Public APIs and data access remain SECURITY INVOKER and obey table RLS.
create function adigunfifa2027_preview_private.authorize_private_rpc(worker_proof text)
returns boolean language sql stable security definer set search_path=''
as $$ select auth.uid() is not null
  and adigunfifa2027_preview_private.has_verified_session()
  and adigunfifa2027_preview_private.worker_is_authorized(worker_proof); $$;
revoke execute on function adigunfifa2027_preview_private.authorize_private_rpc(text) from public,anon,authenticated;
grant execute on function adigunfifa2027_preview_private.authorize_private_rpc(text) to authenticated;

create function public.adigunfifa2027_preview_list_native_projects(worker_proof text)
returns table(id uuid,name text,revision bigint,updated_at timestamptz)
language plpgsql stable security invoker set search_path=''
as $$ begin
  if adigunfifa2027_preview_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  return query select p.id,p.name,p.revision,p.updated_at from adigunfifa2027_preview_private.native_projects p where p.owner_id=auth.uid() order by p.updated_at desc,p.id;
end; $$;
create function public.adigunfifa2027_preview_read_native_project(worker_proof text,project_id uuid)
returns jsonb language plpgsql stable security invoker set search_path=''
as $$ declare saved jsonb; begin
  if adigunfifa2027_preview_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  select p.content into saved from adigunfifa2027_preview_private.native_projects p where p.owner_id=auth.uid() and p.id=project_id;
  return saved;
end; $$;
create function public.adigunfifa2027_preview_save_native_project(worker_proof text,project_id uuid,expected_revision bigint,project_name text,native_content jsonb)
returns jsonb language plpgsql volatile security invoker set search_path=''
as $$ declare next_revision bigint; saved jsonb; begin
  if adigunfifa2027_preview_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  if project_id is null or expected_revision is null or expected_revision < 0 or expected_revision >= 9007199254740991
    or project_name is null or char_length(project_name) not between 1 and 100 or project_name<>btrim(project_name) or project_name ~ '[[:cntrl:]]'
    or native_content is null or jsonb_typeof(native_content)<>'object' or native_content->>'version' is distinct from '1' then
    raise invalid_parameter_value using message='invalid-native-project'; end if;
  next_revision:=expected_revision+1;
  saved:=jsonb_set(native_content,'{project}',jsonb_build_object('id',project_id,'name',project_name,'revision',next_revision),true);
  if octet_length(saved::text)>1000000 then raise invalid_parameter_value using message='native-project-exceeds-1mb'; end if;
  if expected_revision=0 then
    begin insert into adigunfifa2027_preview_private.native_projects(owner_id,id,name,revision,content) values(auth.uid(),project_id,project_name,next_revision,saved);
    exception when unique_violation then raise serialization_failure using message='project-revision-conflict'; end;
  else
    update adigunfifa2027_preview_private.native_projects set name=project_name,revision=next_revision,content=saved,updated_at=statement_timestamp()
    where owner_id=auth.uid() and id=project_id and revision=expected_revision;
    if not found then raise serialization_failure using message='project-revision-conflict'; end if;
  end if;
  return saved;
end; $$;
create function public.adigunfifa2027_preview_rename_native_project(worker_proof text,project_id uuid,expected_revision bigint,project_name text)
returns jsonb language plpgsql volatile security invoker set search_path=''
as $$ declare saved jsonb; begin
  if adigunfifa2027_preview_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  select p.content into saved from adigunfifa2027_preview_private.native_projects p where p.owner_id=auth.uid() and p.id=project_id;
  if saved is null then return null; end if;
  return public.adigunfifa2027_preview_save_native_project(worker_proof,project_id,expected_revision,project_name,saved);
end; $$;
create function public.adigunfifa2027_preview_delete_native_project(worker_proof text,project_id uuid,expected_revision bigint)
returns boolean language plpgsql volatile security invoker set search_path=''
as $$ begin
  if adigunfifa2027_preview_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  delete from adigunfifa2027_preview_private.native_projects where owner_id=auth.uid() and id=project_id and revision=expected_revision;
  return found;
end; $$;

-- Private Storage, never signed URLs or public object URLs. Downloads must use
-- the current provider JWT so logout/revocation immediately rechecks policies.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('adigunfifa2027-preview-private-avatars','adigunfifa2027-preview-private-avatars',false,262144,array['image/png','image/jpeg','image/webp']);
create function adigunfifa2027_preview_private.owns_avatar(object_bucket text,object_name text,object_owner text)
returns boolean language sql stable security invoker set search_path=''
as $$ select object_bucket='adigunfifa2027-preview-private-avatars' and (select adigunfifa2027_preview_private.has_verified_session())
  and object_owner=(select auth.uid())::text
  and object_name ~ ('^'||(select auth.uid())::text||'/avatar/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$'); $$;
revoke execute on function adigunfifa2027_preview_private.owns_avatar(text,text,text) from public,anon,authenticated;
grant execute on function adigunfifa2027_preview_private.owns_avatar(text,text,text) to authenticated;
-- Restrictive guards stop an unrelated permissive Storage policy from granting
-- access to FIFA's bucket. They do not narrow any other product's bucket.
create policy adigunfifa2027_preview_avatar_guard on storage.objects as restrictive for all to authenticated
  using (bucket_id<>'adigunfifa2027-preview-private-avatars' or adigunfifa2027_preview_private.owns_avatar(bucket_id,name,owner_id))
  with check (bucket_id<>'adigunfifa2027-preview-private-avatars' or adigunfifa2027_preview_private.owns_avatar(bucket_id,name,owner_id));
create policy adigunfifa2027_preview_avatar_anon_guard on storage.objects as restrictive for all to anon
  using (bucket_id<>'adigunfifa2027-preview-private-avatars') with check (bucket_id<>'adigunfifa2027-preview-private-avatars');
create policy adigunfifa2027_preview_avatar_owner on storage.objects for all to authenticated
  using (adigunfifa2027_preview_private.owns_avatar(bucket_id,name,owner_id))
  with check (adigunfifa2027_preview_private.owns_avatar(bucket_id,name,owner_id));

create function public.adigunfifa2027_preview_read_profile(worker_proof text)
returns jsonb language plpgsql stable security invoker set search_path=''
as $$ declare result jsonb; begin
  if adigunfifa2027_preview_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  select jsonb_build_object('displayName',p.display_name,'avatarPath',p.avatar_path,'revision',p.revision) into result from adigunfifa2027_preview_private.profiles p where p.owner_id=auth.uid();
  return result;
end; $$;
create function public.adigunfifa2027_preview_save_profile(worker_proof text,expected_revision bigint,profile_name text,avatar_object text)
returns jsonb language plpgsql volatile security invoker set search_path=''
as $$ declare next_revision bigint; begin
  if adigunfifa2027_preview_private.authorize_private_rpc(worker_proof) is not true then raise insufficient_privilege using message='verified-product-session-required'; end if;
  if expected_revision is null or expected_revision<0 or expected_revision>=9007199254740991
    or profile_name is null or char_length(profile_name) not between 1 and 80 or profile_name<>btrim(profile_name) or profile_name ~ '[[:cntrl:]]' then
    raise invalid_parameter_value using message='invalid-profile'; end if;
  if avatar_object is not null and not exists(select 1 from storage.objects o where adigunfifa2027_preview_private.owns_avatar(o.bucket_id,o.name,o.owner_id) and o.name=avatar_object) then
    raise insufficient_privilege using message='owned-avatar-required'; end if;
  next_revision:=expected_revision+1;
  if expected_revision=0 then
    begin insert into adigunfifa2027_preview_private.profiles(owner_id,display_name,avatar_path,revision) values(auth.uid(),profile_name,avatar_object,next_revision);
    exception when unique_violation then raise serialization_failure using message='profile-revision-conflict'; end;
  else
    update adigunfifa2027_preview_private.profiles set display_name=profile_name,avatar_path=avatar_object,revision=next_revision,updated_at=statement_timestamp()
    where owner_id=auth.uid() and revision=expected_revision;
    if not found then raise serialization_failure using message='profile-revision-conflict'; end if;
  end if;
  return jsonb_build_object('displayName',profile_name,'avatarPath',avatar_object,'revision',next_revision);
end; $$;

revoke execute on function public.adigunfifa2027_preview_list_native_projects(text),public.adigunfifa2027_preview_read_native_project(text,uuid),public.adigunfifa2027_preview_save_native_project(text,uuid,bigint,text,jsonb),public.adigunfifa2027_preview_rename_native_project(text,uuid,bigint,text),public.adigunfifa2027_preview_delete_native_project(text,uuid,bigint),public.adigunfifa2027_preview_read_profile(text),public.adigunfifa2027_preview_save_profile(text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.adigunfifa2027_preview_list_native_projects(text),public.adigunfifa2027_preview_read_native_project(text,uuid),public.adigunfifa2027_preview_save_native_project(text,uuid,bigint,text,jsonb),public.adigunfifa2027_preview_rename_native_project(text,uuid,bigint,text),public.adigunfifa2027_preview_delete_native_project(text,uuid,bigint),public.adigunfifa2027_preview_read_profile(text),public.adigunfifa2027_preview_save_profile(text,bigint,text,text) to authenticated;

commit;
