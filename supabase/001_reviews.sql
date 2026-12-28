-- Run once in Supabase SQL Editor. Rerunnable; does not replace or delete existing reviews.
begin;
create table if not exists public.ll_review_records (
 id uuid primary key default gen_random_uuid(),
 source text not null check (source in ('website','github')),
 reviewer_key text unique check (reviewer_key is null or length(reviewer_key)=64),
 token_hash text unique check (token_hash is null or length(token_hash)=64),
 expires_at timestamptz,
 status text not null default 'unverified' check (status in ('unverified','pending','approved','rejected','test')),
 rating int not null check (rating between 1 and 10),
 parts jsonb not null default '[]'::jsonb check (jsonb_typeof(parts)='array'),
 review_text text not null check (length(review_text) between 1 and 1500),
 display_name text not null check (length(display_name) between 1 and 200),
 role text not null default '' check (length(role)<=80),
 company text not null default '' check (length(company)<=80),
 product_version text not null default 'Not specified' check (length(product_version)<=64),
 usage text not null default 'not-specified' check (usage in ('not-specified','evaluation','development','staging','production')),
 github_handle text not null default '' check (length(github_handle)<=39),
 github_issue bigint unique check (github_issue is null or github_issue>0),
 github_updated_at timestamptz,
 created_at timestamptz not null default now(),
 verified_at timestamptz,
 published_at timestamptz,
 updated_at timestamptz not null default now(),
 moderation_reason text not null default '',
 public_reply text not null default '' check (length(public_reply)<=1000),
 sync_state text not null default 'none' check (sync_state in ('none','pending','busy','synced','failed')),
 sync_until timestamptz,
 sync_claim uuid,
 constraint ll_website_identity check (source<>'website' or reviewer_key is not null),
 constraint ll_approved_verified check (status <> 'approved' or verified_at is not null)
);
create index if not exists ll_review_records_status on public.ll_review_records(status,created_at desc);
create table if not exists public.ll_review_public (
 id uuid primary key,
 source text not null,
 rating int not null,
 parts jsonb not null,
 review_text text not null,
 display_name text not null,
 role text not null,
 company text not null,
 product_version text not null,
 usage text not null,
 github_handle text not null,
 github_issue bigint,
 published_at timestamptz not null,
 public_reply text not null
);
create index if not exists ll_review_public_order on public.ll_review_public(published_at desc,id desc);
create table if not exists public.ll_review_rate (
 bucket text not null, window_start timestamptz not null,
 hits int not null check (hits>0),
 primary key(bucket,window_start)
);
create table if not exists public.ll_review_audit (
 id bigint generated always as identity primary key,
 review_id uuid not null,
 actor uuid,
 action text not null,
 reason text not null default '',
 occurred_at timestamptz not null default now()
);
alter table public.ll_review_records enable row level security;
alter table public.ll_review_rate enable row level security;
alter table public.ll_review_audit enable row level security;
alter table public.ll_review_public enable row level security;
revoke all on public.ll_review_records,public.ll_review_rate,public.ll_review_audit,public.ll_review_public from public,anon,authenticated;
grant select on public.ll_review_public to anon,authenticated;
grant select,insert,update,delete on public.ll_review_records,public.ll_review_rate,public.ll_review_public,public.ll_review_audit to service_role;
grant usage,select on sequence public.ll_review_audit_id_seq to service_role;
drop policy if exists ll_review_public_read on public.ll_review_public;
create policy ll_review_public_read on public.ll_review_public for select to anon,authenticated using (true);
-- No private-table policy or grant for ordinary users. Only the published projection is readable.
create or replace function public.ll_review_project() returns trigger
language plpgsql set search_path=pg_catalog,public as $$
begin
 if tg_op='DELETE' then delete from public.ll_review_public where id=old.id; return old; end if;
 if new.status='approved' then
   insert into public.ll_review_public(id,source,rating,parts,review_text,display_name,role,company,product_version,usage,github_handle,github_issue,published_at,public_reply)
   values(new.id,new.source,new.rating,new.parts,new.review_text,new.display_name,new.role,new.company,new.product_version,new.usage,new.github_handle,new.github_issue,coalesce(new.published_at,now()),new.public_reply)
   on conflict(id) do update set source=excluded.source,rating=excluded.rating,parts=excluded.parts,review_text=excluded.review_text,
   display_name=excluded.display_name,role=excluded.role,company=excluded.company,product_version=excluded.product_version,
   usage=excluded.usage,github_handle=excluded.github_handle,github_issue=excluded.github_issue,published_at=excluded.published_at,public_reply=excluded.public_reply;
 else delete from public.ll_review_public where id=new.id;
 end if;
 return new;
