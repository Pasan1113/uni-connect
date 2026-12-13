# Phase 03 and 04 web preview

## Supabase Dashboard

1. SQL Editor එකේ `supabase/migrations/20261213000300_lost_found.sql` ගොනුව අලුත් query එකක එක වතාවක් run කරන්න. Phase 02 files නැවත run කරන්න අවශ්‍ය නැහැ.
2. Authentication settings තුළ email sign-in සහ confirmation සක්‍රිය කරලා URL Configuration එකට `http://localhost:3000` සහ භාවිත කරන web origin එක allow කරන්න.
3. Table Editor එකෙන් තහවුරු කළ institution එකක් සහ එයට සම්බන්ධ campus එකක් එකතු කරන්න. Campus එකට coordinates අවශ්‍යයි.
4. `apps/web/.env.example` අනුව `apps/web/.env.local` සකසන්න. Project URL සහ publishable key භාවිත කරන්න.
5. npm සූදානම් වූ පසු project root එකෙන් `npm.cmd ci` සහ `npm.cmd run web` ක්‍රියාත්මක කරන්න.

## පරීක්ෂා කරන්න

- [ ] Sign up, email confirmation, sign in, password reset සහ sign out.
- [ ] භාෂා තුනෙන් UI එක පෙන්වනවා. Student profile එකට campus එකක් තෝරන්න පුළුවන්.
- [ ] Lost/Found post එකක් submit කරන්න. Owner ට pending post එක පෙනෙනවා. දෙවැනි account එකට ඒක පෙනෙන්නේ නැහැ.
- [ ] විස්තර review කළ පසු trusted operator කෙනෙක් Table Editor එකෙන් එම post එකේ status එක published කරයි. දෙවැනි account එකෙන් refresh කරලා post එක search කරන්න.
- [ ] Owner post එක resolved කරයි. දෙවැනි account එකෙන් refresh කරද්දී published feed එකෙන් ඒක ඉවත් වෙයි.
- [ ] `npm.cmd run typecheck`, `npm.cmd test` සහ `npm.cmd run build`.

Feed එක අලුත්ම පෙනෙන posts 50 දක්වා ගන්නවා. Search එක එම posts අතර ක්‍රියා කරයි. University email/manual verification, photos, and controlled contact disclosure are pending. This preview uses Supabase email confirmation only. Reviews use the dashboard pending an admin UI. Deploy only after the remainder and live security checks are complete.

Suggested commit: `feat: add multilingual web accounts and Lost & Found submission`
