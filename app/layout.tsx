import type { Metadata } from 'next';
import './globals.css';
import './standard.css';
import './landscape.css';
import { Instrument_Serif } from 'next/font/google';
import { OPENING } from './opening';
import { PageTurn } from './page-turn';
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-serif', display: 'swap', preload: false });
export const metadata: Metadata = {title:{default:'Connected Ventures | Connections that empower',template:'%s | Connected Ventures'},description:'Connecting the pieces of success.'};
export default function RootLayout({children}:{children:React.ReactNode}){
  return (
    <html lang="en" className={serif.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html: OPENING}} />
        <link rel="preload" href="/fonts/inter-regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/inter-bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}<PageTurn /></body>
    </html>
  );
}
