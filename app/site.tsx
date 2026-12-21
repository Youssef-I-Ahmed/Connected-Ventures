'use client';
import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import type { CSSProperties, FormEvent } from 'react';
import data from './design-data.json';
import dynamic from 'next/dynamic';
// code-split: three.js + gsap only load on the About page
const AboutStory = dynamic(() => import('./about-story').then(m => m.AboutStory));
import {HeroScroll} from './hero-scroll';
import {ServicesStrip} from './services-strip';
import {PuzzleEdge} from './puzzle-edge';
import {STANDARD as STD} from './standard';
type Page='home'|'about'|'subsidiaries'|'services'|'why-us'|'careers'|'contact';
const routes:[Page,string,string][]=[['home','Home','/'],['about','About','/about'],['subsidiaries','Subsidiaries','/subsidiaries'],['services','SERVICES','/services'],['why-us','Why Us','/why-us'],['careers','Careers','/careers'],['contact','Connect','/contact']];
const about=data.about.find(t=>t.text.startsWith('As the business'))!.text;
const mission=data.about.find(t=>t.text.startsWith('To bring together'))!.text;
const vision=data.about.find(t=>t.text.startsWith('To make successful'))!.text;
const companies=['Group','Capital','Ventures','Conversions','Knowledge','Systems','Identity','Potential'];
const services=[
['Business Planning','Turning business ideas into structured, actionable plans.'],
['Governance & Process Engineering','Establishing business structures, processes, and operational frameworks.'],
['Done-For-You E-commerce','Building and managing e-commerce businesses.'],
['Recruitment & Hiring','Connecting businesses with the people and capabilities they need.'],
['Financial Solutions','Helping entrepreneurs and businesses access relevant business modelling & bookkeeping services.']];
const audiences=[
['Aspiring Entrepreneurs :','For individuals ready to turn an ambition or business idea into a viable business.'],
['Aspiring Business Owners :','For individuals seeking business ownership through structured opportunities and practical support.'],
['Existing Business Owners :','For business owners looking to strengthen their foundations, improve operations, and pursue sustainable growth.']];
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
// The header leaves on scroll down (past 140px) and is back on any scroll up; the menu, keyboard focus and reduced motion keep it there.
function Header({page}:{page:Page}){const [open,setOpen]=useState(false);const head=useRef<HTMLElement>(null);
useEffect(()=>{const el=head.current;if(!STD.navHide||!el)return;const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let last=scrollY,raf=0;
const update=()=>{raf=0;const y=scrollY;el.toggleAttribute('data-solid',y>140);
const b=el.querySelector('.logo')!.getBoundingClientRect(),by=b.top-el.getBoundingClientRect().top+b.height/2,bx=b.left+b.width/2;
el.toggleAttribute('data-light',[...document.querySelectorAll('.hz,.contact aside')].some(d=>{const r=d.getBoundingClientRect();return r.top<=by&&r.bottom>by&&r.left<=bx&&r.right>bx;}));
if(y<=140||y<last-4||el.hasAttribute('data-menu'))el.removeAttribute('data-away');else if(y>last+4&&!still)el.setAttribute('data-away','');last=y;};
const onScroll=()=>{if(!raf)raf=requestAnimationFrame(update);},onFocus=()=>el.removeAttribute('data-away');
addEventListener('scroll',onScroll,{passive:true});el.addEventListener('focusin',onFocus);update();return()=>{cancelAnimationFrame(raf);removeEventListener('scroll',onScroll);el.removeEventListener('focusin',onFocus);};},[]);
useEffect(()=>{if(!open)return;const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};addEventListener('keydown',esc);return()=>removeEventListener('keydown',esc);},[open]);
return <header ref={head} data-menu={open?'':undefined} className={'header'+(STD.headerSizes?' std-size':'')+(STD.activeTab?' std-tab':'')+(STD.navHide?' std-hide':'')+(STD.fullMenu?' std-menu':'')}><Link href="/" aria-label="Connected Ventures home"><img src="/assets/logo.svg" className="logo" alt="Connected Ventures"/></Link><button className="menu" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="main-navigation" aria-label={open?'Close menu':'Open menu'}>{STD.fullMenu?<><span/><span/><span/></>:open?'Close':'Menu'}</button><nav id="main-navigation" className={open?'open':''}>{routes.map(([key,label,url],i)=><Link key={key} href={url} style={{'--i':i} as CSSProperties} aria-current={page===key?'page':undefined} onClick={()=>setOpen(false)}>{label}</Link>)}</nav></header>}
function Footer(){return <footer><div><h2>Connected Ventures</h2><p>CONNECTIONS THAT EMPOWER.</p></div><div><h3>Companies</h3>{companies.map(c=><Link key={c} href="/subsidiaries">Connected {c}</Link>)}</div><div><h3>Support</h3><Link href="/contact">Connect</Link></div></footer>}
function Mission(){return <div className="mission-puzzle"><img src="/assets/mission-puzzle.svg" alt="" aria-hidden="true"/><article className="mission"><h3>MISSION</h3><p>{mission}</p></article><article className="vision"><h3>VISION</h3><p>{vision}</p></article></div>}
function About({home=false}:{home?:boolean}){return <section className={'content about '+(home?'home-about':'')}><h1>About</h1><p className="lead">{about}</p>{home&&<Link className="learn" href="/about">Learn more →</Link>}<Mission/></section>}
function Subsidiaries(){return <section className="content subsidiaries"><h1>Subsidiaries</h1><img src="/assets/subsidiaries.svg" alt="Connected Capital, Connected Conversions, Connected Identity, Connected Flow, Connected Potential, Connected Systems, Connected Knowledge, Connected Ventures — eight connected puzzle pieces."/></section>}
function Cards({items}:{items:string[][]}){return <div className="cards">{items.map(([title,body])=><article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div>}
function Services(){return <section className="content services"><h1>Services</h1><div className="service-puzzle"><img src="/assets/services-puzzle.svg" alt="" aria-hidden="true"/><ol>{services.map(([title,body],i)=><li key={title}><span className="number">{String(i+1).padStart(2,'0')}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol></div><h2>Who do we empower, you ask?</h2><Cards items={audiences}/></section>}
function WhyUs(){return <section className="content why"><h1>WHY US?</h1><Cards items={reasons}/><h2>framework</h2><p className="lead">And just in case you’re curious about how we bring the different pieces together, here’s our framework:</p><ol className="framework">{framework.map(([title,body],i)=><li key={title}><span className="number">{String(i+1).padStart(2,'0')}</span><h3>{title}</h3><p>{body}</p></li>)}</ol></section>}
function Careers(){return <section className="content careers"><h1>CAREERS</h1>{data.careers.find(t=>t.text.startsWith("Don't Just"))!.text.split('\n\n').map((p,i)=><p className="lead" key={i}>{p}</p>)}<img src="/assets/career-puzzle.svg" alt="" aria-hidden="true"/></section>}
function Contact(){const [status,setStatus]=useState('');async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const body=Array.from(new FormData(e.currentTarget)).map(([k,v])=>k+': '+v).join('\n');const email=process.env.NEXT_PUBLIC_CONTACT_EMAIL;if(email){window.location.href='mailto:'+email+'?subject='+encodeURIComponent('Connected Ventures inquiry')+'&body='+encodeURIComponent(body);setStatus('Review and send the inquiry in your email application.');}else{try{await navigator.clipboard.writeText(body);setStatus('Inquiry copied. No message was sent.');}catch{setStatus('Copy is unavailable. Please copy your details manually.');}}}return <section className="contact"><aside><h1>Let’s CONNECT!</h1><div className="contact-details"><p>☎ &nbsp; +1012 3456 789</p><p>✉ &nbsp; demo@gmail.com</p><p>⌖ &nbsp; 132 Dartmouth Street Boston</p></div><img src="/assets/contact-puzzle.svg" alt="" aria-hidden="true"/></aside><form onSubmit={submit}><div className="form-row"><input name="Full Name" aria-label="Full Name" placeholder="Full Name" required/><input name="Phone Number" type="tel" aria-label="Phone Number" placeholder="Phone Number"/></div><input name="Email" type="email" aria-label="Email" placeholder="Email" required/><input name="Company / Organization" aria-label="Company / Organization" placeholder="Company / Organization"/><textarea name="Interest" placeholder="What are you interested in?" aria-label="What are you interested in?" required/><textarea name="Inquiry" placeholder="Tell us more about your inquiry…" aria-label="Tell us more about your inquiry" required/><button type="submit" className="pill">{process.env.NEXT_PUBLIC_CONTACT_EMAIL?'Send inquiry':'Copy inquiry'}</button><p className="status" role="status">{status||(process.env.NEXT_PUBLIC_CONTACT_EMAIL?'Opens your email application.':'Demo contact details. Email delivery is not configured.')}</p></form></section>}
export function Site({page}:{page:Page}){return <div className={'site page-'+page}><Header page={page}/><main>{page==='home'?<><HeroScroll/><PuzzleEdge/><ServicesStrip items={services as [string,string][]}/></>:page==='about'?<><AboutStory/><PuzzleEdge/><Subsidiaries/></>:page==='subsidiaries'?<Subsidiaries/>:page==='services'?<Services/>:page==='why-us'?<WhyUs/>:page==='careers'?<Careers/>:<Contact/>}</main><PuzzleEdge line/><Footer/></div>}