end $$;
drop trigger if exists ll_review_projection on public.ll_review_records;
create trigger ll_review_projection after insert or update or delete on public.ll_review_records for each row execute function public.ll_review_project();

-- Atomic, shared rate limits across all Vercel instances.
create or replace function public.ll_review_throttle(p_bucket text,p_limit int,p_seconds int)
returns boolean language plpgsql set search_path=pg_catalog,public as $$
declare w timestamptz; n int;
begin
 if p_seconds not in (3600,86400) or p_limit not between 1 and 1000 or length(p_bucket)>150 then raise exception 'invalid bucket'; end if;
 w=to_timestamp(floor(extract(epoch from now())/p_seconds)*p_seconds);
 -- Bound storage; the active buckets remain unchanged.
 delete from public.ll_review_rate where window_start < now()-interval '2 days';
 insert into public.ll_review_rate(bucket,window_start,hits) values(p_bucket,w,1)
 on conflict(bucket,window_start) do update set hits=least(public.ll_review_rate.hits+1,1001)
 returning hits into n;
 return n<=p_limit;
end $$;

-- An unconfirmed submission is replaced only after a cooldown. Verified reviews cannot be overwritten.
create or replace function public.ll_review_reserve(p_key text,p_token text,p_ip text,p_review jsonb)
returns jsonb language plpgsql set search_path=pg_catalog,public as $$
declare oldrow public.ll_review_records%rowtype; rid uuid;
begin
 if not public.ll_review_throttle('submit:ip:'||p_ip,8,3600) then return '{"result":"rate"}'; end if;
 if not public.ll_review_throttle('submit:email:'||p_key,3,3600) then return '{"result":"rate"}'; end if;
 if not public.ll_review_throttle('submit:global',120,86400) then return '{"result":"rate"}'; end if;
 delete from public.ll_review_records where status='unverified' and expires_at<now()-interval '1 day';
 perform pg_advisory_xact_lock(hashtextextended(p_key,0));
 select * into oldrow from public.ll_review_records where reviewer_key=p_key;
 if found then
   if oldrow.status<>'unverified' or oldrow.created_at>now()-interval '3 minutes' then return '{"result":"unchanged"}'; end if;
   delete from public.ll_review_records where id=oldrow.id;
 end if;
 insert into public.ll_review_records(source,reviewer_key,token_hash,expires_at,rating,parts,review_text,display_name,role,company,product_version,usage,github_handle)
 values('website',p_key,p_token,now()+interval '7 days',(p_review->>'rating')::int,p_review->'parts',p_review->>'text',p_review->>'name',
 p_review->>'role',p_review->>'company',p_review->>'version',p_review->>'usage',p_review->>'github')
 returning id into rid;
 return jsonb_build_object('result','send','id',rid);
end $$;
create or replace function public.ll_review_confirm(p_token text,p_preview boolean)
returns jsonb language plpgsql set search_path=pg_catalog,public as $$
declare r public.ll_review_records%rowtype;
begin
 select * into r from public.ll_review_records where token_hash=p_token for update;
 if not found then return '{"result":"link"}'; end if;
 if r.expires_at<now() then return '{"result":"expired"}'; end if;
 if p_preview then return jsonb_build_object('result','show','rating',r.rating,'text',r.review_text,'who',concat_ws(', ',r.display_name,nullif(r.role,''),nullif(r.company,'')),'already',r.status<>'unverified'); end if;
 if r.status<>'unverified' then return '{"result":"already"}'; end if;
 update public.ll_review_records set status='pending',verified_at=now(),updated_at=now() where id=r.id;
 insert into public.ll_review_audit(review_id,action) values(r.id,'email-confirmed');
 return jsonb_build_object('result','pending','id',r.id);
end $$;

-- A moderation decision is the only website publication path. Tests are never publishable.
create or replace function public.ll_review_moderate(p_id uuid,p_actor uuid,p_action text,p_reason text,p_reply text)
returns jsonb language plpgsql set search_path=pg_catalog,public as $$
declare r public.ll_review_records%rowtype; target text;
begin
 select * into r from public.ll_review_records where id=p_id for update;
 if not found or r.status='unverified' or r.status='test' then return '{"result":"invalid"}'; end if;
 if r.sync_state='busy' and r.sync_until>now() then return '{"result":"busy"}'; end if;
 if p_action='approve' then target='approved';
 elsif p_action='reject' then target='rejected';
 elsif p_action='test' and r.status in ('pending','rejected') and r.github_issue is null then target='test';
 elsif p_action='reply' and r.status='approved' then target='approved';
 else return '{"result":"invalid"}'; end if;
 if p_action in ('reject','test') and (length(trim(p_reason))<3 or length(p_reason)>500) then return '{"result":"reason"}'; end if;
 if length(p_reply)>1000 then return '{"result":"invalid"}'; end if;
 update public.ll_review_records set status=target,moderation_reason=case when p_action='reply' then moderation_reason else p_reason end,
 public_reply=case when p_action='reply' then p_reply else public_reply end,
 published_at=case when target='approved' then coalesce(published_at,now()) else null end,updated_at=now(),
 sync_state=case when target='approved' or github_issue is not null then 'pending' else 'none' end,
 sync_until=null,sync_claim=null where id=p_id;
 insert into public.ll_review_audit(review_id,actor,action,reason) values(p_id,p_actor,p_action,p_reason);
 return '{"result":"ok"}';
