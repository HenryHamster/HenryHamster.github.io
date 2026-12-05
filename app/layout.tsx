import type { Metadata } from 'next';
import 'katex/dist/katex.min.css';
import './globals.css';
import { feedAlternates, siteConfig } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  alternates: feedAlternates,
  verification: {
    google: 'De3zFtiOIktr1HfW_ejLnQrO3NgHE7mALxhj5X3CqAU',
    other: { 'msvalidate.01': 'C6F5F3E5DC541A3EEF6E58340A6D8F2D' },
  },
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.searchDescription,
  authors: [{ name: siteConfig.legalName, url: siteConfig.url }],
  openGraph: {
    type: 'website',
    title: siteConfig.name,
    description: siteConfig.searchDescription,
    images: [],
  },
  twitter: {
    card: 'summary',
    title: siteConfig.name,
    description: siteConfig.searchDescription,
    images: [],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        {siteConfig.goatcounterCode ? (
          <script
            async
            data-goatcounter={`https://${siteConfig.goatcounterCode}.goatcounter.com/count`}
            src="https://gc.zgo.at/count.js"
          />
        ) : null}
      </body>
    </html>
  );
}
