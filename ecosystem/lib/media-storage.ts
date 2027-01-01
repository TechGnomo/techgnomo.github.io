import 'server-only';
import {get,put,del} from '@vercel/blob';
import {bucket,localMode} from './firebase';
import {mediaProvider,mediaPath,MediaProvider,STORED_IMAGE_LIMIT} from './media-provider';

export function activeMediaProvider(){return mediaProvider(localMode,process.env.TECHGNOMO_MEDIA_PROVIDER);}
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
  if(provider==='firebase-storage'){
    await bucket().file(path).save(bytes,{metadata:{contentType:'image/webp'},resumable:false});return;
  }
  // Never emit the Blob URL or a read/write token to the browser.
  await put(path,bytes,{...options(),access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'image/webp'});
}
export async function readPhoto(id:string,provider:MediaProvider){
  requireActive(provider);
  const path=mediaPath(provider,id);
  if(provider==='firebase-storage'){const [bytes]=await bucket().file(path).download();return bytes;}
  const result=await get(path,{...options(),access:'private'});
  if(!result||result.statusCode!==200||result.blob.contentType!=='image/webp'||result.blob.size>STORED_IMAGE_LIMIT)return null;
  const bytes=Buffer.from(await new Response(result.stream).arrayBuffer());
  return bytes.length<=STORED_IMAGE_LIMIT?bytes:null;
}
export async function deletePhoto(id:string,provider:MediaProvider){
  requireActive(provider);
  const path=mediaPath(provider,id);
  if(provider==='firebase-storage')await bucket().file(path).delete({ignoreNotFound:true});
  else await del(path,options());
}
