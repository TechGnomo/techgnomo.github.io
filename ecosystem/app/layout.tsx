import type {Metadata} from 'next';
import {headers,cookies} from 'next/headers';
import './globals.css';
import {reviewOnly} from '@/lib/environment';
export const metadata:Metadata={title:{default:'TechGnomo — Three passions. One identity.',template:'%s | TechGnomo'},description:'Technology, hospitality and wine. A personal platform by Fabio D’Anna.',robots:reviewOnly()?{index:false,follow:false}:undefined,icons:{icon:'/mark.svg'}};
export default async function Root({children}:{children:React.ReactNode}){const h=await headers(),c=await cookies();const lang=h.get('x-tg-locale')==='it'||(!h.get('x-tg-locale')&&c.get('tg_locale')?.value==='it')?'it':'en';return <html lang={lang}><body>{children}</body></html>}
