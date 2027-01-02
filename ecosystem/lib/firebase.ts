import 'server-only';
import {getApps,initializeApp,applicationDefault,cert} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {getStorage} from 'firebase-admin/storage';
import {prepareVercelADC} from './vercel-federation';
import {supabaseMode} from './supabase-mode';
import {SupabaseStore} from './supabase-store';
import type {DocumentStore} from './document-store';

export const localMode=!!process.env.FIRESTORE_EMULATOR_HOST;
export function app(){
  const projectId=process.env.FIREBASE_PROJECT_ID;
  if(!projectId)throw Error('Firebase not configured. See .env.example.');
  if(localMode&&(!projectId.startsWith('demo-')||!process.env.FIREBASE_AUTH_EMULATOR_HOST||!process.env.FIREBASE_STORAGE_EMULATOR_HOST))
    throw Error('Local development must use all emulators in a demo project.');
  if(!localMode&&(projectId.startsWith('demo-')||process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIREBASE_STORAGE_EMULATOR_HOST))
    throw Error('Hosted runtime requires an isolated real project with no emulator variables.');
  const mode=process.env.TECHGNOMO_FIREBASE_CREDENTIAL_MODE??(process.env.VERCEL==='1'?'oidc':'adc');
  if(!localMode&&mode==='oidc')prepareVercelADC(projectId);
  const name='techgnomo';
  const existing=getApps().find(a=>a.name===name);
  if(existing){if(existing.options.projectId!==projectId)throw Error('Staging project mismatch');return existing;}
  if(localMode)return initializeApp({projectId,storageBucket:process.env.FIREBASE_STORAGE_BUCKET},name);
  if(mode==='service-account'){
    // Optional fallback only; configure a dedicated least-privilege account in
    // the host secret store, not a shared admin key or plaintext GitHub file.
    let key:Record<string,unknown>;
    try{key=JSON.parse(process.env.TECHGNOMO_FIREBASE_SERVICE_ACCOUNT_JSON??'')}catch{throw Error('Firebase credential not configured')}
    if(key.project_id!==projectId||typeof key.client_email!=='string'||!key.client_email.endsWith('@'+projectId+'.iam.gserviceaccount.com')||typeof key.private_key!=='string')
      throw Error('Firebase staging credential does not match the configured project');
    return initializeApp({projectId,credential:cert({projectId,clientEmail:key.client_email,privateKey:key.private_key})},name);
  }
  if(mode!=='adc'&&mode!=='oidc')throw Error('Unsupported Firebase credential mode');
  return initializeApp({projectId,storageBucket:process.env.FIREBASE_STORAGE_BUCKET,credential:applicationDefault()},name);
}
export const db=():DocumentStore=>supabaseMode()?new SupabaseStore():getFirestore(app()) as unknown as DocumentStore;
export const auth=()=>getAuth(app());
export const bucket=()=>getStorage(app()).bucket();
