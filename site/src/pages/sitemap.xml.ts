// The list of pages for search engines. New pages are added by themselves; each address matches the page's canonical tag.
import { looks } from '../data/service-looks';
import { readPage } from '../data/service-md';

const SITE = 'https://www.thecreativedady.com';
// file names only: nothing is loaded. Files starting with "_" are drafts, "[" is the service pages' template.
const files = Object.keys(import.meta.glob('./**/*.astro')).filter((f) => !/\/[_[]/.test(f));

export function GET() {
  const urls = [
    ...files.map((f) => SITE + f.slice(1).replace(/\.astro$/, '').replace(/\/index$/, '/')),
    ...Object.keys(looks).map((path) => readPage(path.split('/').pop()!).url),
  ].sort();
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
}
