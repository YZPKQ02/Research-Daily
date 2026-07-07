import { normalizeTitle } from '../dedupe.js';

export async function searchCvf(config) {
  const events = config.sourceOptions?.cvfOpenAccess?.events || defaultEvents();
  const pages = await Promise.allSettled(events.map(fetchEvent));
  return pages.flatMap((page) => page.status === 'fulfilled' ? page.value : []);
}

async function fetchEvent(event) {
  const url = event.url || `https://openaccess.thecvf.com/${event.venue}${event.year}?day=all`;
  const response = await fetch(url, { headers: { 'User-Agent': 'ResearchDaily/0.2' } });
  if (!response.ok) throw new Error(`CVF request failed for ${event.venue} ${event.year}: ${response.status}`);
  const html = await response.text();
  return parseCvfPapers(html, { ...event, url });
}

export function parseCvfPapers(html, event) {
  const blocks = html.split(/<dt\b/i).slice(1);
  return blocks.map((block) => parseBlock(block, event)).filter(Boolean);
}

function parseBlock(block, event) {
  const title = stripTags(match(block, /<div[^>]+class=["']ptitle["'][^>]*>([\s\S]*?)<\/div>/i) || '');
  if (!title) return null;
  const authors = stripTags(match(block, /<div[^>]+class=["']authors["'][^>]*>([\s\S]*?)<\/div>/i) || '')
    .split(',')
    .map((author) => author.trim())
    .filter(Boolean);
  const linkMatches = [...block.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  const links = linkMatches.map((link) => new URL(link[1], event.url).toString());
  const paperUrl = linkWithLabel(linkMatches, event.url, /paper/i) || links[0];
  const pdfUrl = linkWithLabel(linkMatches, event.url, /pdf/i);
  return {
    source: 'cvf',
    title,
    abstract: '',
    published: `${event.year || new Date().getFullYear()}-01-01`,
    authors,
    venue: `${event.venue || 'CVF'} ${event.year || ''}`.trim(),
    links: unique([paperUrl, pdfUrl, ...links].filter(Boolean)),
    url: paperUrl || pdfUrl,
    sourceRank: 'official_venue_page',
    openAccessSource: 'CVF Open Access'
  };
}

function linkWithLabel(linkMatches, baseUrl, pattern) {
  const found = linkMatches.find((link) => pattern.test(normalizeTitle(stripTags(link[2]))));
  return found ? new URL(found[1], baseUrl).toString() : null;
}

function defaultEvents() {
  const year = new Date().getFullYear();
  return [
    { venue: 'CVPR', year },
    { venue: 'ICCV', year },
    { venue: 'ECCV', year },
    { venue: 'CVPR', year: year - 1 },
    { venue: 'ICCV', year: year - 1 },
    { venue: 'ECCV', year: year - 1 }
  ];
}

function match(value, pattern) {
  return value.match(pattern)?.[1];
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function unique(values) {
  return Array.from(new Set(values));
}
