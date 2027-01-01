import 'server-only';
import {getApps,initializeApp,applicationDefault} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {getStorage} from 'firebase-admin/storage';
export const localMode=!!process.env.FIRESTORE_EMULATOR_HOST;
export function app(){const projectId=process.env.FIREBASE_PROJECT_ID;if(!projectId)throw new Error('Firebase not configured. See .env.example.');if(localMode&&(!projectId.startsWith('demo-')||!process.env.FIREBASE_AUTH_EMULATOR_HOST||!process.env.FIREBASE_STORAGE_EMULATOR_HOST))throw new Error('Local development must use all emulators in a demo project.');if(!localMode&&projectId.startsWith('demo-'))throw new Error('Demo project requires emulator hosts.');return getApps()[0]??initializeApp({projectId,storageBucket:process.env.FIREBASE_STORAGE_BUCKET,...(!localMode?{credential:applicationDefault()}:{})})}
export const db=()=>getFirestore(app());
export const auth=()=>getAuth(app());
export const bucket=()=>getStorage(app()).bucket();
