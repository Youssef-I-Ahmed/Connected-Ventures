import type { Metadata } from 'next';
import './globals.css';
import './standard.css';
import './landscape.css';
import { Instrument_Serif } from 'next/font/google';
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-serif', display: 'swap' });
export const metadata: Metadata = {title:{default:'Connected Ventures | Connections that empower',template:'%s | Connected Ventures'},description:'Connecting the pieces of success.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" className={serif.variable}><body>{children}</body></html>}
