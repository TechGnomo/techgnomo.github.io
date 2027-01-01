import assert from 'node:assert/strict';
import {request} from '@playwright/test';
import fs from 'node:fs/promises';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';

const origin=process.env.TECHGNOMO_SITE_ORIGIN;
const email=process.env.TECHGNOMO_OWNER_EMAIL,password=process.env.TECHGNOMO_SEED_PASSWORD;
const anon=await request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
const owner=await request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
const app=initializeApp({projectId:'demo-techgnomo'},'staging-tests');
const db=getFirestore(app);
const checks=[];
const pass=(s)=>{checks.push(s);console.log('PASS',s)};
try {
  for(const path of ['/en','/it/tech','/en/enologia/tastings/sample-nebbiolo']){
    const r=await anon.get(path,{maxRedirects:0});assert.equal(r.status(),307,path);assert.match(r.headers().location,/admin\/login/);assert.match(r.headers()['x-robots-tag'],/noindex/);
  }
  assert.equal((await anon.get('/admin/login')).status(),200);
  assert.equal((await anon.get('/api/export')).status(),401);
  assert.equal((await anon.get('/robots.txt')).status(),200);
  assert.match(await (await anon.get('/robots.txt')).text(),/Disallow: \//);
  assert(!((await (await anon.get('/sitemap.xml')).text()).includes('techgnomo.com/en')));
  pass('Staging: direct public-page requests require owner sign-in, non-indexable, private export denied');
  assert.equal((await owner.post('/api/login',{data:{email,password}})).status(),200);
  assert.equal((await owner.get('/en')).status(),200);
  assert.equal((await owner.get('/it/enologia')).status(),200);
  assert.equal((await owner.get('/admin')).status(),200);
  pass('Staging: authenticated owner accesses website in both languages and dashboard');
  const binary=await fs.readFile('public/art/tech.webp');
  const uploaded=await owner.post('/api/upload',{multipart:{file:{name:'staging-image.webp',mimeType:'image/webp',buffer:binary},alt:'Staging access test'}});
  assert.equal(uploaded.status(),200,await uploaded.text());
  const image=await uploaded.json();
  const saved=await owner.post('/api/content/save',{data:{section:'tech',type:'project',slug:'staging-media-check',sourceLocale:'en',copies:{en:{title:'Staging media check',summary:'Test',body:'Staging only'},it:{title:'',summary:'',body:''}},imageId:image.id}});
  assert.equal(saved.status(),200,await saved.text());const row=await saved.json();
  assert.equal((await owner.post('/api/content/publish',{data:{id:row.id}})).status(),200);
  assert.equal((await anon.get('/api/media/'+image.id)).status(),404);
  assert.equal((await owner.get('/api/media/'+image.id)).status(),200);
  pass('Staging: even published media is inaccessible to anonymous visitors');
  // The shared counter is deliberately independent of X-Forwarded-For.
  const attacker=await request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
  try{
    for(let i=0;i<8;i++){const r=await attacker.post('/api/login',{headers:{'X-Forwarded-For':'192.0.2.'+(i+1)},data:{email,password:'wrong-password-'+i}});assert.equal(r.status(),401);}
    const refused=await attacker.post('/api/login',{headers:{'X-Forwarded-For':'198.51.100.44'},data:{email,password:'wrong-again'}});assert.equal(refused.status(),429);
    assert.equal((await owner.get('/admin')).status(),200);
    pass('Staging: durable cross-instance login-throttle policy survives changing claimed source IP; existing session remains usable');
  }finally{await attacker.dispose();await db.collection('loginThrottles').doc('owner').delete()}
  const auth=getAuth(app),u=await auth.getUserByEmail(email);
  await new Promise(r=>setTimeout(r,1200));await auth.revokeRefreshTokens(u.uid);
  assert.equal((await owner.get('/admin',{maxRedirects:0})).status(),307);
  pass('Staging: administrative session denied after Firebase refresh-token revocation');
  await auth.updateUser(u.uid,{emailVerified:false});
  const unverified=await owner.post('/api/login',{data:{email,password,locale:'it'}});assert.equal(unverified.status(),403);assert.equal((await unverified.json()).code,'VERIFY_EMAIL');
  const emu='http://'+process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const oobs=async()=>{const r=await fetch(emu+'/emulator/v1/projects/demo-techgnomo/oobCodes');assert.equal(r.status,200);return (await r.json()).oobCodes??[]};
  const code=(await oobs()).find(x=>x.email===email&&x.requestType==='VERIFY_EMAIL');assert(code,'Verification action code not issued');
  const verify=await fetch(emu+'/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({oobCode:code.oobCode})});assert.equal(verify.status,200,await verify.text());
  assert.equal((await owner.post('/api/login',{data:{email,password}})).status(),200);
  pass('Staging: new owner email verification is required and Firebase emulator action link completes sign-in');
  const count=()=>oobs().then(rows=>rows.filter(x=>x.requestType==='PASSWORD_RESET').length);
  const before=await count();assert.equal((await anon.post('/api/password-reset',{data:{email:'unknown@example.test'}})).status(),200);assert.equal(await count(),before);
  assert.equal((await anon.post('/api/password-reset',{data:{email,locale:'it'}})).status(),200);assert.equal(await count(),before+1);
  assert.equal((await anon.post('/api/password-reset',{data:{email}})).status(),200);assert.equal(await count(),before+1);
  pass('Staging: owner password-reset action is sent to configured account only and repeated reset is throttled');

  await fs.writeFile('test-results/staging-checks.json',JSON.stringify({passed:checks,failed:[]},null,2));
}catch(error){await fs.writeFile('test-results/staging-checks.json',JSON.stringify({passed:checks,failed:[String(error)]},null,2));throw error}
finally{await db.collection('loginThrottles').doc('owner').delete().catch(()=>{});await owner.dispose();await anon.dispose();await deleteApp(app)}
process.exit(0);
