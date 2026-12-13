begin;
create schema uc_private;
revoke all on schema uc_private from public;
grant usage on schema uc_private to authenticated;

create table public.institutions (
 id uuid primary key default gen_random_uuid(),
 name text not null unique check(length(trim(name)) between 2 and 180),
 kind text not null check(kind in ('state','private','institute')),
 active boolean not null default true
);
create table public.campuses (
 id uuid primary key default gen_random_uuid(),
 institution_id uuid not null references public.institutions,
 name text not null check(length(trim(name)) between 1 and 140),
 latitude numeric(9,6) not null check(latitude between -90 and 90),
 longitude numeric(9,6) not null check(longitude between -180 and 180),
 active boolean not null default true,
 unique(institution_id,name)
);
create table public.email_domains (
 domain text primary key check(domain = lower(domain) and domain ~ '^[a-z0-9.-]+[.][a-z]+$'),
 institution_id uuid not null references public.institutions
);
create index domain_institution on public.email_domains(institution_id);

create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 display_name text not null check(length(trim(display_name)) between 2 and 80),
 role text not null check(role in ('student','boarding_owner','employer','admin')),
 campus_id uuid references public.campuses,
 verification text not null default 'pending' check(verification in ('pending','email','manual','rejected')),
 suspended boolean not null default false,
 created_at timestamptz not null default now(),
 check(role <> 'student' or campus_id is not null)
);
create index profile_campus on public.profiles(campus_id);
create table public.verification_requests (
 user_id uuid primary key references public.profiles on delete cascade,
 submitted_at timestamptz not null default now(),
 reviewed_by uuid references public.profiles on delete set null,
 reviewed_at timestamptz
);

create function uc_private.active_role() returns text language sql stable security definer
set search_path = '' as $$
 select role from public.profiles where id = auth.uid() and not suspended
$$;
revoke all on function uc_private.active_role() from public;
grant execute on function uc_private.active_role() to authenticated;

-- Do not expose profile rows just to check publisher status.
create function uc_private.publisher_active(publisher uuid) returns boolean language sql stable security definer
set search_path = '' as $$
 select exists(select 1 from public.profiles where id=publisher and not suspended)
$$;
revoke all on function uc_private.publisher_active(uuid) from public;
grant execute on function uc_private.publisher_active(uuid) to authenticated;

create table public.listings (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles,
 campus_id uuid not null references public.campuses,
 kind text not null check(kind in ('lost','found','boarding','job')),
 title text not null check(length(trim(title)) between 3 and 120),
 description text not null check(length(trim(description)) between 5 and 4000),
 category text not null check(length(trim(category)) between 1 and 60),
 location text not null check(length(trim(location)) between 1 and 200),
 latitude numeric(9,6) check(latitude between -90 and 90),
 longitude numeric(9,6) check(longitude between -180 and 180),
 status text not null default 'pending' check(status in ('pending','published','resolved','closed','removed','rejected')),
 created_at timestamptz not null default now(),
 item_date date,
 monthly_rent numeric(12,2) check(monthly_rent > 0),
 deposit numeric(12,2) check(deposit >= 0),
 facilities text[],
 preferences text,
 available boolean,
 salary text,
 working_hours text,
 work_mode text check(work_mode in ('remote','onsite','hybrid')),
 expires_at timestamptz,
 check((latitude is null) = (longitude is null)),
 check(expires_at is null or expires_at > created_at),
 check(status <> 'resolved' or kind in ('lost','found')),
 check((kind in ('lost','found')) = (item_date is not null)),
 check(case when kind='boarding' then monthly_rent is not null and deposit is not null
 and available is not null and latitude is not null else
 monthly_rent is null and deposit is null and available is null and facilities is null and preferences is null end),
 check(case when kind='job' then expires_at is not null and work_mode is not null
 and nullif(trim(salary),'') is not null and nullif(trim(working_hours),'') is not null
 else salary is null and work_mode is null and working_hours is null end)
);
create index feed on public.listings(kind,created_at desc) where status='published';
create index campus_feed on public.listings(campus_id,created_at desc);
create index owner_feed on public.listings(owner_id,created_at desc);
create index moderation_queue on public.listings(status,created_at);
create index listing_search on public.listings using gin(to_tsvector('simple',title || ' ' || description));
create table public.listing_images (
 listing_id uuid references public.listings on delete cascade,
 position smallint check(position between 1 and 6),
 object_path text unique not null check(object_path like listing_id::text || '/%'),
 primary key(listing_id,position)
);
create table public.listing_contacts (
 listing_id uuid primary key references public.listings on delete cascade,
 contact_value text not null check(length(trim(contact_value)) between 3 and 500)
);
create table public.saved_posts (
 user_id uuid references public.profiles on delete cascade,
 listing_id uuid references public.listings on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,listing_id)
);
create index saved_listing on public.saved_posts(listing_id);
create table public.reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references public.profiles,
 listing_id uuid not null references public.listings,
 reason text not null check(length(trim(reason)) between 5 and 1000),
 status text not null default 'open' check(status in ('open','dismissed','actioned')),
 created_at timestamptz not null default now(),
 unique(reporter_id,listing_id)
);
create index report_listing on public.reports(listing_id);
create index report_queue on public.reports(status,created_at);
create table public.moderation_log (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid not null references public.profiles,
 listing_id uuid references public.listings,
 user_id uuid references public.profiles,
 report_id uuid references public.reports,
 action text not null check(length(trim(action)) between 2 and 500),
 created_at timestamptz not null default now(),
 check(num_nonnulls(listing_id,user_id,report_id)>0)
);

