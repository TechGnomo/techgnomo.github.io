import {fileURLToPath} from 'node:url';
import {existsSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
process.chdir(fileURLToPath(root));
if(!existsSync('node_modules/next/dist/bin/next'))throw new Error('Run npm ci first.');
if(!existsSync('.env.local')){const password=randomBytes(18).toString('base64url');writeFileSync('.env.local',readFileSync('.env.example','utf8').replace(/^TECHGNOMO_SEED_PASSWORD=.*$/m,'TECHGNOMO_SEED_PASSWORD='+password),{mode:0o600})}
process.loadEnvFile('.env.local');
if(!process.env.FIREBASE_PROJECT_ID?.startsWith('demo-')||!process.env.FIREBASE_AUTH_EMULATOR_HOST||!process.env.FIRESTORE_EMULATOR_HOST||!process.env.FIREBASE_STORAGE_EMULATOR_HOST||process.env.TECHGNOMO_PREVIEW!=='1')throw Error('Only an isolated demo configuration is permitted by this launcher.');
const java=spawnSync('java',['-version'],{stdio:'ignore'});if(java.status!==0)throw Error('Java 21 or later is required to run Firebase emulators.');
const child=spawn(process.execPath,['node_modules/firebase-tools/lib/bin/firebase.js','emulators:start','--project',process.env.FIREBASE_PROJECT_ID,'--only','auth,firestore,storage'],{stdio:'inherit'});
let app;let stopping=false;
function stop(){if(stopping)return;stopping=true;app?.kill('SIGINT');child.kill('SIGINT')}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
try{
let ready=false;const targets=[process.env.FIREBASE_AUTH_EMULATOR_HOST,process.env.FIRESTORE_EMULATOR_HOST,process.env.FIREBASE_STORAGE_EMULATOR_HOST];
for(let i=0;i<90&&!stopping;i++){const results=await Promise.all(targets.map(async h=>{try{await fetch('http://'+h,{signal:AbortSignal.timeout(1000)});return true}catch{return false}}));if(results.every(Boolean)){ready=true;break}await new Promise(r=>setTimeout(r,1500))}
if(!ready)throw Error('Emulators did not become ready. Check Java, internet for first download, and local ports.');
const seed=spawnSync(process.execPath,['scripts/seed.mjs'],{stdio:'inherit'});if(seed.status!==0)throw Error('Seed failed; see output.');
spawnSync(process.execPath,['scripts/unpack-assets.mjs'],{stdio:'inherit'});
console.log('\nLOCAL PREVIEW: '+process.env.TECHGNOMO_SITE_ORIGIN);console.log('Admin: '+process.env.TECHGNOMO_SITE_ORIGIN+'/admin/login');console.log('Development email: '+process.env.TECHGNOMO_OWNER_EMAIL);console.log('Temporary development password: '+process.env.TECHGNOMO_SEED_PASSWORD);console.log('Never use these credentials in production. Keep this terminal open. Press Ctrl+C to stop.\n');
app=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1'],{stdio:'inherit'});await new Promise((resolve,reject)=>{app.on('exit',resolve);app.on('error',reject);child.on('exit',()=>{if(!stopping)reject(Error('Emulators exited'))})});
}finally{stop()}
