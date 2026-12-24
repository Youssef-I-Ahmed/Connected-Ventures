import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import './globals.css';
import './standard.css';
import './landscape.css';
import './lang.css';
import { Alexandria, Instrument_Serif } from 'next/font/google';
import { COPY } from './copy';
import type { Lang } from './copy';
import { LangProvider } from './lang';
import { OPENING } from './opening';
import { PageTurn } from './page-turn';
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-serif', display: 'swap', preload: false });
const button = Alexandria({ subsets: ['latin', 'arabic'], weight: '500', variable: '--font-lang', display: 'swap', preload: false }); // the language button

export const metadataIn = (lang: Lang): Metadata => ({title:{default:COPY[lang].meta.title,template:'%s | Connected Ventures'},description:COPY[lang].meta.description});

/** <html> for both languages: app/(en)/layout.tsx and app/(ar)/layout.tsx */
export function Root({lang, font = '', children}: {lang: Lang; font?: string; children: ReactNode}){
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`${serif.variable} ${button.variable} ${font}`.trim()} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html: OPENING}} />
        {lang === 'en' && <>
          <link rel="preload" href="/fonts/inter-regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
          <link rel="preload" href="/fonts/inter-bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        </>}
      </head>
      <body><LangProvider lang={lang} t={COPY[lang]}>{children}<PageTurn /></LangProvider></body>
    </html>
  );
}
