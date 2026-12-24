import Link from 'next/link';
import { COPY } from '../../copy';
const t = COPY.ar.missing;
export default function NotFound(){return <main className="ar-missing"><h1>404</h1><p>{t.text}</p><Link className="pill" href="/ar">{t.home}</Link></main>;}
