# TechGnomo V2 — zero-extra-cost private staging

**Approved path: Vercel Hobby + Firebase Spark + Vercel private Blob.** No Google Cloud Billing account, Blaze upgrade, paid Vercel trial, Pro team, paid Marketplace add-on, or custom-domain change. Do not alter ClearMoneyPath or other Firebase projects. All cloud setup requires authorized access; the code in this branch does not activate resources.

## 1. Create the isolated free resources
1. Use the owner's authorized Firebase account. Create a new uniquely named TechGnomo staging project on **Spark** without enabling billing; turn Analytics off unless specifically requested. Enable Firestore Native mode (one database) and email/password Authentication. Deploy the repo's Firestore deny-all client rules to this exact project. The Firebase Admin SDK performs all reads/writes behind the app's owner checks.
2. Register a Firebase web app and record its project ID/web API key. Restrict the key to the necessary Firebase Authentication APIs where appropriate. Create only the nominated owner user. Its email must be verified for owner sign-in. The first correct-password sign-in to an unverified account requests a Firebase verification email and refuses the session until verification; the login page also supports throttled password-reset emails. Set/reset the password only through secure Firebase or application recovery, never in chat or Git. Do not create Cloud Storage for Firebase: it requires Blaze.
3. On Vercel, select **Hobby** (personal, non-commercial). Create a **new standalone staging project** using the existing Next.js repository, not the live GitHub Pages project. Select branch `feature/techgnomo-ecosystem-v2`, application root `ecosystem/`, and Next.js framework preset. Disable/avoid unintended rollouts to other branches, do not change `main`, and do not attach techgnomo.com. Check the account actually displays Hobby; never accept a Pro trial or paid add-on.
4. Create a **private** Vercel Blob store linked to that staging project. Ensure `BLOB_STORE_ID` is available at runtime and OIDC is enabled. Do not configure a public bucket or send raw upload tokens to browsers. Application access is always mediated by /api/media after owner/publication checks, including on staging.

## 2. Authentication from Vercel to Firebase (preferred keyless method)
Use Vercel's documented GCP Workload Identity Federation (OIDC), available on Hobby, instead of exporting a service-account key:
- In Google IAM of the **new staging project**, create a dedicated service account such as `techgnomo-staging-runtime`; grant only required Firestore data access and Firebase Auth read/access for verification and user lookups. Avoid project owner/editor or a shared Firebase Admin key.
- Configure a workload identity pool/provider with the exact Vercel team issuer and audience shown in the project's security settings.
- Restrict provider attribute conditions and service-account impersonation to the specific intended Vercel owner/project/environment subject; never authorize all Vercel teams or arbitrary preview workloads. Give only the required subject the Workload Identity User role on that service account.
- Enable required IAM / STS / IAM Credentials APIs where necessary, **only if available without enabling billing**. If a required resource is gated behind billing or terms in either console, stop for review.
- In Vercel Project Settings → Environment Variables, enter the exact project values below. Do not put a private key into source. The application creates a short-lived external-account ADC configuration in a private temporary runtime directory and exchanges host-issued OIDC tokens through Google IAM.
- The fallback mode `service-account` accepts a dedicated least-privilege service-account JSON only in server-side protected environment variables. **Use only if explicitly reviewed** and WIF cannot be configured. Never share the key in chat.

Official provider configuration: https://vercel.com/docs/oidc/gcp

## 3. Server environment settings
Set for the intended separate staging environment. Do not set Firebase emulator variables or seed credentials.
```
TECHGNOMO_PREVIEW=1
TECHGNOMO_STAGING_LOCK=1
TECHGNOMO_PUBLIC_LAUNCH=0
TECHGNOMO_MEDIA_PROVIDER=vercel-blob
TECHGNOMO_FIREBASE_CREDENTIAL_MODE=oidc
FIREBASE_PROJECT_ID=<new isolated Spark project ID>
FIREBASE_WEB_API_KEY=<web API key from that project>
TECHGNOMO_OWNER_EMAIL=<approved owner email>
BLOB_STORE_ID=<connected PRIVATE Vercel Blob store ID>
GCP_PROJECT_NUMBER=<new project numeric ID>
GCP_WORKLOAD_IDENTITY_POOL_ID=<specific pool>
GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID=<specific provider>
GCP_SERVICE_ACCOUNT_EMAIL=<dedicated staging service account>
```
Optional: `TECHGNOMO_SITE_ORIGIN=https://<exact staging host>`. Without it, only Vercel's server-provided system-assigned vercel.app origins are accepted in locked staging. This is not a wildcard Host-header check. On later public launch, explicitly configure the approved HTTPS origin.

Use normal Next.js build (`npm ci`, `npm run build`). Assets are reconstructed from the existing repository's b64 material. `apphosting.staging.example.yaml` is a dormant template for a possible future paid Firebase App Hosting path; **do not activate it for this free plan**.

## 4. Hosted checks before any public launch
- Confirm both providers remain free, and no billing profile/trial was linked. Check private Blob access and registered environment values.
- Verify actual Firebase Authentication and Firestore persistence, then test on the generated Vercel staging URL. The application must require owner login everywhere, exclude all pages from indexing, and reject unauthenticated API/Blob requests.
- Create a test draft, mobile photo upload, publication/withdrawal, cellar record, tasting and export. Reload on a second signed-in device/browser. Verify test-only data survives a new deployment. Check all permissions, no real personal data until accepted.
- Only after separate approval may the staging lock be disabled and the existing domain attached.

## Limits and future changes
Vercel Hobby is personal/non-commercial and may pause service at quota. Its free private Blob allowance currently includes 1 GB storage, 10 GB data transfer, 10,000 simple and 2,000 advanced operations per month. Firebase Spark Firestore provides one free database, 1 GiB storage, 50k document reads/day, 20k writes/day and 20k deletes/day; no automatic paid overage if billing is not enabled. Quotas, plan terms and availability may change. Current list/query UI is limited to 1,000 records. More photos/traffic, backups, independent security checks and monetization require review. Exceeding the free allowances may make the app or storage temporarily unavailable; no automatic paid upgrade. Authentication and Blob OIDC exchange must be verified with the real providers; local emulators cannot certify them.
- https://vercel.com/docs/plans/hobby
- https://vercel.com/docs/vercel-blob/usage-and-pricing
- https://vercel.com/docs/vercel-blob/private-storage
- https://firebase.google.com/docs/firestore/pricing
- https://firebase.google.com/docs/projects/billing/firebase-pricing-plans
