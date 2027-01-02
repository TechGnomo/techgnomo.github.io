# TechGnomo V2 — review candidate report

**Date:** 2 January 2027 (Queensland, AEST)
**Scope:** working isolated development candidate, not production release.
**Repository:** TechGnomo/techgnomo.github.io, branch feature/techgnomo-ecosystem-v2, application directory `ecosystem/`.
**Visual preview:** https://techgnomo-v2-visual-review.gnomosomm99.chatgpt.site (private, owner-only; public page renders with offline navigation/filter interaction and screenshots of private screens, not a connected backend).

## Delivered
- A cinematic homepage based on the approved visual direction, with original generated illustrative photography, no portrait, and the three worlds Tech, Hospitality and Enologia.
- English/Italian URL-based routing, browser-language detection, manual persistent selection and locale-aware navigation.
- Tech portfolio, projects, experiments and journal; original Hospitality Field Guide with eight subject areas, chapter and journal layouts; Enologia tasting archive with search/filters and tasting sheets.
- Real authenticated owner dashboard in the Next.js application, draft management, safe Markdown editing, manual publication/unpublication, translation review, version restoration and media upload.
- Separate private cellar and public tasting data, owner-only inventory, explicit open/consume actions, atomic stock update, data export, public projections excluding private notes/storage location.
- Isolated demonstration data, Firebase Authentication, Firestore and Storage emulators, reproducible source/lockfile/launcher, test suite, and screenshots.

## Verification
- TypeScript type check, production-mode Next.js build and five unit tests passed.
- Final local Firebase integration run completed successfully with 18 passing groups and zero failures. See `test-results/checks.json` in the review bundle.
- Browser smoke test: eight principal screens at 320, 390, 768 and 1440px; no horizontal overflow, no page errors. Authenticated mobile editor saved a draft, published, and withdrew it. Direct unauthorized operations, public/private data separation, translation approval, inventory underflow prevention, media permissions, CSRF/origin rejection and logout were tested.
- Visual export contains 61 screens (60 public locale/page combinations and an admin screenshots gallery). It is intentionally read-only apart from navigation and front-end filter interactions.
- The live visual review was deployed in a private ChatGPT Site with its own URL. It has no link to production DNS, GitHub Pages, or a real Firebase database.

## Review caveats / decisions
- Firebase is fully exercised against local emulators, not against a real cloud project. The visual hosted preview cannot log in, write, publish, upload or manage inventory; use the complete local runtime to test those behaviors. Actual launch requires approved hosting and an isolated cloud Firebase project, owner provisioning and a production security/backup review.
- Publication is manual; scheduling/automatic publishing is intentionally disabled pending explicit approval. The content editor uses a safe Markdown subset, not a full WYSIWYG editor with autosave; real translation API integration is still pending (the provider is clearly simulated; manual bilingual content and review work).
- Examples, reviews, labels, images and portfolio records are demonstration material, not claims about Fabio's actual experience or wines. Replace with approved content and real bottle photography before launch. Contact information and final privacy copy need approval.
- Responsive tests use desktop headless Chromium with simulated viewport sizes rather than an actual iPhone. Full accessibility certification, independent penetration testing, exhaustive performance analysis and production load testing have not been completed. Initial queries have a 1000-record cap and no paginated UI.
- No production deployment, no change to main, no merge of PR #8, no DNS edit, no real credentials and no paid cloud resources established. Do not merge/deploy without Fabio’s explicit sign-off.

## Local review
See README.md. From the ecosystem directory, run `npm ci` and `node scripts/start-preview.mjs` (Node 24 and Java 21+). It generates isolated temporary development credentials if no .env.local exists. Do not commit/use those credentials for production.

## Staging readiness checkpoint — 2 January 2027
- In addition to the original V2 verification, the complete 18-group emulator/browser regression and the five unit tests passed again after adding fail-closed staging, deny-all Firestore client rules, verified-email checks for hosted sign-in, session revocation, and a shared Firestore owner-login throttle.
- Five new emulator staging test groups passed: sign-in wall, authenticated bilingual navigation and dashboard, anonymous published-media denial, shared login attempt counter resistant to changes in claimed source IP, and Firebase refresh token revocation of a session.
- Two local servers were used for regression and staging modes. Multi-instance cloud load tests, real cloud configuration, independent security review, and Firebase provider pricing/adapter compatibility at launch are not certified. A global owner throttle can cause temporary owner lockout under attack and is not a complete WAF or DoS defense.
- Private cloud setup checklist and inactive App Hosting template added. No actual billing, cloud resources, DNS changes, or hosted backend were activated during this checkpoint. The previously approved private visual review remains unchanged.

## Approved free-hosting adaptation — 2 January 2027
- Fabio selected no additional costs and authorized Vercel Hobby + Firebase Spark. Firebase App Hosting/Cloud Storage are no longer the chosen cloud services. Firestore/Auth remain; hosted media is configured to use an immutable-key PRIVATE Vercel Blob store, with no public raw blob URL or credential returned. Hosted runtime refuses Firebase Storage for uploads. Local emulation remains unchanged.
- Added keyless Vercel OIDC / Google external-account ADC configuration, a tightly scoped optional dedicated service-account fallback, exact deployment-origin policy, mobile pre-compression below the Vercel request limit, server-side WebP validation and normalization below 1 MB, streamed data export, and verified-owner email recovery flows. The Cloudflare/Sites visual review is unchanged.
- Final local verification passed: 9 unit tests; 19 integration/browser groups; 7 signed-in staging groups; zero failures. Included Chromium mobile viewport photo upload exceeding 4.5 MB before compression, actual simulated email-verification action code and owner-only password-reset throttling. Node/Next typecheck and production build passed.
- The private Vercel Blob SDK, Workload Identity Federation token exchange, actual email delivery, provider account configuration and actual deployment remain unverified in cloud. Login/Storage functional evidence is local emulation, not a live hosted app. iPhone camera format compatibility and full production security/performance review are not guaranteed by the desktop Chromium test. No billing, paid upgrade, external project or DNS changes have been made.
- See FREE_HOSTING_RUNBOOK.md. All cloud steps are pending authorized owner accounts and real provider validation, and must remain free.
