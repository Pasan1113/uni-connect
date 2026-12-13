# Phase 05–07 web preview

## Supabase setup without PowerShell

Phase 02 and Lost & Found migration යොදපු development project එකේ SQL Editor එකෙන් `supabase/migrations/20261213000400_boarding_jobs.sql` එක් වරක් run කරන්න. කලින් migrations නැවත යොදන්න එපා. පහත query එකෙන් අලුත් deployment එක තහවුරු කරන්න.

```sql
select exists (
 select 1 from pg_policies
 where schemaname = 'public' and tablename = 'listings'
 and policyname = 'submit_boarding_job'
) as submissions_ready;
```

Web start instructions are in `docs/phase03-04.md`. Verify email and create different profiles for testing because role changes are restricted. Review pending posts before publishing using the Supabase Table Editor.

## පරීක්ෂා කරන්න

- [ ] Boarding Owner ලෙස campus, කුලිය, deposit, facilities, availability සහ ආසන්න map coordinates සහිත දැන්වීමක් යවන්න.
- [ ] Employer ලෙස work mode, salary, working hours සහ expiry සහිත job එකක් යවන්න.
- [ ] දෙකම pending බවත් අනෙක් account එකට නොපෙනෙන බවත් බලන්න.
- [ ] Table Editor එකෙන් reviewed posts publish කරන්න. Student account එකෙන් search සහ type filter පරීක්ෂා කරන්න.
- [ ] My campus, Save post, Saved posts, remove saved සහ Report post පරීක්ෂා කරන්න.
- [ ] කල් ඉකුත් වූ jobs සහ unavailable boarding listings වෙනත් accounts වල feed එකෙන් ඉවත් වී ඇති බව බලන්න.
- [ ] සිංහල, தமிழ் සහ English display එක browser එකෙන් පරීක්ෂා කරන්න.

## Scope

The web preview filters the latest 50 visible posts client-side. Saved-only view is currently limited to those loaded posts. Boarding maps open OpenStreetMap at the listing's coordinates. Nearby radius, campus distance, advanced filters, pagination, photo uploads and contact requests remain pending. Campus coordinates should be approximate for private addresses. Moderation uses the current dashboard workflow. Admin dashboard, account verification, final security checks and release have not been delivered.

Suggested commit: `feat: add boarding and jobs previews with saved posts and reports`
