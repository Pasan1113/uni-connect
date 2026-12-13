# Uni Connect

Your campus. Your community.

Uni Connect is a responsive Next.js website for desktop, tablet and phone browsers. The site uses Supabase Auth and PostgreSQL. Sinhala, Tamil and English are available in the interface.

## Windows setup

Extract the ZIP into a new folder and open PowerShell in the folder containing the root package.json. Use Node.js 24 LTS and npm 11.

```powershell
npm.cmd ci
if (!(Test-Path apps/web/.env.local)) { Copy-Item apps/web/.env.example apps/web/.env.local }
notepad.exe apps/web/.env.local
```

Set the values using the Supabase Project URL and publishable key, which starts with sb_publishable_. If you already have a working apps/web/.env.local, copy it from your previous version. Keep secret keys and database passwords out of frontend files.

```powershell
npm.cmd run web
```

Open http://localhost:3000. Sign in with an existing confirmed account.

## Phone browser

Stop the local dev server with Ctrl+C, then run the following command on a trusted Wi-Fi network.

```powershell
npm.cmd run web:lan
```

Connect the phone to the same network and open the Network URL printed by Next.js in Chrome or Safari. For sign-up email confirmations and password reset from the phone, add that exact development origin to allowed redirects in Supabase Auth URL Configuration. When deployed, use the HTTPS site URL.

## Database

If your existing project already has the earlier migrations through 20261213000600_community_sections.sql, there is no additional SQL to run. Existing projects on the previous release should apply only the community sections migration as described in docs/community-sections.md. For a fresh development database, apply the files in supabase/migrations in filename order, then run docs/verify.sql. Use the respective phase notes for moderation and test accounts.

## Verification

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

See docs/navigation.md for browser testing. Deploy only after hosted account, moderation and responsive browser tests. Open release work is tracked in docs/phase11-security.md.
