# Uni Connect · Responsive web redesign

## Project එක දාගන්න විදිහ

1. දැනට තියෙන project එක backup කරගන්න. ZIP එක වෙනම folder එකකට extract කරන්න. GitHub repo එකට copy කරද්දී ඇතුළේ තියෙන files ටික repo root එකට දාන්න. දැනට තියෙන .git සහ apps/web/.env.local තියාගන්න.
2. කලින් භාවිතා කළ Supabase project එකම පාවිච්චි කරන්න. 20261213000700 දක්වා migrations දාලා නම් SQL ආයෙත් run කරන්න එපා. අලුත් database එකකට README එකේ database පියවර බලන්න.
3. Root package.json තියෙන folder එකේ PowerShell එකෙන් පහත commands run කරන්න.

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run web
```

http://localhost:3000 විවෘත කරන්න. Vercel එකේ මේ repo එකේ apps/web තෝරලා Next.js preset එක සහ default output එක භාවිතා කරන්න. Shared packages වලට project root එකෙන් පිට තියෙන files ඇතුළත් කරන්න. apps/web/.env.example එකේ තියෙන public variables දෙක Vercel එකටත් දාන්න. Secret key දාන්න එපා.

## How the feed works

- Home now shows the campus discovery dashboard. See dashboard.md. Lost & Found also shows other statuses that the account can read. My posts filters by owner. Campus visibility and role rules are enforced in Supabase.
- Section search, sorting, My posts and Saved use the records loaded in this browser. The first request loads up to 50 per section, with lost and found grouped together. Show more increases that limit across sections, subject to the API row cap. Reload to see other members' changes.
- The check button opens a confirmation dialog. After a successful resolve_lost_found RPC, the post leaves Home. There is no undo action.
- Signed photo links expire. The browser renews them while mounted. The original image is converted to WebP before upload. Job posts use an icon.
- This update restyles the existing moderation queues. Account administration, institution management and analytics are outside this UI update.

## Live testing checklist

- [ ] Sign in as two test students on different campuses. Check My campus, institution-only and campus-only visibility.
- [ ] Create lost and found posts with photos. Check the photo preview, cancel, publish, save, report and signed image loading after refresh.
- [ ] Check that the second student cannot resolve the first student's post. Cancel once, then confirm as the owner. Reload Home and My posts to verify persistence.
- [ ] Edit an owned boarding listing and check key money, phone and map. Test jobs, free and paid events, food and stationery listings.
- [ ] Check English, Sinhala, Tamil, light and dark settings, keyboard focus, phone drawer, desktop collapse and 200% zoom.
- [ ] Review a report with a test admin. Check that ordinary users have no moderation menu.
- [ ] Verify sign-in, confirmation and recovery redirects on the deployed hostname.

Suggested commit: feat(web): redesign responsive listing grids and owner actions
