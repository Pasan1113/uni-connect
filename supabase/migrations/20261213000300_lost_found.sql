begin;

-- Listing creation stays pending until a trusted moderator publishes it.
grant insert(owner_id,campus_id,kind,title,description,category,location,item_date)
on public.listings to authenticated;
create policy submit_lost_found on public.listings for insert to authenticated
with check (
 owner_id = (select auth.uid()) and kind in ('lost','found') and status = 'pending'
 and (select uc_private.active_role()) = 'student'
 and exists (select 1 from public.profiles p where p.id = owner_id and p.campus_id = listings.campus_id)
 and exists (select 1 from public.campuses c where c.id = campus_id and c.active)
 and item_date <= current_date
);

create function public.resolve_lost_found(post_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
 if uc_private.active_role() is distinct from 'student' then return false; end if;
 update public.listings set status = 'resolved'
 where id = post_id and owner_id = auth.uid()
 and kind in ('lost','found') and status in ('pending','published');
 return found;
end;
$$;
revoke all on function public.resolve_lost_found(uuid) from public,anon,authenticated;
grant execute on function public.resolve_lost_found(uuid) to authenticated;

commit;