end $$;
-- Claim external sync work with a bounded lease; an ambiguous GitHub create is reconciled by UUID marker.
create or replace function public.ll_review_claim(p_id uuid)
returns jsonb language plpgsql set search_path=pg_catalog,public as $$
declare r public.ll_review_records%rowtype;
begin
 update public.ll_review_records set sync_state='busy',sync_until=now()+interval '5 minutes',sync_claim=gen_random_uuid()
 where id=p_id and (sync_state in ('pending','failed') or (sync_state='busy' and sync_until<now()))
 returning * into r;
 if not found then return null; end if;
 return to_jsonb(r);
end $$;
create or replace function public.ll_review_finish(p_id uuid,p_claim uuid,p_success boolean,p_issue bigint)
returns boolean language plpgsql set search_path=pg_catalog,public as $$
begin
 update public.ll_review_records set sync_state=case when p_success then 'synced' else 'failed' end,
 github_issue=coalesce(p_issue,github_issue),sync_until=null,sync_claim=null,updated_at=now()
 where id=p_id and sync_claim=p_claim and sync_state='busy';
 return found;
end $$;

-- Native GitHub reviews enter the same private queue. Only trusted GitHub labels may publish them.
-- Ignore old events and never import a website mirror as a second review.
create or replace function public.ll_review_import(p_issue bigint,p_updated timestamptz,p_review jsonb,p_status text)
returns boolean language plpgsql set search_path=pg_catalog,public as $$
declare r public.ll_review_records%rowtype;
begin
 if p_status not in ('pending','approved','rejected') then raise exception 'invalid status'; end if;
 perform pg_advisory_xact_lock(p_issue);
 select * into r from public.ll_review_records where github_issue=p_issue for update;
 if found and (r.source<>'github' or (r.github_updated_at is not null and r.github_updated_at>p_updated) or (r.sync_state in ('pending','failed') or (r.sync_state='busy' and r.sync_until>now()))) then return false; end if;
 if p_review is null then
   if found then update public.ll_review_records set status='rejected',published_at=null,github_updated_at=p_updated,updated_at=now(),sync_state='synced' where id=r.id; return true; end if;
   return false;
 end if;
 insert into public.ll_review_records(source,github_issue,github_updated_at,status,rating,parts,review_text,display_name,role,company,product_version,usage,github_handle,verified_at,published_at,sync_state)
 values('github',p_issue,p_updated,p_status,(p_review->>'rating')::int,p_review->'parts',p_review->>'text',p_review->>'name',p_review->>'role',p_review->>'company',p_review->>'version',p_review->>'usage',p_review->>'github',now(),case when p_status='approved' then now() else null end,'synced')
 on conflict(github_issue) do update set github_updated_at=excluded.github_updated_at,status=excluded.status,rating=excluded.rating,parts=excluded.parts,review_text=excluded.review_text,display_name=excluded.display_name,role=excluded.role,company=excluded.company,product_version=excluded.product_version,usage=excluded.usage,github_handle=excluded.github_handle,published_at=case when excluded.status='approved' then coalesce(public.ll_review_records.published_at,now()) else null end,sync_state='synced',updated_at=now();
 return true;
end $$;
-- Explicit grants, including for RPC; do not allow anonymous calls to private functions.
do $$
declare f record;
begin
 for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('ll_review_project','ll_review_throttle','ll_review_reserve','ll_review_confirm','ll_review_moderate','ll_review_claim','ll_review_finish','ll_review_import') loop
   execute format('revoke all on function %s from public,anon,authenticated',f.signature);
   execute format('grant execute on function %s to service_role',f.signature);
 end loop;
end $$;
-- Realtime only broadcasts the approved projection (never email or unverified text).
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ll_review_public') then
   alter publication supabase_realtime add table public.ll_review_public;
 end if;
end $$;
commit;
