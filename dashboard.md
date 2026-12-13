# Campus Discovery Dashboard

## දැනට තියෙන project එක update කරන විදිහ

UniConnect_Redesign_Fixed version එක දැනටමත් තියෙනවා නම් patch ZIP එකේ folders ටික package.json තියෙන root එකට copy කරන්න. නැත්නම් full ZIP එක අලුත් folder එකකට extract කරලා කලින් apps/web/.env.local එක ඒ තැනටම copy කරන්න. මේ වෙනසට අලුත් SQL අවශ්‍ය නැහැ. Database එකේ 20261213000700 දක්වා migrations කලින් දාලා තියෙන්න ඕනේ.

PowerShell එකේ root folder එකෙන් run කරන්න. දැනටමත් dependencies install කරලා නම් පළවෙනි command එක මඟහරින්න පුළුවන්.

```powershell
npm.cmd ci
npm.cmd run web
```

http://localhost:3000 බලන්න.

## Behavior

- Home shows published records, excluding unavailable listings, expired jobs and past events. Lost & Found is a separate destination. Saved and My posts keep their existing behavior.
- Each group starts with 50 rows. More listings increases the fetch limit. Suggestions use matching titles. For a full group, typing triggers an additional permission-scoped search across title, category, description, location and venue. Supabase's configured row cap applies. Recommendations use loaded records.
- Nearby uses straight-line distance from the selected campus to boarding coordinates. The radius is 5 km. No device location is requested. Food and stationery recommendations use the listing campus, without inferring distance. Without a campus, general suggestions appear instead.
- Use daily hours like 08:00–17:30, 8 AM–5 PM, 21:00–02:00 or 24/7. The clock uses Asia/Colombo. Complex schedules show the entered text only.
- Up to eight upcoming events appear in date order. The carousel supports touch scrolling, manual controls, pause and reduced motion. Empty recommendation groups are hidden.

## Live checklist

- [ ] Check the greeting and campus with a confirmed account. Verify all three languages on a phone.
- [ ] Post an event with a banner. Check free and paid events, advancing, pausing and opening details.
- [ ] Compare My campus with Nearby using boarding posts on both sides of 5 km.
- [ ] Check saved posts, owner resolution, restricted visibility and search using two accounts.
- [ ] Check shop hours, job expiry, role-specific creation and empty sections.
- [ ] Recheck after deployment using the production URL.

Suggested commit: feat(web): add campus discovery dashboard and mobile navigation
