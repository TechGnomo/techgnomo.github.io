import test from 'node:test';
import assert from 'node:assert/strict';
import {mediaProvider,mediaPath,UPLOAD_LIMIT,STORED_IMAGE_LIMIT} from '../lib/media-provider.ts';
import {googleFederationConfig} from '../lib/federation-config.ts';
import {allowedOrigins} from '../lib/origin-policy.ts';

test('Hosted media refuses Firebase Storage and unconfigured provider',()=>{
 assert.equal(mediaProvider(true),'firebase-storage');
 assert.throws(()=>mediaProvider(true,'vercel-blob'));
 assert.throws(()=>mediaProvider(false,'firebase-storage'));
 assert.throws(()=>mediaProvider(false,undefined));
 assert.equal(mediaProvider(false,'vercel-blob'),'vercel-blob');
});
test('Private media keys are immutable UUID paths, safely below hosting payload caps',()=>{
 const id='12345678-1234-1234-1234-123456789abc';
 assert.equal(mediaPath('vercel-blob',id),'private/'+id+'.webp');
 assert.equal(mediaPath('firebase-storage',id),'private/'+id);
 assert.throws(()=>mediaPath('vercel-blob','../secret'));
 assert.equal(UPLOAD_LIMIT,3_500_000);
 assert.equal(STORED_IMAGE_LIMIT,1_000_000);
});
test('External account federation configuration locks identity to intended project',()=>{
 const cfg={projectNumber:'123456789012',pool:'vercel-pool',provider:'vercel-provider',serviceAccount:'tg-staging-runtime@techgnomo-staging-foo.iam.gserviceaccount.com',projectId:'techgnomo-staging-foo'};
 const output=googleFederationConfig(cfg,'/tmp/tg-private/subject.jwt');
 assert.equal(output.type,'external_account');
 assert.match(output.audience,/123456789012\/locations\/global\/workloadIdentityPools\/vercel-pool\/providers\/vercel-provider$/);
 assert.equal(output.credential_source.file,'/tmp/tg-private/subject.jwt');
 assert(!('private_key'in output));
 assert.throws(()=>googleFederationConfig({...cfg,serviceAccount:'tg-staging-runtime@clear-money-path.iam.gserviceaccount.com'},'local'));
 assert.throws(()=>googleFederationConfig({...cfg,provider:'../evil'},'local'));
});
test('Staging Vercel origin allowlist trusts only system-assigned Vercel hosts',()=>{
 const env={VERCEL:'1',VERCEL_URL:'techgnomo-staging-abc.vercel.app',VERCEL_PROJECT_PRODUCTION_URL:'techgnomo-staging.vercel.app',VERCEL_BRANCH_URL:'example.evil.invalid'};
 assert.deepEqual(allowedOrigins(env,true),['https://techgnomo-staging-abc.vercel.app','https://techgnomo-staging.vercel.app']);
 assert.deepEqual(allowedOrigins(env,false),[]);
 assert.deepEqual(allowedOrigins({...env,TECHGNOMO_SITE_ORIGIN:'https://stage.example.com'},true),['https://stage.example.com']);
 assert.deepEqual(allowedOrigins({...env,TECHGNOMO_SITE_ORIGIN:'https://example.com/path'},true),[]);
 assert.deepEqual(allowedOrigins({TECHGNOMO_SITE_ORIGIN:'http://127.0.0.1:3000'},true),['http://127.0.0.1:3000']);
});
