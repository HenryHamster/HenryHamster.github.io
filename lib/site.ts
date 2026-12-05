export const siteConfig = {
  name: 'Henry',
  // Legal name: search-only (author meta tag, structured data, llms.txt). Not shown on the page.
  legalName: 'Li-huan Shen',
  url: 'https://henryhamster.github.io',
  description: 'Writing and results.',
  // Search-only description for the homepage meta tags (not shown on the page).
  searchDescription:
    'Writing and results by Henry (Li-huan Shen): exact Nash equilibria for 3-player Leduc poker and other multiplayer games, and machine learning training methods.',
  githubUrl: 'https://github.com/HenryHamster',
  // GoatCounter site code (the "xyz" in xyz.goatcounter.com). Empty = no visitor counting.
  goatcounterCode: 'henryhamster',
} as const;

// Lets feed readers find /feed.xml from any page. Pages that set their own
// `alternates` must include this too, since Next replaces the whole object.
export const feedAlternates = {
  types: { 'application/rss+xml': '/feed.xml' },
};
