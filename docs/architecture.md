# Phase 02 design record

| Path | Responsibility |
| --- | --- |
| apps/web/app | Next.js App Router, Tailwind 4, welcome screen |
| packages/config | Shared brand |
| packages/types | Role, listing kind and campus contracts |
| packages/validation | Zod input boundaries |
| packages/api | Stateless Supabase directory query |
| supabase/migrations | Core schema followed by private buckets |
| tests/database.mjs | Disposable PGlite integration test |

Use npm workspaces with Turbo. Keep platform UI separate. TanStack Query will own server data and Zustand local UI selections once interactive modules exist. Generate database types from the running local schema before expanding data access. No external project is linked.

## Data and access

- institutions → campuses → profiles and listings. Campus determines institution. Multiple branches and email_domains per institution are supported. Keep seed.sql empty until verified directory data is available.
- Only active directory entries are anonymous. Authenticated users register their own non-admin profile once. Only display_name is client-editable. A trusted operator must provision the first admin by verified auth UUID in a controlled database session. Never trust editable auth metadata. Enforce verified email ownership and exact institution domain matching on the server in Phase 03. Other students use verification_requests and private evidence reviewed by an admin. Do not retain evidence after review longer than necessary.
- One listings table uses kind-specific constraints for lost, found, boarding and job. Prices use LKR. Use campus coordinates and approximate listing coordinates for distance. My Campus uses campus_id, All Campuses omits that predicate and Nearby will calculate distance from a selected location. No continuous location tracking. Use simple text search and evaluate multilingual matching in Phase 07.
- Active members can see published, available, unexpired posts from active publishers. Owners can inspect their own hidden posts. Admins have moderation read access. Personal contacts stay separate. Saved posts are private. A reporter can submit one report per visible post by another user. Admin actions will write moderation_log in the same transaction as changes.
- Direct listing mutations, verification decisions, administrative changes and storage access are closed to clients. Later modules must check active role, ownership, verification, rate limits and allowed transitions in trusted operations. Limit student posts to lost/found, boarding owners to boarding, employers to jobs. Add controlled contact disclosure and abuse limits before release.
- Private buckets restrict declared type and size to 5 MiB. Validate actual file signatures, dimensions and content, remove EXIF, restrict object paths, enforce six listing images and issue short-lived signed URLs before enabling uploads. No public student evidence.
- Phase 02 checks used Node 24 and npm 11 on Linux. The database test simulates auth.uid(), database roles and storage.buckets. It exercises migrations and access boundaries. Docker Supabase, Windows, phone browsers, live authentication, storage transfers and deployments remain unverified. Phase 03 awaits user confirmation. No v2 work.
