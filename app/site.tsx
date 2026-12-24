'use client';
import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import type { CSSProperties } from 'react';
import {pathIn, useLang} from './lang';
import dynamic from 'next/dynamic';
// code-split: three.js + gsap only load on the pages that use them
const AboutStory = dynamic(() => import('./about-story').then(m => m.AboutStory));
const SubsidiariesTower = dynamic(() => import('./subsidiaries-tower').then(m => m.SubsidiariesTower));
const WhyUsPieces = dynamic(() => import('./why-us-pieces').then(m => m.WhyUsPieces));
const CareersPiece = dynamic(() => import('./careers-piece').then(m => m.CareersPiece));
const ContactLock = dynamic(() => import('./contact-lock').then(m => m.ContactLock));
import {HeroScroll} from './hero-scroll';
import {ServicesStrip} from './services-strip';
import {EmpowerChat} from './empower-chat';
import {PuzzleEdge} from './puzzle-edge';
import {STANDARD as STD} from './standard';
import {SiteFooter} from './site-footer';
import {foldNav} from './nav-fold';
type Page='home'|'about'|'subsidiaries'|'services'|'why-us'|'careers'|'contact';
const routes:[Page,string][]=[['home','/'],['about','/about'],['subsidiaries','/subsidiaries'],['services','/services'],['why-us','/why-us'],['careers','/careers'],['contact','/contact']];
// the button's mark is the logo file itself; each piece gets its turn and the side it comes in from
const drawMark=async(btn:HTMLElement)=>{const svg=await fetch('/assets/logo.svg').then(r=>r.ok?r.text():'').catch(()=>'');if(!svg.startsWith('<svg'))return;btn.innerHTML=svg;btn.querySelector('svg')!.setAttribute('aria-hidden','true');
btn.querySelectorAll('path').forEach((p,i)=>{const a=i*2.4;p.style.cssText=`--p:${i};--px:${Math.round(Math.cos(a)*26)}px;--py:${Math.round(Math.sin(a)*26)}px`;});};
// The header leaves on scroll down (past 140px) and is back on any scroll up; the menu, keyboard focus and reduced motion keep it there.
function Header({page}:{page:Page}){const [open,setOpen]=useState(false);const head=useRef<HTMLElement>(null);const {t,ar,to}=useLang();
useEffect(()=>{const el=head.current;if(!STD.navHide||!el)return;const still=matchMedia('(prefers-reduced-motion: reduce)').matches,logo=el.querySelector<HTMLElement>('.logo')!;
const fold=STD.navFold?foldNav({host:el,nav:el.querySelector('nav')!,lang:el.querySelector<HTMLElement>('.lang'),mark:'<img src="/assets/logo.svg" alt="" width="30" style="filter:brightness(0) invert(1)"/>'}):null;if(fold)drawMark(fold.btn);
let last=scrollY,raf=0;
const update=()=>{raf=0;const y=scrollY;el.toggleAttribute('data-solid',y>140);
const b=logo.getBoundingClientRect(),by=logo.parentElement!.offsetTop+b.height/2, // its place in the header, also while it is away
bx=b.left+b.width/2;
el.toggleAttribute('data-light',[...document.querySelectorAll('.hz,.ct-a,.wp-frame')].some(d=>{const r=d.getBoundingClientRect();return r.top<=by&&r.bottom>by&&r.left<=bx&&r.right>bx;}));
const folds=!!fold?.wide();fold?.set(y>140);
if(folds||y<=140||y<last-4||el.hasAttribute('data-menu'))el.removeAttribute('data-away');else if(y>last+4&&!still)el.setAttribute('data-away','');last=y;};
const onScroll=()=>{if(!raf)raf=requestAnimationFrame(update);},onFocus=()=>el.removeAttribute('data-away');
addEventListener('scroll',onScroll,{passive:true});el.addEventListener('focusin',onFocus);update();addEventListener('resize',onScroll);return()=>{cancelAnimationFrame(raf);fold?.stop();removeEventListener('scroll',onScroll);removeEventListener('resize',onScroll);el.removeEventListener('focusin',onFocus);};},[]);
useEffect(()=>{if(!open)return;const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};addEventListener('keydown',esc);return()=>removeEventListener('keydown',esc);},[open]);
return <header ref={head} data-menu={open?'':undefined} className={'header'+(STD.headerSizes?' std-size':'')+(STD.activeTab?' std-tab':'')+(STD.navHide?' std-hide':'')+(STD.fullMenu?' std-menu':'')}><Link href={to('/')} aria-label={t.header.home}><img src="/assets/logo.svg" className="logo" alt="Connected Ventures"/></Link><button className="menu" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="main-navigation" aria-label={open?t.header.close:t.header.open}>{STD.fullMenu?<><span/><span/><span/></>:open?'Close':'Menu'}</button><nav id="main-navigation" className={open?'open':''}>{routes.map(([key,url],i)=><Link key={key} href={to(url)} style={{'--i':i} as CSSProperties} aria-current={page===key?'page':undefined} onClick={()=>setOpen(false)}>{t.nav[key]}</Link>)}</nav>{/* a plain link: the other language is another document */}<span className="lang"><a href={pathIn(ar?'en':'ar',routes.find(([key])=>key===page)![1])} hrefLang={ar?'en':'ar'} lang={ar?'en':'ar'} aria-label={ar?'English':undefined}>{ar?<><span className="lang-wide">EN</span><span className="lang-phone">English</span></>:'العربية'}</a></span></header>}
function Services(){const {t}=useLang();return <><ServicesStrip as="h1"/><PuzzleEdge line/><EmpowerChat title={t.services.ask} items={t.services.answers}/></>}
export function Site({page}:{page:Page}){return <div className={'site page-'+page}><Header page={page}/><main>{page==='home'?<><HeroScroll/><PuzzleEdge/><ServicesStrip/></>:page==='about'?<AboutStory/>:page==='subsidiaries'?<SubsidiariesTower/>:page==='services'?<Services/>:page==='why-us'?<WhyUsPieces/>:page==='careers'?<CareersPiece/>:<ContactLock/>}</main><SiteFooter/></div>}
