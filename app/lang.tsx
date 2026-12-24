'use client';
import {createContext, useContext} from 'react';
import type {ReactNode} from 'react';
import type {Copy, Lang} from './copy';

const Context = createContext<{lang: Lang; t: Copy} | null>(null);
export function LangProvider({lang, t, children}: {lang: Lang; t: Copy; children: ReactNode}) {
  return <Context.Provider value={{lang, t}}>{children}</Context.Provider>;
}
/** t: this page's words. to: a path in this language. dir: 1 left to right, -1 right to left; scenes multiply x by it. */
export function useLang() {
  const {lang, t} = useContext(Context)!, ar = lang === 'ar';
  return {lang, t, ar, dir: ar ? -1 : 1, to: (path: string) => pathIn(lang, path)};
}
export const pathIn = (lang: Lang, path: string) => lang === 'ar' ? '/ar' + (path === '/' ? '' : path) : path;
/** The same path without its language: /ar/about is /about */
export const barePath = (path: string) => path.replace(/^\/ar(?=\/|$)/, '') || '/';

/** The page's font for a canvas; Arabic letters are a separate file, so they have to be asked for by name. */
export const canvasFont = (ar: boolean) => ar ? getComputedStyle(document.body).fontFamily : 'Inter, Arial, sans-serif';
export const loadFont = (weight: number, family: string, text?: string) => document.fonts.load(`${weight} 46px ${family.split(',')[0]}`, text);
