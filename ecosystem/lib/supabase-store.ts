import 'server-only';
import type {DocumentStore,StoreDocument,StoreCollection,StoreSnapshot,StoreBatch,StoreTransaction} from './document-store';
import {sbRequest,supabaseToken} from './supabase-auth';
type Json=Record<string,unknown>;
type Row={collection:string;id:string;revision:number;body:Json};
type Read={collection:string;id:string;revision:number|null};
type Write={collection:string;id:string;op:'set'|'update'|'delete';body?:object};
const names=new Set(['drafts','draftVersions','inventoryItems','inventoryTransactions','mediaAssets','publishedContent','publishedTastings','uniqueSlugs']);
const idOk=(s:string)=>/^[a-zA-Z0-9_-]{1,200}$/.test(s);
class Snap implements StoreSnapshot {
 constructor(readonly id:string,readonly row:Row|null){}
 get exists(){return !!this.row}
 data(){return this.row?.body}
}
class Conflict extends Error{}
export class SupabaseStore implements DocumentStore{
 private async request(path:string,method='GET',body?:unknown){
  const token=await supabaseToken();if(!token)throw Error('Authentication required');
  const res=await sbRequest('/rest/v1/'+path,method,body,token);
  if(!res.ok){const x=await res.json().catch(()=>({}));if(x.code==='40001')throw new Conflict('Concurrent update');throw Error('Database operation failed');}
  return res.status===204?null:await res.json();
 }
 private parts(ref:StoreDocument){const [collection,id,...rest]=ref.path.split('/');if(rest.length||!names.has(collection)||!idOk(id))throw Error('Invalid record');return{collection,id}}
 private async read(ref:StoreDocument){
  const {collection,id}=this.parts(ref),q=new URLSearchParams({collection:'eq.'+collection,id:'eq.'+id,select:'collection,id,revision,body',limit:'1'});
  const rows=await this.request('tg_documents?'+q);if(!Array.isArray(rows))throw Error('Invalid database response');return new Snap(id,rows[0]??null);
 }
 private write(ref:StoreDocument,op:Write['op'],body?:object):Write{return{...this.parts(ref),op,...(body?{body}:{})}}
 private async apply(reads:Read[],writes:Write[]){return this.request('rpc/tg_apply','POST',{reads,writes})}
 collection(collection:string):StoreCollection{
  if(!names.has(collection))throw Error('Invalid collection');
  return {doc:(id)=>{if(!idOk(id))throw Error('Invalid ID');const ref:StoreDocument={id,path:collection+'/'+id,get:()=>this.read(ref),set:v=>this.apply([],[this.write(ref,'set',v)]),update:v=>this.apply([],[this.write(ref,'update',v)]),delete:()=>this.apply([],[this.write(ref,'delete')])};return ref},
   limit:(n)=>({get:async()=>{const q=new URLSearchParams({collection:'eq.'+collection,select:'collection,id,revision,body',order:'id.asc',limit:String(Math.min(Math.max(1,n),1000))});const rows=await this.request('tg_documents?'+q);if(!Array.isArray(rows))throw Error('Invalid database response');return{docs:rows.map(r=>new Snap(r.id,r))}}})};
 }
 batch():StoreBatch{
  const writes:Write[]=[];const batch:StoreBatch={set:(ref,v)=>{writes.push(this.write(ref,'set',v));return batch},update:(ref,v)=>{writes.push(this.write(ref,'update',v));return batch},delete:ref=>{writes.push(this.write(ref,'delete'));return batch},commit:()=>this.apply([],writes)};return batch;
 }
 async runTransaction<T>(fn:(tx:StoreTransaction)=>Promise<T>):Promise<T>{
  for(let attempt=0;attempt<3;attempt++){
   const reads=new Map<string,Read>(),snapshots=new Map<string,Snap>(),writes:Write[]=[];
   const tx:StoreTransaction={get:async ref=>{const cached=snapshots.get(ref.path);if(cached)return cached;const snap=await this.read(ref);snapshots.set(ref.path,snap);reads.set(ref.path,{...this.parts(ref),revision:snap.row?.revision??null});return snap},set:(ref,v)=>{writes.push(this.write(ref,'set',v));return tx},update:(ref,v)=>{writes.push(this.write(ref,'update',v));return tx},delete:ref=>{writes.push(this.write(ref,'delete'));return tx}};
   try{const result=await fn(tx);await this.apply([...reads.values()],writes);return result}catch(e){if(e instanceof Conflict&&attempt<2)continue;throw e}
  }throw Error('Concurrent update; reload and retry');
 }
}
