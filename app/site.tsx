'use client';
import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import type { CSSProperties } from 'react';
import data from './design-data.json';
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
const routes:[Page,string,string][]=[['home','Home','/'],['about','About','/about'],['subsidiaries','Subsidiaries','/subsidiaries'],['services','SERVICES','/services'],['why-us','Why Us','/why-us'],['careers','Careers','/careers'],['contact','Connect','/contact']];
const about=data.about.find(t=>t.text.startsWith('As the business'))!.text;
const mission=data.about.find(t=>t.text.startsWith('To bring together'))!.text;
const vision=data.about.find(t=>t.text.startsWith('To make successful'))!.text;
const services=[
['Business Planning','Turning business ideas into structured, actionable plans.'],
['Governance & Process Engineering','Establishing business structures, processes, and operational frameworks.'],
['Done-For-You E-commerce','Building and managing e-commerce businesses.'],
['Recruitment & Hiring','Connecting businesses with the people and capabilities they need.'],
['Financial Solutions','Helping entrepreneurs and businesses access relevant business modelling & bookkeeping services.']];
const audiences=[
['Aspiring Entrepreneurs','For individuals ready to turn an ambition or business idea into a viable business.'],
['Aspiring Business Owners','For individuals seeking business ownership through structured opportunities and practical support.'],
['Existing Business Owners','For business owners looking to strengthen their foundations, improve operations, and pursue sustainable growth.']];
const reasons=[
['An Integrated Perspective','We understand how the different elements of a business depend on one another.'],
['Strategy Meets Execution','We connect business planning with practical implementation.'],
['The Right Expertise','We bring together specialised knowledge and capabilities to address different business needs.'],
['Structured Methodologies','We approach business development through clear frameworks and defined processes.'],
['Built for Sustainability','We focus on establishing strong foundations that support long-term business development.']];
const framework=[
['Understand the Ambition','Identify the business vision, objectives, opportunities, and challenges.'],
['Connect the Strategy','Define the business model, direction, and roadmap.'],
['Build the Foundations','Establish the structure, processes, resources, and people required.'],
['Bring It to Life','Translate the plan into practical implementation and execution.'],
['Enable Sustainable Growth','Strengthen the business and create the foundations for its next stage.']];
// the button's mark is the logo file itself; each piece gets its turn and the side it comes in from
// the thinking of Connected Flow's waves: a menu first, three lines, and the lines are made of the logo and do what it does.
// Three belts of puzzle pieces, locked into each other
const LINES='<svg class="lines" viewBox="0 0 28 28" aria-hidden="true"><g class="m" style="--p:0"><path d="M37 3.2H51V5.2A1.75 1.75 0 1 1 51 6.8V8.8H37Z" class="pb"/><path d="M23 3.2H37V5.2A1.75 1.75 0 1 1 37 6.8V8.8H23Z" class="pa"/><path d="M9 3.2H23V5.2A1.75 1.75 0 1 1 23 6.8V8.8H9Z" class="pb"/><path d="M-5 3.2H9V5.2A1.75 1.75 0 1 1 9 6.8V8.8H-5Z" class="pa"/><path d="M-19 3.2H-5V5.2A1.75 1.75 0 1 1 -5 6.8V8.8H-19Z" class="pb"/><path d="M-33 3.2H-19V5.2A1.75 1.75 0 1 1 -19 6.8V8.8H-33Z" class="pa"/><path d="M-47 3.2H-33V5.2A1.75 1.75 0 1 1 -33 6.8V8.8H-47Z" class="pb"/></g><g class="m" style="--p:1"><path d="M30 11.2H44V13.2A1.75 1.75 0 1 1 44 14.8V16.8H30Z" class="pb"/><path d="M16 11.2H30V13.2A1.75 1.75 0 1 1 30 14.8V16.8H16Z" class="pa"/><path d="M2 11.2H16V13.2A1.75 1.75 0 1 1 16 14.8V16.8H2Z" class="pb"/><path d="M-12 11.2H2V13.2A1.75 1.75 0 1 1 2 14.8V16.8H-12Z" class="pa"/><path d="M-26 11.2H-12V13.2A1.75 1.75 0 1 1 -12 14.8V16.8H-26Z" class="pb"/><path d="M-40 11.2H-26V13.2A1.75 1.75 0 1 1 -26 14.8V16.8H-40Z" class="pa"/><path d="M-54 11.2H-40V13.2A1.75 1.75 0 1 1 -40 14.8V16.8H-54Z" class="pb"/></g><g class="m" style="--p:2"><path d="M41 19.2H55V21.2A1.75 1.75 0 1 1 55 22.8V24.8H41Z" class="pb"/><path d="M27 19.2H41V21.2A1.75 1.75 0 1 1 41 22.8V24.8H27Z" class="pa"/><path d="M13 19.2H27V21.2A1.75 1.75 0 1 1 27 22.8V24.8H13Z" class="pb"/><path d="M-1 19.2H13V21.2A1.75 1.75 0 1 1 13 22.8V24.8H-1Z" class="pa"/><path d="M-15 19.2H-1V21.2A1.75 1.75 0 1 1 -1 22.8V24.8H-15Z" class="pb"/><path d="M-29 19.2H-15V21.2A1.75 1.75 0 1 1 -15 22.8V24.8H-29Z" class="pa"/><path d="M-43 19.2H-29V21.2A1.75 1.75 0 1 1 -29 22.8V24.8H-43Z" class="pb"/></g></svg>';
// a menu icon of three stripes, long puzzle pieces in the logo's two tones (from Yousef's sketches)
const BARS='<svg class="bars" viewBox="0 0 32 32" aria-hidden="true"><g class="b" style="--p:0"><path d="M3 3.5H23.6V5.6A2.3 2.3 0 1 1 23.6 7.6V9.7H3V7.6A2 2 0 1 0 3 5.6Z"/></g><g class="b" style="--p:1"><path d="M29 12.9H8.4V15A2.3 2.3 0 1 0 8.4 17V19.1H29V17A2 2 0 1 1 29 15Z" opacity=".62"/></g><g class="b" style="--p:2"><path d="M3 22.3H23.6V24.4A2.3 2.3 0 1 1 23.6 26.4V28.5H3V26.4A2 2 0 1 0 3 24.4Z"/></g></svg>';
const drawMark=async(btn:HTMLElement)=>{if(STD.foldMark==='lines'||STD.foldMark==='bars'){btn.innerHTML=STD.foldMark==='lines'?LINES:BARS;return;}
const svg=await fetch('/assets/logo.svg').then(r=>r.ok?r.text():'').catch(()=>'');if(!svg.startsWith('<svg'))return;btn.innerHTML=svg;const art=btn.querySelector('svg')!;art.setAttribute('aria-hidden','true');
if(STD.foldMark==='left'){/* the last path is the plain band of the ∞; the five before it are the ring */[...art.querySelectorAll('path')].at(-1)!.remove();art.setAttribute('class','left');art.setAttribute('viewBox','0 0 40.6 43.2');art.removeAttribute('width');art.removeAttribute('height');}
btn.querySelectorAll('path').forEach((p,i)=>{const a=i*2.4;p.style.cssText=`--p:${i};--px:${Math.round(Math.cos(a)*26)}px;--py:${Math.round(Math.sin(a)*26)}px`;});};
// The header leaves on scroll down (past 140px) and is back on any scroll up; the menu, keyboard focus and reduced motion keep it there.
function Header({page}:{page:Page}){const [open,setOpen]=useState(false);const head=useRef<HTMLElement>(null);
useEffect(()=>{const el=head.current;if(!STD.navHide||!el)return;const still=matchMedia('(prefers-reduced-motion: reduce)').matches,logo=el.querySelector<HTMLElement>('.logo')!;
const fold=STD.navFold?foldNav({host:el,nav:el.querySelector('nav')!,mark:'<img src="/assets/logo.svg" alt="" width="30" style="filter:brightness(0) invert(1)"/>'}):null;if(fold)drawMark(fold.btn);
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
return <header ref={head} data-menu={open?'':undefined} className={'header'+(STD.headerSizes?' std-size':'')+(STD.activeTab?' std-tab':'')+(STD.navHide?' std-hide':'')+(STD.fullMenu?' std-menu':'')}><Link href="/" aria-label="Connected Ventures home"><img src="/assets/logo.svg" className="logo" alt="Connected Ventures"/></Link><button className="menu" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="main-navigation" aria-label={open?'Close menu':'Open menu'}>{STD.fullMenu?<><span/><span/><span/></>:open?'Close':'Menu'}</button><nav id="main-navigation" className={open?'open':''}>{routes.map(([key,label,url],i)=><Link key={key} href={url} style={{'--i':i} as CSSProperties} aria-current={page===key?'page':undefined} onClick={()=>setOpen(false)}>{label}</Link>)}</nav></header>}
function Mission(){return <div className="mission-puzzle"><img src="/assets/mission-puzzle.svg" alt="" aria-hidden="true"/><article className="mission"><h3>MISSION</h3><p>{mission}</p></article><article className="vision"><h3>VISION</h3><p>{vision}</p></article></div>}
function About({home=false}:{home?:boolean}){return <section className={'content about '+(home?'home-about':'')}><h1>About</h1><p className="lead">{about}</p>{home&&<Link className="learn" href="/about">Learn more →</Link>}<Mission/></section>}
function Services(){return <><ServicesStrip as="h1" items={services as [string,string][]}/><PuzzleEdge line/><EmpowerChat title="Who do we empower, you ask?" items={audiences}/></>}
function WhyUs(){return <WhyUsPieces reasons={reasons} framework={framework}/>}
function Careers(){return <CareersPiece text={data.careers.find(t=>t.text.startsWith("Don't Just"))!.text}/>}
export function Site({page}:{page:Page}){return <div className={'site page-'+page}><Header page={page}/><main>{page==='home'?<><HeroScroll/><PuzzleEdge/><ServicesStrip items={services as [string,string][]}/></>:page==='about'?<AboutStory/>:page==='subsidiaries'?<SubsidiariesTower/>:page==='services'?<Services/>:page==='why-us'?<WhyUs/>:page==='careers'?<Careers/>:<ContactLock/>}</main><SiteFooter/></div>}
