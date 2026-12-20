import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:{default:'Connected Ventures | Connections that empower',template:'%s | Connected Ventures'},description:'Connecting the pieces of success.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
