/** Pure storage selection and deterministic path policy, shared with tests. */
export type MediaProvider='firebase-storage'|'vercel-blob'|'supabase-storage';
export const UPLOAD_LIMIT=3_500_000;
export const STORED_IMAGE_LIMIT=1_000_000;
export function mediaProvider(local:boolean,configured?:string):MediaProvider {
  if(local){
    if(configured&&configured!=='firebase-storage')throw Error('Local preview must use isolated Firebase Storage emulation');
    return 'firebase-storage';
  }
  if(configured!=='vercel-blob')throw Error('Hosted uploads require the configured private Vercel Blob store');
  return 'vercel-blob';
}
export function mediaPath(provider:MediaProvider,id:string){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Invalid media identifier');
  return provider!=='firebase-storage'?'private/'+id+'.webp':'private/'+id;
}
