import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata:Metadata={metadataBase:new URL(process.env.NEXT_PUBLIC_PRODUCTION_URL||'https://twinscafe.csrqrmenu.com'),title:'TWİNS CAFE | Esenler QR Menü',description:'TWİNS CAFE Esenler dijital menüsü. Aynı tat, aynı samimiyet.',robots:{index:true,follow:true},openGraph:{title:'TWİNS CAFE',description:'Aynı tat, aynı samimiyet.',type:'website',images:['/og.png']},twitter:{card:'summary_large_image',title:'TWİNS CAFE',description:'Aynı tat, aynı samimiyet.',images:['/og.png']}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#F6EFE4'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="tr"><body>{children}</body></html>}
