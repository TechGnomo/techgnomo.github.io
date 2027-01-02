type Json=Record<string,unknown>;
export interface StoreSnapshot{readonly id:string;readonly exists:boolean;data():Json|undefined}
export interface StoreDocument{readonly id:string;readonly path:string;get():Promise<StoreSnapshot>;set(value:object):Promise<unknown>;update(value:object):Promise<unknown>;delete():Promise<unknown>}
export interface StoreCollection{doc(id:string):StoreDocument;limit(n:number):{get():Promise<{docs:StoreSnapshot[]}>}}
export interface StoreBatch{set(ref:StoreDocument,value:object):StoreBatch;update(ref:StoreDocument,value:object):StoreBatch;delete(ref:StoreDocument):StoreBatch;commit():Promise<unknown>}
export interface StoreTransaction{get(ref:StoreDocument):Promise<StoreSnapshot>;set(ref:StoreDocument,value:object):StoreTransaction;update(ref:StoreDocument,value:object):StoreTransaction;delete(ref:StoreDocument):StoreTransaction}
export interface DocumentStore{collection(name:string):StoreCollection;batch():StoreBatch;runTransaction<T>(fn:(tx:StoreTransaction)=>Promise<T>):Promise<T>}
