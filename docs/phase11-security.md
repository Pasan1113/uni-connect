# Phase 11 security verification

This update extends repeatable database permission checks. No SQL migration is required.

| Executed with npm test | Coverage |
| --- | --- |
| Anonymous | Private profile, listing and report data denied. Review RPC unavailable. |
| Authenticated | Cannot assign admin or verification status, publish directly, forge bookmarks or reports, or read contact values. |
| Data isolation | A second account cannot read or delete the first account's bookmarks. |
| Moderation | Non-admin and suspended admin denied. Only permitted transitions are applied and decisions are logged. |

The test uses PGlite and simulates Supabase roles and identity. It does not prove hosted Auth configuration, email delivery or Storage policies.

## Hosted development acceptance

- [ ] Use two confirmed non-admin test accounts and one admin account with a separate test password.
- [ ] Create a pending listing with one account and verify the other cannot see it.
- [ ] Admin publishes it. Verify another account can browse, save and report it.
- [ ] Verify the owner and another member cannot moderate. Admin removes it with a reason and verifies the moderation record.
- [ ] Verify password reset and expired or invalid confirmation links on the final web origin after configuring email delivery.
- [ ] Check that frontend environments contain only the public URL and publishable key.
- [ ] Check the site on desktop and phone browsers.

Release remains pending. Photo uploads and contact disclosure require authorization and file validation before they can be enabled. Student verification, remaining admin operations, responsive browser verification, and the final deployment are open. Do not treat local test success as release approval.

Suggested commit: `test: expand data isolation and moderation permission checks`
