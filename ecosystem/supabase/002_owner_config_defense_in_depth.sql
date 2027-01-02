begin;
create policy tg_owner_config_deny_client on techgnomo_private.owner_config for all to anon, authenticated using (false) with check (false);
create unique index tg_owner_config_uid_idx on techgnomo_private.owner_config(uid);
commit;