do $$
declare t text;
begin
 foreach t in array array['institutions','campuses','email_domains','profiles','verification_requests',
 'listings','listing_images','listing_contacts','saved_posts','reports','moderation_log'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 if t <> 'saved_posts' then
 execute format('create policy admin_read on public.%I for select to authenticated using ((select uc_private.active_role()) = ''admin'')',t);
 end if;
 end loop;
end $$;
grant select on public.institutions,public.campuses to anon;
create policy directory on public.institutions for select to anon,authenticated using(active);
create policy branches on public.campuses for select to anon,authenticated using(active and exists
 (select 1 from public.institutions i where i.id=institution_id and i.active));
create policy own_profile on public.profiles for select to authenticated using(id=(select auth.uid()));
grant insert(id,display_name,role,campus_id) on public.profiles to authenticated;
create policy register on public.profiles for insert to authenticated with check(
 id=(select auth.uid()) and role in ('student','boarding_owner','employer')
 and (campus_id is null or exists(select 1 from public.campuses c where c.id=campus_id)));
grant update(display_name) on public.profiles to authenticated;
create policy rename on public.profiles for update to authenticated using(id=(select auth.uid()) and not suspended);
create policy own_request on public.verification_requests for select to authenticated using(user_id=(select auth.uid()));
create policy feed on public.listings for select to authenticated using(
 (select uc_private.active_role()) is not null and (owner_id=(select auth.uid()) or
 (status='published' and uc_private.publisher_active(owner_id) and (expires_at is null or expires_at>now()) and available is distinct from false
 and exists(select 1 from public.campuses c where c.id=campus_id))));
create policy photos on public.listing_images for select to authenticated using(
 exists(select 1 from public.listings l where l.id=listing_id));
grant insert(user_id,listing_id),delete on public.saved_posts to authenticated;
create policy bookmarks on public.saved_posts for all to authenticated
 using(user_id=(select auth.uid()) and (select uc_private.active_role()) is not null)
 with check(user_id=(select auth.uid()) and exists(select 1 from public.listings l where l.id=listing_id and l.status='published'));
grant insert(reporter_id,listing_id,reason) on public.reports to authenticated;
create policy submit on public.reports for insert to authenticated with check(
 reporter_id=(select auth.uid()) and exists(select 1 from public.listings l
 where l.id=listing_id and l.status='published' and l.owner_id<>auth.uid()));
create policy own_reports on public.reports for select to authenticated using(reporter_id=(select auth.uid()));
commit;
