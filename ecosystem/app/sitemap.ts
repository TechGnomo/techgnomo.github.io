import {reviewOnly} from '@/lib/environment';
import {MetadataRoute} from 'next';
import {publicRecords} from '@/lib/data';
import {contentPath} from '@/lib/model';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{if(reviewOnly())return [];const base=process.env.TECHGNOMO_CANONICAL_ORIGIN??'https://techgnomo.com';const records=await publicRecords();return (['en','it'] as const).flatMap(l=>['','/tech','/hospitality','/hospitality/guide','/enologia','/about','/privacy','/contact'].map(p=>({url:base+'/'+l+p})).concat(records.filter(r=>r.copies[l]&&!r.illustrative).map(r=>({url:base+contentPath(r,l)}))))}
