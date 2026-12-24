import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { COPY } from './copy';
import type { Lang } from './copy';
import { Site } from './site';
const pages = ['about','subsidiaries','services','why-us','careers','contact'] as const;
type Page = typeof pages[number];
type Props = {params:Promise<{slug:string}>};
export const slugs = () => pages.map(slug=>({slug}));
/** The pages other than Home, in one language: app/(en)/[slug] and app/(ar)/ar/[slug] */
export const slugMetadata = (lang: Lang) => async ({params}:Props):Promise<Metadata> => {const {slug}=await params;return {title:COPY[lang].titles[slug]??COPY[lang].missing.title};};
export async function SlugPage({params}:Props){const {slug}=await params;if(!pages.includes(slug as Page))notFound();return <Site page={slug as Page}/>;}
