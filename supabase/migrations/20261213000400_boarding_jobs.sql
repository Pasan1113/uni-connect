begin;
grant insert(monthly_rent,deposit,facilities,preferences,available,latitude,longitude,
 salary,working_hours,work_mode,expires_at) on public.listings to authenticated;

create policy submit_boarding_job on public.listings for insert to authenticated
with check (
 owner_id = (select auth.uid()) and status = 'pending'
 and exists (select 1 from public.campuses c join public.institutions i
   on i.id = c.institution_id where c.id = listings.campus_id and c.active and i.active)
 and (
   (kind = 'boarding' and (select uc_private.active_role()) = 'boarding_owner'
    and coalesce(cardinality(facilities),0) <= 20 and coalesce(length(preferences),0) <= 500)
   or
   (kind = 'job' and (select uc_private.active_role()) = 'employer'
    and length(salary) between 1 and 120 and length(working_hours) between 1 and 120
    and expires_at <= now() + interval '90 days')
 )
);

create index published_campus_kind_date on public.listings(campus_id,kind,created_at desc)
where status = 'published';
commit;
