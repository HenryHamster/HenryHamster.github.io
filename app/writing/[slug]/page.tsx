import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { TocSpy } from '@/components/toc-spy';
import { feedAlternates } from '@/lib/site';
import { getPublishedWriteups, getWriteup } from '@/lib/writeups';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedWriteups().map((writeup) => ({ slug: writeup.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const writeup = getWriteup(slug);
  if (!writeup) return {};

  const images = writeup.image ? [writeup.image] : [];

  return {
    title: writeup.title,
    description: writeup.summary,
    alternates: { ...feedAlternates, canonical: `/writing/${writeup.slug}` },
    openGraph: {
      type: 'article',
      url: `/writing/${writeup.slug}`,
      title: writeup.title,
      description: writeup.summary,
      images,
    },
    twitter: {
      card: writeup.image ? 'summary_large_image' : 'summary',
      title: writeup.title,
      description: writeup.summary,
      images,
    },
  };
}

export default async function WriteupPage({ params }: PageProps) {
  const { slug } = await params;
  const writeup = getWriteup(slug);
  if (!writeup) notFound();

  const hasToc = writeup.headings.length >= 2;

  return (
    <div className="article-shell">
      <SiteHeader />
      <main className={`article-grid${hasToc ? '' : ' article-grid-single'}`}>
        <header className="article-header">
          <h1>{writeup.title}</h1>
          <p className="article-summary">{writeup.summary}</p>
          {writeup.links.length ? (
            <div className="article-meta">
              {writeup.links.map((link, index) => (
                <span key={link.url}>
                  {index ? <span aria-hidden="true">· </span> : null}
                  <a href={link.url} rel="noreferrer" target="_blank">
                    {link.label}
                  </a>
                </span>
              ))}
            </div>
          ) : null}
        </header>

        <article
          className="article-body"
          dangerouslySetInnerHTML={{ __html: writeup.html }}
        />

        {hasToc ? (
          <aside className="article-toc" aria-label="On this page">
            <p>On this page</p>
            <ol>
              {writeup.headings.map((heading) => (
                <li className={`toc-depth-${heading.depth}`} key={heading.id}>
                  <a href={`#${heading.id}`}>{heading.text}</a>
                </li>
              ))}
            </ol>
            <TocSpy />
          </aside>
        ) : null}

        <footer className="article-footer">
          <a href="/">← All writing</a>
        </footer>
      </main>
    </div>
  );
}
