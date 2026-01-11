import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultBaseUrl = 'https://landamalta.com';
const baseUrl = (process.env.VITE_SITE_URL || '').trim() || defaultBaseUrl;
const staticRoutes = [
  '/',
  '/find-a-room',
  '/find-flatmates',
  '/post-ad',
  '/login',
  '/signup',
  '/rooms',
  '/flatmates',
  '/contact',
  '/terms',
  '/privacy',
  '/safety',
  '/how-it-works',
  '/blog',
];

const locationSlugs = [
  'sliema',
  'st-julians',
  'gzira',
  'valletta',
  'msida',
  'birkirkara',
  'mosta',
  'swieqi',
];

const getBlogSlugs = () => {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const contentDir = path.join(__dirname, '..', 'content', 'blog');
  if (!fs.existsSync(contentDir)) return [];
  return fs
    .readdirSync(contentDir)
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.replace(/\.md$/i, ''));
};

const blogRoutes = getBlogSlugs().map((slug) => `/blog/${slug}`);

const urls = [
  ...staticRoutes,
  ...locationSlugs.flatMap((slug) => [`/rooms/${slug}`, `/flatmates/${slug}`]),
  ...blogRoutes,
];

const now = new Date().toISOString();

const escapeXml = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const urlEntries = urls
  .map((urlPath) => {
    const loc = `${baseUrl}${urlPath}`;
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${now}</lastmod>\n  </url>`;
  })
  .join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outputPath = path.join(__dirname, '..', 'public', 'sitemap.xml');
fs.writeFileSync(outputPath, sitemap, 'utf8');
console.log(`Sitemap written to ${outputPath}`);
