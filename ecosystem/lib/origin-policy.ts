/** Explicit origins, never the untrusted Host or forwarded request headers. */
export function allowedOrigins(env:Record<string,string|undefined>,stage:boolean):string[]{
  const explicit=env.TECHGNOMO_SITE_ORIGIN;
  if(explicit){
    try{const u=new URL(explicit);return u.origin===explicit&&(u.protocol==='https:'||(u.protocol==='http:'&&u.hostname==='127.0.0.1'))?[explicit]:[]}catch{return []}
  }
  if(!stage||env.VERCEL!=='1')return [];
  // Initial private deploy: Vercel's own trusted immutable/system-assigned domain values.
  return [...new Set([env.VERCEL_URL,env.VERCEL_PROJECT_PRODUCTION_URL,env.VERCEL_BRANCH_URL]
    .filter((host):host is string=>Boolean(host&&/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/i.test(host)))
    .map(host=>'https://'+host))];
}
