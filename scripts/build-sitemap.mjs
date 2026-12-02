// Writes public/sitemap.xml from published writeups before each build.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const site = 'https://henryhamster.github.io';
const dir = path.join(root, 'content/writeups');

const urls = [`${site}/`, `${site}/about`];
const entries = [];
for (const file of (await readdir(dir)).filter((name) => name.endsWith('.md'))) {
  const { data } = matter(await readFile(path.join(dir, file), 'utf8'));
  if (data.draft === true) continue;
  const slug = file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
  entries.push({ loc: `${site}/writing/${slug}`, lastmod: String(data.date ?? '') });
}

const body = [
  ...urls.map((loc) => `  <url><loc>${loc}</loc></url>`),
  ...entries.map(({ loc, lastmod }) =>
    /^\d{4}-\d{2}-\d{2}$/.test(lastmod)
      ? `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`
      : `  <url><loc>${loc}</loc></url>`,
  ),
].join('\n');

await writeFile(
  path.join(root, 'public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
);
console.log(`sitemap: ${urls.length + entries.length} urls`);
