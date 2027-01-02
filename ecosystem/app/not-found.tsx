import Link from 'next/link';
import {headers} from 'next/headers';
export default async function NotFound(){const l=(await headers()).get('x-tg-locale')==='it'?'it':'en';return <div className="public theme-home not-found"><span className="wordmark">TechGnomo.</span><h1>404</h1><p>{l==='it'?'Pagina non trovata':'Page not found'}</p><Link className="button" href={'/'+l}>{l==='it'?'Torna alla homepage':'Back to homepage'} →</Link></div>}
