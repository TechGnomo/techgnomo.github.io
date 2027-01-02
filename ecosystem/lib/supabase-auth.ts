import 'server-only';
import {cookies} from 'next/headers';
import {SUPABASE_COOKIE} from './supabase-mode';
const trustedEmail=()=>String(process.env.TECHGNOMO_OWNER_EMAIL??'').trim().toLowerCase();
export const supabaseUid=()=>process.env.TECHGNOMO_SUPABASE_OWNER_UID??'';
export function supabaseConfig(){
 const url=process.env.TECHGNOMO_SUPABASE_URL??'',key=process.env.TECHGNOMO_SUPABASE_PUBLISHABLE_KEY??'';
 if(!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url)||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)||!/^[0-9a-f-]{36}$/i.test(supabaseUid())||!trustedEmail())throw Error('Supabase staging not configured');
 if(process.env.TECHGNOMO_OWNER_FIREWALL_CONFIRMED!=='1')throw Error('Staging firewall must be configured first');
 if(process.env.FIRESTORE_EMULATOR_HOST||process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIREBASE_STORAGE_EMULATOR_HOST)throw Error('Mixed backend configuration');
 return{url,key};
}
export async function supabaseToken(){return(await cookies()).get(SUPABASE_COOKIE)?.value??'';}
export async function sbRequest(path:string,method='GET',body?:unknown,token?:string,headers:Record<string,string>={}){
 const {url,key}=supabaseConfig();
 return fetch(url+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:body instanceof Uint8Array?Buffer.from(body):JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(15000),redirect:'error'});
}
export async function verifiedSupabaseOwner(token:string){
 if(!token||token.length>3800||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token))return null;
 const {url}=supabaseConfig();let claims:any;
 try{claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString())}catch{return null}
 const now=Math.floor(Date.now()/1000);
 if(claims.iss!==url+'/auth/v1'||claims.aud!=='authenticated'||claims.role!=='authenticated'||claims.sub!==supabaseUid()||claims.email?.toLowerCase()!==trustedEmail()||typeof claims.session_id!=='string'||!Number.isSafeInteger(claims.exp)||!Number.isSafeInteger(claims.iat)||claims.exp<=now||claims.iat>now+60||claims.exp-claims.iat>3600+60)return null;
 const response=await sbRequest('/auth/v1/user','GET',undefined,token);if(!response.ok)return null;
 const user=await response.json();
 if(user.id!==supabaseUid()||user.email?.toLowerCase()!==trustedEmail()||!user.email_confirmed_at||(user.banned_until&&Date.parse(user.banned_until)>Date.now()))return null;
 const allowed=await sbRequest('/rest/v1/rpc/tg_owner_status','POST',{},token);if(!allowed.ok||await allowed.json()!==true)return null;
 return{uid:user.id as string,email:trustedEmail(),expiresAt:claims.exp as number};
}
export async function supabaseLogin(email:string,password:string){
 const response=await sbRequest('/auth/v1/token?grant_type=password','POST',{email,password});if(!response.ok)throw Error('Invalid credentials');
 const {access_token:token}=await response.json();if(typeof token!=='string')throw Error('Invalid credentials');
 const account=await verifiedSupabaseOwner(token);if(!account)throw Error('Invalid credentials');
 const maxAge=Math.min(3600,account.expiresAt-Math.floor(Date.now()/1000));if(maxAge<1)throw Error('Invalid credentials');
 (await cookies()).set(SUPABASE_COOKIE,token,{httpOnly:true,secure:true,sameSite:'strict',path:'/',maxAge});
}
export async function supabaseLogout(){
 const token=await supabaseToken();
 try{if(token)await sbRequest('/auth/v1/logout?scope=local','POST',undefined,token)}finally{(await cookies()).delete(SUPABASE_COOKIE)}
}
export async function supabaseReset(email:string){
 const site=process.env.TECHGNOMO_SITE_ORIGIN;
 if(!site||!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(site))throw Error('Recovery URL not configured');
 await sbRequest('/auth/v1/recover?redirect_to='+encodeURIComponent(site+'/admin/recover'),'POST',{email});
}
export async function supabaseChangePassword(token:string,password:string){
 if(password.length<12||password.length>1024||!await verifiedSupabaseOwner(token))throw Error('Invalid or expired recovery link');
 const response=await sbRequest('/auth/v1/user','PUT',{password},token);
 if(!response.ok)throw Error('Unable to update password; request a new recovery link');
 await sbRequest('/auth/v1/logout?scope=global','POST',undefined,token).catch(()=>{});
 (await cookies()).delete(SUPABASE_COOKIE);
}
