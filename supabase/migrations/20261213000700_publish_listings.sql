begin;

-- Existing posts keep their status. Clients still cannot set the status column.
alter table public.listings alter column status set default 'published';

alter policy submit_community on public.listings with check (
 owner_id = (select auth.uid()) and status = 'published'
 and uc_private.may_post(kind,campus_id)
 and (kind <> 'boarding' or (contact_phone is not null and capacity is not null and takes_key_money is not null
      and (takes_key_money or deposit = 0)))
 and (kind <> 'job' or (contact_phone is not null and capacity is not null))
 and (kind <> 'event' or (event_date is not null and venue is not null and price_lkr is not null))
 and (kind not in ('food','supplies') or (price_lkr is not null and open_hours is not null))
 and (item_date is null or item_date <= current_date)
 and (expires_at is null or expires_at <= now() + interval '90 days')
 and (event_date is null or event_date >= current_date)
 and coalesce(cardinality(facilities),0) <= 20 and coalesce(length(preferences),0) <= 500
 and coalesce(length(salary),0) <= 120 and coalesce(length(working_hours),0) <= 120
);

-- Editing a boarding listing preserves its existing moderation status.
drop trigger requeue_boarding on public.listings;
drop function uc_private.requeue_boarding();
alter policy edit_own_boarding on public.listings using (
 kind='boarding' and owner_id=(select auth.uid()) and status in ('pending','published')
 and uc_private.may_post(kind,campus_id)
) with check (
 kind='boarding' and owner_id=(select auth.uid()) and status in ('pending','published')
 and uc_private.may_post(kind,campus_id)
 and contact_phone is not null and capacity is not null and takes_key_money is not null
 and (takes_key_money or deposit=0)
 and coalesce(cardinality(facilities),0)<=20 and coalesce(length(preferences),0)<=500
);

alter policy add_own_picture on public.listing_images with check (
 object_path = listing_id::text || '/' || position::text || '.webp'
 and exists(select 1 from public.listings l where l.id=listing_id and l.owner_id=(select auth.uid())
 and l.status in ('pending','published') and uc_private.may_post(l.kind,l.campus_id))
);
alter policy listing_picture_upload on storage.objects with check (
 bucket_id='listing-images'
 and exists (select 1 from public.listing_images i join public.listings l on l.id=i.listing_id
  where i.object_path=objects.name and l.owner_id=(select auth.uid())
    and l.status in ('pending','published') and uc_private.may_post(l.kind,l.campus_id))
);

commit;
