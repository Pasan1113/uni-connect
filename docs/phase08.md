# Phase 08 – Web moderation preview

## Supabase SQL Editor

1. development project එකේ Phase 02–07 migrations යොදා ඇති බව බලන්න. කලින් migrations නැවත run කරන්න අවශ්‍ය නැහැ.
2. `supabase/migrations/20261213000500_moderation.sql` එක එක් වරක් run කරන්න.
3. Admin සඳහා වෙන් කළ account එකෙන් email තහවුරු කර profile එකක් සාදන්න. Dashboard එකේ Authentication → Users තුළ නිවැරදි account UUID එක තහවුරු කරන්න.
4. Trusted project owner කෙනෙක් SQL Editor එකෙන් පහත SQL එක run කරයි. Placeholder එක නිවැරදි UUID එකෙන් වෙනස් කරන්න. App එකෙන් admin role එක තෝරන්න බැහැ.

```sql
update public.profiles
set role = 'admin'
where id = 'REPLACE_WITH_VERIFIED_ACCOUNT_UUID'::uuid
returning id, role, suspended;
```

5. Admin account එකෙන් web app එකට නැවත sign in කරන්න. Moderation කොටස පෙන්විය යුතුයි.

## Testing

- [ ] Regular account එකකට Moderation නොපෙනේ.
- [ ] Admin pending post එක හේතුවක් සමඟ publish හෝ reject කරයි.
- [ ] Published post එක remove කළ විට සාමාන්‍ය feed එකෙන් ඉවත් වෙයි.
- [ ] Regular account එක පළ කළ post එකක් report කරයි. Admin එකෙන් report එක වහන්න හෝ reviewed ලෙස සලකුණු කරන්න පුළුවන්.
- [ ] Dashboard එකේ moderation_log තුළ action, actor, target සහ හේතුව සුරැකී ඇත.
- [ ] භාෂා තුනෙන් Moderation screen එක බලන්න.
- [ ] Windows root එකෙන් `npm.cmd ci` සහ `npm.cmd run build` run කරන්න. CSS import error පවතී නම් `npm.cmd ls tailwindcss @tailwindcss/postcss --workspace @uc/web` බලන්න. Web uses Tailwind 4.

Queue views show up to 50 items each. User suspension UI, institution management, analytics and audit log UI remain pending. The dashboard stores decisions without deleting posts or reports.

Suggested commit: `feat: add multilingual moderation queues and audited admin decisions`
