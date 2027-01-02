import 'server-only';
import {supabaseMode} from './supabase-mode';

/** All hosted review deployments fail closed by default. Public launch is
 * a separate deliberate configuration change; the local visual demo stays open. */
export function stagingLocked(): boolean {
  if(supabaseMode())return true;
  const local = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  if (process.env.TECHGNOMO_STAGING_LOCK === '1') return true;
  return !local && process.env.TECHGNOMO_PUBLIC_LAUNCH !== '1';
}
export function reviewOnly(): boolean {
  return stagingLocked() || process.env.TECHGNOMO_PREVIEW === '1';
}
