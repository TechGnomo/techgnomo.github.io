import {reviewOnly} from '@/lib/environment';
import {MetadataRoute} from 'next';
export default function robots():MetadataRoute.Robots{return reviewOnly()?{rules:{userAgent:'*',disallow:'/'}}:{rules:{userAgent:'*',allow:'/',disallow:['/admin','/api']},sitemap:(process.env.TECHGNOMO_CANONICAL_ORIGIN??'https://techgnomo.com')+'/sitemap.xml'}}
