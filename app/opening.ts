// Runs in <head>, before the first paint, so the page never shows for a moment before the preloader (page-turn.tsx).
export const OPENING = `try{if(!sessionStorage.getItem('cv-seen')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.setAttribute('data-turn','open')}catch(e){}`;
