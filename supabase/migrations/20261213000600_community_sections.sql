begin;

alter table public.listings drop constraint listings_kind_check;
alter table public.listings
 add constraint listings_kind_check check(kind in ('lost','found','boarding','job','event','food','supplies')),
 add column audience text not null default 'all' check(audience in ('all','institution','campus')),
 add column contact_phone text check(contact_phone ~ '^[+]?[0-9]{9,15}$'),
 add column capacity integer check(capacity between 1 and 50000),
 add column takes_key_money boolean,
 add column event_date date,
 add column venue text check(length(trim(venue)) between 1 and 200),
 add column price_lkr numeric(12,2) check(price_lkr >= 0),
 add column open_hours text check(length(trim(open_hours)) between 1 and 120),
 add constraint listing_audience_kind check(
  audience = 'all' or (kind in ('lost','found') and audience = 'institution') or (kind = 'event' and audience = 'campus')
 );

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
 check(role in ('student','boarding_owner','employer','event_organizer','shop_owner','admin'));
drop policy register on public.profiles;
create policy register on public.profiles for insert to authenticated with check (
 id=(select auth.uid()) and role in ('student','boarding_owner','employer','event_organizer','shop_owner')
 and (campus_id is null or exists(select 1 from public.campuses c where c.id=profiles.campus_id))
);

create function uc_private.may_post(listing_kind text, listing_campus uuid)
returns boolean language sql stable set search_path = '' as $$
 select exists (
  select 1 from public.profiles p join public.campuses c on c.id = listing_campus
  join public.institutions i on i.id = c.institution_id
  where p.id = auth.uid() and not p.suspended and c.active and i.active
  and case
    when p.role = 'student' then p.campus_id = listing_campus
    when p.role = 'boarding_owner' then listing_kind = 'boarding'
    when p.role = 'employer' then listing_kind = 'job'
    when p.role = 'event_organizer' then listing_kind = 'event'
    when p.role = 'shop_owner' then listing_kind in ('food','supplies')
    else false
  end
 )
$$;
revoke all on function uc_private.may_post(text,uuid) from public;
grant execute on function uc_private.may_post(text,uuid) to authenticated;

drop policy submit_lost_found on public.listings;
drop policy submit_boarding_job on public.listings;
grant insert(audience,contact_phone,capacity,takes_key_money,event_date,venue,price_lkr,open_hours)
 on public.listings to authenticated;
create policy submit_community on public.listings for insert to authenticated with check (
 owner_id = (select auth.uid()) and status = 'pending'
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

drop policy feed on public.listings;
create policy feed on public.listings for select to authenticated using (
 (select uc_private.active_role()) is not null and
 (owner_id = (select auth.uid()) or (
  status='published' and uc_private.publisher_active(owner_id)
  and (expires_at is null or expires_at>now()) and available is distinct from false
  and exists(select 1 from public.campuses c where c.id=listings.campus_id and c.active)
  and (audience='all' or exists (
   select 1 from public.profiles p
   join public.campuses viewer on viewer.id=p.campus_id
   join public.campuses source on source.id=listings.campus_id
   where p.id = (select auth.uid()) and viewer.active
   and ((audience='campus' and viewer.id=source.id)
      or (audience='institution' and viewer.institution_id=source.institution_id))
  ))
 ))
);

-- Authors can edit boarding details; edits of published listings require a fresh review.
grant update(title,description,category,location,latitude,longitude,monthly_rent,
 deposit,facilities,preferences,available,takes_key_money,capacity,contact_phone)
 on public.listings to authenticated;
create policy edit_own_boarding on public.listings for update to authenticated
 using (kind='boarding' and owner_id=(select auth.uid()) and status in ('pending','published','rejected')
   and uc_private.may_post(kind,campus_id))
 with check (kind='boarding' and owner_id=(select auth.uid()) and status='pending'
   and uc_private.may_post(kind,campus_id)
   and contact_phone is not null and capacity is not null and takes_key_money is not null
   and (takes_key_money or deposit=0)
   and coalesce(cardinality(facilities),0)<=20 and coalesce(length(preferences),0)<=500);

create function uc_private.requeue_boarding() returns trigger
language plpgsql set search_path = '' as $$
begin
 if current_user = 'authenticated' then new.status := 'pending'; end if;
 return new;
end;
$$;
create trigger requeue_boarding before update on public.listings
for each row execute function uc_private.requeue_boarding();

grant insert(listing_id,position,object_path) on public.listing_images to authenticated;
create policy add_own_picture on public.listing_images for insert to authenticated with check (
 object_path = listing_id::text || '/' || position::text || '.webp'
 and exists(select 1 from public.listings l where l.id=listing_id and l.owner_id=(select auth.uid())
 and l.status='pending' and uc_private.may_post(l.kind,l.campus_id))
);
create policy listing_picture_upload on storage.objects for insert to authenticated with check (
 bucket_id='listing-images'
 and exists (select 1 from public.listing_images i join public.listings l on l.id=i.listing_id
  where i.object_path=objects.name and l.owner_id=(select auth.uid())
    and l.status='pending' and uc_private.may_post(l.kind,l.campus_id))
);
create policy listing_picture_read on storage.objects for select to authenticated using (
 bucket_id='listing-images' and exists(select 1 from public.listing_images i where i.object_path=objects.name)
);

commit;
