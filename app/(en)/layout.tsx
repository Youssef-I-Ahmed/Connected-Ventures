import { metadataIn, Root } from '../root';
export const metadata = metadataIn('en');
export default function Layout({children}:{children:React.ReactNode}){return <Root lang="en">{children}</Root>;}
