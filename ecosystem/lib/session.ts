import 'server-only';
import {createHash,randomBytes} from 'node:crypto';
import {cookies} from 'next/headers';
import {db,auth,localMode} from './firebase';
import {allowedOrigins} from './origin-policy';
import {stagingLocked} from './environment';
import {supabaseMode} from './supabase-mode';
import {supabaseLogin,supabaseLogout,supabaseReset,supabaseToken,verifiedSupabaseOwner} from './supabase-auth';

const SESSION='tg_session', SIX_HOURS=21600;
const digest=(token:string)=>createHash('sha256').update(token).digest('hex');
export const ownerEmail=()=>String(process.env.TECHGNOMO_OWNER_EMAIL??'').trim().toLowerCase();
export class VerificationRequired extends Error {
  constructor(public readonly sent:boolean){super('Email verification required')}
}
function authUrl(action:string){
  const key=process.env.FIREBASE_WEB_API_KEY;
  if(!key)throw Error('Auth not configured');
  const host=process.env.FIREBASE_AUTH_EMULATOR_HOST;
  return (host?'http://'+host+'/identitytoolkit.googleapis.com/v1/accounts:':'https://identitytoolkit.googleapis.com/v1/accounts:')+action+'?key='+encodeURIComponent(key);
}
async function sendEmail(payload:Record<string,string>,locale:'en'|'it'){
  const response=await fetch(authUrl('sendOobCode'),{method:'POST',headers:{'content-type':'application/json','X-Firebase-Locale':locale},body:JSON.stringify(payload),cache:'no-store'});
  return response.ok;
}
export async function sendPasswordReset(email:string,locale:'en'|'it'){
  if(!ownerEmail()||email.trim().toLowerCase()!==ownerEmail())return;
  if(supabaseMode()){await supabaseReset(ownerEmail());return;}
  await sendEmail({requestType:'PASSWORD_RESET',email:ownerEmail()},locale);
}
export async function owner(){
  if(supabaseMode()){try{return await verifiedSupabaseOwner(await supabaseToken())}catch{return null}}
  const jar=await cookies(),token=jar.get(SESSION)?.value;
  if(!token||!ownerEmail())return null;
  try{
    const snap=await db().collection('sessions').doc(digest(token)).get(),row=snap.data();
    if(!row||row.email!==ownerEmail()||typeof row.expiresAt!=='number'||row.expiresAt<Date.now()||typeof row.uid!=='string')return null;
    const user=await auth().getUser(row.uid);
    if(user.disabled||user.email?.toLowerCase()!==ownerEmail()||!user.emailVerified)return null;
    const revokedAt=user.tokensValidAfterTime?Date.parse(user.tokensValidAfterTime):0;
    if(typeof row.issuedAt!=='number'||(revokedAt&&row.issuedAt<revokedAt))return null;
    return {uid:row.uid,email:row.email};
  }catch{return null}
}
export async function login(email:string,password:string,locale:'en'|'it'='en'){
  if(!ownerEmail()||email.toLowerCase()!==ownerEmail())throw Error('Invalid credentials');
  if(supabaseMode()){await supabaseLogin(email,password);return;}
  const response=await fetch(authUrl('signInWithPassword'),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true}),cache:'no-store'});
  if(!response.ok)throw Error('Invalid credentials');
  const data=await response.json(),decoded=await auth().verifyIdToken(data.idToken,!localMode);
  if(decoded.email?.toLowerCase()!==ownerEmail())throw Error('Invalid credentials');
  if(!decoded.email_verified){
    let sent=false;
    // Account email verification is requested only after correct owner password.
    // Firebase enforces its own quota, and the application limits login attempts.
    try{sent=await sendEmail({requestType:'VERIFY_EMAIL',idToken:data.idToken},locale)}catch{}
    throw new VerificationRequired(sent);
  }
  const token=randomBytes(32).toString('hex');
  await db().collection('sessions').doc(digest(token)).set({uid:decoded.uid,email:ownerEmail(),issuedAt:Date.now(),expiresAt:Date.now()+SIX_HOURS*1000});
  (await cookies()).set(SESSION,token,{httpOnly:true,secure:!localMode,sameSite:'strict',path:'/',maxAge:SIX_HOURS});
}
export async function logout(){
  if(supabaseMode()){await supabaseLogout();return;}
  const jar=await cookies(),token=jar.get(SESSION)?.value;
  if(token)await db().collection('sessions').doc(digest(token)).delete();
  jar.delete(SESSION);
}
export function requireOrigin(request:Request){
  const origins=allowedOrigins(process.env,stagingLocked());
  if(!origins.includes(request.headers.get('origin')??''))throw Error('Invalid request origin');
}
