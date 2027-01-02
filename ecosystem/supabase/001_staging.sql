-- TechGnomo isolated staging ONLY. No public registration or public access.
-- Apply to a NEW empty Supabase project, never to an existing application.
begin;
create schema techgnomo_private;
revoke all on schema techgnomo_private from public, anon, authenticated;
grant usage on schema techgnomo_private to authenticated;
create table techgnomo_private.owner_config (
 singleton boolean primary key default true check(singleton),
 uid uuid not null references auth.users(id),
 email text not null check(email=lower(email))
);
alter table techgnomo_private.owner_config enable row level security;
revoke all on techgnomo_private.owner_config from public, anon, authenticated;
-- Closed by default: no owner until an administrator binds one verified account.
create function techgnomo_private.owner_allowed() returns boolean
language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from techgnomo_private.owner_config c
  join auth.users u on u.id=c.uid
  join auth.sessions s on s.user_id=u.id and s.id::text=auth.jwt()->>'session_id'
  where c.uid=auth.uid() and lower(u.email)=c.email
    and lower(auth.jwt()->>'email')=c.email
    and u.email_confirmed_at is not null
    and (u.banned_until is null or u.banned_until<=now())
    and (s.not_after is null or s.not_after>now())
 );
$$;
revoke all on function techgnomo_private.owner_allowed() from public, anon;
grant execute on function techgnomo_private.owner_allowed() to authenticated;
create function public.tg_owner_status() returns boolean
language sql stable security invoker set search_path='' as $$ select techgnomo_private.owner_allowed(); $$;
revoke all on function public.tg_owner_status() from public, anon;
grant execute on function public.tg_owner_status() to authenticated;
create sequence techgnomo_private.revisions;
create table public.tg_documents (
 collection text not null check(collection in ('drafts','draftVersions','inventoryItems','inventoryTransactions','mediaAssets','publishedContent','publishedTastings','uniqueSlugs')),
 id text not null check(id ~ '^[a-zA-Z0-9_-]{1,200}$'),
 revision bigint not null default nextval('techgnomo_private.revisions'),
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<=350000),
 primary key(collection,id),
 constraint published_projection check (collection not in ('publishedContent','publishedTastings') or
  body - array['id','section','type','slug','category','tags','copies','imageId','alt','projectStatus','technologies','externalUrl','wine','notes','notesByLocale','publishedAt','illustrative'] = '{}'::jsonb)
);
alter table public.tg_documents enable row level security;
revoke all on public.tg_documents from public, anon, authenticated;
grant select on public.tg_documents to authenticated;
create policy tg_owner_read on public.tg_documents for select to authenticated using ((select techgnomo_private.owner_allowed()));
-- Only the transaction RPC writes. All commands check the verified account, then
-- serialize against one staging transaction lock and compare every read revision.
create function techgnomo_private.apply_changes(reads jsonb,writes jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare r jsonb; w jsonb; current_revision bigint; current_body jsonb; part text; keys text[];
begin
 if not techgnomo_private.owner_allowed() then raise exception 'Access denied' using errcode='42501'; end if;
 if jsonb_typeof(reads)<>'array' or jsonb_typeof(writes)<>'array' or jsonb_array_length(reads)>100 or jsonb_array_length(writes)>100 then raise exception 'Invalid transaction'; end if;
 perform pg_advisory_xact_lock(728101281);
 for r in select value from jsonb_array_elements(reads) loop
  select revision into current_revision from public.tg_documents where collection=r->>'collection' and id=r->>'id';
  if current_revision is distinct from (r->>'revision')::bigint then raise exception 'Concurrent update' using errcode='40001'; end if;
 end loop;
 for w in select value from jsonb_array_elements(writes) loop
  if w->>'collection' not in ('drafts','draftVersions','inventoryItems','inventoryTransactions','mediaAssets','publishedContent','publishedTastings','uniqueSlugs') or (w->>'id') !~ '^[a-zA-Z0-9_-]{1,200}$' then raise exception 'Invalid document'; end if;
  if w->>'op'='delete' then
   delete from public.tg_documents where collection=w->>'collection' and id=w->>'id';
  elsif w->>'op'='set' then
   insert into public.tg_documents(collection,id,body) values(w->>'collection',w->>'id',w->'body')
    on conflict(collection,id) do update set body=excluded.body, revision=nextval('techgnomo_private.revisions');
  elsif w->>'op'='update' then
   select body into current_body from public.tg_documents where collection=w->>'collection' and id=w->>'id';
   if not found then raise exception 'Record not found'; end if;
   for part in select jsonb_object_keys(w->'body') loop
    keys=string_to_array(part,'.');
    if part !~ '^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)*$' or keys && array['__proto__','constructor','prototype'] then raise exception 'Invalid field'; end if;
    if array_length(keys,1)>1 and jsonb_typeof(current_body #> keys[1:array_length(keys,1)-1]) is distinct from 'object' then raise exception 'Invalid field parent'; end if;
    current_body=jsonb_set(current_body,keys,w->'body'->part,true);
   end loop;
   update public.tg_documents set body=current_body,revision=nextval('techgnomo_private.revisions') where collection=w->>'collection' and id=w->>'id';
  else raise exception 'Invalid write'; end if;
 end loop;
end;
$$;
revoke all on function techgnomo_private.apply_changes(jsonb,jsonb) from public, anon;
grant execute on function techgnomo_private.apply_changes(jsonb,jsonb) to authenticated;
-- The exposed endpoint is invoker-only; privileged code lives in a private schema.
create function public.tg_apply(reads jsonb,writes jsonb) returns void
language sql security invoker set search_path='' as $$
 select techgnomo_private.apply_changes(reads,writes);
$$;
revoke all on function public.tg_apply(jsonb,jsonb) from public, anon;
grant execute on function public.tg_apply(jsonb,jsonb) to authenticated;
-- A private bucket with a hard per-image limit and no anonymous policies.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('techgnomo-private','techgnomo-private',false,1000000,array['image/webp']);
create policy tg_storage_read on storage.objects for select to authenticated
 using(bucket_id='techgnomo-private' and name ~ '^private/[0-9a-f-]{36}\.webp$' and (select techgnomo_private.owner_allowed()));
create policy tg_storage_insert on storage.objects for insert to authenticated
 with check(bucket_id='techgnomo-private' and name ~ '^private/[0-9a-f-]{36}\.webp$' and (select techgnomo_private.owner_allowed()));
create policy tg_storage_delete on storage.objects for delete to authenticated
 using(bucket_id='techgnomo-private' and name ~ '^private/[0-9a-f-]{36}\.webp$' and (select techgnomo_private.owner_allowed()));
commit;
