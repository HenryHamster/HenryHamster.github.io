// Tells Bing (and other IndexNow engines: Yandex, Seznam, Naver) that the site's pages changed,
// so new posts are crawled within hours instead of weeks. Run after a deploy:
//   node scripts/indexnow.mjs
// The key is public by design: IndexNow checks that public/<key>.txt on the site holds it,
// which proves the submitter controls the site. It grants nothing else.
const site = 'https://henryhamster.github.io';
const key = '3f4940916d1a8cc878f7fe01c7891d81';

const sitemap = await (await fetch(`${site}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (!urlList.length) throw new Error('No URLs found in the live sitemap');

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: new URL(site).host,
    key,
    keyLocation: `${site}/${key}.txt`,
    urlList,
  }),
});

// 200 = accepted, 202 = accepted, key check pending. Anything else is a real failure.
console.log(`IndexNow: ${response.status} for ${urlList.length} URLs`);
if (response.status !== 200 && response.status !== 202) {
  console.log(await response.text());
  process.exit(1);
}
