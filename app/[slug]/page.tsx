import { notFound } from 'next/navigation';
import { Site } from '../site';
import type { Metadata } from 'next';
const pages = ['about','subsidiaries','services','why-us','careers','contact'] as const;
type Page = typeof pages[number];
export function generateStaticParams(){return pages.map(slug=>({slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;return {title:slug==='why-us'?'Why Us':slug.charAt(0).toUpperCase()+slug.slice(1)};}
export default async function Route({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!pages.includes(slug as Page))notFound();return <Site page={slug as Page}/>;}
