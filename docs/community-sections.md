# Uni Connect community sections

## Apply the update

1. In the existing Supabase development project, open SQL Editor and run only `supabase/migrations/20261213000600_community_sections.sql` once. This requires the earlier migrations through `20261213000500_moderation.sql`. Already applied migrations do not need to be repeated.
2. Copy the existing `apps/web/.env.local` into the new project. Run `npm.cmd ci` and `npm.cmd run web` from the project root.

## Authoring and visibility

| Account | Can submit |
| --- | --- |
| Student | Lost/Found, boarding, jobs, events, food and stationery near their profile campus |
| Boarding owner | Boarding |
| Employer | Jobs |
| Event organizer | Events |
| Shop owner | Food and stationery |
| Admin | Review and moderation using the existing screen |

Published posts are visible to eligible signed-in members. My University includes branches of the same institution. My Campus uses the exact campus. Phone numbers on boarding and jobs are visible to signed-in viewers with access to those published posts. Existing posts keep their data. Old boarding posts will ask for the new required fields when edited.

Photos use the private listing-images bucket. The browser decodes and resizes JPEG, PNG and WebP files and re-encodes them as WebP, dropping embedded metadata in the normal upload flow. Storage enforces its MIME allowlist and 5 MiB limit. The database restricts upload ownership and object paths. The directly uploaded bytes are not independently decoded by a server. Signed photo links expire in five minutes. If an upload partially fails, the saved post shows a warning. New listings are already visible, so failed photos may be missing. Boarding authors can append photos up to six total. Existing photo removal, replacing images and retrying failed files are not included.

## Live checklist

- [ ] Collapse and expand the desktop sidebar. Open the drawer using a phone browser.
- [ ] Home shows published Lost & Found posts. Check All, Lost, Found and My Campus.
- [ ] Post Lost & Found with photos. Confirm it appears without approval. Test same institution across two branches and a different institution.
- [ ] Add boarding with rent, contact, capacity and key money. Edit it as owner, check its published status is preserved, and verify another author cannot edit it.
- [ ] Add a job with payment, duties in Description, location, contacts and headcount.
- [ ] Add a free campus-only event and a paid all-campus event with banners. Verify campus scope and paid/free filters.
- [ ] Create food and bookshop ads as Student and Shop Owner. Confirm the other specialized roles can submit only their own type.
- [ ] On hosted Supabase, confirm photos load for permitted viewers and fail for out-of-scope accounts.

Suggested commit: `feat: add campus feeds and expanded community listings`

## Responsive grids and automatic publishing

After the community sections migration, run `supabase/migrations/20261213000700_publish_listings.sql` once. New listings publish immediately for eligible viewers. Existing pending, rejected or removed records are unchanged. Edits preserve the status. Moderation and reports are still available.

- [ ] Compare a listing on a narrow and wide screen. The grid should adapt to the available space.
- [ ] Submit a new listing and confirm a second eligible account can see it without an approval.
- [ ] Edit a published boarding listing as its owner. It should remain published.
- [ ] Verify photos and visibility with two accounts, then report and remove the test listing.
