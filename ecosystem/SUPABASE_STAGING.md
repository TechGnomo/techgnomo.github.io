# TechGnomo V2 — independent Supabase Free staging

**Scope:** New isolated Supabase project only, never the existing Firebase project or live GitHub Pages domain. No paid plan, credit card, trial or add-on, no production changes. All staging pages remain locked even if the public-launch flag is accidentally enabled. The design, data models and manual publishing workflow stay unchanged.

## Provisioning

1. Sign in with the owner's nominated account. Confirm the organization is on Free and has available capacity. Create a separate project named `techgnomo-v2-staging` in an available Australian region if possible. Do not reuse any existing database or enable billing.
2. Apply `supabase/001_staging.sql` followed by `supabase/002_owner_config_defense_in_depth.sql` as migrations on the new empty project. It grants read-only table access to the authenticated role with a default-deny owner policy; write operations require the transaction RPC and a verified owner. A private image bucket is created with a 1 MB WebP limit. Public content projections are staged privately. No app service role or secret key is used.
3. In Auth settings: email/password enabled, public signups disabled, confirm-email enabled; set access token expiry no greater than 3600 seconds. Set Site URL to the isolated Vercel project URL and allow that exact URL plus `/admin/recover` for password recovery. Default email is rate limited and intended for testing; confirm that the project owner can receive password recovery mail. Do not add a paid SMTP provider.
4. Create only the permitted owner through the dashboard's supported user creation/invite process. Let the owner establish their own password through secure UI, never chat. The database mapping must be established only after confirming the user's exact UUID and email (verify the account through the provider). In the SQL editor, replace placeholders and apply:
   ```sql
   insert into techgnomo_private.owner_config(uid,email)
   select id,lower(email) from auth.users
   where id = '<verified owner UUID>'::uuid
     and lower(email) = '<approved email>'
     and email_confirmed_at is not null;
   ```
   Verify exactly one row was inserted. No account registration from the website.
5. In the **isolated Vercel staging project**, configure server-side only:
   ```dotenv
   TECHGNOMO_BACKEND=supabase
   TECHGNOMO_SUPABASE_URL=https://<project-reference>.supabase.co
   TECHGNOMO_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   TECHGNOMO_SUPABASE_OWNER_UID=<exact-owner-UUID>
   TECHGNOMO_OWNER_EMAIL=<approved-owner-email>
   TECHGNOMO_OWNER_FIREWALL_CONFIRMED=1
   TECHGNOMO_MEDIA_PROVIDER=supabase-storage
   TECHGNOMO_SITE_ORIGIN=https://techgnomo-v2-staging.vercel.app
   TECHGNOMO_STAGING_LOCK=1
   TECHGNOMO_PREVIEW=1
   TECHGNOMO_PUBLIC_LAUNCH=0
   ```
   Set firewall confirmation only when an actual active Vercel rate-limit rule covers login and password reset. No Firebase emulator variables. No Supabase secret, service role, database connection string or password in Vercel or GitHub. Existing Firebase project stays intact, unused. Existing Vercel Blob store stays unused; do not delete until separately approved.
6. Deploy the feature branch to the isolated Vercel project. Verify plan, database and bucket owner policies, MFA/security settings, live login, signed-in public preview, manual content lifecycle, private cellar, simultaneous consumption, upload, export and anonymous/wrong-account denial. Verify password recovery email and login after recovery. Do not accept the release before those real-provider checks pass.

## Local checks and limitations

`node tests/supabase-sql.mjs` runs the real migration in embedded PostgreSQL with synthetic Supabase Auth/Storage schemas and test identity claims; it checks owner-only access, denied raw writes, atomic optimistic transactions, private projections, bucket policies, and account/session revocation. This does **not** prove hosted Supabase Auth, REST, SMTP, storage gateway, or browser operation. Existing Firebase emulators are still supported for old regression tests. No actual data has been exported from Firebase; the staging DB was empty and new records should be created only after the verified owner login.

Free Supabase offers limited storage and may pause after inactivity. No guarantee of perpetual free availability or commercial hosting. Free Vercel Hobby is for personal use. The application currently limits lists to 1,000 documents. The owner session lasts at most one hour, requiring login again. No automatic translation service; manual translation review remains. Public launch needs a separate policy review (published projections, media, indexing, domain and privacy).
