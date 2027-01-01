import 'server-only';
import {db} from './firebase';

const WINDOW_MS = 10 * 60_000;
const MAX_ATTEMPTS = 8;

/** Owner-only attempt reservation, shared across all server instances.
 * Unknown addresses don't touch Firestore. This limits password guesses,
 * not denial-of-service; use platform/WAF limits in a public rollout. */
export async function reserveOwnerLoginAttempt(): Promise<boolean> {
  const ref = db().collection('loginThrottles').doc('owner');
  return db().runTransaction(async tx => {
    const now = Date.now();
    const snap = await tx.get(ref);
    const data = snap.data();
    const sameWindow = typeof data?.until === 'number' && data.until > now;
    const attempts = sameWindow && Number.isSafeInteger(data?.attempts) ? Number(data?.attempts) : 0;
    if (attempts >= MAX_ATTEMPTS) return false;
    tx.set(ref, {attempts: attempts + 1, until: sameWindow ? data?.until : now + WINDOW_MS});
    return true;
  });
}

export async function clearOwnerLoginAttempts(): Promise<void> {
  await db().collection('loginThrottles').doc('owner').delete();
}

/** One password-reset email per two minutes, only for the configured owner. */
export async function reservePasswordReset(): Promise<boolean> {
 const ref=db().collection('loginThrottles').doc('password-reset');
 return db().runTransaction(async tx=>{const now=Date.now(),r=(await tx.get(ref)).data();if(typeof r?.until==='number'&&r.until>now)return false;tx.set(ref,{until:now+120000});return true;});
}
