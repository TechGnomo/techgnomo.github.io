import {NextRequest,NextResponse} from 'next/server';
import {reviewOnly} from './lib/environment';
export function proxy(req:NextRequest){const path=req.nextUrl.pathname,first=path.split('/')[1];const locale=first==='en'||first==='it'?first:req.cookies.get('tg_locale')?.value==='it'?'it':'en';const headers=new Headers(req.headers);headers.set('x-tg-locale',locale);const response=NextResponse.next({request:{headers}});if(reviewOnly()||path.startsWith('/admin')||path.startsWith('/api/')){response.headers.set('X-Robots-Tag','noindex, nofollow');response.headers.set('Cache-Control','private, no-store')}return response}
export const config={matcher:['/((?!_next/static|_next/image|fonts|art|mark.svg).*)']};
