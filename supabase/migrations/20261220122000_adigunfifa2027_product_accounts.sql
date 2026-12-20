-- NEW FIFA product schemas. Proposal only: root review/apply required; no existing product schema is modified.
begin;
-- Product membership and completed sign-ins are written by the account service.
create schema adigunfifa2027_private;
revoke all on schema adigunfifa2027_private from public, anon, authenticated;

create table adigunfifa2027_private.product_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  login_email text not null unique check (login_email = lower(login_email)),
  password_hash text not null,
  email_verified_at timestamptz not null default now()
);

create table adigunfifa2027_private.verified_sessions (
  session_id uuid primary key references auth.sessions (id) on delete cascade,
  user_id uuid not null references adigunfifa2027_private.product_accounts (user_id) on delete cascade,
  verified_at timestamptz not null default now(),
  expires_at timestamptz not null,
  check (expires_at > verified_at)
);
create index adigunfifa2027_verified_sessions_user_id on adigunfifa2027_private.verified_sessions (user_id);

alter table adigunfifa2027_private.product_accounts enable row level security;
alter table adigunfifa2027_private.verified_sessions enable row level security;
revoke all on adigunfifa2027_private.product_accounts, adigunfifa2027_private.verified_sessions from public, anon, authenticated;

create function adigunfifa2027_private.has_verified_session()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from adigunfifa2027_private.verified_sessions as verified
      where verified.user_id = (select auth.uid())
        and verified.session_id::text = (select auth.jwt()->>'session_id')
        and verified.expires_at > statement_timestamp()
    );
$$;

create function public.adigunfifa2027_has_verified_product_session()
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select adigunfifa2027_private.has_verified_session();
$$;

revoke execute on function adigunfifa2027_private.has_verified_session() from public, anon, authenticated;
revoke execute on function public.adigunfifa2027_has_verified_product_session() from public, anon, authenticated;
grant usage on schema adigunfifa2027_private to authenticated;
grant execute on function adigunfifa2027_private.has_verified_session() to authenticated;
grant execute on function public.adigunfifa2027_has_verified_product_session() to authenticated;


create table adigunfifa2027_private.account_worker_key (
  singleton boolean primary key default true check (singleton),
  proof_hash bytea not null
);
alter table adigunfifa2027_private.account_worker_key enable row level security;
revoke all on adigunfifa2027_private.account_worker_key from public, anon, authenticated;

create function adigunfifa2027_private.worker_is_authorized(worker_proof text)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select length(worker_proof) = 72 and exists (
    select 1 from adigunfifa2027_private.account_worker_key
    where proof_hash = pg_catalog.sha256(pg_catalog.convert_to(worker_proof, 'UTF8'))
  );
$$;

create function adigunfifa2027_private.is_recent_email_otp(email_address text)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select auth.uid() is not null
    and auth.jwt()->>'is_anonymous' is distinct from 'true'
    and email_address = pg_catalog.lower(auth.jwt()->>'email')
    and exists (
      select 1 from pg_catalog.jsonb_array_elements(
        case when pg_catalog.jsonb_typeof(auth.jwt()->'amr') = 'array' then auth.jwt()->'amr' else '[]'::jsonb end
      ) as factor
      where factor->>'method' = 'otp'
        and case when pg_catalog.jsonb_typeof(factor->'timestamp') = 'number'
          then (factor->>'timestamp')::numeric between
            extract(epoch from statement_timestamp()) - 600 and extract(epoch from statement_timestamp()) + 30
          else false end
    );
$$;

create function adigunfifa2027_private.check_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare
  stored_hash text;
  candidate_hash text;
begin
  if adigunfifa2027_private.worker_is_authorized(worker_proof) is not true
    or email_address is null or length(email_address) > 254
    or password_proof is null or password_proof !~ '^[0-9a-f]{64}$' then
    return false;
  end if;
  select password_hash into stored_hash
  from adigunfifa2027_private.product_accounts where login_email = email_address;
  candidate_hash := extensions.crypt(password_proof, coalesce(stored_hash, extensions.gen_salt('bf', 12)));
  return stored_hash is not null and candidate_hash = stored_hash;
