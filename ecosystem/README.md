# TechGnomo — V2 isolated review candidate

Full-stack **development preview**, not deployed production. Existing root GitHub Pages files and DNS are intentionally untouched. This application is in `ecosystem/`; only the dedicated development branch is a candidate for later review.

## Prerequisites and run
Node.js 24 (Node 20.9+ supported by Next 16), npm, Java 21+ (25 recommended by Firebase CLI), a terminal. The package does not contain real owner credentials or real wine inventory. No Firebase cloud resources are created.

1. `cd ecosystem` (or the extracted application directory), `npm ci`.
2. Copy `.env.example` to `.env.local`. Set a unique development owner email (default owner@example.test is a fictional test account) and set TECHGNOMO_SEED_PASSWORD to at least 12 random characters. Keep `.env.local` private. Do not use your real password. On Windows copy with File Explorer or PowerShell and use two terminal windows.
3. In terminal A: `npm run emulators`. Wait for Auth :9099, Firestore :8080, Storage :9199. All three must be running with demo-techgnomo.
4. In terminal B: `npm run seed` then `npm run dev`. Open **http://127.0.0.1:3000**. Sign into **http://127.0.0.1:3000/admin/login** with the development credentials you selected. The seed script creates/reset only the fictional test account in the isolated emulator.
5. To run a production-mode local review: `npm run build` then `npm start`. This is not a deployment. Stopping the emulator loses its data unless explicitly exported.
6. `npm run typecheck`; integration test on Linux/macOS bash: stop the other emulator/server processes, run `npm run build && npm run test:integration`. The integration script launches its own emulators and browser, exercises test workflows and captures screenshots. On non-Linux systems set CHROMIUM_PATH to an installed Chrome/Chromium; the bundled package is Linux-oriented.

Photographs: generated specifically for this project to match the approved mood board; fictional, not real venues or a real cellar. Fonts: SIL Open Font License files included. Asset sources are base64 text in GitHub (connector supports text only); prebuild/predev reconstruct the WebP and WOFF2 files. No credentials or real personal data are in the repository.

## Architecture
Next.js App Router, TypeScript; Firebase Admin SDK on server; emulated Firebase Authentication, Firestore and Storage. Firestore and Storage rules deny all direct client reads and writes; the server renders public content via its allowlisted projections. Server handlers validate owner/sessions, use origin checks for writes, a random server-side session token with expiry, HttpOnly cookie (Secure outside emulator), and allowlisted public projections. Public content reads publishedContent/publishedTastings only. Every administrative API checks owner, including direct requests. Media files are normalized to WebP, size-limited and served through an authorizing route; private files are not accessible unless a published record selects that image. Stock transactions are atomic and append audit events.

## Review scope
- Home, Tech projects/experiments/journal, Hospitality guide/categories/chapter/journal, Enologia searchable tasting archive/detail, about/contact/privacy/404. English/Italian routing and persisted switch.
- Owner-only dashboard, draft editor, safe Markdown subset, manual publication, version restore, translation review with explicitly simulated provider; private media and inventory.
- Linked or standalone tasting, explicit stock open/consume, private notes, data export.
- Preview fixtures marked illustrative, no real claims or personal reviews.
- Review the full site on desktop and mobile. Public routes and admin remain locally bound (127.0.0.1).
- Content save is deliberately manual; scheduling is disabled. Translation generation is a placeholder adapter — no translation API used. Real EN/IT text can be manually edited and approved. Tasting notes can be manually edited in both languages.
- Production-grade launch needs a real isolated Firebase project, owner provisioning, verified identity and credentials, hosting plan and pricing, HTTPS/domain configuration, robust rate limiting, retention and backup automation, verified media/copy/privacy policy, accessibility and security review, and explicit approval. Never use the ClearMoneyPath project. Never deploy with demo credentials or fixture seed data.
- A live full-stack preview cannot run on the existing static GitHub Pages service. No cloud host is configured in this candidate. This is working local runtime evidence, not permission to launch.
- Initial V1 limitations: list queries capped at 1000 without paginated UI; Markdown editor rather than complete WYSIWYG, explicit manual saves; real translation provider pending; stock/photo iOS hardware and full production security not proven here. Public contact details and final privacy notice await approved copy. No automatic schedule or visitor accounts.

### Convenient local launcher
After `npm ci`, run `node scripts/start-preview.mjs` from the ecosystem directory. It creates a development-only `.env.local` if needed, starts the isolated emulators, seeds fictional data, reconstructs visual assets and starts Next.js. It prints the local URL and the generated temporary demo credentials to your terminal. It requires Node.js and Java; keep the terminal open. Ctrl+C stops the applications. Do not reuse the test credentials in a real environment.

The separately delivered **TechGnomo_Visual_Review.html** is an offline export of the actual public page renders, with navigation, language switch and front-end search/filter demonstration; it cannot run the authenticated backend. Use the local full application to verify writing and private workflows. The visual export includes actual admin screenshots, not a login simulation.

## Private cloud staging preparation
Hosted requests fail closed by default: only a signed-in owner can view the staging site. The public website requires a separately approved launch flag. See [STAGING_RUNBOOK.md](STAGING_RUNBOOK.md) and the inactive [App Hosting configuration template](apphosting.staging.example.yaml). No account, billing plan or cloud deployment is implied by these files. The local integration suite also runs a second, locked staging instance. To regenerate the offline visual review intentionally, use TECHGNOMO_EXPORT_VISUAL=1 with the integration suite and do not overwrite an already-saved Library artifact.

## Approved zero-extra-cost hosting path
Use [FREE_HOSTING_RUNBOOK.md](FREE_HOSTING_RUNBOOK.md): Vercel Hobby + private Blob with Firebase Spark Auth and Firestore; no Blaze, App Hosting, paid trial or DNS changes. Hosted photo uploads refuse Firebase Storage, while local regression keeps the Storage emulator. Photos from desktop and phone are resized client-side when necessary and independently validated/re-encoded server-side under the host request cap. Workload federation is prepared for keyless Google access; real cloud credentials and deployment checks remain pending. The older App Hosting template is inactive and out of the approved free-path scope.

## Supabase Free staging
The isolated Supabase staging mode preserves the frontend and data model without Firebase federation. See [SUPABASE_STAGING.md](SUPABASE_STAGING.md) for the default-deny migration, configuration and hosted acceptance tests. This mode is intentionally always private.
