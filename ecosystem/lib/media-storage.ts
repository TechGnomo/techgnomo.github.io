import 'server-only';
import {get,put,del} from '@vercel/blob';
import {bucket,localMode} from './firebase';
import {supabaseMode} from './supabase-mode';
import {sbRequest,supabaseToken} from './supabase-auth';
import {mediaProvider,mediaPath,MediaProvider,STORED_IMAGE_LIMIT} from './media-provider';

export function activeMediaProvider(){if(supabaseMode()){if(localMode||process.env.TECHGNOMO_MEDIA_PROVIDER!=='supabase-storage')throw Error('Supabase private storage not configured');return 'supabase-storage' as const}return mediaProvider(localMode,process.env.TECHGNOMO_MEDIA_PROVIDER);}
function options(){
  const storeId=process.env.BLOB_STORE_ID;
  if(!storeId||!/^store_[a-zA-Z0-9_-]+$/.test(storeId)||process.env.VERCEL!=='1')throw Error('Private Blob store not configured');
  return {storeId};
}
function requireActive(provider:MediaProvider){
  if(provider!==activeMediaProvider())throw Error('Media provider mismatch; no cross-environment access');
}
export async function storePhoto(id:string,bytes:Buffer,provider=activeMediaProvider()){
  requireActive(provider);
  const path=mediaPath(provider,id);
  if(bytes.length>STORED_IMAGE_LIMIT)throw Error('Normalized photo exceeds 1 MB');
  if(provider==='supabase-storage'){const token=await supabaseToken();if(!token)throw Error('Authentication required');const r=await sbRequest('/storage/v1/object/techgnomo-private/'+path,'POST',bytes,token,{'Content-Type':'image/webp','x-upsert':'false'});if(!r.ok)throw Error('Photo upload failed');return;}
  if(provider==='firebase-storage'){
    await bucket().file(path).save(bytes,{metadata:{contentType:'image/webp'},resumable:false});return;
  }
  // Never emit the Blob URL or a read/write token to the browser.
  await put(path,bytes,{...options(),access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'image/webp'});
}
export async function readPhoto(id:string,provider:MediaProvider){
  requireActive(provider);
  const path=mediaPath(provider,id);
  if(provider==='supabase-storage'){const token=await supabaseToken();if(!token)return null;const r=await sbRequest('/storage/v1/object/authenticated/techgnomo-private/'+path,'GET',undefined,token);if(!r.ok||r.headers.get('content-type')?.split(';')[0]!=='image/webp')return null;const bytes=Buffer.from(await r.arrayBuffer());return bytes.length<=STORED_IMAGE_LIMIT?bytes:null;}
  if(provider==='firebase-storage'){const [bytes]=await bucket().file(path).download();return bytes;}
  const result=await get(path,{...options(),access:'private'});
  if(!result||result.statusCode!==200||result.blob.contentType!=='image/webp'||result.blob.size>STORED_IMAGE_LIMIT)return null;
  const bytes=Buffer.from(await new Response(result.stream).arrayBuffer());
  return bytes.length<=STORED_IMAGE_LIMIT?bytes:null;
}
export async function deletePhoto(id:string,provider:MediaProvider){
  requireActive(provider);
  const path=mediaPath(provider,id);
  if(provider==='supabase-storage'){const token=await supabaseToken();if(!token)throw Error('Authentication required');const r=await sbRequest('/storage/v1/object/techgnomo-private/'+path,'DELETE',undefined,token);if(!r.ok)throw Error('Photo removal failed');return;}
  if(provider==='firebase-storage')await bucket().file(path).delete({ignoreNotFound:true});
  else await del(path,options());
}