end;
$$;

create function adigunfifa2027_private.activate_product_account(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunfifa2027_private.worker_is_authorized(worker_proof) is not true
     or adigunfifa2027_private.is_recent_email_otp(email_address) is not true
     or length(email_address) > 254
     or password_proof is null or password_proof !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into adigunfifa2027_private.product_accounts (user_id, login_email, password_hash)
  values (auth.uid(), email_address, extensions.crypt(password_proof, extensions.gen_salt('bf', 12)))
  on conflict do nothing;
  return found;
end;
$$;

create function adigunfifa2027_private.verify_product_session(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunfifa2027_private.is_recent_email_otp(email_address) is not true
     or adigunfifa2027_private.check_product_password(worker_proof, email_address, password_proof) is not true
     or not exists (
       select 1 from adigunfifa2027_private.product_accounts where user_id = auth.uid() and login_email = email_address
     ) then
    return false;
  end if;

  insert into adigunfifa2027_private.verified_sessions (session_id, user_id, expires_at)
  select provider.id, provider.user_id, statement_timestamp() + interval '12 hours'
  from auth.sessions as provider
  where provider.id::text = auth.jwt()->>'session_id' and provider.user_id = auth.uid()
  on conflict (session_id) do nothing;
  return found;
end;
$$;

create function public.adigunfifa2027_check_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language sql stable security invoker set search_path = ''
as $$ select adigunfifa2027_private.check_product_password(worker_proof, email_address, password_proof); $$;

create function public.adigunfifa2027_activate_product_account(worker_proof text, email_address text, password_proof text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select adigunfifa2027_private.activate_product_account(worker_proof, email_address, password_proof); $$;

create function public.adigunfifa2027_verify_product_session(worker_proof text, email_address text, password_proof text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select adigunfifa2027_private.verify_product_session(worker_proof, email_address, password_proof); $$;

revoke execute on function adigunfifa2027_private.worker_is_authorized(text), adigunfifa2027_private.is_recent_email_otp(text)
  from public, anon, authenticated;
revoke execute on function adigunfifa2027_private.check_product_password(text,text,text),
  adigunfifa2027_private.activate_product_account(text,text,text),
  adigunfifa2027_private.verify_product_session(text,text,text),
  public.adigunfifa2027_check_product_password(text,text,text),
  public.adigunfifa2027_activate_product_account(text,text,text),
  public.adigunfifa2027_verify_product_session(text,text,text)
  from public, anon, authenticated;

grant usage on schema adigunfifa2027_private to anon;
grant execute on function adigunfifa2027_private.check_product_password(text,text,text),
  public.adigunfifa2027_check_product_password(text,text,text) to anon;
grant execute on function adigunfifa2027_private.activate_product_account(text,text,text),
  adigunfifa2027_private.verify_product_session(text,text,text),
  public.adigunfifa2027_activate_product_account(text,text,text),
  public.adigunfifa2027_verify_product_session(text,text,text) to authenticated;


create function adigunfifa2027_private.reset_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
declare
  subject_id uuid := auth.uid();
begin
  if adigunfifa2027_private.worker_is_authorized(worker_proof) is not true
     or adigunfifa2027_private.is_recent_email_otp(email_address) is not true
     or length(email_address) > 254
     or password_proof is null or password_proof !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  update adigunfifa2027_private.product_accounts
  set password_hash = extensions.crypt(password_proof, extensions.gen_salt('bf', 12))
  where user_id = subject_id and login_email = email_address;
  if not found then return false; end if;

  delete from adigunfifa2027_private.verified_sessions where user_id = subject_id;
  return true;
end;
$$;

create or replace function adigunfifa2027_private.verify_product_session(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunfifa2027_private.worker_is_authorized(worker_proof) is not true
     or adigunfifa2027_private.is_recent_email_otp(email_address) is not true then
    return false;
  end if;

  -- Serialize new sign-ins with password recovery for this product account.
  perform 1 from adigunfifa2027_private.product_accounts
  where user_id = auth.uid() and login_email = email_address for update;
  if not found or adigunfifa2027_private.check_product_password(worker_proof, email_address, password_proof) is not true then
    return false;
  end if;

  insert into adigunfifa2027_private.verified_sessions (session_id, user_id, expires_at)
  select provider.id, provider.user_id, statement_timestamp() + interval '12 hours'
  from auth.sessions as provider
  where provider.id::text = auth.jwt()->>'session_id' and provider.user_id = auth.uid()
  on conflict (session_id) do nothing;
  return found;
end;
$$;

create function public.adigunfifa2027_reset_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select adigunfifa2027_private.reset_product_password(worker_proof, email_address, password_proof); $$;

revoke execute on function adigunfifa2027_private.reset_product_password(text,text,text),
  public.adigunfifa2027_reset_product_password(text,text,text) from public, anon, authenticated;
grant execute on function adigunfifa2027_private.reset_product_password(text,text,text),
  public.adigunfifa2027_reset_product_password(text,text,text) to authenticated;

-- Product membership and completed sign-ins are written by the account service.
create schema adigunfifa2027_preview_private;
revoke all on schema adigunfifa2027_preview_private from public, anon, authenticated;

create table adigunfifa2027_preview_private.product_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  login_email text not null unique check (login_email = lower(login_email)),
  password_hash text not null,
  email_verified_at timestamptz not null default now()
);

create table adigunfifa2027_preview_private.verified_sessions (
  session_id uuid primary key references auth.sessions (id) on delete cascade,
  user_id uuid not null references adigunfifa2027_preview_private.product_accounts (user_id) on delete cascade,
  verified_at timestamptz not null default now(),
  expires_at timestamptz not null,
  check (expires_at > verified_at)
);
create index adigunfifa2027_preview_verified_sessions_user_id on adigunfifa2027_preview_private.verified_sessions (user_id);

alter table adigunfifa2027_preview_private.product_accounts enable row level security;
alter table adigunfifa2027_preview_private.verified_sessions enable row level security;
revoke all on adigunfifa2027_preview_private.product_accounts, adigunfifa2027_preview_private.verified_sessions from public, anon, authenticated;

create function adigunfifa2027_preview_private.has_verified_session()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from adigunfifa2027_preview_private.verified_sessions as verified
      where verified.user_id = (select auth.uid())
        and verified.session_id::text = (select auth.jwt()->>'session_id')
        and verified.expires_at > statement_timestamp()
    );
$$;

create function public.adigunfifa2027_preview_has_verified_product_session()
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select adigunfifa2027_preview_private.has_verified_session();
$$;

revoke execute on function adigunfifa2027_preview_private.has_verified_session() from public, anon, authenticated;
revoke execute on function public.adigunfifa2027_preview_has_verified_product_session() from public, anon, authenticated;
grant usage on schema adigunfifa2027_preview_private to authenticated;
grant execute on function adigunfifa2027_preview_private.has_verified_session() to authenticated;
grant execute on function public.adigunfifa2027_preview_has_verified_product_session() to authenticated;


create table adigunfifa2027_preview_private.account_worker_key (
  singleton boolean primary key default true check (singleton),
  proof_hash bytea not null
);
alter table adigunfifa2027_preview_private.account_worker_key enable row level security;
revoke all on adigunfifa2027_preview_private.account_worker_key from public, anon, authenticated;

create function adigunfifa2027_preview_private.worker_is_authorized(worker_proof text)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select length(worker_proof) = 72 and exists (
    select 1 from adigunfifa2027_preview_private.account_worker_key
    where proof_hash = pg_catalog.sha256(pg_catalog.convert_to(worker_proof, 'UTF8'))
  );
$$;

create function adigunfifa2027_preview_private.is_recent_email_otp(email_address text)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select auth.uid() is not null
    and auth.jwt()->>'is_anonymous' is distinct from 'true'
    and email_address = pg_catalog.lower(auth.jwt()->>'email')
    and exists (
      select 1 from pg_catalog.jsonb_array_elements(
        case when pg_catalog.jsonb_typeof(auth.jwt()->'amr') = 'array' then auth.jwt()->'amr' else '[]'::jsonb end
      ) as factor
      where factor->>'method' = 'otp'
        and case when pg_catalog.jsonb_typeof(factor->'timestamp') = 'number'
          then (factor->>'timestamp')::numeric between
            extract(epoch from statement_timestamp()) - 600 and extract(epoch from statement_timestamp()) + 30
          else false end
    );
$$;

create function adigunfifa2027_preview_private.check_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare
  stored_hash text;
  candidate_hash text;
begin
  if adigunfifa2027_preview_private.worker_is_authorized(worker_proof) is not true
    or email_address is null or length(email_address) > 254
    or password_proof is null or password_proof !~ '^[0-9a-f]{64}$' then
    return false;
  end if;
  select password_hash into stored_hash
  from adigunfifa2027_preview_private.product_accounts where login_email = email_address;
  candidate_hash := extensions.crypt(password_proof, coalesce(stored_hash, extensions.gen_salt('bf', 12)));
  return stored_hash is not null and candidate_hash = stored_hash;
end;
$$;

create function adigunfifa2027_preview_private.activate_product_account(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunfifa2027_preview_private.worker_is_authorized(worker_proof) is not true
     or adigunfifa2027_preview_private.is_recent_email_otp(email_address) is not true
     or length(email_address) > 254
     or password_proof is null or password_proof !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into adigunfifa2027_preview_private.product_accounts (user_id, login_email, password_hash)
  values (auth.uid(), email_address, extensions.crypt(password_proof, extensions.gen_salt('bf', 12)))
  on conflict do nothing;
  return found;
end;
$$;

create function adigunfifa2027_preview_private.verify_product_session(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunfifa2027_preview_private.is_recent_email_otp(email_address) is not true
     or adigunfifa2027_preview_private.check_product_password(worker_proof, email_address, password_proof) is not true
     or not exists (
       select 1 from adigunfifa2027_preview_private.product_accounts where user_id = auth.uid() and login_email = email_address
     ) then
    return false;
  end if;

  insert into adigunfifa2027_preview_private.verified_sessions (session_id, user_id, expires_at)
  select provider.id, provider.user_id, statement_timestamp() + interval '12 hours'
  from auth.sessions as provider
  where provider.id::text = auth.jwt()->>'session_id' and provider.user_id = auth.uid()
  on conflict (session_id) do nothing;
  return found;
end;
$$;

create function public.adigunfifa2027_preview_check_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language sql stable security invoker set search_path = ''
as $$ select adigunfifa2027_preview_private.check_product_password(worker_proof, email_address, password_proof); $$;

create function public.adigunfifa2027_preview_activate_product_account(worker_proof text, email_address text, password_proof text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select adigunfifa2027_preview_private.activate_product_account(worker_proof, email_address, password_proof); $$;

create function public.adigunfifa2027_preview_verify_product_session(worker_proof text, email_address text, password_proof text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select adigunfifa2027_preview_private.verify_product_session(worker_proof, email_address, password_proof); $$;

revoke execute on function adigunfifa2027_preview_private.worker_is_authorized(text), adigunfifa2027_preview_private.is_recent_email_otp(text)
  from public, anon, authenticated;
revoke execute on function adigunfifa2027_preview_private.check_product_password(text,text,text),
  adigunfifa2027_preview_private.activate_product_account(text,text,text),
  adigunfifa2027_preview_private.verify_product_session(text,text,text),
  public.adigunfifa2027_preview_check_product_password(text,text,text),
  public.adigunfifa2027_preview_activate_product_account(text,text,text),
  public.adigunfifa2027_preview_verify_product_session(text,text,text)
  from public, anon, authenticated;

grant usage on schema adigunfifa2027_preview_private to anon;
grant execute on function adigunfifa2027_preview_private.check_product_password(text,text,text),
  public.adigunfifa2027_preview_check_product_password(text,text,text) to anon;
grant execute on function adigunfifa2027_preview_private.activate_product_account(text,text,text),
  adigunfifa2027_preview_private.verify_product_session(text,text,text),
  public.adigunfifa2027_preview_activate_product_account(text,text,text),
  public.adigunfifa2027_preview_verify_product_session(text,text,text) to authenticated;


create function adigunfifa2027_preview_private.reset_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
declare
  subject_id uuid := auth.uid();
begin
  if adigunfifa2027_preview_private.worker_is_authorized(worker_proof) is not true
     or adigunfifa2027_preview_private.is_recent_email_otp(email_address) is not true
     or length(email_address) > 254
     or password_proof is null or password_proof !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  update adigunfifa2027_preview_private.product_accounts
  set password_hash = extensions.crypt(password_proof, extensions.gen_salt('bf', 12))
  where user_id = subject_id and login_email = email_address;
  if not found then return false; end if;

  delete from adigunfifa2027_preview_private.verified_sessions where user_id = subject_id;
  return true;
end;
$$;

create or replace function adigunfifa2027_preview_private.verify_product_session(worker_proof text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunfifa2027_preview_private.worker_is_authorized(worker_proof) is not true
     or adigunfifa2027_preview_private.is_recent_email_otp(email_address) is not true then
    return false;
  end if;

  -- Serialize new sign-ins with password recovery for this product account.
  perform 1 from adigunfifa2027_preview_private.product_accounts
  where user_id = auth.uid() and login_email = email_address for update;
  if not found or adigunfifa2027_preview_private.check_product_password(worker_proof, email_address, password_proof) is not true then
    return false;
  end if;

  insert into adigunfifa2027_preview_private.verified_sessions (session_id, user_id, expires_at)
  select provider.id, provider.user_id, statement_timestamp() + interval '12 hours'
  from auth.sessions as provider
  where provider.id::text = auth.jwt()->>'session_id' and provider.user_id = auth.uid()
  on conflict (session_id) do nothing;
  return found;
end;
$$;

create function public.adigunfifa2027_preview_reset_product_password(worker_proof text, email_address text, password_proof text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select adigunfifa2027_preview_private.reset_product_password(worker_proof, email_address, password_proof); $$;

revoke execute on function adigunfifa2027_preview_private.reset_product_password(text,text,text),
  public.adigunfifa2027_preview_reset_product_password(text,text,text) from public, anon, authenticated;
grant execute on function adigunfifa2027_preview_private.reset_product_password(text,text,text),
  public.adigunfifa2027_preview_reset_product_password(text,text,text) to authenticated;

do $migration$
declare prefix text;ns text;
begin
 foreach prefix in array array['adigunfifa2027','adigunfifa2027_preview'] loop
  ns:=prefix||'_private';if to_regclass(format('%I.verified_sessions',ns)) is null then continue;end if;
  execute format($definition$create or replace function %I.has_verified_session() returns boolean language sql stable security definer set search_path='' as $body$
   select auth.uid() is not null and auth.jwt()->>'is_anonymous' is distinct from 'true'
    and case when jsonb_typeof(auth.jwt()->'exp')='number' then (auth.jwt()->>'exp')::numeric>extract(epoch from statement_timestamp()) else false end
    and exists(select 1 from %I.verified_sessions verified join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id join auth.users person on person.id=verified.user_id where verified.user_id=auth.uid() and verified.session_id::text=auth.jwt()->>'session_id' and verified.expires_at>statement_timestamp() and (provider.not_after is null or provider.not_after>statement_timestamp()) and person.email_confirmed_at is not null)
   $body$$definition$,ns,ns);
  execute format($definition$create function public.%I() returns boolean language plpgsql volatile security definer set search_path='' as $body$
   begin delete from %I.verified_sessions where user_id=auth.uid() and session_id::text=auth.jwt()->>'session_id';return found;end
   $body$$definition$,prefix||'_revoke_product_session',ns);
  execute format('revoke execute on function public.%I() from public,anon,authenticated',prefix||'_revoke_product_session');
  execute format('grant execute on function public.%I() to authenticated',prefix||'_revoke_product_session');
 end loop;
end$migration$;

commit;
