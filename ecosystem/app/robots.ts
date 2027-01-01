import {MetadataRoute} from 'next';
export default function robots():MetadataRoute.Robots{return process.env.TECHGNOMO_PREVIEW==='1'?{rules:{userAgent:'*',disallow:'/'}}:{rules:{userAgent:'*',allow:'/',disallow:['/admin','/api']},sitemap:(process.env.TECHGNOMO_CANONICAL_ORIGIN??'https://techgnomo.com')+'/sitemap.xml'}}
