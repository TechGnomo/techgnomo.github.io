import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {owner,ownerEmail,login,logout,requireOrigin,VerificationRequired,sendPasswordReset} from '@/lib/session';
import * as data from '@/lib/data';
import {stagingLocked} from '@/lib/environment';
import {reserveOwnerLoginAttempt,clearOwnerLoginAttempts,reservePasswordReset} from '@/lib/rate-limit';
import {Locale} from '@/lib/model';
import {supabaseMode} from '@/lib/supabase-mode';
import {supabaseChangePassword} from '@/lib/supabase-auth';
const noCache={'Cache-Control':'private, no-store'};
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:noCache});
type Context={params:Promise<{action:string[]}>};
export async function POST(req:Request,ctx:Context){try{requireOrigin(req);const {action}=await ctx.params;const name=action.join('/');if(name==='locale'){const b=await req.json();if(!['en','it'].includes(b.locale))return json({error:'Invalid locale'},400);(await cookies()).set('tg_locale',b.locale,{path:'/',sameSite:'lax',maxAge:365*24*60*60});return json({ok:true})}
if(name==='login'){const b=await req.json();const email=typeof b.email==='string'?b.email.trim().toLowerCase():'',password=typeof b.password==='string'?b.password:'';if(!ownerEmail()||email!==ownerEmail()||!password||password.length>1024)return json({error:'Invalid credentials or authentication unavailable.'},401);try{if(!await reserveOwnerLoginAttempt())return json({error:'Too many attempts; try again later.'},429);await login(email,password,b.locale==='it'?'it':'en');await clearOwnerLoginAttempts().catch(()=>{});return json({ok:true})}catch(e){if(e instanceof VerificationRequired)return json({error:e.sent?'Verification email sent. Verify your email and try again.':'Email verification is required. Ask the owner to check the account setup.',code:'VERIFY_EMAIL'},403);return json({error:'Invalid credentials or authentication unavailable.'},401)}}
if(name==='password-reset'){const b=await req.json();const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';if(email===ownerEmail()&&email){try{if(await reservePasswordReset())await sendPasswordReset(email,b.locale==='it'?'it':'en')}catch{}}return json({ok:true})}
if(name==='recover'&&supabaseMode()){const b=await req.json();if(typeof b.token!=='string'||typeof b.password!=='string')return json({error:'Invalid recovery request'},400);await supabaseChangePassword(b.token,b.password);return json({ok:true})}
if(!await owner())return json({error:'Authentication required'},401);
if(name==='logout'){await logout();return json({ok:true})}
if(name==='upload'){const form=await req.formData();const file=form.get('file');if(!(file instanceof File))return json({error:'Provide an image'},400);return json(await data.upload(file,String(form.get('alt')??'')))}
const b=await req.json();switch(name){
case 'content/save':return json(await data.saveContent(b));
case 'content/publish':return json(await data.publish(b.id));
case 'content/unpublish':return json(await data.unpublish(b.id));
case 'content/archive':return json(await data.unpublish(b.id,true));
case 'content/restore':return json(await data.restoreVersion(b.id,b.versionId));
case 'content/translate':return json(await data.generateTranslation(b.id));
case 'content/approve':if(!['en','it'].includes(b.locale))return json({error:'Invalid locale'},400);return json(await data.approveTranslation(b.id,b.locale as Locale));
case 'inventory/save':return json(await data.saveInventory(b));
case 'inventory/action':return json(await data.consume(b.id,b.action));
default:return json({error:'Not found'},404)
}}catch(e){const m=e instanceof Error?e.message:'Operation failed';return json({error:m==='Invalid request origin'?'Request origin denied':m},m==='Invalid request origin'?403:400)}}
export async function GET(req:Request,ctx:Context){const {action}=await ctx.params;const name=action[0];if(name==='media'&&action[1]){try{const authenticated=!!await owner();if(stagingLocked()&&!authenticated)return new Response('Not found',{status:404,headers:noCache});const result=await data.mediaBytes(action[1],authenticated);if(!result)return new Response('Not found',{status:404,headers:noCache});return new Response(new Uint8Array(result.bytes),{headers:{...noCache,'Content-Type':result.row.contentType,'Content-Disposition':'inline'}})}catch{return new Response('Not found',{status:404,headers:noCache})}}
if(!await owner())return json({error:'Authentication required'},401);
if(name==='export'){const collections=['drafts','draftVersions','inventoryItems','inventoryTransactions','mediaAssets','publishedContent','publishedTastings'];const all=Object.fromEntries(await Promise.all(collections.map(async n=>[n,await data.list(n)])));const encoder=new TextEncoder();const output=JSON.stringify({exportedAt:new Date().toISOString(),...all},null,2);let offset=0;const stream=new ReadableStream<Uint8Array>({pull(controller){if(offset>=output.length){controller.close();return;}const end=Math.min(output.length,offset+65536);let stop=end;if(stop<output.length&&/[\uD800-\uDBFF]/.test(output[stop-1]))stop--;controller.enqueue(encoder.encode(output.slice(offset,stop)));offset=stop;}});return new Response(stream,{headers:{...noCache,'Content-Type':'application/json','Content-Disposition':'attachment; filename="techgnomo-export.json"'}})}
return json({error:'Not found'},404)}
