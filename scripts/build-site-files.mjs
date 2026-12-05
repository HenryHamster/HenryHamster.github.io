// Writes public/sitemap.xml and public/feed.xml from published writeups before each build.
// Dates are left out of both on purpose: frontmatter dates only set homepage order
// and stay hidden. Feed readers date new items by when they first see them.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = 'https://henryhamster.github.io';
const dir = path.join(root, 'content/writeups');

const escape = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const posts = [];
for (const file of (await readdir(dir)).filter((name) => name.endsWith('.md'))) {
  const { data } = matter(await readFile(path.join(dir, file), 'utf8'));
  if (data.draft === true) continue;
  const slug = file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
  posts.push({
    url: `${site}/writing/${slug}`,
    title: String(data.title ?? slug),
    summary: String(data.summary ?? '').trim(),
    about: String(data.seoDescription ?? data.summary ?? '').trim().replace(/\s+/g, ' '),
    dataset: data.datasetUrl ? String(data.datasetUrl) : '',
    date: String(data.date ?? ''),
  });
}
// Same order as the homepage.
posts.sort((left, right) => right.date.localeCompare(left.date));

const urls = [`${site}/`, `${site}/about`, ...posts.map((post) => post.url)];
const sitemapBody = urls.map((loc) => `  <url><loc>${loc}</loc></url>`).join('\n');
await writeFile(
  path.join(root, 'public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapBody}\n</urlset>\n`,
);

const items = posts
  .map(
    (post) => `    <item>
      <title>${escape(post.title)}</title>
      <link>${post.url}</link>
      <guid isPermaLink="true">${post.url}</guid>${post.summary ? `\n      <description>${escape(post.summary)}</description>` : ''}
    </item>`,
  )
  .join('\n');
await writeFile(
  path.join(root, 'public/feed.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Henry</title>
    <link>${site}/</link>
    <description>Writing and results.</description>
    <language>en</language>
    <atom:link href="${site}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`,
);

// llms.txt (llmstxt.org): a plain index of the site for AI assistants and their crawlers.
const llmsLines = posts.map((post) => {
  const data = post.dataset ? ` Data: ${post.dataset}` : '';
  return `- [${post.title}](${post.url})${post.about ? `: ${post.about}` : ''}${data}`;
});
await writeFile(
  path.join(root, 'public/llms.txt'),
  `# Henry

> Writing and results by Henry (Li-huan Shen, github.com/HenryHamster) on game solving, machine learning and training methods.

## Posts

${llmsLines.join('\n')}
`,
);

console.log(`sitemap: ${urls.length} urls, feed: ${posts.length} posts`);
