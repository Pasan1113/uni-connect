-- Run in Supabase Studio SQL Editor after migrations.
do $$
begin
 if (select count(*) from pg_class where relnamespace='public'::regnamespace
 and relkind='r' and relrowsecurity and relname in
 ('institutions','campuses','email_domains','profiles','verification_requests','listings',
 'listing_images','listing_contacts','saved_posts','reports','moderation_log')) <> 11
 then raise exception 'Missing table or RLS'; end if;
 if has_column_privilege('authenticated','public.profiles','role','UPDATE')
 or has_column_privilege('authenticated','public.profiles','verification','INSERT')
 or has_table_privilege('anon','public.profiles','SELECT')
 then raise exception 'Excess grants'; end if;
 if (select count(*) from storage.buckets where id in ('listing-images','student-evidence')
 and public=false and file_size_limit=5242880) <> 2 then raise exception 'Check buckets'; end if;
end $$;
select 'Phase 02 schema checks passed' as result;
