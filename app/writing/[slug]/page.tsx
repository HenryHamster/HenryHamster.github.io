import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DemoLoader } from '@/components/demo-loader';
import { SiteHeader } from '@/components/site-header';
import { TocSpy } from '@/components/toc-spy';
import { feedAlternates, siteConfig } from '@/lib/site';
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
  const title = writeup.seoTitle ?? writeup.title;
  const description = writeup.seoDescription ?? (writeup.summary || undefined);

  return {
    title,
    description,
    keywords: writeup.keywords.length ? writeup.keywords : undefined,
    alternates: { ...feedAlternates, canonical: `/writing/${writeup.slug}` },
    openGraph: {
      type: 'article',
      url: `/writing/${writeup.slug}`,
      title,
      description,
      images,
    },
    twitter: {
      card: writeup.image ? 'summary_large_image' : 'summary',
      title,
      description,
      images,
    },
  };
}

export default async function WriteupPage({ params }: PageProps) {
  const { slug } = await params;
  const writeup = getWriteup(slug);
  if (!writeup) notFound();

  const hasToc = writeup.headings.length >= 2;
  const url = `${siteConfig.url}/writing/${writeup.slug}`;
  // Structured data so search engines and AI search tools read the post as an article on its topic.
  const author = { '@type': 'Person', name: siteConfig.legalName, alternateName: siteConfig.name, url: siteConfig.url, sameAs: [siteConfig.githubUrl] };
  const article = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: writeup.title,
    alternativeHeadline: writeup.seoTitle,
    description: writeup.seoDescription ?? (writeup.summary || undefined),
    keywords: writeup.keywords.length ? writeup.keywords.join(', ') : undefined,
    url,
    mainEntityOfPage: url,
    image: writeup.image ? `${siteConfig.url}${writeup.image}` : undefined,
    author,
  };
  // Posts that publish data also describe it as a Dataset, which Google Dataset Search indexes.
  const dataset = writeup.datasetUrl
    ? {
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: writeup.seoTitle ?? writeup.title,
        description: writeup.seoDescription ?? (writeup.summary || undefined),
        keywords: writeup.keywords.length ? writeup.keywords : undefined,
        url,
        sameAs: writeup.datasetUrl,
        license: writeup.datasetLicense,
        isAccessibleForFree: true,
        creator: author,
        // A GitHub repo downloads as a zip of its default branch.
        distribution: writeup.datasetUrl.startsWith('https://github.com/')
          ? {
              '@type': 'DataDownload',
              contentUrl: `${writeup.datasetUrl}/archive/HEAD.zip`,
              encodingFormat: 'application/zip',
            }
          : undefined,
      }
    : undefined;
  const jsonLd = dataset ? [article, dataset] : article;

  return (
    <div className="article-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <SiteHeader />
      <main className={`article-grid${hasToc ? '' : ' article-grid-single'}`}>
        <header className="article-header">
          <h1>{writeup.title}</h1>
          {writeup.summary ? (
            <p className="article-summary">{writeup.summary}</p>
          ) : null}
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
        {writeup.html.includes('data-demo=') ? <DemoLoader /> : null}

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
