import { Alexandria } from 'next/font/google';
import { metadataIn, Root } from '../root';
import '../arabic.css';
const alexandria = Alexandria({ subsets: ['arabic', 'latin'], variable: '--font-ar', display: 'swap' }); // one file holds every weight
export const metadata = metadataIn('ar');
export default function Layout({children}:{children:React.ReactNode}){return <Root lang="ar" font={alexandria.variable}>{children}</Root>;}
