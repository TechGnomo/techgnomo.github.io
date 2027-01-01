import 'server-only';
import {mkdtempSync,writeFileSync,renameSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {getVercelOidcTokenSync} from '@vercel/oidc';
import {googleFederationConfig} from './federation-config';

let paths:{config:string;subject:string}|undefined;
/** Firebase Admin's Firestore integration supports ADC. Google Auth reads this
 * external-account config and the rotating host-issued OIDC subject JWT.
 * Never log the JWT or expose any of these files through web routes. */
export function prepareVercelADC(projectId:string) {
  if(process.env.VERCEL!=='1')throw Error('Workload identity requires the configured Vercel runtime');
  const token=getVercelOidcTokenSync();
  if(token.length>65536||!token.match(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/))throw Error('Invalid workload identity token');
  if(!paths){
    const dir=mkdtempSync(join(tmpdir(),'techgnomo-adc-'));
    const config=join(dir,'external-account.json'),subject=join(dir,'subject.jwt');
    const body=googleFederationConfig({
      projectId,
      projectNumber:process.env.GCP_PROJECT_NUMBER??'',
      pool:process.env.GCP_WORKLOAD_IDENTITY_POOL_ID??'',
      provider:process.env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID??'',
      serviceAccount:process.env.GCP_SERVICE_ACCOUNT_EMAIL??''
    },subject);
    writeFileSync(config,JSON.stringify(body),{mode:0o600,flag:'wx'});
    paths={config,subject};
  }
  const temp=paths.subject+'.'+randomUUID();
  writeFileSync(temp,token,{mode:0o600,flag:'wx'});
  renameSync(temp,paths.subject);
  process.env.GOOGLE_APPLICATION_CREDENTIALS=paths.config;
}
