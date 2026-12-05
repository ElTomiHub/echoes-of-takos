alter table public.takos_accounts
  add column recovery_email text,
  add column reset_token_hash text,
  add column reset_expires_at timestamptz,
  add column reset_requested_at timestamptz,
  add column credential_version integer not null default 0;

alter table public.takos_sessions
  add column credential_version integer not null default 0;

create unique index takos_accounts_reset_token on public.takos_accounts (reset_token_hash)
  where reset_token_hash is not null;

create function public.takos_issue_password_reset(login_name text, recovery_address text, token_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  update public.takos_accounts as a
  set reset_token_hash = token_hash,
      reset_expires_at = now() + interval '30 minutes',
      reset_requested_at = now()
  where a.login = login_name and a.recovery_email = recovery_address
    and (a.reset_requested_at is null or a.reset_requested_at <= now() - interval '10 minutes');
  return found;
end;
$$;

create function public.takos_finish_password_reset(token_hash text, new_salt text, new_secret text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  changed_account uuid;
begin
  update public.takos_accounts as a
  set salt = new_salt, secret = new_secret, credential_version = a.credential_version + 1,
      reset_token_hash = null, reset_expires_at = null
  where a.reset_token_hash = token_hash and a.reset_expires_at > clock_timestamp()
  returning a.id into changed_account;
  if changed_account is null then return false; end if;
  delete from public.takos_sessions where account_id = changed_account;
  return true;
end;
$$;

revoke execute on function public.takos_issue_password_reset(text, text, text),
  public.takos_finish_password_reset(text, text, text) from public, anon, authenticated;
grant execute on function public.takos_issue_password_reset(text, text, text),
  public.takos_finish_password_reset(text, text, text) to service_role;
