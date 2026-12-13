begin;
create function public.review_listing(target_id uuid, next_status text, explanation text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
 if uc_private.active_role() is distinct from 'admin' then
   raise insufficient_privilege using message = 'Admin access required';
 end if;
 if explanation is null or length(trim(explanation)) not between 5 and 450 then
   raise invalid_parameter_value using message = 'Enter a review reason';
 end if;
 update public.listings set status = next_status where id = target_id and (
   (status = 'pending' and next_status in ('published','rejected')) or
   (status = 'published' and next_status = 'removed')
 );
 if not found then return false; end if;
 insert into public.moderation_log(actor_id,listing_id,action)
 values (auth.uid(),target_id,next_status || ' — ' || trim(explanation));
 return true;
end;
$$;

create function public.review_report(target_id uuid, next_status text, explanation text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
 if uc_private.active_role() is distinct from 'admin' then
   raise insufficient_privilege using message = 'Admin access required';
 end if;
 if next_status is null or next_status not in ('dismissed','actioned') or
    explanation is null or length(trim(explanation)) not between 5 and 450 then
   raise invalid_parameter_value using message = 'Enter a review reason and decision';
 end if;
 update public.reports set status = next_status where id = target_id and status = 'open';
 if not found then return false; end if;
 insert into public.moderation_log(actor_id,report_id,action)
 values (auth.uid(),target_id,next_status || ' — ' || trim(explanation));
 return true;
end;
$$;

revoke all on function public.review_listing(uuid,text,text),public.review_report(uuid,text,text)
from public,anon,authenticated;
grant execute on function public.review_listing(uuid,text,text),public.review_report(uuid,text,text)
to authenticated;
commit;
