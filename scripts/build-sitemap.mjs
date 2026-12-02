// Writes public/sitemap.xml from published writeups before each build.
// Dates are left out on purpose: frontmatter dates only set homepage order.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = 'https://henryhamster.github.io';
const dir = path.join(root, 'content/writeups');

const urls = [`${site}/`, `${site}/about`];
for (const file of (await readdir(dir)).filter((name) => name.endsWith('.md'))) {
  const { data } = matter(await readFile(path.join(dir, file), 'utf8'));
  if (data.draft === true) continue;
  const slug = file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
  urls.push(`${site}/writing/${slug}`);
}

const body = urls.map((loc) => `  <url><loc>${loc}</loc></url>`).join('\n');
await writeFile(
  path.join(root, 'public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
);
console.log(`sitemap: ${urls.length} urls`);
