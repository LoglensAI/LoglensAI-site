-- Upgrade after 001_reviews.sql; transactional, safe to re-run.
-- Do not mark any email as verified unless it actually was confirmed.
begin;
alter table public.ll_review_records drop constraint if exists ll_approved_verified;
alter table public.ll_review_public add column if not exists email_verified boolean not null default false;
create or replace function public.ll_review_project() returns trigger
language plpgsql set search_path=pg_catalog,public as $$
begin
 if tg_op='DELETE' then delete from public.ll_review_public where id=old.id; return old; end if;
 if new.status='approved' then
   insert into public.ll_review_public(id,source,rating,parts,review_text,display_name,role,company,product_version,usage,github_handle,github_issue,published_at,public_reply,email_verified)
   values(new.id,new.source,new.rating,new.parts,new.review_text,new.display_name,new.role,new.company,new.product_version,new.usage,new.github_handle,new.github_issue,coalesce(new.published_at,now()),new.public_reply,(new.source='website' and new.verified_at is not null))
   on conflict(id) do update set source=excluded.source,rating=excluded.rating,parts=excluded.parts,review_text=excluded.review_text,
   display_name=excluded.display_name,role=excluded.role,company=excluded.company,product_version=excluded.product_version,
   usage=excluded.usage,github_handle=excluded.github_handle,github_issue=excluded.github_issue,published_at=excluded.published_at,public_reply=excluded.public_reply,email_verified=excluded.email_verified;
 else delete from public.ll_review_public where id=new.id;
 end if;
 return new;
end $$;

update public.ll_review_public p
set email_verified=(r.source='website' and r.verified_at is not null)
from public.ll_review_records r where r.id=p.id;
-- Previously submitted reviews had a private-until-approved notice.
-- Make them available in the admin Pending tab without requiring an email click.
with moved as (
 update public.ll_review_records
 set status='pending',token_hash=null,expires_at=null,updated_at=now()
 where status='unverified'
 returning id
)
insert into public.ll_review_audit(review_id,action,reason)
select id,'legacy-pending','Email confirmation no longer required; existing privacy consent retained' from moved;

-- New website submissions expressly consent to immediate publication.
-- Only the server role may invoke this RPC after validation and Turnstile.
create or replace function public.ll_review_submit(p_key text,p_ip text,p_review jsonb)
returns jsonb language plpgsql set search_path=pg_catalog,public as $$
declare rid uuid;
begin
 if p_key is null or length(p_key)<>64 or p_ip is null or length(p_ip)<>64 then raise exception 'invalid identity'; end if;
 if not public.ll_review_throttle('submit:ip:'||p_ip,8,3600) then return '{"result":"rate"}'; end if;
 if not public.ll_review_throttle('submit:email:'||p_key,3,3600) then return '{"result":"rate"}'; end if;
 if not public.ll_review_throttle('submit:global',120,86400) then return '{"result":"rate"}'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_key,0));
 if exists(select 1 from public.ll_review_records where reviewer_key=p_key) then return '{"result":"unchanged"}'; end if;
 insert into public.ll_review_records(source,reviewer_key,status,rating,parts,review_text,display_name,role,company,product_version,usage,github_handle,published_at,sync_state)
 values('website',p_key,'approved',(p_review->>'rating')::int,p_review->'parts',p_review->>'text',p_review->>'name',
 p_review->>'role',p_review->>'company',p_review->>'version',p_review->>'usage',p_review->>'github',now(),'pending')
 returning id into rid;
 insert into public.ll_review_audit(review_id,action,reason) values(rid,'auto-published','Direct publication consent; email not verified');
 return jsonb_build_object('result','published','id',rid);
end $$;
revoke all on function public.ll_review_submit(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.ll_review_submit(text,text,jsonb) to service_role;
commit;
