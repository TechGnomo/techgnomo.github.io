# TechGnomo V2 — private cloud staging checklist

**Do not deploy this candidate to techgnomo.com, merge main, or alter another Firebase project.**
The existing GitHub Pages site, the private visual review, and the source branch are independent. This checklist is for a signed-in-only, disposable/review cloud environment.

## Decisions before cloud work
- Confirm whether Firebase App Hosting + Firestore + Cloud Storage on a **new** project with Blaze/pay-as-you-go billing is acceptable. No-cost quota does not imply no possible charges. A billing alert is not a spending cap. The introductory config uses zero minimum instances and one maximum instance, but requests, database reads/writes, Storage, builds and network transfer may still incur charges.
- Confirm project owner account and real administrative email; do not share passwords or service account JSON in chat or Git.
- Firebase App Hosting supports Next.js but official adapter status for Next.js 16 may be preview; verify support for the exact pinned Next.js version. If the adapter is incompatible, evaluate a supported version or a separate Cloud Run container without silently switching platforms. Stage must pass actual deployment tests.
- Select an available Google Cloud region closest to the expected users, considering Firestore/Storage proximity and availability. Confirm region before provisioning persistent databases because location changes are not trivial.

## Set up the isolated Firebase project
1. Use the Firebase Console, official CLI or authorized Firebase plugin to create a **new** staging project, e.g. a globally unique techgnomo-v2-test project ID. Do not reuse ClearMoneyPath or any unrelated project.
2. Enable email/password Authentication and create only the intended owner identity. Ensure the owner email is verified. Use the owner's secure account setup/recovery flow, not a hardcoded seed password. In this build a cloud owner session requires verified email.
3. Provision Firestore in native mode and a private default Storage bucket. Publish the deny-all client rules from the repo to the explicit staging project ID only. The server uses Firebase Admin SDK with least-privilege application-default credentials; no browser access to Firestore or Storage is required.
4. Register the staging Firebase web application and configure its applicable web API key. Restrict it to required Firebase Auth APIs and configure the intended hosted domain in Authentication if required. Do not grant broad service-account roles or export credential files.
5. Set a budget alert on the intended billing account and configure reasonable instance limits. Budget alerts do not enforce an absolute charge cap.
6. Enable cleanup/retention as appropriate (Cloud Logging, expired sessions, backups) after verifying prices; set backup and restore processes before real personal data is added.

## Connect Next.js
- Repository: `TechGnomo/techgnomo.github.io`
- Branch: `feature/techgnomo-ecosystem-v2`; switch off automatic rollout until initial deployment review, where supported.
- Application root: `ecosystem/`. Preserve the root legacy static site.
- Copy `apphosting.staging.example.yaml` to `apphosting.yaml` only after the real resources and secret references exist. Create the runtime values in the staging Secret Manager using approved authorized access. Give the App Hosting service account access only to the required secrets.
- Set `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_WEB_API_KEY`, `TECHGNOMO_OWNER_EMAIL`, and `TECHGNOMO_SITE_ORIGIN`. For SITE_ORIGIN, use the exact canonical HTTPS staging origin, with no trailing slash. If the final generated subdomain is not known before provisioning, create the backend first, then set the verified origin value and deploy/redeploy. Never accept arbitrary request host headers as a replacement.
- Keep `TECHGNOMO_PREVIEW=1`, `TECHGNOMO_STAGING_LOCK=1`, and `TECHGNOMO_PUBLIC_LAUNCH=0` at build and runtime.
- Remove all emulator variables, demo IDs, and seed credentials from the cloud environment. The fixture seeder explicitly refuses non-demo projects.
- Use the managed Next.js adapter if compatible. For a self-managed runtime, use `npm run start:hosted` and honor the platform's PORT, HTTPS proxy, and ADC. Run `npm ci` then `npm run build`, including asset reconstruction.
- Never enable public launch until Fabio explicitly approves the release.

## Acceptance tests against the hosted HTTPS URL
- Anonymous and unauthenticated direct public/detail links redirect to owner sign-in. Media is inaccessible unless owner is authenticated; robots/sitemap prevent indexing.
- Intended verified owner can sign in and sign out, visit every world and switch languages. Unapproved identities cannot log in. Owner sessions are revoked when Firebase refresh tokens are revoked. Login rate limit is shared via Firestore; check its limits and consider public WAF/DoS protection.
- Create a staging-only draft, choose language and section, edit on mobile, save and publish, then withdraw. Confirm public projection and private draft separation.
- Upload a staging-only JPEG/PNG/WebP, confirm image normalization and private access.
- Add a staging-only bottle; verify independent tasting entry, stock movement, and no negative stock. Create and export staging-only data, verify export contains no credentials.
- Reload and sign in from a second browser/device: persistent cloud record remains. Test after a new rollout/restart. Confirm log volume, error rate, billing and storage permissions.
- Remove temporary test records and images after review. Do not enable public launch until original content, contact/privacy copy, accessibility, security review, backup/restore and owner sign-off are complete.

## Launch separation
The public switch requires explicit `TECHGNOMO_PUBLIC_LAUNCH=1`, clearing the staging lock and preview flags, a verified production environment, real domain approval and final acceptance. A production domain or DNS edit is never an implicit part of staging.

## Official docs
- https://firebase.google.com/docs/app-hosting/get-started
- https://firebase.google.com/docs/app-hosting/configure
- https://firebase.google.com/docs/app-hosting/frameworks-tooling
- https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024
