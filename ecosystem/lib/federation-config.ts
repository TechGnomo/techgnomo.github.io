/** Google external-account configuration; no long-lived service-account key.
 * Values are supplied only by the staging host's administrator. */
export type FederationConfig = {
  projectNumber:string;pool:string;provider:string;serviceAccount:string;projectId:string
};
export function googleFederationConfig(values:FederationConfig,tokenPath:string) {
  const {projectNumber,pool,provider,serviceAccount,projectId}=values;
  if(!/^\d{5,20}$/.test(projectNumber)||
     !/^[a-z0-9-]{4,32}$/.test(pool)||!/^[a-z0-9-]{4,32}$/.test(provider)||
     !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId)||
     !serviceAccount.endsWith('@'+projectId+'.iam.gserviceaccount.com')||
     !/^[a-z][a-z0-9-]{4,28}[a-z0-9]@([a-z0-9-]+)\.iam\.gserviceaccount\.com$/.test(serviceAccount))
    throw Error('Invalid staging workload identity configuration');
  return {
    type:'external_account',
    audience:'//iam.googleapis.com/projects/'+projectNumber+'/locations/global/workloadIdentityPools/'+pool+'/providers/'+provider,
    subject_token_type:'urn:ietf:params:oauth:token-type:jwt',
    token_url:'https://sts.googleapis.com/v1/token',
    service_account_impersonation_url:'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/'+serviceAccount+':generateAccessToken',
    credential_source:{file:tokenPath,format:{type:'text'}}
  };
}
